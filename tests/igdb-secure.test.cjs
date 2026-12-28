'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {seal}=require('../scripts/igdb-preview.cjs');
const {open}=require('../experiments/igdb/secure-preview.js');
const fixtures=require('../experiments/igdb/fixtures.js');
const {normalize}=require('../experiments/igdb/catalogue.js');
test('encrypted sample: round trip, wrong phrase, corruption, expiry and fresh salt',async()=>{
 const rows=fixtures.map(normalize),pass='synthetic only test secret 2026';
 const box=await seal(rows,pass);
 assert.deepEqual(Object.keys(box).sort(),['data','iv','salt','version']);
 assert.ok(!JSON.stringify(box).includes(rows[0].name));
 assert.deepEqual(await open(box,pass),rows);
 await assert.rejects(open(box,'wrong synthetic phrase'));
 const bad=Buffer.from(box.data,'base64');bad[0]^=1;
 await assert.rejects(open({...box,data:bad.toString('base64')},pass));
 await assert.rejects(open(box,pass,Date.now()+8*86400000),/expired/);
 const second=await seal(rows,pass);assert.notEqual(second.salt,box.salt);assert.notEqual(second.iv,box.iv);
});
