import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir, writeFile} from 'node:fs/promises';
import {webkit} from 'playwright';
import {startFixture} from '../tests/fixtures/site.mjs';

const origin = 'http://127.0.0.1:4178';
const fixture = await startFixture();
const url = fixture.origin + '/companion';
const reports = 'reports/companion';
await mkdir(reports, {recursive: true});

let child;
let browser;
let page;
let token;

async function startCompanion() {
  child = spawn(process.execPath, ['scripts/companion.mjs'], {stdio: ['ignore', 'pipe', 'inherit']});
  token = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(Error('Companion did not start')), 15000);
    child.stdout.on('data', chunk => {
      output += chunk.toString();
      const match = output.match(/Pairing token: ([a-f0-9]{48})/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    child.once('exit', code => {
      clearTimeout(timeout);
      reject(Error('Companion exited before pairing: ' + code));
    });
    child.once('error', error => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

async function stopCompanion() {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  const killTimeout = setTimeout(() => child.kill('SIGKILL'), 8000);
  child.kill();
  try {
    await exited;
  } finally {
    clearTimeout(killTimeout);
  }
}

async function call(action, id, data = {}) {
  const response = await fetch(origin + '/api/' + action, {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
    body: JSON.stringify({id, ...data}),
    signal: AbortSignal.timeout(30000),
  });
  assert.ok(response.ok, action + ' returned HTTP ' + response.status);
  return response;
}

try {
  await startCompanion();
  const health = origin + '/api/health';
  assert.equal((await fetch(health)).status, 401);
  assert.equal((await fetch(health, {headers: {Origin: 'https://untrusted.example', Authorization: 'Bearer ' + token}})).status, 403);
  for (const engine of ['chromium', 'webkit', 'firefox']) {
    await call('open', engine, {engine, url, width: 390, height: 844});
    const frame = await call('frame', engine);
    assert.equal(frame.headers.get('content-type'), 'image/jpeg');
    const jpeg = Buffer.from(await frame.arrayBuffer());
    assert.equal(jpeg.subarray(0, 2).toString('hex'), 'ffd8');
    await writeFile(reports + '/' + engine + '.jpg', jpeg);
    const audit = await (await call('audit', engine)).json();
    assert.equal(audit.hasHorizontalOverflow, true);
    assert.deepEqual(audit.viewport, {width: 390, height: 844});
    await call('resize', engine, {width: 844, height: 390});
    const rotated = await (await call('audit', engine)).json();
    assert.deepEqual(rotated.viewport, {width: 844, height: 390});
    if (engine === 'chromium') {
      await call('click', engine, {x: 20, y: 15});
      const inspected = await (await call('inspect', engine, {x: 20, y: 15})).json();
      assert.ok(inspected?.tag);
      await call('css', engine, {css: 'body { background: rgb(10, 20, 30) }'});
      const full = await call('fullpage', engine);
      assert.equal(full.headers.get('content-type'), 'image/png');
      assert.ok((await full.arrayBuffer()).byteLength > 100);
      assert.equal((await (await call('state', engine)).json()).url, url);
      for (const [path, issue] of [
        ['/overflow', 'possible-horizontal-overflow'],
        ['/clipping', 'possible-clipping'],
        ['/touch-targets', 'small-target-review'],
      ]) {
        await call('navigate', engine, {url: fixture.origin + path});
        const diagnostics = await (await call('audit', engine)).json();
        assert.ok(diagnostics.issues.some(item => item.type === issue), path + ' should report ' + issue);
      }
      await call('navigate', engine, {url: fixture.origin + '/exception'});
      const exception = await (await call('audit', engine)).json();
      assert.ok(exception.errors.some(message => message.includes('Fixture exception')));

    }
    await call('close', engine);
    console.log(engine + ' Companion API smoke checks passed');
  }

  browser = await webkit.launch();
  page = await browser.newPage({viewport: {width: 1440, height: 900}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const deepLink = origin + '/?url=' + encodeURIComponent(url);
  const ready = async () => {
    await page.waitForFunction(() => {
      const first = document.querySelector('.device');
      const img = first?.querySelector('.remote-screen img');
      return first?.dataset.state === 'ready' && img?.complete && img.naturalWidth > 0;
    }, null, {timeout: 30000});
    assert.equal(await page.locator('.device iframe.preview').count(), 0);
  };
  await page.goto(deepLink, {waitUntil: 'domcontentloaded'});
  await ready();
  await stopCompanion();
  await page.locator('.device[data-state=disconnected]').first().waitFor({timeout: 25000});
  await startCompanion();
  await page.goto(deepLink, {waitUntil: 'domcontentloaded'});
  await ready();
  assert.deepEqual(errors, []);
  console.log('WebKit workspace paired, reported a stopped Companion and recovered after restart.');
} catch (error) {
  await writeFile(reports + '/failure.txt', String(error.stack));
  throw error;
} finally {
  await browser?.close();
  await stopCompanion();
  await fixture.close();
}
