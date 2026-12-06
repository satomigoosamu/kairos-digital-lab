import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(resolve(root,path),'utf8');
const expected = ["src/App.jsx", "src/components/shared/BackupControls.jsx", "src/modules/study/ExamConfigPopover.jsx", "src/modules/study/ExamHistory.jsx", "src/modules/study/QuestionEditor.jsx", "src/modules/study/StudyWorkspace.jsx", "src/utils/backup.js", "src/config/links.js", "src/utils/studyProgress.js", "src/utils/studyShortcuts.js", "tests/production-browser.mjs", "tests/study-progress.test.mjs", "tests/study-shortcuts.test.mjs", "tests/v171-browser.mjs", "tests/v172-browser.mjs", "src/modules/study/ImportDrawer.jsx"];
test('release files are located in the build and test directories',()=>{
  for(const file of expected) assert.ok(existsSync(resolve(root,file)),file);
  for(const file of expected) assert.ok(!existsSync(resolve(root,file.split('/').at(-1))),`Misplaced root file: ${file}`);
});
test('package, lockfile and footer version agree; browser entry points exist',()=>{
  const pkg=JSON.parse(read('package.json')), lock=JSON.parse(read('package-lock.json'));
  assert.equal(pkg.version,lock.version);assert.equal(pkg.version,lock.packages[''].version);
  assert.match(read('src/config/links.js'), /import \{ version \} from ['"]\.\.\/\.\.\/package\.json['"]/);
  for(const path of pkg.scripts['test:browser'].match(/tests\/[\w.-]+\.mjs/g)) assert.ok(existsSync(resolve(root,path)),path);
});
test('relative imports in repaired source and test files resolve',()=>{
  for(const file of expected) for(const [,specifier] of read(file).matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)){
    const target=resolve(root,dirname(file),specifier.split('?')[0]);
    assert.ok(['','.js','.jsx','.mjs','.json'].some(ext=>existsSync(target+ext)),`${file}: ${specifier}`);
  }
});
