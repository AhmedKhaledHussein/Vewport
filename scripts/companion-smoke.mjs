import {spawn} from 'node:child_process';
import http from 'node:http';
import assert from 'node:assert/strict';
import {firefox, webkit} from 'playwright';

const fixture = http.createServer((_request, response) => {
  response.writeHead(200, {'Content-Type': 'text/html', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'"});
  response.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="fixture-action" type="button">Test</button><div style="width:900px">Overflow test</div><script>console.info("vewport console fixture");setTimeout(()=>{throw new Error("fixture page error")},20);document.getElementById("fixture-action").addEventListener("click",event=>{event.currentTarget.textContent="Clicked"})</script>');
});
await new Promise(resolve => fixture.listen(0, '127.0.0.1', resolve));
const url = 'http://127.0.0.1:' + fixture.address().port;
const child = spawn(process.execPath, ['scripts/companion.mjs'], {stdio: ['ignore', 'pipe', 'inherit']});
let token;
try {
  token = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(Error('Companion did not start')), 15000);
    child.stdout.on('data', buffer => {
      output += buffer.toString();
      const match = output.match(/Pairing token: ([a-f0-9]{48})/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
    child.once('exit', code => { clearTimeout(timeout); reject(Error('Companion exited: ' + code)); });
  });

  const base = 'http://127.0.0.1:4178/api/';
  assert.equal((await fetch(base + 'health')).status, 401);
  assert.equal((await fetch(base + 'health', {headers: {Origin: 'https://untrusted.example', Authorization: 'Bearer ' + token}})).status, 403);

  async function call(action, body) {
    const response = await fetch(base + action, {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
      body: JSON.stringify({id: 'test-device', ...body}),
    });
    if (!response.ok) throw Error(action + ' ' + await response.text());
    return response;
  }

  await call('open', {url, width: 390, height: 844});
  await new Promise(resolve => setTimeout(resolve, 120));
  const consoleEntries = await (await call('console', {})).json();
  assert.ok(consoleEntries.some(item => item.message.includes('vewport console fixture') && item.level === 'info'));
  assert.ok(consoleEntries.some(item => item.message.includes('fixture page error') && item.level === 'error'));
  const frame = await call('frame', {});
  assert.equal(frame.headers.get('content-type'), 'image/jpeg');
  assert.ok((await frame.arrayBuffer()).byteLength > 100);
  const audit = await (await call('audit', {})).json();
  assert.ok(audit.hasHorizontalOverflow);
  assert.equal(audit.viewport.width, 390);
  await call('click', {x: 20, y: 15});
  const inspect = await (await call('inspect', {x: 20, y: 15})).json();
  assert.ok(inspect?.tag);
  await call('css', {css: 'body { background: rgb(10, 20, 30) }'});
  const fullPage = await call('fullpage', {});
  assert.equal(fullPage.headers.get('content-type'), 'image/png');
  assert.ok((await fullPage.arrayBuffer()).byteLength > 100);
  const state = await (await call('state', {})).json();
  assert.equal(state.url, url + '/');
  await call('close', {});

  const mobileOpen = await (await call('open', {
    id: 'iphone-emulation',
    url,
    width: 393,
    height: 852,
    profile: 'iPhone 15',
    engine: 'chromium',
    emulation: {
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
    },
  })).json();
  assert.equal(mobileOpen.emulation.deviceScaleFactor, 3);
  assert.equal(mobileOpen.emulation.isMobile, true);
  assert.equal(mobileOpen.emulation.hasTouch, true);
  const mobileState = await (await call('state', {id: 'iphone-emulation'})).json();
  assert.equal(mobileState.viewport.width, 393);
  assert.equal(mobileState.viewport.height, 852);
  assert.equal(mobileState.viewport.devicePixelRatio, 3);
  assert.ok(mobileState.viewport.maxTouchPoints > 0);
  assert.match(mobileState.viewport.userAgent, /iPhone/);
  await call('close', {id: 'iphone-emulation'});

  for (const engine of ['webkit', 'firefox']) {
    const id = engine + '-device';
    const opened = await (await call('open', {
      id, url, width: 390, height: 844, engine, profile: 'iPhone 15',
      emulation: {
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
    })).json();
    assert.equal(opened.engine, engine);
    assert.equal(opened.emulation.userAgent, true);
    if (engine === 'firefox') {
      assert.equal(opened.emulation.deviceScaleFactor, 1);
      assert.equal(opened.emulation.hasTouch, false);
      assert.equal(opened.emulation.isMobile, false);
    } else {
      assert.equal(opened.emulation.deviceScaleFactor, 3);
      assert.equal(opened.emulation.hasTouch, true);
      assert.equal(opened.emulation.isMobile, false);
    }
    const image = await call('frame', {id});
    assert.equal(image.headers.get('content-type'), 'image/jpeg');
    assert.ok((await image.arrayBuffer()).byteLength > 100);
    await call('close', {id});
  }

  let safariUi;
  try {
    safariUi = await webkit.launch();
    const page = await safariUi.newPage({viewport: {width: 1440, height: 900}});
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('http://127.0.0.1:4178/?url=' + encodeURIComponent(url), {waitUntil: 'domcontentloaded'});
    await page.locator('.device').first().waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('.device .remote-screen img');
      return !!image && image.complete && image.naturalWidth > 0;
    }, {timeout: 30000});
    assert.equal(await page.locator('.device iframe.preview').count(), 0);
    assert.equal(await page.locator('.device').first().getAttribute('data-state'), 'ready');
    await page.getByRole('button', {name: 'Console', exact: true}).click();
    await page.getByText('vewport console fixture', {exact: false}).waitFor({timeout: 10000});
    await page.getByText('fixture page error', {exact: false}).waitFor({timeout: 10000});
    assert.deepEqual(pageErrors, []);
  } finally {
    await safariUi?.close();
  }
  console.log('Local Engine smoke passed: authenticated pairing, Chromium/WebKit/Firefox sessions, screenshots, console/page errors, audit, inspector, CSS, and Safari WebKit workspace.');
} finally {
  child.kill();
  fixture.close();
}
