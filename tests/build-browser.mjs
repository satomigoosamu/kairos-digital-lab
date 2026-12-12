// Isolated build regression when the host cannot serve localhost to Chromium.
// Only dist assets and explicit source test adapters are served; no application backdoor.
import './helpers/serve-build.cjs';
process.env.BASE_URL = 'https://kdl.test';
for (const file of ['pdf-browser.spec.mjs', 'phase0-browser.mjs', 'v171-browser.mjs', 'v172-browser.mjs', 'p0-02-browser.mjs', 'w01-browser.mjs', 'w02-browser.mjs', 'w03-browser.mjs', 'w04-browser.mjs', 'w05b-browser.mjs', 'w05c-browser.mjs', 'w05d-browser.mjs', 'w05e-browser.mjs', 'w05g-browser.mjs', 'p0-json-bom-browser.mjs', 'p0-import-dialog-browser.mjs', 'import-progress-browser.mjs', 'p0-line-endings-browser.mjs', 'p0-columns-browser.mjs', 'text-workspace-browser.mjs', 'inspection-browser.mjs', 'suite-r2-browser.mjs', 'suite-r2b-browser.mjs', 'qr-read-browser.mjs', 'margin-browser.mjs', 'offer-browser.mjs', 'fee-browser.mjs', 'image-pdf-browser.mjs', 'image-compress-browser.mjs', 'pdf-image-browser.mjs', 'pdf-compress-browser.mjs', 'pdf-rotate-browser.mjs', 'pdf-search-browser.mjs', 'catalog-return-browser.mjs', 'catalog-sections-browser.mjs', 'quick-rail-browser.mjs', 'direct-entry-browser.mjs', 'tarot-browser.mjs', 'tarot-summary-browser.mjs', 'tarot-mobile-flow-browser.mjs', 'zodiac-browser.mjs', 'landing-rc-browser.mjs', 'kdl-shell-a11y-browser.mjs', 'kdl-organizer-a11y-browser.mjs', 'organizer-search-browser.mjs', 'organizer-today-browser.mjs', 'organizer-date-draft-browser.mjs', 'organizer-month-browser.mjs', 'organizer-group-browser.mjs', 'production-browser.mjs']) {
  await import(`./${file}`);
}

