const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../jtd-data.js');
const game=(id,nom='Un jeu',plateforme='NSW',other={})=>({id,nom,plateforme,...other});
const record=(id,collectionId,other={})=>({id,nom:'Titre du parcours',plateforme:'PC',collectionId,status:'done',finishedAt:'2026-02-01',review:'Un avis',...other});
test('Collection export preserves exemplars and lot identity but excludes the retired journal without private acquisition or image data',()=>{
  const data={games:[game('g')],cemetery:[game('c','Vendu','PS5',{saleStatus:'sold',salePrice:20,saleId:'lot'}),game('d','Vendu B','PS5',{saleStatus:'sold',salePrice:20,saleId:'lot'})],journal:[record('r','g'),record('replay','g'),record('sold','c'),record('deleted','missing'),record('free',null)],profile:{name:'Privé'},shareToken:'secret'};
  data.games[0].image='https://example.com/art.png';data.games[0].prix=100;data.games[0].source='Magasin';
  const exported=D.createCollectionPayload(data);
  assert.equal(exported.data.games[0].id,'g');assert.equal('journal' in exported.data,false);
  assert.equal(exported.data.cemetery[0].saleId,exported.data.cemetery[1].saleId);
  for(const field of ['image','prix','source'])assert.equal(field in exported.data.games[0],false);
  assert.equal('profile' in exported.data,false);assert.equal(JSON.stringify(exported).includes('secret'),false);
  assert.equal('journal' in D.createPublicSharePayload(data),false);
  assert.throws(()=>D.parseBackup(exported),/consultation/);
});
test('complete v4 backup round trip preserves links, former status, lot, profile and platform settings',()=>{
  const data={games:[game('g','Physique','PS5',{status:'multi'})],cemetery:[game('sold','Vendu','PS5',{saleStatus:'sold',salePrice:30,saleId:'lot'})],journal:[record('r','g'),record('old','sold')],profile:{name:'Test'},platformOrder:['PS5'],platformMeta:{PS5:{color:'#123456'}}};
  const restored=D.parseBackup({app:'Jeux Tout Doux',version:4,data});
  assert.equal(restored.games[0].status,'multi');assert.equal('journalPreviousStatus' in restored.games[0],false);
  assert.equal(restored.journal[1].collectionId,'sold');assert.equal(restored.profileName,'Test');assert.deepEqual(restored.platformOrder,['PS5']);assert.equal(restored.cemetery[0].saleId,'lot');
  assert.deepEqual(D.normalizeData(restored),restored);
});
test('legacy journal is inert even for duplicate IDs and unknown retired record shapes',()=>{
  const data={games:[game('g','Test','PC',{status:'termine',journalPreviousStatus:'multi'}),game('g')],journal:[record('r','g'),{future:'archive'}]};
  const restored=D.normalizeData(data);
  assert.equal(restored.games[0].status,'termine');
  assert.equal(restored.games[0].journalPreviousStatus,'multi');
  assert.notEqual(restored.games[0].id,restored.games[1].id);
  assert.deepEqual(restored.journal,data.journal);
  assert.deepEqual(D.normalizeData({...restored,games:restored.games.map(g=>({...g,status:'a_jouer'}))}).games.map(g=>g.status),['a_jouer','a_jouer']);
  for(const version of [1,2,3,4])assert.equal(D.parseBackup({app:'Jeux Tout Doux',version,data}).games.length,2);
});
test('cloud ceiling counts UTF-8 bytes before any caller writes',()=>{
  assert.equal(D.assertCloudSize({games:[]}).games.length,0);
  assert.throws(()=>D.assertCloudSize({review:'é'.repeat(450000)}),/volumineuses/);
  assert.doesNotThrow(()=>D.assertCloudSize({review:'a'.repeat(800000)}));
});
test('candidate proposals preserve every physical copy and include sold copies across title and platform differences',()=>{
  const incoming=game('new','Dark Souls II: Scholar of the First Sin','Steam');
  const candidates=D.importCandidates(incoming,[game('a',incoming.nom,'PC'),game('b',incoming.nom,'PC'),game('c','Dark Souls II Scholar ot the First Sin','PS4')],[game('sold',incoming.nom,'PC',{saleStatus:'sold'})]);
  assert.equal(candidates.filter(x=>x.exact).length,3);assert.equal(candidates.find(x=>x.id==='sold').location,'sold');assert.ok(candidates.find(x=>x.id==='c').score>0);
  assert.equal(D.importKey(game('a','Pokémon : Test','NSW')),D.importKey(game('b','Pokemon Test','Nintendo Switch')));
  assert.equal(D.importKey(game('a','Titre','GC')),D.importKey(game('b','Titre','Nintendo Gamecube')));
  assert.notEqual(D.importKey(game('a','Titre','NSW')),D.importKey(game('b','Titre','NS2')));
});


test('journal consultation exports all groups, dates, notes and comments without images or archived records',()=>{
  const entries=['completed','playing','backlog','release'].map((group,i)=>({id:'j'+i,group,name:'Jeu fictif',platform:'PC',date:'2027-02',notes:['S','A','','B','C'],comment:'Avis fictif',image:'secret-image',shareToken:'secret-token'}));
  const before=JSON.stringify(entries), exported=D.createJournalPayload(entries,'2026-11-14');
  assert.equal(exported.data.journal.length,4);
  assert.deepEqual(exported.data.journal[0].notes,entries[0].notes);
  assert.equal(exported.data.journal[0].comment,'Avis fictif');
  assert.equal(exported.data.journal[3].date,'2027-02');
  assert.equal(JSON.stringify(exported).includes('secret'),false);
  assert.equal('games' in exported.data,false);
  assert.equal(JSON.stringify(entries),before);
  exported.data.journal[0].notes[0]='D';assert.equal(entries[0].notes[0],'S');
  assert.deepEqual(D.createJournalPayload([]).data.journal,[]);
  assert.throws(()=>D.parseBackup(exported),/consultation/);
});
test('combined consultation preserves games, partial acquired dates, journal experiences and lots without private data',()=>{
 const data={games:[game('g','Rivage','PC',{date:'2026-03',prix:100,source:'secret',image:'https://example.com/private.png'})],cemetery:[game('a','Vendu','PS5',{saleStatus:'sold',salePrice:20,saleId:'lot',saleOrder:2,saleVenue:'secret'}),game('b','Vendu B','PS5',{saleStatus:'sold',salePrice:20,saleId:'lot',saleOrder:2})],profile:{name:'secret'},journal:[record('archived','g')]};
 const entries=[{id:'j',name:'Rivage',platform:'PC',group:'completed',date:'2026-08',collectionId:'g',comment:'Avis'},{id:'r',name:'Rivage',platform:'PC',group:'completed',date:'2026-12',replayed:true},{id:'b',name:'Autre',platform:'PC',group:'backlog'}];
 const before=JSON.stringify({data,entries});
 const payload=D.createChatGPTPayload(data,entries,'2027-01-01');
 assert.equal(payload.data.games[0].purchaseDate,'2026-03');
 assert.deepEqual(payload.data.journal.map(j=>j.id),['j','r','b']);
 assert.equal(payload.data.journal[0].collectionId,'g');
 assert.equal(payload.data.cemetery[0].saleId,payload.data.cemetery[1].saleId);
 assert.equal(payload.data.cemetery[0].saleOrder,2);
 assert.equal(JSON.stringify(payload).includes('secret'),false);
 assert.equal(JSON.stringify(payload).includes('private.png'),false);
 assert.equal(JSON.stringify(payload).includes('archived'),false);
 assert.equal(JSON.stringify({data,entries}),before);
 assert.throws(()=>D.parseBackup(payload),/consultation/);
});
