import http from 'node:http';
import {once} from 'node:events';

const interactive = `<main><h1>Responsive fixture</h1><form><label>Search <input></label><button type="button" onclick="this.textContent='Clicked'">Test</button></form></main>`;
const pages = new Map([
  ['/responsive', interactive],
  ['/embeddable', interactive],
  ['/xfo-deny', interactive],
  ['/companion', interactive + '<div style="width:900px">Overflow test</div>'],
  ['/csp-deny', interactive],
  ['/slow', interactive],
  ['/exception', '<script>throw new Error("Fixture exception")</script>'],
  ['/overflow', '<div style="width:1500px">Overflow</div>'],
  ['/clipping', '<div style="width:40px;overflow:hidden"><div style="width:400px">Clipped</div></div>'],
  ['/touch-targets', '<button style="width:18px;height:18px;padding:0">A</button>'],
  ['/blank', ''],
  ['/dark', '<style>#swatch{width:64px;height:64px;background:white}@media(prefers-color-scheme:dark){#swatch{background:#151515}}</style><h1>Dark-mode fixture</h1><div id="swatch"></div>'],
  ['/rtl', '<main dir="rtl" lang="ar">اختبار الاتجاه</main>'],
  ['/long', '<main style="height:3000px">Long page</main>'],
]);

export async function startFixture() {
  const server = http.createServer(async (req, res) => {
    const {pathname} = new URL(req.url, 'http://127.0.0.1');
    if (pathname === '/failed') {
      res.destroy();
      return;
    }
    if (pathname === '/redirect' || pathname === '/redirect-next') {
      res.writeHead(302, {Location: pathname === '/redirect' ? '/redirect-next' : '/responsive'});
      res.end();
      return;
    }
    if (!pages.has(pathname)) {
      res.writeHead(404).end();
      return;
    }
    if (pathname === '/slow') await new Promise(resolve => setTimeout(resolve, 200));
    const headers = {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'};
    if (['/xfo-deny', '/companion'].includes(pathname)) headers['X-Frame-Options'] = 'DENY';
    if (['/csp-deny', '/companion'].includes(pathname)) headers['Content-Security-Policy'] = "frame-ancestors 'none'";
    res.writeHead(200, headers);
    res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>main{display:grid;grid-template-columns:1fr 1fr}@media(max-width:500px){main{grid-template-columns:1fr}}</style>${pages.get(pathname)}`);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}
