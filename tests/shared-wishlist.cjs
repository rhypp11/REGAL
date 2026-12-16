const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({gallery:true});
async function check(browser,width,colorScheme){
 const mobile=width<=820;
 const context=await sandboxContext(browser,{viewport:{width,height:mobile?844:960},colorScheme});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(4500);
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.locator('#app-shell').waitFor();
 const shot=async label=>{
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+'-'+colorScheme+'-'+label+'.png'});
 };
 const add=page.locator('#global-add-toggle');
 for(const view of ['collection','journal','home']){
  await page.evaluate(v=>goToPage(v),view);
  assert.equal(await page.getByRole('button',{name:/^\+?\s*Ajouter( un jeu| une sortie)?$/}).count(),1);
  assert.equal(await add.isVisible(),true);
 }
 await add.press('Enter');
 assert.equal(await page.locator('.topnav-add-options button:visible').count(),4);
 await shot('ajout');
 await page.locator('#add-journal').press('Enter');
 await shot('choix-journal');
 await page.locator('#add-back').press('Enter');
 await page.keyboard.press('Escape');
 assert.equal(await add.evaluate(el=>document.activeElement===el),true);
 for(const [key,overlay] of [['#add-btn','#modal-overlay'],['#add-wishlist-btn','#journal-release-overlay'],['#add-arrival-btn','#arrival-modal-overlay'],...['completed','playing','backlog'].map(group=>['[data-journal-add='+group+']','#journal-overlay'])]){
  await add.press('Enter');
  if(key.startsWith('['))await page.locator('#add-journal').press('Enter');
  await page.locator(key).press('Enter');
  await page.locator(overlay).waitFor();
  await page.keyboard.press('Escape');
  await page.locator(overlay).waitFor({state:'hidden'});
 }
 await page.evaluate(()=>{
  LEGACY_JOURNAL=[{regalJournal:2,entries:[]}];
  WISHLIST=[['collection','play'],['collection'],['play']].map((wishlistTags,i)=>({
   id:'s'+i,nom:['Les Jardins du ciel — Voyage au-delà des montagnes','Le Phare du nord','Traversée alpine'][i],
   plateforme:'Switch 2',wishlistTags,date:['2030-07-14','2030-07','TBD'][i],lien:i?'':'https://example.test/jeu',
   squareImage:new URL('preview-assets/'+['garden','lighthouse','mountains'][i]+'.svg',location.href).href
  }));
  renderWishlist();
 });
 if(mobile)await page.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
 const images=[];
 for(const view of ['home','journal']){
  if(view==='journal'){
   await page.evaluate(()=>goToPage('journal'));
   if(mobile)await page.locator('[data-journal-view-button=queue]').click();
   await page.locator('#journal-side [data-journal-tab=release]').click();
  }
  const board=page.locator(view==='home'?'#home-boards .board.wishlist':'#journal-catalogue .board.wishlist');
  assert.equal(await board.locator('.wishlist-filters').count(),1);
  assert.equal(await board.locator('.board-row summary,.board-row button:not(.board-row-open)').count(),0);
  assert.equal(await board.locator('[data-wishlist-filter=all]').getAttribute('aria-pressed'),'true');
  await shot(view);
  if(process.env.SHOTS){
   const rect=await board.locator('.wishlist-filters').boundingBox();
   images.push((await page.screenshot({clip:{x:rect.x,y:rect.y,width:rect.width,height:Math.min(555,page.viewportSize().height-rect.y)}})).toString('base64'));
  }
  for(const [filter,n] of [['play',2],['collection',2],['all',3]]){
   await board.locator('[data-wishlist-filter='+filter+']').click();
   assert.equal(await board.locator('.board-row').count(),n);
  }
  const link=board.locator('.board-link');
  await link.evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));
  await link.click();
  assert.equal(await page.locator('#journal-release-overlay').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 if(images.length){
  const pair=await context.newPage();
  await pair.setContent('<style>body{display:flex;gap:20px;background:#121212;color:white;font:16px sans-serif}img{display:block;margin-top:12px}</style>'+images.map((img,i)=>'<div>'+(i?'Journal · Sorties':'Accueil · Wishlist')+'<img src="data:image/png;base64,'+img+'"></div>').join(''));
  await pair.locator('img').first().waitFor();
  await pair.locator('body').evaluate(el=>el.style.cssText='width:max-content;height:max-content');
  await pair.locator('body').screenshot({path:process.env.SHOTS+'/'+width+'-'+colorScheme+'-comparaison.png'});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',width,colorScheme);
 await context.close();
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.JTD_CHROME});
 try{for(const width of [320,390,1440,1920])for(const theme of ['dark','light'])await check(browser,width,theme);}
 finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
