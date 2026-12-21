const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');

async function check(browser,url,width){
 const context=await sandboxContext(browser,{viewport:{width,height:width<=820?780:900}});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(7500);
 await page.goto(url+'/#pokedex');
 await page.locator('#dex-library').waitFor();
 await page.evaluate(()=>{
  if(!IS_PREVIEW_MODE) throw Error('Sandbox requise');
  const states=Object.fromEntries(Array.from({length:50},(_,i)=>[i+1,i%3?2:1]));
  POKEDEX_TRACKERS=['home','home-shiny',...REGAL_POKEDEX_CATALOG.dexes.map(d=>d.id)].map(catalogId=>({
   id:catalogId,catalogId,name:catalogId==='home'?'Mon Pokémon HOME':catalogId,states:catalogId==='home'?states:{}
  }));
  refreshPokedex();
 });
 const open=async id=>page.locator('[data-tracker="'+id+'"]').click();
 const back=()=>page.locator('#dex-back').click();
 assert.equal(await page.locator('#dex-new').isVisible(),false);
 assert.ok((await page.locator('#dex-library > .dex-heading').boundingBox()).height<=1,'No redundant library title row');
 assert.equal(await page.locator('[data-edit-tracker]').count(),0);
 await page.locator('#global-add-toggle').click();
 await page.locator('#add-pokedex-btn').click();
 await page.locator('#dex-editor-overlay').waitFor();
 await page.locator('#dex-create-cancel').click();
 const link=async id=>decodeURIComponent(await page.locator('[data-pokemon="'+id+'"] a').getAttribute('href')).split('.fr/')[1];
 await open('home');
 const metrics=await page.evaluate(()=>{
  const rect=el=>el.getBoundingClientRect();
  const panel=document.querySelector('.dex-content'),summary=document.querySelector('.dex-summary');
  const boxes=[...document.querySelectorAll('.dex-box')];
  return {
   overflow:[document.documentElement,summary,panel,...boxes].some(el=>el.scrollWidth>el.clientWidth+1),
   squares:[...document.querySelectorAll('.dex-grid>*')].every(el=>Math.abs(rect(el).height-rect(el).width)<1),
   grids:boxes.every(b=>b.querySelector('.dex-grid').children.length===30 && getComputedStyle(b.querySelector('.dex-grid')).gridTemplateRows.split(' ').length===5),
   double:rect(boxes[0]).top===rect(boxes[1]).top,
   sidebar:rect(summary).width,
   actions:rect(boxes[0].querySelector('summary')).width,
   split:rect(summary).bottom===rect(panel).bottom && rect(panel).bottom<=innerHeight && panel.scrollHeight>panel.clientHeight,
   body:document.documentElement.scrollHeight,slot:rect(document.querySelector('.dex-slot')).width
  };
 });
 console.log(width,metrics);
 assert.equal(metrics.overflow,false);
 assert.ok(metrics.squares && metrics.grids);
 assert.equal(metrics.double,width>1100);
 assert.equal(metrics.split,width>820);
 if(width>820)assert.ok(Math.abs(metrics.sidebar-(width>=1440?Math.min(420,Math.max(320,width*.20)):Math.min(300,Math.max(252,width*.195))))<1);
 assert.equal(metrics.actions,44);
 assert.equal(await page.locator('.dex-state-mark,.dex-content #dex-edit-current').count(),0);
 assert.equal(await page.locator('.dex-summary #dex-edit-current').count(),1);
 assert.equal(await page.locator('.dex-box-count').first().innerText(),'30 / 30');
 assert.equal(await link(609),'Lugulabre/Génération_5#Localisations');
 assert.equal(await link(906),'Poussacha#Neuvième_génération');
 assert.equal(await link(122),'M._Mime/Génération_1#Localisations');
 assert.equal(await link(29),'Nidoran♀/Génération_1#Localisations');
 assert.equal(await link(133),'Évoli/Génération_1#Localisations');
 assert.equal(await link(10107),"Miaouss_d'Alola/Génération_7#Localisations");
 assert.equal(await link(10161),'Miaouss_de_Galar#Huitième_génération');
 assert.equal(await link(10229),'Caninos_de_Hisui#Huitième_génération');
 assert.equal(await link(10251),'Tauros_de_Paldea#Neuvième_génération');
 const last=page.locator('.dex-box').last();
 await last.scrollIntoViewIfNeeded();
 await last.locator('summary').click();
 await last.locator('[data-box-state="2"]').click();
 assert.equal(await last.locator('.dex-box-count').innerText(),'4 / 4');
 if(width>820)assert.equal(await page.evaluate(()=>window.scrollY),0);
 await back();
 assert.equal(await page.locator('[data-tracker="home"]').evaluate(el=>el===document.activeElement),true);
 await open('home-shiny');
 assert.equal(await link(609),'Lugulabre/Génération_5#Localisations');
 assert.equal(await last.locator('.dex-box-count').innerText(),'0 / 4');
 await back();
 if(width===1440){
  const games=[[2],[3],[4,'frlg'],[5,6,7],[8,9],[12,15],[16,21,26],[27,28,29,30],[31,32,33,34,35]];
  for(const [index,ids] of games.entries())for(const id of ids){
   await open('game-'+id);
   const suffix=index<7?'/Génération_'+(index+1)+'#Localisations':index===7?'#Huitième_génération':'#Neuvième_génération';
   const sample=[27,32].includes(id)?609:await page.locator('.dex-slot').first().getAttribute('data-pokemon');
   assert.ok((await link(sample)).endsWith(suffix),'game-'+id);
   await back();
  }
 }
 await open('home-shiny');
 await page.locator('#dex-edit-current summary').click();
 await page.locator('#dex-edit-current .sheet-action-danger').click();
 await page.locator('#confirm-modal-confirm-btn').click();
 assert.equal(await page.locator('[data-tracker="home-shiny"]').count(),0);
 await open('home');
 await page.locator('#dex-edit-current summary').click();
 await page.locator('#dex-edit-current .sheet-action-danger').click();
 await page.locator('#confirm-modal-cancel-btn').click();
 assert.equal(await page.locator('#dex-detail').isVisible(),true);
 assert.deepEqual(errors,[]);
 await context.close();
}
(async()=>{
 const server=createSandboxServer({gallery:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.JTD_CHROME});
 try{
  for(const width of [1440,1024,390,320])await check(browser,'http://127.0.0.1:'+server.address().port,width);
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
