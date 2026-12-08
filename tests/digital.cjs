/* End-to-end purchase and attachment regression, always in an isolated local sandbox. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openGlobalAdd, createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer();
const fixture={games:[
  {id:'box',nom:'Jeu en boîte',plateforme:'Switch 2',format:'Physique',prix:40},
  {id:'old',nom:'Ancien jeu',plateforme:'PlayStation 2',format:'Physique',prix:15},
  {id:'base',nom:'Jeu numérique',plateforme:'Switch 2',format:'Numérique',contentType:'game',accountId:'eu',prix:30,currency:'EUR'},
  {id:'dlc',nom:'Extension numérique',plateforme:'Switch 2',format:'Numérique',contentType:'dlc',parentId:'base',accountId:'eu',prix:10,currency:'EUR'},
  {id:'box-dlc',nom:'Extension boîte',plateforme:'Switch 2',format:'Numérique',contentType:'dlc',parentId:'box',accountId:'jp',prix:2000,currency:'JPY'}
],digitalAccounts:[{id:'eu',name:'Nintendo principal',ecosystem:'Nintendo',region:'Europe',preferred:true},{id:'jp',name:'Nintendo japonais',ecosystem:'Nintendo',region:'Japon',preferred:false}]};
async function openFilters(page){
  const closed = await page.evaluate(()=>matchMedia('(max-width:820px)').matches && !document.getElementById('collection-sidebar').classList.contains('mobile-open'));
  if(closed) await page.locator('#global-filter-toggle').click();
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({headless:true,...(process.env.JTD_CHROME?{executablePath:process.env.JTD_CHROME}:{})});
  try{
    for(const width of [320,390,1440]) for(const theme of ['light','dark']){
      const context=await sandboxContext(browser,{viewport:{width,height:900},colorScheme:theme});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#app-shell').waitFor({state:'visible'});
      await page.evaluate(data=>{applyRestoredData(JTDData.normalizeData(data));applyNavigation({page:'collection'});},fixture);
      assert.equal(await page.locator('#grid .card').count(),2);
      assert.equal(await page.locator('#home-total-games').innerText(),'3');
      await openFilters(page);await page.locator('#collection-media-tabs [data-media="digital"]').click();
      assert.equal(await page.locator('#collection-sidebar [data-media="digital"]').count(),1);
      assert.equal(await page.locator('.collection-filter-context').innerText(),'Numérique');
      assert.equal(await page.locator('#grid .card').count(),2);
      assert.equal(await page.locator('[data-dialog-trigger="game:dlc"]').count(),0);
      assert.equal(await page.locator('.dlc-label').innerText(),'DLC');
      assert.equal(await page.locator('#status-toggles').textContent().then(t=>t.includes('En cours')),false);
      assert.equal(await page.locator('#platform-list').textContent().then(s=>s.includes('PlayStation 2')),false);
      assert.equal(await page.locator('.collection-stat-toggle').getAttribute('aria-expanded'),'false','Statistics start collapsed');
      await page.locator('.collection-stat-toggle').click();
      assert.match(await page.locator('[data-stat="spent"]').innerText(),/2\s?040,00/);
      assert.equal(await page.locator('#grid .card-price, #grid .card-digital-price').count(),0,'Digital prices follow the same default visibility as physical');
      assert.equal(await page.locator('[data-dialog-trigger="game:base"] .card-identity .card-console-account').count(),0);
      assert.equal(await page.locator('#collection-media-tabs svg').count(),3);
      await page.locator('#sort-select').selectOption('price-asc');
      assert.ok(await page.locator('#grid .card-price').count()>0);
      await page.locator('#sort-select').selectOption('name-asc');
      await page.locator('[data-dialog-trigger="game:base"] .card-name').click();
      assert.ok((await page.locator('#f-content-details').innerText()).includes('Extension numérique'));
      assert.ok((await page.locator('#f-content-details').innerText()).includes('40,00'));
      assert.doesNotMatch(await page.locator('#f-context-summary').innerText(),/Compte/);
      assert.doesNotMatch(await page.locator('#f-context-summary').innerText(),/Source/);
      await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
      assert.equal(await page.locator('#f-source').isVisible(),false);
      assert.equal(await page.locator('#f-purchase-mode').isVisible(),true);
      assert.equal(await page.locator('#f-context-editor #f-account').count(),0);
      assert.equal(await page.locator('#f-sell-btn').isVisible(),false);
      await page.locator('#cancel-btn').click();
      await openGlobalAdd(page, '#add-btn');
      await page.locator('#f-nom').fill('Jeu du bundle');await page.selectOption('#f-plateforme','Switch 2');
      await page.locator('#f-prix').fill('39,80');
      await page.locator('#f-date').fill('2026-10-05');
      await page.selectOption('#f-purchase-mode','bundle');
      assert.equal(await page.locator('#f-bundle-name').isVisible(),false);
      await page.locator('#f-bundle-add').click();
      assert.equal(await page.locator('#f-bundle-price').inputValue(),'39,80');
      assert.equal(await page.locator('#f-bundle-date').inputValue(),'2026-10-05');
      await page.locator('#f-bundle-name').fill('Collection numérique');
      await page.selectOption('#f-purchase-mode','individual');
      assert.equal(await page.locator('#f-prix').inputValue(),'39,80');
      await page.selectOption('#f-purchase-mode','bundle');
      assert.equal(await page.locator('#f-bundle-name').inputValue(),'Collection numérique');
      await page.locator('#save-btn').click();
      assert.equal(await page.locator('#modal-overlay').isVisible(),true);
      const newId=await page.evaluate(()=>GAMES.find(g=>g.nom==='Jeu du bundle').id);
      assert.deepEqual(await page.evaluate(id=>{const game=GAMES.find(item=>item.id===id);return [game.prix,game.date];},newId),[39.8,'2026-10-05']);
      assert.match(await page.locator('#f-context-summary .purchase-bundle-name').textContent(),/Collection numérique/);
      await page.locator('#f-game-actions summary').click();
      await page.getByRole('button',{name:'Ajouter ou rattacher un DLC',exact:true}).click();
      await page.locator('#collection-content-create').click();
      await page.locator('#f-nom').fill('Nouvelle extension');
      assert.equal(await page.locator('#f-parent').inputValue(),newId);
      const bundleId=await page.evaluate(id=>GAMES.find(game=>game.id===id).purchaseBundle.id,newId);
      await page.selectOption('#f-purchase-mode','bundle');
      await page.selectOption('#f-bundle-select',bundleId);
      assert.equal(await page.locator('#f-bundle-price').inputValue(),'39,80');
      assert.equal(await page.locator('#f-bundle-price').getAttribute('readonly'),'');
      await page.locator('#save-btn').click();
      assert.equal(await page.evaluate(id=>JTDData.purchaseTotal(JTDData.uniquePurchases(GAMES.filter(game=>game.purchaseBundle?.id===id))),bundleId),39.80);
      assert.equal(await page.evaluate(()=>JTDData.collectionCards(GAMES,'digital').some(g=>g.nom==='Nouvelle extension')),false);
      // A sale removes only the physical copy; its DLC stays digital and cannot be sold.
      await page.evaluate(()=>{const box=GAMES.find(g=>g.id==='box');commitBoardTransfer('games','cemetery',box.id,{...box,saleStatus:'pending'});buildPlatformList();render();});
      assert.equal(await page.evaluate(()=>GAMES.some(g=>g.id==='box-dlc')),true);
      assert.equal(await page.evaluate(()=>commitBoardTransfer('games','cemetery','box-dlc',GAMES.find(g=>g.id==='box-dlc'))),null);
      // Additive cemetery imports must retain purchases absent from their physical-only snapshot.
      await page.evaluate(()=>{const snapshot=JTDGetCemeteryImportState();JTDApplyCemeteryImport(snapshot.games,snapshot.cemetery);});
      assert.equal(await page.evaluate(()=>GAMES.filter(JTDData.isDigital).length),5);
      const backup=await page.evaluate(()=>buildBackupPayload());
      assert.equal(backup.data.digitalAccounts.length,2);assert.equal(backup.data.games.find(g=>g.nom==='Nouvelle extension').parentId,newId);
      await page.evaluate(()=>{GAMES.push({id:'switch-base',nom:'Jeu Switch de base',plateforme:'Switch',format:'Numérique',prix:40});buildPlatformList();render();});
      await page.evaluate(()=>openModal('switch-base'));
      await page.locator('#f-game-actions summary').click();
      await page.getByRole('button',{name:'Ajouter ou rattacher une mise à niveau',exact:true}).click();
      await page.locator('#collection-content-create').click();
      await page.locator('#f-nom').fill('Mise à niveau Switch 2');
      assert.equal(await page.locator('#f-plateforme').inputValue(),'Switch 2');
      assert.equal(await page.locator('#f-parent-preview .content-related-thumb').count(),1);
      await page.locator('#f-prix').fill('10');await page.locator('#save-btn').click();
      const upgradeId=await page.evaluate(()=>GAMES.find(g=>g.nom==='Mise à niveau Switch 2').id);
      assert.equal(await page.evaluate(()=>GAMES.find(g=>g.nom==='Mise à niveau Switch 2').parentId),'switch-base');
      await page.locator('[data-dialog-trigger="game:switch-base"] .card-name').click();
      await page.locator('#f-content-details .content-type-upgrade').click();
      assert.ok((await page.locator('#f-content-details').innerText()).includes('Fait partie de'));
      assert.equal(await page.locator('#f-content-details .content-related-thumb').count(),1);
      await page.locator('#cancel-btn').click();
      // Content filters reveal attached DLC, persist, and stay specific to digital views.
      await openFilters(page);await page.locator('[data-content-type="dlc"]').click();
      assert.equal(await page.locator('[data-dialog-trigger="game:dlc"]').count(),1,'A grouped DLC becomes discoverable by content type');
      assert.equal(await page.locator('#grid .card:not(.dlc-card)').count(),0);
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>state.contentType),'dlc');
      await openFilters(page);await page.locator('[data-content-type="upgrade"]').click();
      assert.equal(await page.evaluate(()=>state.contentType),'dlc,upgrade','Types combine as a union');
      await page.locator('[data-content-type="dlc"]').click();
      assert.equal(await page.evaluate(()=>state.contentType),'upgrade');
      await page.locator('[data-content-type="upgrade"]').click();
      assert.equal(await page.evaluate(()=>state.contentType),null,'No selection restores all content');
      await page.locator('[data-content-type="upgrade"]').click();
      assert.equal(await page.locator('[data-dialog-trigger="game:'+upgradeId+'"]').count(),1);
      await openFilters(page);await page.locator('#collection-media-tabs [data-media="physical"]').click();
      assert.equal(await page.locator('#collection-account-field').isVisible(),false);
      assert.equal(await page.locator('#content-filter-section').isVisible(),false);
      assert.equal(await page.evaluate(()=>state.contentType),null);
      await openFilters(page);await page.locator('#collection-media-tabs [data-media="physical"]').click();
      assert.equal(await page.evaluate(()=>state.media),'physical','Reclick keeps the current format');
      await page.locator('#search-input').fill('test');
      await page.locator('#sort-select').selectOption('date-desc');
      await openFilters(page);await page.locator('#collection-media-tabs [data-media="all"]').click();
      assert.equal(await page.locator('#collection-media-tabs [aria-pressed="true"]').getAttribute('data-media'),'all');
      assert.equal(await page.locator('#search-input').inputValue(),'test');
      assert.equal(await page.locator('#sort-select').inputValue(),'date-desc');
      await page.goBack();await page.waitForFunction(()=>state.media==='physical');
      await page.goForward();await page.waitForFunction(()=>state.media==='all');
      await page.locator('#search-input').fill('');
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>state.media),'all','Unfiltered format survives reload');
      await page.locator('.collection-stat-toggle').click();
      const money=page.locator('[data-stat="spent"] .currency-total');
      assert.equal(await money.count(),1,'All purchases use one euro total');
      assert.doesNotMatch(await page.locator('[data-stat="spent"]').innerText(),/ \+ /);
      assert.equal(await page.locator('[data-stat="spent"]').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
      assert.equal(await page.locator('#collection-account-scope').count(),0);
      // A storage failure cannot mutate purchases in memory.
      const rollback=await page.evaluate(()=>{const before=JSON.stringify(GAMES);const original=window.persistAppData;window.persistAppData=()=>{throw Error('quota test');};const result=commitCollection([]);window.persistAppData=original;return !result && before===JSON.stringify(GAMES);});assert.equal(rollback,true);
      await page.evaluate(()=>applyNavigation({page:'collection',media:'digital'}));
      await openFilters(page);
      assert.equal(await page.locator('#collector-filter-section').isVisible(),false);
      assert.equal(await page.getByRole('img',{name:'Édition japonaise',exact:true}).count(),0);
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.evaluate(id=>GAMES.filter(game=>game.purchaseBundle?.id===id).length,bundleId),2);
      await page.evaluate(()=>applyNavigation({page:'collection',media:'all'}));
      await page.screenshot({path:`/tmp/jtd-digital-${width}-${theme}.png`,fullPage:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.evaluate(()=>{
        GAMES.push(...Array.from({length:45},(_,i)=>({id:'scroll-'+i,nom:'Achat démo '+i,plateforme:'Switch 2',format:'Numérique',accountId:'eu'})));
        applyNavigation({page:'collection',media:'digital',accountId:'eu'});window.scrollTo(0,1200);
      });
      await page.locator('#collection-scroll-context').waitFor({state:'visible'});
      assert.equal(await page.locator('.collection-context-media').innerText(),'Numérique');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.evaluate(()=>window.scrollTo(0,0));
      const count=await page.locator('#grid .card').count();
      for(const view of ['gallery','list','cards']){
        await page.locator('#collection-view-switch [data-view="'+view+'"]').click();
        assert.equal(await page.locator('#grid .card').count(),count,'Switching display retains filtered purchases');
        assert.equal(await page.locator('#grid').getAttribute('data-view'),view);
        if(view==='list'){
          const gridBox=await page.locator('#grid').boundingBox();
          const cardBox=await page.locator('#grid .card').first().boundingBox();
          assert.ok(cardBox.width>=gridBox.width-2,'Detailed rows use the full list width');
          assert.equal(await page.locator('#grid .card-list-details').first().isVisible(),true,'List exposes acquisition details independently of sort');
        }
        const open=page.locator('#grid .card-name').first();
        assert.match(await open.getAttribute('aria-label'),/Ouvrir la fiche/);
        if(view==='gallery') assert.equal(await open.innerText(),'','Gallery shows the artwork without a visible title');
        else assert.ok((await open.boundingBox()).height>=14,'Cards and list keep the visible title');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await page.locator('#grid .card').first().click();
        await page.locator('#modal-overlay').waitFor({state:'visible'});
        await page.keyboard.press('Escape');
      }
      await page.locator('#collection-view-switch [data-view="list"]').click();
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.locator('#grid').getAttribute('data-view'),'list','Display choice survives reload');
      assert.deepEqual(errors,[]);await context.close();console.log(`PASS digital ${width}px ${theme}: purchases, DLC, versions, reload, isolation and rollback`);
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});

