# Project Nayuki QR Code generator

- Upstream: https://github.com/nayuki/QR-Code-generator
- Release: v1.8.0; peeled commit `720f62bddb7226106071d4728c292cb1df519ceb`.
- Original: [typescript-javascript/qrcodegen.ts](https://github.com/nayuki/QR-Code-generator/blob/720f62bddb7226106071d4728c292cb1df519ceb/typescript-javascript/qrcodegen.ts)
- Original SHA-256: `c4749095a91bf9696e3a303998b9905e467094f53041e64393e65e6d887737fd`.
- License: MIT, full upstream notice included at the top of `qrcodegen.mjs`.
- Reproduction: append a blank line and `export { qrcodegen };` followed by a newline to the official TypeScript file; transpile with esbuild 0.25.12, `--format=esm --target=es2020`; prepend the original first 22 lines (full license), trimming trailing blanks and using `/*!` to preserve the notice in minified builds. No algorithm changes. No runtime CDN or new dependencies.
- Vendored ESM SHA-256: `c5b51d98064fc1e0a0fa833d8c6fe185d2ca8f29e1a06d32b062554ac49db1b7`.

## jsQR 1.4.0 (QR reading candidate only)
Source: https://registry.npmjs.org/jsqr/-/jsqr-1.4.0.tgz . SHA-256: b5299b37917a1fe7a8cab9dd5cc6b8accf82663add80abe5bf7761a921cc6602. Apache-2.0; see jsqr-LICENSE.txt. Source UMD extracted and converted to an ES module with the existing esbuild bundle/minify. Lazy Web Worker only; no package installation, CDN, storage, or automatic navigation.
