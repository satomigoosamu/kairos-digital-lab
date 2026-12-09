import assert from 'node:assert/strict';
import test from 'node:test';
import {inspectQrImage,scanSize} from '../src/modules/qr/qrImage.mjs';
const hex=s=>Buffer.from(s,'hex');
const png=hex('89504e470d0a1a0a0000000d4948445200000020000000400802000000000000000000000049454e4400000000');
const jpeg=hex('ffd8ffc0000b080040002001011100ffd9');
test('types and dimensions read before browser decode',()=>{
 assert.deepEqual(inspectQrImage(png),{type:'image/png',width:32,height:64});
 assert.deepEqual(inspectQrImage(jpeg),{type:'image/jpeg',width:32,height:64});
});
test('size, side and pixels bounded; long side scaled without zero dimension',()=>{
 assert.throws(()=>inspectQrImage(new Uint8Array(10*1024*1024+1)),/10 MiB/);
 const over=Buffer.from(png);over.writeUInt32BE(4100,16);over.writeUInt32BE(4100,20);
 assert.throws(()=>inspectQrImage(over),/解析度/);
 assert.deepEqual(scanSize(3200,1),[1600,1]);assert.deepEqual(scanSize(8000,1500),[1600,300]);
 assert.throws(()=>scanSize(8193,1),/解析度/);
});
test('unsupported, truncated and animated data rejected',()=>{
 const animated=Buffer.concat([png.subarray(0,33),hex('000000086163544c000000020000000100000000'),png.subarray(33)]);
 assert.throws(()=>inspectQrImage(animated),/動態 PNG/);
 for(const bytes of [Buffer.from('<svg/>'),png.subarray(0,-2),jpeg.subarray(0,8)])assert.throws(()=>inspectQrImage(bytes),/無法讀取/);
});
