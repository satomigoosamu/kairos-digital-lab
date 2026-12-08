const { chromium } = require('playwright');
const { resolve } = require('node:path');
const { readdirSync, readFileSync } = require('node:fs');
const { build } = require('esbuild');
const header = readFileSync('dist/_headers','utf8').match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)?.[1]?.trim();
if (!header) throw new Error('Missing release CSP');
const bundles = new Map();
const worker = readdirSync(resolve('dist/assets')).find(file => /^pdf\.worker.*\.mjs$/.test(file));

function bundle(pathname) {
  if (!bundles.has(pathname)) {
    bundles.set(pathname, build({
      entryPoints: [resolve(`.${pathname}`)], bundle: true, write: false, format: 'esm',
      plugins: [{ name: 'worker-asset', setup(api) {
        api.onResolve({ filter: /pdf\.worker\.min\.mjs\?url$/ }, () => ({ path: 'worker', namespace: 'worker-url' }));
        api.onLoad({ filter: /.*/, namespace: 'worker-url' }, () => ({ contents: `export default ${JSON.stringify(`/assets/${worker}`)}` }));
      } }],
    }).then(result => result.outputFiles[0].text));
  }
  return bundles.get(pathname);
}

async function serveBuild(target) {
  await target.route('https://kdl.test/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === '/') return route.fulfill({ path: resolve('dist/index.html'), headers: {'content-security-policy':header} });
      if (/^\/src\/utils\/[\w.-]+\.js$/.test(pathname)) {
        return route.fulfill({ contentType: 'text/javascript', body: await bundle(pathname) });
      }
    if (/^\/brand\/kdl-(?:mark-(?:dark|light)\.svg|favicon-32\.png|touch-180\.png)$/.test(pathname)) {
      return route.fulfill({ path: resolve(`dist${pathname}`), contentType: pathname.endsWith('.svg') ? 'image/svg+xml' : 'image/png' });
    }
    if (!/^\/assets\/[\w.-]+$/.test(pathname)) return route.fulfill({ status: 404 });
    return route.fulfill({ path: resolve(`dist${pathname}`) });
  });
  return target;
}

const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...args);
  for (const method of ['newContext', 'newPage']) {
    const open = browser[method].bind(browser);
    browser[method] = async (...options) => serveBuild(await open(...options));
  }
  return browser;
};
