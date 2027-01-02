const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {openGlobalAdd, createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer();
const redesigned=createSandboxServer({journal:true,gallery:true});
(async()=>{
 await Promise.all([server,redesigned].map(instance=>new Promise(r=>instance.listen(0,'127.0.0.1',r))));
 const browser=await chromium.launch({headless:true,executablePath:process.env.JTD_CHROME,args:['--no-sandbox']});
 try{for(const width of [821,1440]){
  const context=await sandboxContext(browser,{viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#app-shell').waitFor({state:'visible'});
  await page.evaluate(()=>{
   LEGACY_JOURNAL=[{regalJournal:2,entries:[
    {id:'drag-playing',group:'playing',name:'Jeu en cours fictif',platform:'PC',format:'digital',precision:'Version test',image:new URL('preview-assets/garden.svg',location.href).href},
    {id:'drag-backlog',group:'backlog',name:'Jeu à faire fictif',platform:'Switch 2',format:'physical',precision:'Édition test'},
    {id:'drag-release',group:'release',name:'Sortie fictive',platform:'PC',date:'2030-01-12'},
    {id:'drag-completed',group:'completed',name:'Complétion fictive',platform:'PC',date:new Date().getFullYear()+'-01-10',completion:'finished'}
   ]}];goToPage('journal');
  });
  const entries=()=>page.evaluate(()=>LEGACY_JOURNAL.find(x=>x.regalJournal===2).entries);
  const before=await entries();
  const row=id=>page.locator('[data-journal-entry="'+id+'"]');
  const zone=group=>page.locator('[data-journal-drop="'+group+'"]');
  const backlogMenu=page.locator('.journal-queue-row').filter({has:row('drag-backlog')}).locator('summary[aria-label="Actions pour Jeu à faire fictif"]');
  await backlogMenu.click();
  await page.getByRole('button',{name:'Modifier la fiche',exact:true}).click();
  assert.ok(await page.locator('#journal-form').isVisible());
  await page.locator('#journal-close').click();
  await row('drag-backlog').click();
  assert.equal(await page.locator('.journal-detail-identity .sheet-identity-card strong').innerText(),'Jeu à faire fictif');
  await page.locator('#journal-detail-actions summary').click();
  assert.ok(await page.locator('#journal-detail-actions').getByRole('button',{name:'Ajouter une complétion',exact:true}).isVisible());
  await page.locator('#journal-close').click();
  await row('drag-backlog').dragTo(zone('playing'));
  await page.waitForFunction(()=>LEGACY_JOURNAL[0].entries.find(x=>x.id==='drag-backlog').group==='playing');
  assert.deepEqual(await entries(),before.map(x=>x.id==='drag-backlog'?{...x,group:'playing'}:x),'Move preserves every other field');
  await row('drag-backlog').dragTo(zone('backlog'));
  await page.waitForFunction(()=>LEGACY_JOURNAL[0].entries.find(x=>x.id==='drag-backlog').group==='backlog');assert.deepEqual(await entries(),before);
  await row('drag-backlog').dragTo(zone('completed'));assert.deepEqual(await entries(),before,'Backlog cannot be dropped directly into completions');
  await zone('playing').dispatchEvent('drop',{dataTransfer:await page.evaluateHandle(()=>{const d=new DataTransfer();d.setData('application/x-regal-journal-entry','drag-release');return d;})});
  assert.deepEqual(await entries(),before,'Foreign or release payload is rejected');
  const transfer=await page.evaluateHandle(()=>new DataTransfer());await row('drag-playing').dispatchEvent('dragstart',{dataTransfer:transfer});
  const generation=await page.evaluate(()=>{const value=window.JTDAccountGeneration;window.JTDAccountGeneration=value+1;return value;});
  await zone('backlog').dispatchEvent('drop',{dataTransfer:transfer});await page.evaluate(value=>window.JTDAccountGeneration=value,generation);assert.deepEqual(await entries(),before,'An account change rejects the in-flight move');
  await row('drag-playing').dragTo(zone('completed'));await page.locator('#journal-overlay').waitFor({state:'visible'});
  assert.deepEqual(await entries(),before,'Dropping prepares completion without writing');
  await page.keyboard.press('Escape');await page.locator('#journal-overlay').waitFor({state:'hidden'});assert.deepEqual(await entries(),before,'Cancel leaves the playing entry intact');
  await row('drag-playing').dragTo(zone('completed'));await page.locator('#journal-overlay').waitFor({state:'visible'});
  await page.locator('#journal-form [name="date"]').fill('2026-11-13');await page.locator('#journal-save').click();await page.locator('#journal-overlay').waitFor({state:'hidden'});
  const after=await entries(),moved=after.find(x=>x.id==='drag-playing');assert.equal(moved.group,'completed');assert.equal(moved.date,'2026-11-13');assert.equal(moved.name,before[0].name);assert.equal(moved.precision,before[0].precision);assert.equal(moved.image,before[0].image);assert.equal(after.filter(x=>x.id==='drag-playing').length,1);
  await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});assert.deepEqual(await entries(),after,'Moves and completions survive reload');
  assert.deepEqual(errors,[]);console.log('PASS Journal drag/drop',width,': roundtrip, payload isolation, account change, completion cancel/save, reload');await context.close();

 }
 for(const width of [320,390,1440]) for(const colorScheme of ['light','dark']){
  const context=await sandboxContext(browser,{viewport:{width,height:700},colorScheme,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:'+redesigned.address().port);
  const tab=width<=820 ? page.locator('#rgl-mobile-nav').getByRole('button',{name:'Journal'}) :
    page.locator('.topnav-nav [data-page="journal"]');
  await tab.click();
  assert.equal(await tab.getAttribute('aria-current'),'page');
  const toolbar=page.locator('#journal-toolbar');
  const drawer=page.locator('#journal-side');
  const mobileViews=page.locator('.journal-mobile-views');
  if(width<=820) await mobileViews.getByRole('button',{name:'Historique'}).click();
  const completion=page.locator('#journal-completed .journal-completion-row').first();
  await completion.waitFor();
  await openGlobalAdd(page, '[data-journal-add="completed"]');
  const editor=page.locator('#journal-form');
  await editor.getByRole('group',{name:'Origine du jeu'}).locator('label').filter({hasText:'Nouveau jeu'}).click();
  const date=await editor.locator('[name="date"]').boundingBox();
  const visuals=await editor.locator('.journal-artwork-panel').boundingBox();
  assert.ok(width>=1024?date.x>=visuals.x+visuals.width:date.y>visuals.y,'Completion fields sit beside identity on PC and below it on mobile');
  await page.locator('#journal-close').click();
  const geometry=await completion.evaluate(row=>{
   const box=selector=>row.querySelector(selector).getBoundingClientRect();
   return {titleX:box('.journal-title').x,platformX:box('.journal-row-platform').x,dateX:box('.journal-experience-date').x,
    titleBottom:box('.journal-title > strong').bottom,platformY:box('.journal-row-platform').y,artWidth:box('.board-thumb').width,artHeight:box('.board-thumb').height};
  });
  assert.equal(geometry.artWidth,geometry.artHeight);
  assert.equal(geometry.platformX,geometry.titleX);
  assert.ok(geometry.dateX<geometry.platformX,'Date is a discreet column before the cover');
  assert.equal(await completion.locator('.journal-experience-icons').isVisible(),false,'Secondary metadata belongs to the detail sheet');
  assert.ok(geometry.platformY>=geometry.titleBottom);
  if(width<=820){
   const row=await completion.boundingBox();
   const status=await completion.locator('.journal-row-status').boundingBox();
   assert.ok(Math.abs((row.y+row.height/2)-(status.y+status.height/2))<2,'Completion badges are vertically centered');
   assert.equal(await toolbar.locator('#journal-year').isVisible(),true);
   await mobileViews.getByRole('button',{name:'Résumé'}).click();
   assert.equal(await page.locator('#journal-sidebar').isVisible(),true);
   await mobileViews.getByRole('button',{name:'En cours'}).click();
   assert.equal(await drawer.isVisible(),true);
  }else{
   const stats=await page.locator('#journal-sidebar').boundingBox();
   const controls=await toolbar.boundingBox();
   assert.ok(stats.x+stats.width<controls.x && stats.y<=controls.y,'Statistics sit to the left of completions');
  }
  await drawer.locator('[data-journal-entry="journal-demo-3"]').click();
  const sheet=page.locator('#journal-overlay');
  assert.match(await sheet.getAttribute('class'),/board-sheet-viewing/);
  assert.equal(await sheet.locator('.game-sheet-title > svg').isVisible(),true);
  assert.equal(await sheet.locator('#journal-complete').isVisible(),true);
  if(width<=820){
   const badge=await page.locator('#sandbox-environment-badge').boundingBox();
   const header=await sheet.locator('.sheet-dialog-heading').boundingBox();
   assert.ok(badge.y+badge.height<=header.y,'The sandbox label leaves the Journal controls clear');
  }
  await sheet.locator('#journal-back').click();
  assert.equal(await sheet.isVisible(),false);
  await drawer.locator('[data-journal-entry="journal-demo-3"]').click();
  await sheet.locator('#journal-detail-actions summary').click();
  await sheet.locator('#journal-detail-edit').click();
  const body=sheet.locator('#journal-dialog-body');
  assert.equal(await body.locator('.switch-square-field').isVisible(),false);
  await body.locator('[data-disclosure=artwork] summary').click();
  assert.equal(await body.locator('.switch-square-field').isVisible(),true);
  assert.equal(await body.locator('.switch-banner-field').isVisible(),false);
  assert.equal(await body.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true);
  const actions=await sheet.locator('#journal-actions').boundingBox();
  await body.evaluate(element=>{element.scrollTop=element.scrollHeight;});
  assert.deepEqual(await sheet.locator('#journal-actions').boundingBox(),actions);
  await sheet.locator('#journal-close').click();
  assert.equal(await sheet.locator('#journal-back').isVisible(),true,'Cancel from a detail returns to that detail');
  await sheet.locator('#journal-back').click();
  await page.evaluate(()=>{
   WISHLIST=[
    {id:'catalogue-play',nom:'Jeu à jouer fictif',plateforme:'Switch 2',date:'2027',wishlistTags:['play']},
    {id:'catalogue-collection',nom:'Jeu à collectionner fictif',plateforme:'PC',date:'2027',wishlistTags:['collection']}
   ];
   renderWishlist();
  });
  assert.equal(await page.locator('#journal-catalogue,[data-journal-tab=release]').count(),0);
  const openCatalogue=async()=>{
    await page.evaluate(()=>applyNavigation({...navigationSnapshot(),page:'home',boardView:null}));
    if(width<=820) await page.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
  };
  await openCatalogue();
  const catalogue=page.locator('#wishlist-rows');
  assert.match(page.url(),/#home/);
  await catalogue.locator('[data-id="catalogue-play"]').waitFor();
  assert.equal(await catalogue.locator('[data-id="catalogue-collection"]').count(),1);
  await catalogue.locator('[data-id="catalogue-play"] .board-row-open').click();
  const releaseSheet=page.locator('#journal-release-overlay');
  assert.equal(await releaseSheet.isVisible(),true);
  await releaseSheet.getByRole('button',{name:'Retour'}).click();
  await page.evaluate(()=>goToPage('journal'));
  if(width<=820) await mobileViews.getByRole('button',{name:'Historique'}).click();
  await openGlobalAdd(page, '#add-wishlist-btn');
  assert.ok(await releaseSheet.getByRole('checkbox',{name:'À jouer'}).isChecked());
  await releaseSheet.locator('[name=name]').fill('Ajout commun fictif');
  await releaseSheet.locator('[name=platform]').selectOption('Switch 2');
  await releaseSheet.getByRole('button',{name:'Enregistrer'}).click();
  await releaseSheet.getByRole('button',{name:'Retour'}).click();
  await openCatalogue();
  await catalogue.getByText('Ajout commun fictif',{exact:true}).waitFor();
  assert.equal(await page.locator('#wishlist-rows').getByText('Ajout commun fictif',{exact:true}).count(),1);
  assert.equal(await page.locator('#home-boards .wishlist-filters').isVisible(),false);
  assert.equal(await page.locator('#wishlist-rows [data-id="catalogue-collection"]').count(),1);
  assert.deepEqual(errors,[]);
  await context.close();
 }
 const context=await sandboxContext(browser,{viewport:{width:1440,height:1000}});
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:'+redesigned.address().port);
 await page.locator('#app-shell').waitFor();
 const game={id:'purchase',nom:'Aventure fictive',plateforme:'Switch 2',format:'Physique',prix:24};
 const run={id:'run',group:'completed',name:game.nom,platform:'PC',format:'digital',date:'2026-10-18',comment:'Avant',collectionId:game.id};
 const restore=async data=>{
  await page.locator('#restore-input').setInputFiles({name:'journal-fictif.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await page.locator('#confirm-modal-confirm-btn').click();
 };
 await restore({app:'Jeux Tout Doux',version:5,data:{games:[game],journal:[{regalJournal:2,entries:[run]}]}});
 await page.locator('.topnav-nav [data-page="journal"]').click();
 await page.locator('#journal-stats-year').selectOption('all');
 const row=page.locator('#journal-completed [data-journal-entry="run"]');
 assert.match(await row.innerText(),/PC/);
 assert.equal(await row.locator('.journal-experience-icons [aria-label="Numérique"]').count(),1);
 await page.locator('#global-search-open').click();
 await page.locator('#global-search-input').fill(game.nom);
 const results=page.locator('#global-search-results button');
 assert.match(await results.filter({hasText:'Journal'}).innerText(),/PC[\s\S]*Numérique/);
 await results.filter({hasText:'Journal'}).click();
 await page.locator('#journal-detail-actions summary').click();
 await page.locator('#journal-detail-edit').click();
 assert.equal(await page.locator('#journal-form [name="comment"]').isVisible(),true,'Commentaire accessible sans déplier une section');
 await page.locator('#journal-form [name="comment"]').fill('Après');
 await page.locator('#journal-save').click();
 const played=({platform,format,date,comment})=>[platform,format,date,comment];
 const expected=['PC','digital',run.date,'Après'];
 const exportRun=()=>page.evaluate(()=>JTDData.createJournalPayload(getJournalExportEntries()).data.journal.find(entry=>entry.id==='run'));
 assert.deepEqual(played(await exportRun()),expected);
 await page.locator('#journal-back').click();
 if(await page.locator('#global-search-close').isVisible()) await page.locator('#global-search-close').click();
 await page.locator('#profile-menu-btn').click();
 const download=page.waitForEvent('download');
 await page.locator('#backup-btn').click();
 const backup=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
 assert.deepEqual(played(backup.data.journal[0].entries[0]),expected);
 await restore(backup);
 await page.reload();
 await page.locator('.topnav-nav [data-page="journal"]').click();
 await page.locator('#journal-stats-year').selectOption('all');
 await row.click();
 await page.getByRole('button',{name:/Voir dans ma collection/}).click();
 assert.deepEqual(await page.evaluate(()=>[GAMES[0].plateforme,GAMES[0].format,GAMES[0].prix]),['Switch 2','Physique',24]);
 const purchaseMenu=page.locator('.gallery-purchase-menu');
 await purchaseMenu.locator('summary').click();
 await purchaseMenu.getByRole('button',{name:'Mettre en vente'}).click();
 await page.locator('#sale-save').click();
 const detached=await exportRun();
 assert.deepEqual(played(detached),expected);
 assert.equal(detached.collectionId,undefined);
 assert.ok(await page.evaluate(()=>CEMETERY.some(item=>item.id==='purchase')));
 const legacy={id:'legacy',name:game.nom,group:'completed',date:'2026-09-01',comment:'Ancien',collectionId:game.id};
 await restore({app:'Jeux Tout Doux',version:5,data:{games:[game],journal:[{regalJournal:2,entries:[legacy]}]}});
 await page.reload();
 await page.locator('.topnav-nav [data-page="journal"]').click();
 await page.locator('#journal-stats-year').selectOption('all');
 const legacyRow=page.locator('#journal-completed [data-journal-entry="legacy"]');
 assert.doesNotMatch(await legacyRow.innerText(),/Switch 2|PC|Physique|Numérique/);
 await page.locator('#global-search-open').click();
 await page.locator('#global-search-input').fill(game.nom);
 const legacyResult=results.filter({hasText:'Journal'});
 assert.doesNotMatch(await legacyResult.innerText(),/Switch 2|PC|Physique|Numérique/);
 await legacyResult.click();
 await page.locator('#journal-detail-actions summary').click();
 await page.locator('#journal-detail-edit').click();
 assert.equal(await page.locator('#journal-platform').inputValue(),'');
 assert.equal(await page.locator('#journal-form [name=format]').inputValue(),'');
 assert.equal(await page.locator('#journal-form [name="comment"]').isVisible(),true,'Commentaire accessible sans déplier une section');
 await page.locator('#journal-form [name=comment]').fill('Ancien modifié');
 await page.locator('#journal-save').click();
 await page.locator('#journal-detail-actions summary').click();
 await page.locator('#journal-unlink-collection').click();
 const unknown=await page.evaluate(()=>JTDData.createJournalPayload(getJournalExportEntries()).data.journal[0]);
 assert.deepEqual(played(unknown),['','','2026-09-01','Ancien modifié']);
 assert.equal(unknown.collectionId,undefined);
 await context.close();
 console.log('PASS Journal redesign: navigation, statistics, sheets and Wishlist on mobile and desktop');
 }finally{await browser.close();server.close();redesigned.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
