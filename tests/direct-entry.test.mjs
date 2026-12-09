import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDirectEntry } from '../src/registry/directEntry.mjs';
import { CATALOG_MODULES } from '../src/registry/moduleCatalog.js';
import { CATALOG_SECTIONS } from '../src/registry/catalogSections.mjs';
import { PDF_PAGE_MODES } from '../src/modules/pdfPages/pdfPageModes.mjs';

test('resolve all published categories and tool IDs through current registry',()=>{
  for(const {id} of CATALOG_SECTIONS) assert.deepEqual(resolveDirectEntry('#category/'+id),{domain:'catalog',resume:{sectionId:id}});
  for(const {id,legacyEntry} of CATALOG_MODULES){
    const entry=resolveDirectEntry('#tool/'+id);
    assert.equal(entry.domain,legacyEntry.domain);
    assert.equal(entry.launch.toolId,legacyEntry.toolId);
    assert.equal(entry.launch.catalogReturn.resultId,id);
  }
  assert.deepEqual(resolveDirectEntry('#workbench'),{domain:'workbench'});
  assert.deepEqual(resolveDirectEntry('#catalog'),{domain:'catalog'});
});
test('resolve only supported modes; reject unknown or malformed route',()=>{
  const notes = resolveDirectEntry('#tool/organizer');
  const calendar = resolveDirectEntry('#tool/organizer/calendar');
  assert.equal(notes.launch.organizerView,'notes');
  assert.equal(calendar.launch.organizerView,'calendar');
  assert.equal(calendar.launch.pdfMode,undefined);
  assert.deepEqual(calendar.launch.catalogReturn,notes.launch.catalogReturn);
  for(const hash of ['#tool/organizer/notes','#tool/organizer/Calendar','#tool/organizer/calendar/extra','#tool/organizer/calendar?day=2026-12-09','#tool/pdf-pages/calendar','#tool/morse/calendar']) assert.equal(resolveDirectEntry(hash),null);
  for(const [id] of PDF_PAGE_MODES) assert.equal(resolveDirectEntry('#tool/pdf-pages/'+id).launch.pdfMode,id);
  for(const hash of [undefined,null,'','#main','#tool/unknown','#tool/help-center','#tool/study/reorder','#tool/pdf-pages/invalid','#tool/pdf-pages/reorder/surplus','#tool/pdf-pages/','#tool/pdf-pages\n','#category/office/more','#category/documents','#category/%6fffice','#tool/'+'x'.repeat(100)]) assert.equal(resolveDirectEntry(hash),null);
});
