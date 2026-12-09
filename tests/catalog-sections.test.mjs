import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG_SECTIONS, catalogSectionFor } from '../src/registry/catalogSections.mjs';
import { CATALOG_MODULES } from '../src/registry/moduleCatalog.js';
import { CATEGORIES } from '../src/registry/moduleRegistry.js';

test('catalog sections are a disjoint cover of existing registry categories', () => {
 const categories=CATALOG_SECTIONS.flatMap(c=>c.categoryIds);
 assert.deepEqual([...categories].sort(), CATEGORIES.map(c=>c.id).sort());
 assert.equal(new Set(CATALOG_SECTIONS.map(c=>c.id)).size,CATALOG_SECTIONS.length);
 assert.equal(new Set(CATALOG_SECTIONS.map(c=>c.label)).size,CATALOG_SECTIONS.length);
 assert.ok(CATALOG_MODULES.every(m=>catalogSectionFor(m.categoryId)));
});
test('administration displays files, PDF and organizer under a single entry without changing their registry identity', () => {
 const find=id=>CATALOG_MODULES.find(m=>m.id===id);
 for(const id of ['pdf-pages','pdf-image','sheet-tools','document-tools','organizer'])assert.equal(catalogSectionFor(find(id).categoryId).label,'行政作業');
 assert.equal(find('organizer').categoryId,'administration');
 assert.equal(find('pdf-pages').categoryId,'documents');
});
