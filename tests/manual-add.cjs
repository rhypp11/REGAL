/* Manual entry and explicit transfer actions; fake sandbox data only. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openGlobalAdd, createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.JTD_CHROME?{executablePath:process.env.JTD_CHROME}:{}),args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440])for(const theme of ['light','dark']){
   const context=await sandboxContext(browser,{viewport:{width,height:800},colorScheme:theme});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/#collection');
   await page.locator('#app-shell').waitFor({state:'visible'});
   await openGlobalAdd(page, '#add-btn');
   await page.locator('#modal-overlay').waitFor({state:'visible'});
   assert.equal(await page.locator('#guided-add-overlay').count(),0,'Add opens manual entry directly');
   assert.equal(await page.locator('#f-nom').isVisible(),true);
   assert.equal(await page.locator('#save-btn').innerText(),'Ajouter');
   await page.locator('#save-btn').click();
   assert.equal(await page.locator('#modal-overlay').isVisible(),true,'Empty entry does not save');
   await page.locator('#f-nom').fill('Aventure manuelle fictive');
   await page.locator('#f-identity-editor .icon-select-trigger').click();
   await page.locator('#f-identity-editor .icon-select-option').filter({hasText:/^Switch 2$/}).click();
   assert.equal(await page.locator('#f-prix').isVisible(),true);
   assert.equal(await page.locator('#f-image').isVisible(),true);
   assert.equal(await page.locator('#f-square-image').isVisible(),true);
   await page.locator('#f-prix').fill('45,90');
   await page.locator('#f-date').fill('2026-10-15');
   await page.locator('#f-source').fill('Boutique fictive');
   await page.locator('#f-collector').check();
   await page.locator('#f-japanese').check();
   await page.locator('#f-nom').scrollIntoViewIfNeeded();
   await page.screenshot({path:`/tmp/jtd-manual-entry-${width}-${theme}.png`});
   await page.locator('#save-btn').click();
   const created=await page.evaluate(()=>GAMES.find(g=>g.nom==='Aventure manuelle fictive'));
   assert.equal(created.prix,45.9);assert.equal(created.source,'Boutique fictive');
   assert.equal(created.date,'2026-10-15');
   assert.equal(created.collector,true);assert.equal(created.japanese,true);
   assert.equal(await page.locator('#f-game-actions summary').isVisible(),true,'Saving opens the new game sheet');
   assert.equal(await page.locator('#f-content-details').isVisible(),false,'An empty game has no DLC section');
   await page.locator('#f-game-actions summary').click();
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#f-game-actions').getAttribute('open'),null);
   assert.equal(await page.locator('#modal-overlay').isVisible(),true);
   await page.locator('#cancel-btn').click();
   await page.evaluate(id=>{GAMES.find(game=>game.id===id).date='2023-06';openModal(id);},created.id);
   assert.equal(await page.locator('#f-partial-date').inputValue(),'2023-06');
   await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
   await page.locator('#f-source').fill('Boutique fictive');
   await page.locator('#f-prix').fill('0');
   await page.locator('#f-nom').fill('Aventure fictive renommée');
   await page.locator('#save-btn').click();
   assert.equal(await page.evaluate(id=>GAMES.find(game=>game.id===id).date,created.id),'2023-06');
   await page.evaluate(id=>openModal(id),created.id);
   await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
   assert.equal(await page.locator('#save-btn').innerText(),'Enregistrer');
   await page.keyboard.press('Escape');
   const before=await page.evaluate(()=>JSON.stringify({games:GAMES,arrivals:ARRIVALS,wishlist:WISHLIST}));
   await page.evaluate(()=>openWishlistModal(WISHLIST[0].id));
   assert.equal(await page.locator('#w-order-btn').innerText(),'Commander');
   await page.locator('#w-order-btn').click();
   assert.equal(await page.locator('#arrival-modal-title').innerText(),'Confirmer la commande');
   await page.keyboard.press('Escape');
   await page.evaluate(()=>openArrivalModal(ARRIVALS[0].id));
   assert.equal(await page.locator('#a-received-btn').innerText(),'Réceptionner');
   await page.locator('#a-received-btn').click();
   assert.equal(await page.locator('#modal-title').innerText(),'Confirmer la réception');
   await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>JSON.stringify({games:GAMES,arrivals:ARRIVALS,wishlist:WISHLIST})),before,'Opening and cancelling transfers keeps all lists');
   for(const route of ['home','collection']){
    await page.locator(`.topnav-nav [data-page="${route}"]`).click();
    assert.equal(await page.locator('.topnav-nav [aria-current="page"]').getAttribute('data-page'),route);
   }
   assert.equal(await page.locator('.topnav-nav [data-page="cemetery"]').count(),0);
   await page.locator('#profile-menu-btn').click();
   await page.locator('#profile-sales-btn').click();
   assert.ok(await page.locator('#page-cemetery').isVisible());
   await page.evaluate(()=>openPlatformModal());
   const platformRow=page.locator('.platform-row[data-current-name="Switch 2"]');
   await platformRow.locator('.platform-edit-btn').click();
   const originalColor=await platformRow.locator('[data-role="color"]').inputValue();
   await platformRow.locator('[data-role="color"]').evaluate(el=>{el.value='#43897c';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await platformRow.locator('.platform-save-btn').scrollIntoViewIfNeeded();
   const platformSave=await platformRow.locator('.platform-save-btn').boundingBox();
   assert.ok(platformSave.y>=0&&platformSave.y+platformSave.height<=801,'Platform save is visible in the viewport');
   assert.equal(await page.locator('#platform-modal-overlay .platform-modal-actions').evaluate(el=>getComputedStyle(el).position),'static','Close actions do not cover the platform editor');
   assert.equal(await page.locator('#platform-modal-overlay .platform-modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'Platform editor fits the dialog');
   await page.screenshot({path:`/tmp/jtd-platform-editor-${width}-${theme}.png`});
   await platformRow.locator('.platform-cancel-btn').click();
   await platformRow.locator('.platform-edit-btn').click();
   assert.equal(await platformRow.locator('[data-role="color"]').inputValue(),originalColor,'Cancel discards the live preview');
   await page.locator('#close-platform-modal-btn').click();
   await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
   assert.equal(await page.evaluate(id=>GAMES.some(g=>g.id===id),created.id),true,'Manual add survives reload');
   await checkJournalSources(page);
   if([390,1440].includes(width) && theme==='dark') await checkNintendoArtwork(page);
   assert.deepEqual(errors,[]);await context.close();console.log('PASS manual entry and module actions',width,theme);
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

async function checkJournalSources(page){
 await page.evaluate(()=>{
  GAMES.push(...['Physique','Numérique','Extension'].map((format,index)=>({id:'source-'+index,nom:'Source fictive',plateforme:'Switch 2',format:index?'Numérique':'Physique',contentType:index===2?'dlc':'game'})));
  WISHLIST.push({id:'wish-source',nom:'Sortie fictive',plateforme:'Switch 2',date:'2028-04-12',image:'',imageFit:'cover'});
 });
 await page.locator('.nav-tab[data-page="journal"]').click();
 for(const group of ['playing','backlog','completed']){
  await openGlobalAdd(page, `[data-journal-add="${group}"]`);
  await page.locator('[name="origin"][value="collection"]').check();
  await page.locator('[name="lookup"]').fill('Source fictive');
  const results=page.locator('#journal-source-results');
  assert.match(await results.innerText(),/Physique/);
  assert.match(await results.innerText(),/Numérique/);
  assert.match(await results.innerText(),/Extension/);
  assert.equal(await results.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  if(group==='backlog') await page.screenshot({path:`/tmp/jtd-journal-sources-${page.viewportSize().width}-${await page.evaluate(()=>document.documentElement.dataset.theme||'theme')}.png`});
  await results.locator('[data-journal-source="source-1"]').click();
  if(group==='completed'){
   assert.equal(await page.locator('#journal-platform').inputValue(),'');
   assert.equal(await page.locator('#journal-form [name=format]').inputValue(),'');
  }else assert.match(await page.locator('#journal-game-summary').innerText(),/Numérique/);
  await page.locator('#journal-close').click();
  await page.locator('#confirm-modal-cancel-btn').click();
  assert.equal(await page.locator('#journal-form [name="name"]').inputValue(),'Source fictive');
  await page.keyboard.press('Escape');
  await page.locator('#confirm-modal-confirm-btn').click();
 }
 await openGlobalAdd(page, '[data-journal-add="completed"]');
 await page.locator('#journal-form [name="name"]').fill('Complétion à l’année');
 await page.locator('#journal-platform').selectOption('Switch 2');
 await page.locator('#journal-form [name="estimated"]').selectOption('year');
 assert.equal(await page.locator('#journal-form [name="date"]').isVisible(),false);
 await page.locator('#journal-form [name="completionYear"]').fill('2012');
 await page.locator('#journal-save').click();
 assert.equal(await page.locator('#journal-year').inputValue(),'2012');
 await page.locator('.journal-row').filter({hasText:'Complétion à l’année'}).click();
 assert.match(await page.locator('#journal-dialog-body').innerText(),/≈ 2012/);
 {await page.locator('#journal-detail-actions summary').click();await page.locator('#journal-detail-edit').click();}
 assert.equal(await page.locator('#journal-form [name="completionYear"]').inputValue(),'2012');
 await page.locator('#journal-save').click();
 await page.locator('#journal-close').click();
 await page.evaluate(()=>window.openJournalCatalogueEntry('release',{},'physical'));
 assert.match(await page.locator('#journal-form .journal-source-choice').innerText(),/Depuis la wishlist/);
 assert.equal(await page.locator('select[name="format"]').count(),0);
 await page.locator('[name="origin"][value="collection"]').check();
 await page.locator('[name="lookup"]').fill('Sortie fictive');
 await page.locator('[data-journal-source="wish-source"]').click();
 assert.equal(await page.locator('#journal-release-date').inputValue(),'2028-04-12');
 assert.doesNotMatch(await page.locator('#journal-game-summary').innerText(),/Physique|Numérique/);
 await page.locator('#journal-save').click();
 const original=await page.evaluate(()=>({wishlist:JSON.stringify(WISHLIST),release:getJournalReleases().find(item=>item.nom==='Sortie fictive')}));
 assert.equal(original.release.date,'2028-04-12');
 assert.equal(await page.evaluate(()=>JSON.stringify(WISHLIST)),original.wishlist,'Recovery leaves the source wishlist intact');
 await page.evaluate(()=>openWishlistModal(null));
 await page.locator('#w-origin-picker summary').click();await page.locator('[name="w-origin"][value="release"]').check();
 await page.locator('#w-release-search').fill('Sortie fictive');
 await page.locator('[data-w-release]').click();
 assert.equal(await page.locator('#w-nom').inputValue(),'Sortie fictive');
 assert.equal(await page.locator('#w-date').inputValue(),'2028-04-12');
 await page.screenshot({path:`/tmp/jtd-wishlist-source-${page.viewportSize().width}.png`});
 await page.locator('#w-save-btn').click();
 assert.equal(await page.evaluate(()=>WISHLIST.filter(item=>item.nom==='Sortie fictive').length),2);
 assert.equal(await page.evaluate(()=>getJournalReleases().filter(item=>item.nom==='Sortie fictive').length),1);
 await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>getJournalReleases().find(item=>item.nom==='Sortie fictive').date),'2028-04-12');
}


async function checkNintendoArtwork(page){
  const switch2Titles=[
    ['Star Fox','0400E88025B1A000'],
    ['Splatoon Raiders','0400380020056000']
  ];
  for(const [title,titleId] of switch2Titles){
    await page.evaluate(()=>{goToPage('collection');openModal(null);});
    await page.selectOption('#f-plateforme','Switch 2');
    await page.locator('#f-nom').fill(title);
    await page.locator('#f-eshop-results button').filter({hasText:title}).first().click();
    assert.equal(await page.locator('#f-nom').inputValue(),title);
    assert.equal(await page.locator('#f-plateforme').inputValue(),'Switch 2');
    assert.equal(await page.locator('#f-nintendo-id').inputValue(),titleId);
    assert.match(await page.locator('#f-image').inputValue(),/\/16x9_/);
    assert.match(await page.locator('#f-square-image').inputValue(),/\/1x1_/);
    await page.locator('#save-btn').click();
    await page.locator('#cancel-btn').click();
  }

  await page.evaluate(()=>{goToPage('collection');openModal(null);});
  await page.selectOption('#f-plateforme','Switch 2');
  await page.locator('#f-nom').fill('Donkey Kong Ban');
  const suggestion=page.locator('#f-eshop-results button').filter({hasText:'Donkey Kong Bananza'}).first();
  await suggestion.waitFor({state:'visible'});
  const titleBox=await page.locator('#f-nom').boundingBox();
  const listBox=await page.locator('#f-eshop-results').boundingBox();
  const platformBox=await page.locator('#f-identity-editor .icon-select-trigger').boundingBox();
  assert.ok(listBox.y>=titleBox.y+titleBox.height && Math.abs(listBox.x-titleBox.x)<2,'Suggestions appear below the title');
  assert.ok(platformBox.y<listBox.y+listBox.height-1,'Suggestions float without pushing the platform down');
  assert.equal(await page.getByRole('button',{name:'Chercher des visuels eShop'}).count(),0);
  if(page.viewportSize().width<=820){
    await page.locator('#f-nom').press('Escape');
    assert.equal(await suggestion.count(),0);
    assert.ok(await page.locator('#modal-overlay').isVisible());
    await page.locator('#f-nom').fill('Donkey Kong Bana');
    await suggestion.waitFor();
    await suggestion.evaluate(button=>{
      button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));
      document.querySelector('#f-nom').dispatchEvent(new FocusEvent('focusout',{
        bubbles:true,relatedTarget:document.querySelector('#save-btn')
      }));
      button.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'}));
      button.click();
    });
  }else await suggestion.click();
  assert.equal(await page.locator('#f-nom').inputValue(),'Donkey Kong Bananza');
  const banner=await page.locator('#f-image').inputValue();
  const square=await page.locator('#f-square-image').inputValue();
  assert.match(banner,/^https:\/\/www\.nintendo\.com/);
  assert.notEqual(square,banner);
  await page.locator('#save-btn').click();
  const id=await page.evaluate(()=>GAMES.find(game=>game.nom==='Donkey Kong Bananza').id);
  assert.deepEqual(await page.evaluate(id=>{
    const game=GAMES.find(game=>game.id===id);
    return [game.image,game.squareImage,game.nintendoTitleId];
  },id),[banner,square,'040074A01BF12000']);
  await page.locator('#cancel-btn').click();
  await page.locator('#profile-menu-btn').click();
  assert.equal(await page.locator('#switch-artwork-open,#switch-artwork-overlay').count(),0);
  await page.locator('#profile-menu-btn').click();
  await page.evaluate(id=>openModal(id),id);
  await page.locator('#f-game-actions summary').click();await page.locator('#f-edit-game').click();
  assert.equal(await page.locator('#f-square-image').isVisible(),true,'The square is available when editing an existing game');
  assert.equal(await page.locator('#f-square-image').inputValue(),square);
  await page.selectOption('#f-plateforme','PlayStation 5');
  await page.locator('#f-nom').fill('Donkey Kong Ban');
  await page.locator('#f-eshop-results').getByText('Aucun visuel trouvé',{exact:false}).waitFor();
  assert.equal(await page.locator('#f-eshop-results button').count(),0,'Switch 2 artwork is never suggested for another console');
  await page.evaluate(()=>{const field=document.querySelector('#f-plateforme');field.add(new Option('NSW','NSW'));});
  await page.selectOption('#f-plateforme','NSW');
  await page.locator('#f-eshop-results').getByText('Aucun titre Switch trouvé', {exact:false}).waitFor();
  await page.evaluate(()=>{const field=document.querySelector('#f-plateforme');field.add(new Option('NSW2','NSW2'));});
  await page.selectOption('#f-plateforme','NSW2');
  await page.locator('#f-eshop-results button').filter({hasText:'Donkey Kong Bananza'}).first().click();
  assert.equal(await page.locator('#f-plateforme').inputValue(),'NSW2','The selected account platform is preserved');
  await page.locator('#cancel-btn').click();
  await page.locator('#confirm-modal-confirm-btn').click();
  await page.evaluate(()=>{goToPage('collection');openModal(null);});
  await page.selectOption('#f-plateforme','PlayStation 5');
  await page.locator('#f-nom').fill('Hollow Knight');
  const match=page.locator('#f-eshop-results button').filter({hasText:'Hollow Knight'}).first();
  await match.waitFor({state:'visible'});
  assert.match(await match.innerText(),/Nintendo · .*Illustration/);
  assert.equal(await page.locator('#f-square-image').inputValue(),'','No artwork is applied before selection');
  await match.click();
  assert.equal(await page.locator('#f-plateforme').inputValue(),'PlayStation 5');
  assert.equal(await page.locator('#f-nom').inputValue(),'Hollow Knight');
  assert.equal(await page.locator('#f-nintendo-id').inputValue(),'');
  const crossSquare=await page.locator('#f-square-image').inputValue();
  assert.ok(crossSquare.startsWith('https://'));
  await page.locator('#save-btn').click();
  assert.deepEqual(await page.evaluate(()=>{const game=GAMES.find(g=>g.nom==='Hollow Knight'&&g.plateforme==='PlayStation 5');return [game.squareImage,game.nintendoTitleId||''];}),[crossSquare,'']);
  await page.locator('#cancel-btn').click();

}
