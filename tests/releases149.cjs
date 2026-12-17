const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext,openGlobalAdd}=require('./sandbox.cjs');
const server=createSandboxServer({gallery:true});
async function check(browser,width){
  const context=await sandboxContext(browser,{viewport:{width,height:900}});
  const page=await context.newPage();
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const preview=process.env.REGAL_TEST_PREVIEW;
  if(preview){
    const url=new URL(preview);
    assert.match(url.origin,/^https:\/\/jtd-sandbox-rhypp11--[a-z0-9-]+\.web\.app$/);
    await page.route('**/*',route=>{
      const target=new URL(route.request().url());
      return target.origin===url.origin && target.pathname!=='/firebase.js'?route.continue():route.abort();
    });
    page.setDefaultTimeout(15000);
  }
  await page.goto(preview||'http://127.0.0.1:'+server.address().port);
  assert.equal(await page.locator('html').getAttribute('data-environment'),'sandbox');
  await page.locator('#app-shell').waitFor();
  await page.evaluate(()=>{
    if(!IS_PREVIEW_MODE) throw Error('Sandbox requise');
    const old={name:'Dragon fictif',platform:'Nintendo Switch',group:'release'};
    LEGACY_JOURNAL=[{regalJournal:2,entries:[
      {...old,id:'archive'},{...old,id:'dlc',format:'extension'},
      {...old,id:'pc',platform:'PC'},{...old,id:'edition',name:'Dragon fictif Deluxe'},
      {...old,id:'done',group:'completed'},{...old,id:'queue',group:'playing'},
      {...old,id:'solo',name:'Autre jeu',platform:'Ancienne console'}
    ]}];
    WISHLIST=[{id:'new',nom:old.name,plateforme:old.platform,squareImage:'https://example.test/cover.png'}];
    savePreviewData();
    renderWishlist();
    openJournalRelease('new');
  });
  const sheet=page.locator('#journal-release-overlay');
  const menu=async name=>{
    await sheet.locator('.journal-release-menu-toggle').click();
    await sheet.getByRole('button',{name,exact:true}).click();
  };
  const remove=async(confirm=true)=>{
    await menu('Supprimer');
    await page.locator('#confirm-modal-'+(confirm?'confirm':'cancel')+'-btn').click();
  };
  const ids=()=>page.evaluate(()=>sharedReleases().map(x=>x.id).sort());
  await menu('Modifier');
  assert.equal(await sheet.locator('[name=platform]').inputValue(),'Nintendo Switch');
  await sheet.locator('.icon-select-trigger').click();
  assert.ok(await sheet.locator('.icon-select-option .icon-select-icon,.icon-select-option .icon-select-dot').count()>=2);
  await sheet.locator('.icon-select-option').filter({hasText:/^PC$/}).click();
  await sheet.getByText('Annuler',{exact:true}).click();
  await page.locator('#confirm-modal-confirm-btn').click();
  assert.equal(await page.evaluate(()=>WISHLIST[0].plateforme),'Nintendo Switch');
  await remove(false);
  assert.ok((await ids()).includes('new'));
  await page.evaluate(()=>{window.originalWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota');};});
  await remove();
  assert.ok((await ids()).includes('new'));
  await page.evaluate(()=>Storage.prototype.setItem=window.originalWrite);
  await remove();
  assert.deepEqual(await ids(),['dlc','edition','pc','solo']);
  await page.reload();
  await page.locator('#app-shell').waitFor();
  await page.evaluate(()=>{
    replaceAppData(JTDData.parseBackup(JSON.parse(JSON.stringify(buildBackupPayload()))));
    goToPage('journal');
    openJournalRelease('solo');
  });
  assert.deepEqual(await ids(),['dlc','edition','pc','solo']);
  await menu('Modifier');
  assert.equal(await sheet.locator('[name=platform]').inputValue(),'Ancienne console');
  await sheet.locator('.icon-select-trigger').click();
  await sheet.locator('.icon-select-option').filter({hasText:/^PC$/}).click();
  const image=new URL('/preview-assets/garden.svg',page.url()).href;
  await sheet.locator('[name=square]').fill(image);
  await sheet.locator('[name=square]').blur();
  await sheet.locator('.journal-release-preview .game-art-image').waitFor();
  await sheet.locator('[value=collection]').check();
  await sheet.getByText('Enregistrer').click();
  assert.deepEqual(await page.evaluate(()=>[WISHLIST[0].plateforme,WISHLIST[0].squareImage,WISHLIST[0].wishlistTags,getJournalExportEntries().map(x=>x.id)]),
    ['PC',image,['collection','play'],['dlc','pc','edition','done','queue']]);
  await remove();
  await page.evaluate(()=>openJournalRelease('dlc'));
  await remove();
  assert.deepEqual(await ids(),['edition','pc']);
  // Stale confirmations must not remove a changed source.
  await page.evaluate(()=>{
    openJournalRelease('pc');
    LEGACY_JOURNAL[0].entries.find(x=>x.id==='pc').date='2032-03';
  });
  await remove();
  assert.deepEqual(await ids(),['edition','pc']);
  await sheet.getByRole('button',{name:'Retour'}).click();
  await page.evaluate(()=>openJournalRelease('pc'));
  await sheet.getByRole('button',{name:'Ajouter au backlog'}).click();
  await page.locator('#journal-overlay').waitFor();
  assert.deepEqual(await page.evaluate(()=>[
    WISHLIST[0].date,getJournalExportEntries().filter(x=>x.originWishlistId==='pc').length,
    getJournalExportEntries().some(x=>x.id==='pc')
  ]),['2032-03',1,false]);
  await page.locator('#journal-back').click();
  await page.evaluate(()=>goToPage('home'));
  await openGlobalAdd(page,'#add-wishlist-btn');
  const longTitle='Un nouveau jeu fictif '+ 'très long '.repeat(16).trim();
  await sheet.locator('[name=name]').fill(longTitle);
  await sheet.locator('[name=platform]').selectOption('PC');
  await sheet.locator('[data-mode=year]').click();
  await sheet.locator('#shared-release-year').fill('2035');
  await sheet.getByText('Enregistrer').click();
  await sheet.getByRole('button',{name:'Commander'}).click();
  await page.locator('#a-save-btn').click();
  await page.reload();
  await page.locator('#app-shell').waitFor();
  const id=await page.evaluate(name=>ARRIVALS.find(row=>row.nom===name && row.releaseDate==='2035')?.id,longTitle);
  assert.ok(id);
  await page.evaluate(id=>openArrivalModal(id),id);
  await page.locator('#a-received-btn').click();
  await page.locator('#save-btn').click();
  assert.equal(await page.evaluate(id=>GAMES.some(row=>row.id===id),id),true);
  const elapsed=await page.evaluate(()=>{
    WISHLIST=Array.from({length:2000},(_,i)=>({id:'w'+i,nom:'Titre '+i,plateforme:'PC'}));
    LEGACY_JOURNAL=[{regalJournal:2,entries:WISHLIST.map((x,i)=>({id:'j'+i,group:'release',name:x.nom,platform:x.plateforme}))}];
    const start=performance.now();
    const rows=sharedReleases();
    if(rows.length!==2000 || !rows.every(row=>wishlistIntentions(row).length===2)) throw Error('Catalogue incomplet');
    return Math.round(performance.now()-start);
  });
  console.log('2 000 paires, rapprochement et intentions en ms',elapsed);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS',width);
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.JTD_CHROME});
  try{for(const width of [390,1440])await check(browser,width);}
  finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
