/* REGAL identity and viewport checks, always with fictitious sandbox data. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer();
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,...(process.env.JTD_CHROME?{executablePath:process.env.JTD_CHROME}:{}),args:['--no-sandbox']});
 try {
  for(const width of [320,390,1440])for(const theme of ['light','dark']){
   const context=await sandboxContext(browser,{viewport:{width,height:900},colorScheme:theme});
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto('http://127.0.0.1:'+server.address().port);await page.locator('#app-shell').waitFor({state:'visible'});
   const surfaces=await page.evaluate(()=>{
    const background=selector=>getComputedStyle(document.querySelector(selector)).backgroundColor;
    return {
     stats:background('#home-sidebar'),
     journal:background('#journal-toolbar'),
     modal:background('#modal-overlay > .modal'),
     raised:background('.profile-menu-header'),
    };
   });
   assert.deepEqual(surfaces,{
    stats:'rgb(32, 32, 32)',
    journal:'rgb(32, 32, 32)',
    modal:'rgb(32, 32, 32)',
    raised:'rgb(48, 48, 48)',
   });
   for(const name of ['home','collection','cemetery','profile','new','wishlist','arrival','sale','platforms','drawer','import']){
    await page.evaluate(name=>{
     closeModal();closeWishlistModal();closeArrivalModal();closeSaleModal();closePlatformModal();closeMobileDrawers();
     document.getElementById('profile-menu').classList.add('hidden');
     document.getElementById('cemetery-import-overlay').classList.add('hidden');
     goToPage(['home','collection','cemetery'].includes(name)?name:'collection');
     if(name==='profile')document.getElementById('profile-menu').classList.remove('hidden');
     if(name==='new')openModal(null);
     if(name==='wishlist')openWishlistModal(null);
     if(name==='arrival')openArrivalModal(null);
     if(name==='sale'){if(!CEMETERY.some(g=>g.id==='regal-sale'))CEMETERY.push({...GAMES[0],id:'regal-sale',saleStatus:'pending'});openSaleModal('regal-sale');}
     if(name==='platforms')openPlatformModal();
     if(name==='drawer'&&innerWidth<821)openMobileDrawer(document.getElementById('collection-sidebar'));
    },name);
    if(name==='import')await page.locator('#cemetery-import-input').setInputFiles({name:'regal-test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{nom:'Vente fictive REGAL',plateforme:'Nintendo Switch',saleStatus:'pending'}]))});
    const state=await page.evaluate(()=>{
     const logo=document.querySelector('.regal-logo');const rect=logo.getBoundingClientRect();
     return {preview:window.JTD_PREVIEW_MODE,overflow:document.documentElement.scrollWidth>innerWidth,canvas:getComputedStyle(document.body).backgroundColor,header:getComputedStyle(document.querySelector('.topnav')).backgroundColor,headerImage:getComputedStyle(document.querySelector('.topnav')).backgroundImage,accent:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),logo:logo.complete&&logo.naturalWidth>0,logoSource:logo.currentSrc,logoRight:rect.right,searchButtonLeft:document.getElementById('global-search-open').getBoundingClientRect().left,title:document.title};
    });
    assert.equal(state.preview,true);assert.equal(state.overflow,false,`${width} ${theme} ${name} overflow`);
    assert.equal(state.canvas,'rgb(16, 16, 16)');
    assert.ok(state.logoSource.includes(width<=360?'logo-regal-mark.svg':'brand-header.svg'),'Compact screens keep only the current logo mark');
    assert.equal(state.header,'rgb(32, 32, 32)');assert.equal(state.headerImage,'none');assert.equal(state.accent,'#00ACC1');assert.equal(state.logo,true);assert.ok(state.logoRight<=state.searchButtonLeft);assert.equal(state.title,({home:'Accueil',cemetery:'Ventes'})[name] || 'Collection');
    const foundation=await page.evaluate(()=>{const root=getComputedStyle(document.documentElement),add=getComputedStyle(document.querySelector('#global-add-toggle'));return {font:root.getPropertyValue('--ui-font-sans').trim(),hover:root.getPropertyValue('--surface-hover').trim(),border:root.getPropertyValue('--hairline').trim(),logo:root.getPropertyValue('--logo-red').trim(),dlc:root.getPropertyValue('--semantic-green').trim(),primary:add.backgroundColor,ink:add.color};});
    assert.match(foundation.font,/^system-ui/);
    assert.deepEqual({...foundation,font:undefined},{font:undefined,hover:'#404040',border:'#464646',logo:'#F35A64',dlc:'#75D499',primary:'rgb(240, 240, 240)',ink:'rgb(21, 21, 21)'});
    await page.screenshot({path:path.join(os.tmpdir(),`jtd-regal-${width}-${theme}-${name}.png`),fullPage:true});
   }
   const branding=await page.evaluate(async()=>{
    const manifest=await (await fetch('manifest.json')).json();
    const icons=await Promise.all([...manifest.icons.map(icon=>icon.src),document.querySelector('link[rel="apple-touch-icon"]').getAttribute('href')].map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve({src,width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(Error(src));img.src=src;})));
    return {icons,themeColor:manifest.theme_color,backgroundColor:manifest.background_color,metaTheme:document.querySelector('meta[name="theme-color"]').content,loading:getComputedStyle(document.querySelector('.auth-loading .eyebrow')).backgroundImage,login:getComputedStyle(document.querySelector('.login-brand .eyebrow')).backgroundImage};
   });
   assert.equal(branding.themeColor,'#202020');
   assert.equal(branding.backgroundColor,'#101010');
   assert.equal(branding.metaTheme,branding.themeColor);
   assert.deepEqual(branding.icons.map(x=>[x.width,x.height]),[[192,192],[512,512],[180,180]]);
   assert.ok(branding.icons.every(x=>x.src.startsWith('logo-regal-')));assert.ok(branding.loading.includes('brand-header.svg'));assert.ok(branding.login.includes('brand-header.svg'));
   assert.deepEqual(errors,[]);console.log(`PASS REGAL ${width}px ${theme}: 11 pages, menus and dialogs; sandbox, palette, logo, overflow, console`);
   await context.close();
  }
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
