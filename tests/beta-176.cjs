const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({journal:true,gallery:true});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.JTD_CHROME,headless:true,args:['--no-sandbox']});
 try{
  for(const width of [320,390,820,1024,1440]){
   const context=await sandboxContext(browser,{viewport:{width,height:900},locale:'fr-FR',colorScheme:'dark',hasTouch:width<500,isMobile:width<500});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto('http://127.0.0.1:'+server.address().port);
   await page.locator('#app-shell').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.environment),'sandbox');
   for(const status of ['pending','sold']){
    await page.evaluate(status=>{
     CEMETERY.push({id:'beta-sale-'+status,nom:'Vente fictive '+status,plateforme:'Switch 2',format:'Physique',saleStatus:status,salePrice:9.5});
     openSaleModal('beta-sale-'+status);
    },status);
    const overlay=page.locator('#sale-modal-overlay'),footer=overlay.locator('.modal-actions');
    const result=await footer.evaluate(el=>{
     const root=el.getBoundingClientRect();
     return [...el.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>{
      const r=b.getBoundingClientRect();
      return {id:b.id,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,
       inside:r.left>=root.left+10&&r.right<=root.right-10&&r.bottom<=root.bottom-9};
     });
    });
    assert.equal(result.length,status==='pending'?3:2);
    for(const button of result){
     assert.ok(button.inside&&button.width>=80&&button.height>=43,'Readable sale footer: '+width+' '+JSON.stringify(button));
    }
    for(let i=0;i<result.length;i++)for(let j=i+1;j<result.length;j++){
     const a=result[i],b=result[j];
     assert.ok(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1,'No sale action overlap');
    }
    await page.screenshot({path:'/tmp/jtd-beta-176-sale-'+status+'-'+width+'.png'});
    await overlay.locator('#sale-cancel').click();
   }
   await page.evaluate(()=>openPlatformModal());
   const platforms=page.locator('#platform-modal-overlay');
   const done=platforms.locator('#close-platform-modal-btn');
   await done.scrollIntoViewIfNeeded();
   const footer=await platforms.locator('.platform-modal-actions').boundingBox(),button=await done.boundingBox();
   assert.ok(button.x>=footer.x+10&&button.x+button.width<=footer.x+footer.width-10&&button.y+button.height<=footer.y+footer.height-9,'Platform footer has gutters');
   for(const arrow of await platforms.locator('.order-btn').all()){
    const b=await arrow.boundingBox();
    if(b)assert.ok(b.width>=43&&b.height>=43,'Platform order target');
   }
   await done.click();
   assert.deepEqual(await page.evaluate(()=>{
    const labels=['Alpha Aventure','Brave Forêt'].map(nom=>{
     const element=document.createElement('div');element.innerHTML=boardThumb({nom,plateforme:'PlayStation 5'},true);
     return element.querySelector('.board-image-fallback').textContent;
    });return labels;
   }),['AA','BF']);
   await page.evaluate(()=>{goToPage('collection');openModal(GAMES[0].id);});
   await page.locator('#gallery-sheet-actions summary').click();
   await page.locator('#gallery-sheet-actions').getByRole('button',{name:'Modifier la fiche',exact:true}).click();
   if(width>=1024)assert.ok((await page.locator('#modal-overlay > .modal').boundingBox()).width<=610,'Identity editor is compact');
   await page.screenshot({path:'/tmp/jtd-beta-176-identity-'+width+'.png'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS beta #176',width);
  }
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
