const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.JTD_CHROME?{executablePath:process.env.JTD_CHROME}:{}),args:['--no-sandbox']});
 try {
  for(const width of [320,390,820,1440])for(const theme of ['light','dark']){
   const context=await sandboxContext(browser,{viewport:{width,height:800},colorScheme:theme});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#app-shell').waitFor({state:'visible'});
   for(const scene of ['collection','new','wishlist','arrival','sale','sold']){
    await page.evaluate(scene=>{
     closeModal();closeWishlistModal();closeArrivalModal();document.getElementById('sale-modal-overlay').classList.add('hidden');
     if(scene==='collection'||scene==='new')openModal(scene==='new'?null:GAMES[0].id);
     if(scene==='wishlist')openWishlistModal(WISHLIST[0].id);
     if(scene==='arrival')openArrivalModal(ARRIVALS[0].id);
     if(scene==='sale'||scene==='sold'){CEMETERY.push({...GAMES[0],id:'modal-'+scene,saleStatus:scene==='sold'?'sold':'pending',salePrice:scene==='sold'?9.5:undefined});openSaleModal('modal-'+scene);}
    },scene);
    if(scene!=='new'){
     const summary=page.locator('.modal-overlay:not(.hidden) .game-identity-summary').first();
     assert.equal(await summary.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px','Game identity is an open heading: '+scene);
     if(!['sale','sold'].includes(scene))assert.equal(await summary.evaluate(el=>getComputedStyle(el.parentElement).backgroundColor),'rgba(0, 0, 0, 0)','Identity has no enclosing panel: '+scene);
     if([390,1440].includes(width))await page.screenshot({path:`/tmp/jtd-sheet-${scene}-${width}-${theme}.png`,fullPage:true});
    }
    if(scene==='collection'){
     assert.equal(await page.locator('#modal-title').textContent(),await page.evaluate(()=>GAMES[0].nom));
     assert.equal(await page.locator('#cancel-btn').innerText(),'Fermer');
     assert.equal(await page.locator('#save-btn').isVisible(),false,'Consultation does not offer to save');
     assert.equal(await page.locator('#delete-btn').isVisible(),false,'Consultation keeps deletion out of the way');
     const before=await page.evaluate(()=>JSON.stringify(GAMES));
     if([320,390,1440].includes(width))await page.screenshot({path:`/tmp/jtd-sheet-view-${width}-${theme}.png`,fullPage:true});
     await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
     assert.equal(await page.locator('#save-btn').isVisible(),true,'Purchase pencil enters editing');
     assert.equal(await page.locator('#cancel-btn').innerText(),'Annuler');
     await page.locator('#f-source').fill('Modification à annuler');
     await page.locator('#cancel-btn').click();
     await page.locator('#confirm-modal-confirm-btn').click();
     assert.equal(await page.evaluate(()=>JSON.stringify(GAMES)),before,'Cancel keeps the game unchanged');
     await page.evaluate(()=>openModal(GAMES[0].id));
     assert.equal(await page.locator('#save-btn').isVisible(),false,'Reopening returns to consultation');
     await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
     assert.equal(await page.locator('#save-btn').isVisible(),true,'Game pencil enters editing');
    }
    if(scene==='wishlist' || scene==='arrival'){
     const prefix=scene==='wishlist' ? 'w' : 'a';
     const actions=page.locator('#'+prefix+'-sheet-actions');
     const viewFooter=page.locator('.modal-overlay:not(.hidden) .modal-edit-actions');
     assert.equal(await page.locator('#'+prefix+'-back-btn').isVisible(),true);
     assert.deepEqual(await viewFooter.locator('button:visible').evaluateAll(buttons=>buttons.map(button=>button.dataset.modalAction)),['context']);
     await actions.locator('summary').click();
     await actions.getByRole('button',{name:'Modifier la fiche',exact:true}).click();
    }
    const lastSection=page.locator('.modal-overlay:not(.hidden) :is(.modal,.collection-sheet-body,.sale-sheet-body,.board-sheet-body) > .form-section').last();
    assert.equal(await lastSection.evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px','Only one separator before the actions: '+scene);
    const footer=page.locator('.modal-overlay:not(.hidden) .modal-edit-actions');
    await footer.locator('[data-modal-action="save"]').scrollIntoViewIfNeeded();
    const result=await footer.evaluate(el=>{
     const buttons=[...el.querySelectorAll('button')].filter(b=>b.getClientRects().length);
     return buttons.map(b=>{const r=b.getBoundingClientRect();return {role:b.dataset.modalAction,x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height,width:r.width};});
    });
    const cancel=result.find(b=>b.role==='cancel'),save=result.find(b=>b.role==='save');
    if(!['sale','sold'].includes(scene)||width>390)assert.ok(Math.abs(cancel.y-save.y)<1,'Cancel and Save share the last row: '+scene);
    assert.ok(cancel.right<=save.x+1,'Cancel precedes Save');
    const remove=result.find(b=>b.role==='delete');
    if(remove){
      assert.ok(Math.abs(remove.y-cancel.y)<1,'Delete shares the primary row');
      assert.ok(remove.right<=cancel.x+1,'Delete precedes Cancel');
    }
    for(const b of result){assert.ok(b.x>=0&&b.right<=width+1,'No horizontal overflow');assert.ok(b.height>=40,'Touch target');if(width<=820&&!['delete','cancel','save'].includes(b.role))assert.ok(b.bottom<=cancel.y+1,'Context actions precede primary pair');}
    assert.ok(save.bottom<=801&&save.y>=0,'Save remains reachable');
    if(['sale','sold'].includes(scene)){
      const positions=await footer.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return [...el.querySelectorAll('button')].filter(button=>button.getClientRects().length).map(button=>{
          const rect=button.getBoundingClientRect();
          return {label:button.textContent.trim(),left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,inside:rect.left>=box.left-1&&rect.right<=box.right+1};
        });
      });
      assert.ok(positions.every(button=>button.inside&&button.width>=80),'Sale actions stay readable and inside footer');
      for(let i=0;i<positions.length;i++)for(let k=i+1;k<positions.length;k++){
        const a=positions[i],b=positions[k];
        assert.ok(a.right<=b.left+1 || b.right<=a.left+1 || a.bottom<=b.top+1 || b.bottom<=a.top+1,'Sale actions do not overlap');
      }
    }
    const footerBox=await footer.boundingBox();
    assert.ok(footerBox.height<=(width>820?130:200),'Footer stays compact');
    if(width>820&&!['sale','sold'].includes(scene))for(const b of result)assert.ok(Math.abs((b.y+b.height/2)-(save.y+save.height/2))<1,'Desktop actions share one line');
    if([390,1440].includes(width)&&theme==='light')await page.screenshot({path:'/tmp/jtd-modal-'+scene+'-'+width+'.png',fullPage:true});
   }
   assert.deepEqual(errors,[]);await context.close();console.log('PASS modal actions',width,theme);
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});


