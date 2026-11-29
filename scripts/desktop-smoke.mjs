import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {_electron as electron} from 'playwright';
import {startFixture} from '../tests/fixtures/site.mjs';

const executablePath = process.argv[2];
assert.ok(executablePath, 'Pass the executable path of the packaged Vewport application.');
const fixture = await startFixture();
let app;
try {
  app = await electron.launch({executablePath, timeout: 20000});
  const page = await app.firstWindow({timeout: 20000});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('.device').first().waitFor({timeout: 15000});
  await page.getByRole('textbox', {name: 'Website URL'}).fill(fixture.origin + '/responsive');
  await page.getByRole('button', {name: 'Go', exact: true}).click();
  await page.locator('.device[data-state=ready]').first().waitFor({timeout: 20000});
  assert.ok(await page.locator('webview').count());
  assert.deepEqual(errors, []);
  await mkdir('reports', {recursive: true});
  await page.screenshot({path: 'reports/desktop-' + process.platform + '.png'});
  console.log('Packaged Vewport opened the local fixture in native browser guests.');
} finally {
  await app?.close();
  await fixture.close();
}
