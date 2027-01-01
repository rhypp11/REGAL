const releaseConfig = require('../release-config.json');
/* Run with Playwright and Chromium available; never logs in or accesses Firebase. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {openGlobalAdd, createSandboxServer} = require('./sandbox.cjs');
const server = createSandboxServer();
const baseRelease=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../site-version.json'),'utf8'));
const payload = {
  app:'Jeux Tout Doux',version:2,data:{
    games:[{id:'g',nom:'<img src=x onerror="window.INJECTED=1"> & "Persona"',plateforme:'PC',format:'Physique',collector:true,japanese:true,prix:20,date:'2026-10-01',source:'L\'enseigne <b>test</b>',image:'http://127.0.0.1:1/broken.png'}],
    arrivals:[{id:'a',nom:'Arrivage',plateforme:'PC',collector:true,japanese:true,prix:30,date:'2026-11-10',source:'Test'}],
    wishlist:[{id:'w',nom:'Wishlist <b>test</b>',plateforme:'PC',collector:true,japanese:true,date:'2027',lien:'javascript:alert(1)'}],
    platformMeta:{PC:{color:'#123456',logo:null}},platformOrder:['PC'],profile:{name:'Test',avatar:null}
  }
};
async function restore(page, value, confirm=true){
  await page.locator('#profile-menu-btn').click();
  const event = page.waitForEvent('filechooser');
  await page.locator('.profile-maintenance').evaluate(el=>el.open=true);await page.locator('#restore-trigger').click();
  const chooser = await event;
  await chooser.setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
  if(confirm) await page.locator('#confirm-modal-confirm-btn').click();
  else await page.locator('#confirm-modal-cancel-btn').click();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url = process.env.JTD_TEST_URL || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({headless:true,...(process.env.JTD_CHROME ? {executablePath:process.env.JTD_CHROME} : {})});
  try{
    for(const {width,theme} of [{width:390,theme:'light'},{width:1440,theme:'light'},{width:390,theme:'dark'},{width:1440,theme:'dark'}]){
      const context = await browser.newContext({viewport:{width,height:900},colorScheme:theme,isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
      const page = await context.newPage();
      const errors=[],firebaseRequests=[];let pickers=0, versionRequests=0, revision=1, clientRelease=baseRelease;
      page.on('pageerror',error=>errors.push(error.message));
      page.on('filechooser',()=>pickers++);
      await page.route('**/*',async route=>{
        const target=route.request().url();
        if(/gstatic\.com\/firebase|firestore\.googleapis|identitytoolkit|securetoken/.test(target)){firebaseRequests.push(target);return route.abort();}
        if(/fonts\.googleapis|fonts\.gstatic/.test(target))return route.abort();
        const release=revision===1?baseRelease:{version:releaseConfig.major+'_08.11.26-'+revision,build:revision.toString(16).padStart(24,'0')};
        const parsedURL=new URL(target);
        if(parsedURL.pathname.endsWith('/site-version.json')){versionRequests++;return route.fulfill({json:release});}
        if(parsedURL.hostname==='127.0.0.1'&&['/','/index.html'].includes(parsedURL.pathname)){
          if(parsedURL.searchParams.get('_regal')===release.build) clientRelease=release;
          const response=await route.fetch();const html=(await response.text()).replace(/(<meta name="regal-version" content=")[^"]*(">)/,'$1'+clientRelease.version+'$2').replace(/(<meta name="regal-build" content=")[^"]*(">)/,'$1'+clientRelease.build+'$2');
          return route.fulfill({response,body:html});
        }
        return route.continue();
      });
      await page.goto(url);
      await page.locator('#app-shell').waitFor({state:'visible'});
      // Navigation survives reload; Back/Forward restore the preceding view.
      await page.locator('[data-page="collection"]').click();
      await page.evaluate(() => {state.platform='Switch 2';state.status='a_jouer';buildPlatformList();buildStatusToggles();render();});
      await page.locator('#search-input').fill('Fire');
      await page.locator('#sort-select').selectOption('date-desc');
      const collectionURL = page.url();
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.locator('#search-input').inputValue(),'Fire');
      assert.equal(await page.locator('#sort-select').inputValue(),'date-desc');
      assert.equal(await page.evaluate(()=>state.platform),'Switch 2');
      assert.equal(await page.evaluate(()=>state.status),'a_jouer');
      assert.equal(await page.locator('#page-collection .card').count(),1);
      await page.locator('[data-page="home"]').click();
      await page.goBack();await page.waitForFunction(()=>!document.getElementById('page-collection').classList.contains('hidden'));
      assert.equal(page.url(),collectionURL);
      await page.goForward();await page.waitForFunction(()=>!document.getElementById('page-home').classList.contains('hidden'));
      await page.locator('[data-page="home"]').click();
      if(width<500){
        await page.locator('[data-target="arrivals"]').click();
        await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
        assert.ok(await page.locator('#home-boards').evaluate(el=>el.classList.contains('show-arrivals')));
      }
      // A root visit reopens the saved view; unknown platform/sort/status are discarded.
      await page.goto(url);await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>navigationPage),'home');
      await page.goto(url+'/#collection?platform=Unknown&sort=invalid&status=invalid');
      await page.locator('#app-shell').waitFor({state:'visible'});
      assert.deepEqual(await page.evaluate(()=>({platform:state.platform,sort:state.sort,status:state.status})),{platform:null,sort:'name-asc',status:null});
      // Wake-up checks compare explicit releases; an editor or failed save blocks refresh.
      await page.waitForTimeout(150);
      assert.ok(versionRequests>=1);
      await page.locator('#profile-menu-btn').click();await page.screenshot({path:'/tmp/jtd-profile-version-'+width+'-'+theme+'.png'});await page.locator('#profile-menu-btn').click();
      revision++;
      await page.evaluate(()=>dispatchEvent(new Event('online')));
      await page.getByRole('button',{name:'Actualiser',exact:true}).waitFor();
      await page.locator('#toast-stack .toast-close').click();await page.waitForTimeout(200);
      await page.evaluate(()=>dispatchEvent(new Event('online')));await page.waitForTimeout(150);
      assert.equal(await page.getByRole('button',{name:'Actualiser',exact:true}).count(),0,'A dismissed release is not announced on every wake-up');
      assert.equal(await page.locator('#site-update-btn').evaluate(el=>el.classList.contains('hidden')),false,'Update stays available in the profile menu');
      assert.equal(await page.locator('#site-version-label').innerText(),(releaseConfig.major>=4?'Version '+releaseConfig.major+' (Build '+releaseConfig.pullRequest+' - ':'Version '+releaseConfig.major+'-'+releaseConfig.pullRequest+' (')+baseRelease.version.split('_')[1].split('-')[0]+')','Profile shows the loaded version, not a version not yet installed');
      await openGlobalAdd(page, '#add-btn');
      await page.locator('#site-update-btn').evaluate(el=>el.click());
      // Background controls are inert while a dialog is open. Invoke the
      // existing reload handler directly to keep testing its defensive guard.
      assert.equal(await page.locator('#toast-stack').evaluate(el=>el.inert),true);
      await page.locator('.toast-action').filter({hasText:'Actualiser'}).evaluate(el=>el.click());
      assert.ok(await page.locator('#modal-overlay').isVisible());
      await page.locator('#cancel-btn').click();
      await page.evaluate(()=>{window.JTDPrepareReload=async()=>false;dispatchEvent(new Event('online'));});
      await page.getByRole('button',{name:'Actualiser',exact:true}).click();
      await page.getByText('La sauvegarde cloud n’a pas abouti.',{exact:false}).waitFor();
      const navigation = page.waitForEvent('framenavigated');
      await page.evaluate(()=>{window.JTDPrepareReload=async()=>true;dispatchEvent(new Event('online'));});
      await page.getByRole('button',{name:'Actualiser',exact:true}).click();
      await navigation;await page.locator('#app-shell').waitFor({state:'visible'});
      await page.evaluate(()=>dispatchEvent(new Event('online')));await page.waitForTimeout(150);
      assert.equal(await page.getByRole('button',{name:'Actualiser',exact:true}).count(),0,'Successful action refresh must not announce the same update again');
      assert.equal(await page.locator('#site-version-label').innerText(),(releaseConfig.major>=4?'Version '+releaseConfig.major+' (Build '+releaseConfig.pullRequest+' - ':'Version '+releaseConfig.major+'-'+releaseConfig.pullRequest+' (')+clientRelease.version.split('_')[1].split('-')[0]+')');
      await page.locator('#reset-btn').evaluate(el=>el.click());
      console.log('PASS navigation '+width+'px '+theme+': reload, saved root, Back/Forward, board, invalid URL; update guards');
      await restore(page,payload);
      await page.waitForTimeout(200);
      assert.equal(pickers,1,'restore must not reopen the file picker');
      assert.equal(await page.evaluate(()=>window.INJECTED),undefined);
      assert.equal(await page.evaluate(()=>buildBackupPayload().data.games[0].nom),payload.data.games[0].nom);
      assert.equal(await page.evaluate(()=>buildBackupPayload().data.wishlist[0].lien),null);
      await page.locator('[data-page="collection"]').click();
      assert.equal(await page.locator('#page-collection .card-name-text').innerText(),payload.data.games[0].nom);
      assert.equal(await page.locator('#page-collection .card-source').count(),0);
      await page.locator('#page-collection .card-open-control').click();
      assert.ok((await page.locator('#f-context-summary').innerText()).includes(payload.data.games[0].source));
      assert.equal(await page.locator('.context-summary-values b, .context-summary-values img').count(),0,'Purchase source is escaped in details');
      await page.locator('#cancel-btn').click();
      assert.equal(await page.locator('#page-collection .card img[onerror]').count(),0);
      assert.equal(await page.locator('#page-collection .card-name-text img').count(),0);
      await page.locator('#page-collection .card-status-badge').click();
      await page.locator('#page-collection .card-status-option[data-status="termine"]').click();
      assert.equal(await page.evaluate(()=>buildBackupPayload().data.games[0].status),'termine');
      await restore(page,{games:[]},false);
      assert.equal(await page.evaluate(()=>buildBackupPayload().data.games.length),1);
      // Selecting the same filename again still works through the native label.
      await restore(page,payload);
      assert.equal(pickers,3);
      await page.evaluate(()=>{renamePlatform('PC','Ordinateur "test"');buildPlatformList();render();});
      assert.ok(await page.evaluate(()=>[GAMES,ARRIVALS,WISHLIST].every(list=>list.every(item=>item.plateforme==='Ordinateur "test"'))));
      await page.locator('#page-collection .card').click();
      await page.locator('#cancel-btn').click();
      // Editing must preserve retired metadata from an old backup.
      await page.evaluate(()=>{
        Object.assign(GAMES[0],{format:'Ancien format',type:'Ancien type'});
        openModal(GAMES[0].id);
        saveModal();
      });
      assert.equal(await page.evaluate(()=>GAMES[0].format),'Ancien format');
      assert.equal(await page.evaluate(()=>GAMES[0].type),'Ancien type');
      const collectionDownloadEvent=page.waitForEvent('download');
      await page.locator('#profile-menu-btn').click();await page.locator('#collection-export-btn').click();
      const collectionDownload=await collectionDownloadEvent;
      assert.match(collectionDownload.suggestedFilename(),/^regal-export-chatgpt-\d{4}-\d{2}-\d{2}\.json$/);
      const shared=JSON.parse(fs.readFileSync(await collectionDownload.path(),'utf8'));
      assert.equal(shared.app,'REGAL');assert.equal(shared.purpose,'Consultation ReGaL pour ChatGPT');
      assert.deepEqual(Object.keys(shared.data).sort(),['arrivals','cemetery','games','journal','publishedAt','version','wishlist']);
      assert.equal(Object.hasOwn(shared.data.games[0],'prix'),false);
      assert.equal(Object.hasOwn(shared.data.games[0],'source'),false);
      const downloadEvent=page.waitForEvent('download');
      await page.locator('#profile-menu-btn').click();await page.locator('.profile-maintenance').evaluate(el=>el.open=true);await page.locator('#backup-btn').click();
      const download=await downloadEvent;
      const saved=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      assert.equal(saved.data.games[0].japanese,true);assert.equal(saved.data.arrivals[0].prix,30);
      await page.locator('#profile-menu-btn').click();
      const invalidEvent=page.waitForEvent('filechooser');await page.locator('.profile-maintenance').evaluate(el=>el.open=true);await page.locator('#restore-trigger').click();
      await (await invalidEvent).setFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"games":[],"wishlist":"invalid"}')});
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(()=>buildBackupPayload().data.games.length),1);
      assert.equal(await page.locator('#confirm-modal-overlay').isVisible(),false);
      const profile = page.locator('#profile-menu');
      await page.locator('#profile-menu-btn').click();
      const nickname = profile.getByRole('textbox',{name:'Pseudo'});
      const pencil = profile.getByRole('button',{name:'Modifier le profil'});
      assert.equal(await nickname.isVisible(),false);
      await pencil.click();
      await nickname.fill('Brouillon');
      await profile.getByRole('button',{name:'Annuler'}).click();
      assert.equal(await profile.getByText('Brouillon',{exact:true}).isVisible(),false);
      await pencil.click();
      await nickname.fill('Profil démo');
      await profile.locator('#profile-avatar-input').setInputFiles({
        name:'profile.png',mimeType:'image/png',
        buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGO8YxLAQApgIkn1qIZRDUNKAwBoGAGAXNt+UgAAAABJRU5ErkJggg==','base64')
      });
      await profile.getByRole('img',{name:'Aperçu de la photo'}).waitFor();
      await profile.getByRole('button',{name:'Enregistrer'}).click();
      await page.reload();await page.locator('#app-shell').waitFor();
      await page.locator('#profile-menu-btn').click();
      assert.equal(await profile.getByText('Profil démo',{exact:true}).isVisible(),true);
      assert.equal(await profile.locator('[data-avatar-img]').isVisible(),true);
      assert.equal(await nickname.isVisible(),false);
      await page.locator('#profile-menu-btn').click();
      assert.equal(firebaseRequests.length,0,'sandbox must not load production Firebase');
      assert.deepEqual(errors,[]);
      await page.screenshot({path:'jtd-step1-'+width+'.png',fullPage:true});
      console.log('PASS browser '+width+'px: restore/cancel/same file, escaping, status, rename, collection JSON export, backup, invalid backup, no Firebase');
      await context.close();
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});




