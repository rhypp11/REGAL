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
test('choix de proportions : une jaquette verticale ne remplit pas automatiquement le carré',()=>{
 const r=api.normalize({id:42,name:'Fictif',cover:{image_id:'abc',width:600,height:900},artworks:[
  {image_id:'portrait',width:400,height:800},{image_id:'wide',width:1920,height:1080},{image_id:'square',width:512,height:512}],
  screenshots:[{image_id:'screen',width:1600,height:900},{image_id:'unknown'},{image_id:'wide',width:1920,height:1080}]});
 assert.ok(r.cover.endsWith('/abc.jpg'));assert.ok(r.squareCover.endsWith('/square.jpg'));assert.ok(r.banner.endsWith('/wide.jpg'));
 assert.equal(r.artworkChoices.length,6);
 assert.equal(api.rankArtwork(r.artworkChoices,'banner')[0].compatible,true);
 assert.equal(api.rankArtwork(r.artworkChoices,'square')[0].kind,'artwork');
 const portrait=api.normalize({cover:{image_id:'portrait',width:200,height:400},artworks:[{image_id:'unknown'}]});
 assert.equal(portrait.squareCover,null);assert.equal(portrait.banner,null);assert.equal(portrait.screenshot,null);
 assert.equal(api.normalize({cover:{image_id:'../unsafe'}}).cover,null);
});
