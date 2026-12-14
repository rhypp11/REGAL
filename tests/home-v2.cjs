const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({gallery:true});
async function check(browser,width){
  const context=await sandboxContext(browser,{viewport:{width,height:900}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('#app-shell').waitFor({state:'visible'});
  await page.evaluate(()=>{
    const game={nom:'La Traversée des montagnes',plateforme:'Switch 2',
      squareImage:new URL('preview-assets/garden.svg',location.href).href};
    ARRIVALS=['2030-07-14','2030-07-22','2030-08-03'].map((date,i)=>({...game,date,id:'a'+i,prix:49.99,source:'Boutique'}));
    WISHLIST=['2030-07-14','2030-08','TBD','2031'].map((date,i)=>({...game,date,id:'w'+i,
      wishlistTags:i===1?['collection']:i===3?['play']:['play','collection']}));
    goToPage('home');
    renderArrivals();
    renderWishlist();
  });
  const mobile=width<=820;
  async function checkLayout(){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page '+width);
    for(const art of await page.locator('#page-home .board-thumb:visible').all()){
      const box=await art.boundingBox();
      assert.ok(Math.abs(box.width-box.height)<1,'square '+width);
    }
  }
  await checkLayout();
  if(mobile){
    await page.locator('.rgl-preview-wishlist .rgl-preview-row').first().waitFor();
    assert.equal(await page.locator('.rgl-preview-arrivals .rgl-preview-row').count(),2);
    assert.equal(await page.locator('.rgl-preview-wishlist .rgl-preview-row').count(),3);
    assert.match(await page.locator('.rgl-preview-wishlist').innerText(),/À préciser/);
    await page.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
  }else{
    const left=await page.locator('#arrivals-board').boundingBox();
    const right=await page.locator('#home-boards .wishlist').boundingBox();
    assert.ok(Math.abs(left.width-right.width)<2 && left.x<right.x);
  }
  await checkLayout();
  const rows=page.locator('#wishlist-rows .board-row');
  assert.equal(await rows.locator('.calendar-day').count(),1);
  assert.equal(await rows.locator('.wishlist-release-date').count(),2);
  for(const [filter,count] of [['collection',3],['play',2],['all',3]]){
    await page.locator('[data-wishlist-filter='+filter+']').click();
    assert.equal(await rows.count(),count);
  }
  if(mobile) await page.locator('#rgl-home-list-back').click();
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS Accueil V2',width);
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.JTD_CHROME});
  try{
    for(const width of [1440,320,390,821,1024,1920]) await check(browser,width);
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
