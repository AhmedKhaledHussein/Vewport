import assert from 'node:assert/strict';
import {mkdir, rm, writeFile} from 'node:fs/promises';
import {chromium, firefox, webkit} from 'playwright';
import {PNG} from 'pngjs';
import {preview} from 'vite';
import {startFixture} from '../tests/fixtures/site.mjs';

const reports = 'reports/browser';
await mkdir(reports, {recursive: true});
const fixture = await startFixture();
let server;
const failures = [];

async function run(engine, factory, home) {
  let browser;
  let page;
  try {
    browser = await factory.launch();
    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    await context.route('**/*', route => {
      const origin = new URL(route.request().url()).origin;
      return [home, fixture.origin].includes(origin) ? route.continue() : route.abort();
    });
    page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(home);
    const devices = page.locator('.device');
    await devices.first().waitFor();
    const initialCount = await devices.count();
    await page.locator('#tools').getByRole('button', {name: 'Add device', exact: true}).click();
    await page.getByRole('textbox', {name: 'Search devices'}).fill('iPhone');
    await page.locator('.catalog-add').first().click();
    await page.getByRole('button', {name: 'Close', exact: true}).click();
    assert.equal(await devices.count(), initialCount + 1);

    await page.getByRole('button', {name: 'Toggle theme'}).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.getByRole('button', {name: 'Projects', exact: true}).click();
    await page.getByRole('textbox', {name: 'Project name'}).fill('Smoke project');
    await page.getByRole('button', {name: 'Save current'}).click();
    await page.getByText('Smoke project', {exact: true}).waitFor();
    await page.getByRole('button', {name: 'Close', exact: true}).click();
    await page.reload();
    assert.equal(await devices.count(), initialCount + 1);
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');

    await page.locator('.language-toggle').click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
    await page.getByRole('button', {name: 'إضافة جهاز', exact: true}).first().waitFor();
    assert.match(await page.locator('body').evaluate(element => getComputedStyle(element).fontFamily), /Thmanyah/);
    await page.screenshot({path: reports + '/' + engine + '-ar.png', animations: 'disabled'});
    await page.locator('.language-toggle').click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    await page.getByRole('button', {name: 'Free canvas', exact: true}).click();
    assert.equal(await page.locator('#devices').evaluate(element => element.classList.contains('free-canvas')), true);
    await page.locator('#snap-toggle').click();
    const firstDevice = devices.first();
    const cardPosition = () => firstDevice.evaluate(card => ({x: card.offsetLeft, y: card.offsetTop}));
    const beforeDrag = await cardPosition();
    const handle = await firstDevice.locator('.device-info').boundingBox();
    const x = handle.x + 10;
    const y = handle.y + 8;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 32, y + 24, {steps: 3});
    await page.mouse.up();
    assert.deepEqual(await cardPosition(), {x: beforeDrag.x + 32, y: beforeDrag.y + 24});
    await firstDevice.locator('.device-info').click();
    await devices.nth(1).locator('.device-info').click({modifiers: ['Shift']});
    assert.equal(await page.locator('.device.selected').count(), 2);
    await page.locator('#group-selected').click();
    const group = await firstDevice.getAttribute('data-group');
    assert.ok(group);
    assert.equal(await devices.nth(1).getAttribute('data-group'), group);
    await page.reload();
    assert.equal(await firstDevice.getAttribute('data-group'), group);
    assert.deepEqual(await cardPosition(), {x: beforeDrag.x + 32, y: beforeDrag.y + 24});
    await page.getByRole('combobox', {name: 'Frame style'}).selectOption('content');
    assert.equal(await page.locator('.shell[data-frame=content]').count(), await devices.count());

    const go = async path => {
      await page.getByRole('textbox', {name: 'Website URL'}).fill(fixture.origin + path);
      await page.getByRole('button', {name: 'Go', exact: true}).click();
    };
    await go('/redirect');
    const frame = page.locator('.device iframe.preview').first();
    assert.equal(await frame.getAttribute('allow'), 'loopback-network; local-network');
    const target = page.frameLocator('.device iframe.preview').first();
    await target.getByRole('heading', {name: 'Responsive fixture'}).waitFor();
    await target.getByRole('button', {name: 'Test', exact: true}).click();
    await target.getByRole('button', {name: 'Clicked', exact: true}).waitFor();
    const viewport = await target.locator('html').evaluate(() => [innerWidth, innerHeight]);
    await devices.first().getByRole('button', {name: 'Rotate', exact: true}).click();
    assert.deepEqual(await target.locator('html').evaluate(() => [innerWidth, innerHeight]), viewport.reverse());

    for (const path of ['/xfo-deny', '/csp-deny', '/blank', '/failed']) {
      await go(path);
      await page.waitForFunction(() => [...document.querySelectorAll('.device')].every(device =>
        ['attempted', 'unavailable', 'timeout'].includes(device.dataset.state)), null, {timeout: 32000})
        .catch(error => { throw new Error(engine + ' did not report a result for ' + path, {cause: error}); });
      assert.equal(await page.locator('.device[data-state=ready]').count(), 0);
    }
    await go('/slow');
    await target.getByRole('heading', {name: 'Responsive fixture'}).waitFor();
    await go('/rtl');
    assert.equal(await target.locator('main[lang="ar"]').evaluate(element => getComputedStyle(element).direction), 'rtl');
    await go('/long');
    assert.ok(await target.locator('main').evaluate(() => document.documentElement.scrollHeight >= 3000));

    for (const [scheme, rgb] of [['dark', [21, 21, 21, 255]], ['light', [255, 255, 255, 255]]]) {
      const themePage = await browser.newPage({colorScheme: scheme});
      await themePage.goto(fixture.origin + '/dark');
      const screenshot = await themePage.locator('#swatch').screenshot({
        path: reports + '/' + engine + '-fixture-' + scheme + '.png', scale: 'css',
      });
      const {width, height, data} = PNG.sync.read(screenshot);
      const center = (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4;
      assert.deepEqual([...data.subarray(center, center + 4)], rgb, scheme + ' target background pixel');
      await themePage.close();
    }
    await go('/embeddable');
    await target.getByRole('heading', {name: 'Responsive fixture'}).waitFor();
    await page.reload();
    if (engine !== 'webkit') assert.equal(await page.locator('.device iframe.preview').count(), 0);
    await go('/responsive');
    await target.getByRole('heading', {name: 'Responsive fixture'}).waitFor();
    assert.deepEqual(errors, []);
    await page.screenshot({path: reports + '/' + engine + '-en.png', animations: 'disabled'});
    await rm(reports + '/' + engine + '-failure.txt', {force: true});
    await rm(reports + '/' + engine + '-failure.png', {force: true});
    console.log(engine + ' browser smoke checks passed');
  } catch (error) {
    failures.push(engine);
    await writeFile(reports + '/' + engine + '-failure.txt', error.stack);
    await page?.screenshot({path: reports + '/' + engine + '-failure.png', timeout: 5000}).catch(() => {});
    console.error(engine, error);
  } finally {
    await browser?.close();
  }
}

try {
  server = await preview({preview: {host: '127.0.0.1', port: 0}});
  const home = 'http://127.0.0.1:' + server.httpServer.address().port;
  for (const [engine, factory] of Object.entries({chromium, firefox, webkit})) await run(engine, factory, home);
  assert.deepEqual(failures, [], 'Browser failures');
} finally {
  await server?.close();
  await fixture.close();
}
