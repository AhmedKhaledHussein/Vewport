import {chromium, webkit, firefox} from 'playwright';
import {spawn} from 'node:child_process';
import http from 'node:http';
import assert from 'node:assert/strict';

const appUrl = 'http://127.0.0.1:4179';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4179', '--strictPort'], {stdio: 'inherit'});
const fixture = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  if (pathname === '/blocked') {
    response.writeHead(200, {'Content-Type': 'text/html', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'"});
    response.end('<!doctype html><title>Blocked fixture</title><p id="blocked-fixture">Embedding is intentionally blocked.</p>');
    return;
  }
  if (pathname === '/blank') {
    response.writeHead(200, {'Content-Type': 'text/html'});
    response.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-height:100%;background:#fff}</style></head><body></body></html>');
    return;
  }
  if (pathname === '/slow') {
    setTimeout(() => {
      response.writeHead(200, {'Content-Type': 'text/html'});
      response.end('<!doctype html><title>Slow fixture</title><p>Loaded after a controlled delay.</p>');
    }, 1200);
    return;
  }
  if (pathname === '/fixture') {
    response.writeHead(200, {'Content-Type': 'text/html'});
    response.end('<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vewport responsive fixture</title><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fff;color:#161616;font:16px system-ui}button{min-height:44px;padding:10px 16px}main{max-width:900px;margin:auto}</style></head><body><main><h1 id="fixture-ready">Fixture loaded</h1><p>A deterministic responsive page for Vewport browser tests.</p><button id="fixture-action" type="button">Fixture action</button><script>document.getElementById("fixture-action").addEventListener("click",event=>{event.currentTarget.textContent="Clicked"})</script></main></body></html>');
    return;
  }
  response.writeHead(404, {'Content-Type': 'text/plain'});
  response.end('Fixture not found');
});
const waitForHttp = async url => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Server did not become ready: ' + url);
};

let fixtureUrl;
try {
  await new Promise((resolve, reject) => {
    fixture.once('error', reject);
    fixture.listen(0, '127.0.0.1', resolve);
  });
  fixtureUrl = 'http://127.0.0.1:' + fixture.address().port;
  await waitForHttp(appUrl);

  const engines = [['Chromium', chromium], ['WebKit', webkit], ['Firefox', firefox]];
  for (const [name, engine] of engines) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(appUrl);
      await page.locator('.device').first().waitFor();
      assert.ok(await page.locator('.device').count() >= 1, name + ': default devices render');

      await page.locator('#tools').getByRole('button', {name: 'Add device', exact: true}).click();
      await page.getByRole('textbox', {name: 'Search devices'}).fill('iPhone');
      assert.ok(await page.locator('.catalog-item').count() > 0, name + ': device search works');
      await page.getByRole('button', {name: 'Add iPhone 17 Pro', exact: true}).click();
      await page.locator('#search').fill('');
      await page.locator('#custom-name').fill('Smoke Custom Phone');
      await page.locator('#cw').fill('390');
      await page.locator('#ch').fill('844');
      await page.locator('#cdpr').fill('3');
      await page.locator('#ow').fill('72');
      await page.locator('#oh').fill('148');
      await page.locator('#frame-style').selectOption('android');
      await page.getByRole('button', {name: 'Add custom', exact: true}).click();
      await page.locator('#tools').getByRole('button', {name: 'Add device', exact: true}).click();
      await page.locator('#search').fill('Smoke Custom Phone');
      assert.equal(await page.locator('.catalog-item--custom').count(), 1, name + ': custom profile persists in library');
      await page.getByRole('button', {name: 'Edit custom profile', exact: true}).click();
      await page.locator('#custom-name').fill('Smoke Custom Phone Edited');
      await page.locator('#cw').fill('400');
      await page.getByRole('button', {name: 'Save custom', exact: true}).click();
      await page.locator('#search').fill('Smoke Custom Phone Edited');
      assert.equal(await page.locator('.catalog-item--custom').count(), 1, name + ': custom profile edit persists');
      page.once('dialog', dialog => dialog.accept());
      await page.getByRole('button', {name: 'Remove custom profile', exact: true}).click();
      assert.equal(await page.locator('.catalog-item--custom').count(), 0, name + ': custom profile can be removed from library');
      await page.getByRole('button', {name: 'Close', exact: true}).click();

      await page.getByRole('button', {name: 'Toggle theme'}).click();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light', name + ': theme toggles');

      await page.getByRole('button', {name: 'Projects', exact: true}).click();
      await page.getByRole('textbox', {name: 'Project name'}).fill('Smoke project');
      await page.getByRole('button', {name: 'Save current'}).click();
      await page.getByText('Smoke project', {exact: true}).waitFor();
      await page.getByRole('button', {name: 'Close', exact: true}).click();
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light', name + ': theme persists');

      await page.locator('.language-toggle').click();
      assert.equal(await page.locator('html').getAttribute('dir'), 'rtl', name + ': Arabic RTL');
      assert.equal(await page.locator('html').getAttribute('lang'), 'ar', name + ': Arabic locale');
      await page.getByRole('button', {name: 'إضافة جهاز', exact: true}).first().waitFor();
      assert.match(await page.locator('body').evaluate(element => getComputedStyle(element).fontFamily), /Thmanyah/, name + ': Arabic font');
      await page.locator('.language-toggle').click();
      assert.equal(await page.locator('html').getAttribute('dir'), 'ltr', name + ': English LTR');

      await page.getByRole('button', {name: 'Free canvas', exact: true}).click();
      assert.ok(await page.locator('#devices').evaluate(element => element.classList.contains('free-canvas')), name + ': free canvas');
      await page.locator('.device-head').first().click();
      assert.ok(await page.locator('.device.selected').count() >= 1, name + ': canvas selection');
      await page.getByRole('button', {name: 'Fit selected', exact: true}).click();
      await page.getByRole('button', {name: 'Zoom in', exact: true}).click();
      assert.notEqual(await page.locator('#zoom-label').textContent(), '65%', name + ': canvas zoom controls');
      await page.getByRole('button', {name: 'Reset zoom', exact: true}).click();
      await page.locator('#canvas').focus();
      await page.keyboard.press('Control+A');
      assert.equal(await page.locator('.device.selected').count(), await page.locator('.device').count(), name + ': select all shortcut');
      await page.getByRole('button', {name: 'Group', exact: true}).click();
      assert.equal(await page.locator('.device[data-group]').count(), await page.locator('.device').count(), name + ': grouping');
      await page.getByRole('button', {name: 'Ungroup', exact: true}).click();
      assert.equal(await page.locator('.device[data-group]').count(), 0, name + ': ungrouping');
      await page.getByRole('button', {name: 'Clear selection', exact: true}).click();

      const normalUrl = fixtureUrl + '/fixture';
      await page.getByRole('textbox', {name: 'Website URL'}).fill(normalUrl);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
      assert.equal(await page.locator('.device iframe.preview').count(), await page.locator('.device').count(), name + ': fixture frames created');
      const normalFrame = page.frameLocator('.device iframe.preview').first();
      await normalFrame.locator('#fixture-ready').waitFor();
      await normalFrame.locator('#fixture-action').click();
      assert.equal(await normalFrame.locator('#fixture-action').textContent(), 'Clicked', name + ': iframe interaction');

      const blankUrl = fixtureUrl + '/blank';
      await page.getByRole('textbox', {name: 'Website URL'}).fill(blankUrl);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
      const blankFrame = page.frameLocator('.device iframe.preview').first();
      await blankFrame.locator('body').waitFor();
      assert.equal(await blankFrame.locator('body').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)', name + ': legitimate white page remains a page');

      const blockedUrl = fixtureUrl + '/blocked';
      await page.getByRole('textbox', {name: 'Website URL'}).fill(blockedUrl);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
      const blockedFrame = page.locator('.device iframe.preview').first();
      await blockedFrame.waitFor();
      assert.equal(await blockedFrame.getAttribute('src'), blockedUrl, name + ': blocked fixture is requested without fake success');

      const localUrl = fixtureUrl + '/fixture';
      await page.getByRole('textbox', {name: 'Website URL'}).fill(localUrl);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
      const localFrame = page.locator('.device iframe.preview').first();
      await localFrame.waitFor();
      assert.equal(await localFrame.getAttribute('allow'), 'loopback-network; local-network', name + ': least-privilege local network delegation');

      await page.getByRole('combobox', {name: 'Frame style'}).selectOption('content');
      assert.equal(await page.locator('.shell[data-frame=content]').count(), await page.locator('.device').count(), name + ': content-only mode');

      await page.evaluate(() => {
        const key = 'vewport.workspace.v2';
        const saved = JSON.parse(localStorage.getItem(key) || '{}');
        saved.url = document.querySelector('#url').value;
        localStorage.setItem(key, JSON.stringify(saved));
      });
      await page.reload();
      await page.locator('.device').first().waitFor();
      assert.equal(await page.locator('.device iframe.preview').count(), 0, name + ': local target restore waits for explicit Go');
      await page.getByRole('textbox', {name: 'Website URL'}).fill(localUrl);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
      const restoredFrame = page.locator('.device iframe.preview').first();
      await restoredFrame.waitFor();
      assert.equal(await restoredFrame.getAttribute('allow'), 'loopback-network; local-network', name + ': restored local preview');
      await page.getByRole('button', {name: 'Row layout', exact: true}).click();
      await page.setViewportSize({width: 390, height: 844});
      assert.equal(await page.locator('#devices').evaluate(element => getComputedStyle(element).display), 'grid', name + ': mobile device grid');
      assert.equal(await page.locator('.mini-sidebar').evaluate(element => getComputedStyle(element).display), 'flex', name + ': mobile developer toolbar');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), name + ': mobile page avoids document-level horizontal overflow');

      assert.deepEqual(errors, [], name + ': application page errors');
      console.log(name + ' workspace smoke checks passed');
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill();
  fixture.close();
}
