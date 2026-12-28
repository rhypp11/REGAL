const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../experiments/igdb/catalogue.js');
const rows=require('../experiments/igdb/fixtures.js').map(api.normalize);
test('plateforme, titre localisé et remake distincts',()=>{
 assert.equal(api.search(rows,'Shio no Monogatari',1)[0].id,900001);
 assert.equal(api.search(rows,'Chroniques du rivage',2)[0].id,900002);
 assert.equal(api.search(rows,'Chroniques du rivage',3)[0].id,900003);
 assert.equal(api.search(rows,'Chroniques du rivage',5).length,0);
});
test('DLC distinct du jeu de base',()=>{
 assert.equal(api.search(rows,'Jardins de verre',4,'DLC Add-on')[0].parent,900004);
});
test('date régionale et partielle sans invention',()=>{
 assert.equal(api.release({release_dates:rows[0].releases},1,'Japan').date,'2008-03-20');
 assert.equal(api.release({release_dates:rows[1].releases},2,'Europe').date,'2025');
 assert.equal(api.release({release_dates:rows[2].releases},3,'Europe').date,'2026-06');
 assert.equal(api.release({release_dates:rows[3].releases},2,'Europe'),null);
});
test('enrichissement non destructif et plateforme incompatible',()=>{
 const existing={id:'local',nom:'Mon jeu',date:'2020-01-01',prix:19,image:'manual',squareImage:'manual2',releaseDate:'2008',comment:'note'};
 const before=JSON.stringify(existing);
 assert.deepEqual(api.patch(existing,rows[0],1,'Europe'),{igdbId:900001});
 assert.equal(JSON.stringify(existing),before);
 assert.deepEqual(api.patch(existing,rows[0],2,'Europe'),{});
});
test('image verticale non présentée comme carrée native et pas de screenshot inventé',()=>{
 const r=api.normalize({id:42,name:'Fictif',cover:{image_id:'abc'},artworks:[{image_id:'def'}]});
 assert.equal(r.cover,r.squareCover);assert.ok(r.banner.endsWith('/def.jpg'));assert.equal(r.screenshot,null);
 assert.equal(api.normalize({cover:{image_id:'../unsafe'}}).cover,null);
});
