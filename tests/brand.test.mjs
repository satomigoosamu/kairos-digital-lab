import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const asset = name => readFileSync(new URL('../public/brand/' + name, import.meta.url));
test('KDL wordmark tiles keep the same geometry and use standalone static SVG', () => {
  const marks = ['light','dark'].map(theme => asset(`kdl-mark-${theme}.svg`).toString());
  for (const mark of marks) {
    assert.match(mark, /viewBox="0 0 32 32"/);
    assert.doesNotMatch(mark, /<(?:script|style|foreignObject|image|use)\b|\b(?:href|onload)=/i);
  }
  const shape = mark => mark.match(/<path [^>]* d="([^"]+)"/)?.[1];
  assert.ok(shape(marks[0]));
  assert.equal(shape(marks[0]), shape(marks[1]));
  assert.notEqual(marks[0], marks[1]);
});

test('KDL tab and home-screen PNGs have the declared sizes', () => {
  for (const [name,size] of [['kdl-favicon-32.png',32],['kdl-touch-180.png',180]]) {
    const bytes=asset(name);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.subarray(12,16).toString(),'IHDR');
    assert.equal(bytes.readUInt32BE(16),size);
    assert.equal(bytes.readUInt32BE(20),size);
  }
});
