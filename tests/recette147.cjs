const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({gallery:true});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.JTD_CHROME});
 try{
 for(const [width,height] of [[1440,650],[1920,850],[390,844],[320,760]]){
  const c=await sandboxContext(browser,{viewport:{width,height}});
  const p=await c.newPage(),errors=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port);
  await p.locator('#app-shell').waitFor();
  const shot=name=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+width+'-'+name+'.png'}):null;
  for(const counts of [[0,0],[2,2],[44,2],[2,44]]){
   await p.evaluate(([a,w])=>{
    const games=(n,key)=>Array.from({length:n},(_,i)=>({id:key+i,nom:['Les Jardins du ciel','Le Phare du nord','Traversée alpine'][i%3]+' '+(i+1),plateforme:'Switch 2',date:'2030-07-'+String(1+Math.floor(i/2)).padStart(2,'0'),squareImage:new URL('preview-assets/'+['garden','lighthouse','mountains'][i%3]+'.svg',location.href).href}));
    ARRIVALS=games(a,'a').map(x=>({...x,prix:49}));
    WISHLIST=games(w,'w').map((x,i)=>({...x,wishlistTags:i%2?['collection']:['collection','play']}));
    renderArrivals();renderWishlist();goToPage('home');
   },counts);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   if(width>1130){
    assert.equal(await p.locator('#arrivals-rows').evaluate(el=>getComputedStyle(el).overflowY),'visible');
    assert.equal(await p.locator('#wishlist-rows').evaluate(el=>getComputedStyle(el).overflowY),'visible');
   }
  }
  await shot('accueil');
  if(width<821)await p.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
  await p.locator('#wishlist-rows .board-row-open').first().click({force:true});
  const sheet=p.locator('#journal-release-overlay');
  async function checkSheet(origin){
   await sheet.waitFor();
   await shot(origin+'-fiche');
   const edit=async()=>{
    await sheet.locator('.journal-release-menu-toggle').click();
    await sheet.getByRole('button',{name:'Modifier',exact:true}).click();
   };
   await edit();
   await shot(origin+'-edition');
   await sheet.getByText('Annuler',{exact:true}).click();
   await edit();
   await sheet.locator('[name=name]').fill('Les Jardins du ciel '+origin);
   await sheet.getByText('Enregistrer',{exact:true}).click();
   await sheet.getByText('Les Jardins du ciel '+origin,{exact:true}).waitFor();
   await sheet.getByRole('button',{name:'Retour'}).click();
  }
  await checkSheet('wishlist');
  await p.evaluate(()=>goToPage('journal'));
  assert.equal(await p.locator('#journal-catalogue,[data-journal-tab=release]').count(),0);
  await p.evaluate(()=>applyNavigation({...navigationSnapshot(),page:'home',boardView:null}));
  if(width<821)await p.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
  await p.locator('#wishlist-rows [data-id=w0] .board-row-open').click();
  await checkSheet('catalogue');
  for(const checked of [false,true]){
   await p.locator('#wishlist-rows [data-id=w0] .board-row-open').click();
   await sheet.locator('.journal-release-menu-toggle').click();
   await sheet.getByText('Modifier',{exact:true}).click();
   await sheet.locator('[value=collection]').setChecked(checked);
   await sheet.getByText('Enregistrer').click();
   await sheet.getByRole('button',{name:'Retour'}).click();
   for(const selector of ['#wishlist-rows']){
    assert.equal(await p.locator(selector+' [data-id=w0] [data-wishlist-tag=collection]').count(),Number(checked));
   }
  }
  await p.evaluate(()=>{goToPage('home');openJournalRelease('w0')});
  await sheet.getByText('Commander',{exact:true}).click();
  await p.locator('#a-save-btn').click();
  assert.deepEqual(await p.evaluate(()=>WISHLIST.find(x=>x.id==='w0').wishlistTags),['play']);
  await p.evaluate(()=>moveArrivalToWishlist(ARRIVALS.find(x=>x.originWishlistId==='w0').id));
  await p.locator('#w-save-btn').click();
  assert.deepEqual(await p.evaluate(()=>WISHLIST.filter(x=>x.id==='w0').map(x=>x.wishlistTags)),[['collection','play']]);
  assert.deepEqual(errors,[]);
  await c.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
