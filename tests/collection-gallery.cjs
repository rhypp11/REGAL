const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({journal:false,gallery:true});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true,executablePath:process.env.JTD_CHROME,args:['--no-sandbox']});
  try{
    for(const width of [390,1440]){
      const context=await sandboxContext(browser,{viewport:{width,height:900}});
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto('http://127.0.0.1:'+server.address().port+'/#collection');
      await page.locator('#app-shell').waitFor({state:'visible'});
      await page.evaluate(()=>{
        const icon=new URL('preview-assets/garden.svg',location.href).href;
        const banner=new URL('preview-assets/lighthouse.svg',location.href).href;
        applyRestoredData(JTDData.normalizeData({games:[
          {id:'switch',gameGroup:'legacy-cross-platform',nom:'Chroniques d’Aster',plateforme:'Switch',format:'Physique',squareImage:icon,image:banner,status:'termine',prix:12},
          {id:'ps4',gameGroup:'legacy-cross-platform',nom:'Chroniques d’Aster',plateforme:'PlayStation 4',format:'Numérique',squareImage:icon,image:banner,status:'a_jouer'},
          {id:'other',nom:'Phares du nord',plateforme:'Switch',image:banner},
          {id:'digital',nom:'Chroniques d’Aster',plateforme:'Switch',format:'Numérique',squareImage:icon,status:'a_jouer',prix:2800,currency:'JPY'}
        ],arrivals:[{id:'arrival-with-banner',nom:'Prochain jeu',plateforme:'Switch',date:'2026-12-10',image:banner}],
          wishlist:[{id:'wish-with-banner',nom:'Jeu souhaité',plateforme:'Switch',image:banner}]}));
        applyNavigation({page:'collection',media:'all'});
      });
      // The reference menu is an anchored vertical list; no duplicate add in a docked sheet.
      const add=page.locator('#global-add-toggle');
      await add.click();
      const addMenu=page.locator('#global-add');
      const addBounds=await addMenu.boundingBox(),trigger=await add.boundingBox();
      assert.ok(addBounds.y>=trigger.y+trigger.height && addBounds.x>=0 && addBounds.x+addBounds.width<=width);
      assert.equal(await addMenu.locator('.topnav-add-options button:visible').count(),4,'Journal hidden in this fixture');
      assert.equal(await addMenu.locator('.topnav-add-options button:visible .add-row-icon').count(),4);
      assert.equal(await addMenu.getByRole('button',{name:'Catalogue des sorties',exact:true}).isVisible(),true);
      await page.screenshot({path:path.join(os.tmpdir(),`jtd-essentiel-add-${width}.png`)});
      await page.keyboard.press('Escape');
      assert.equal(await addMenu.isVisible(),false);
      assert.equal(await add.evaluate(el=>document.activeElement===el),true);
      const contextAdd=async(kind,label)=>{
        await page.locator('#gallery-sheet-actions summary').click();
        await page.locator('#gallery-sheet-actions').getByRole('button',{name:label,exact:true}).click();
      };
      // Essentiel form: order, independent kind/support, draft and bundle behavior.
      await add.click();await page.locator('#add-btn').click();
      const form=page.locator('#modal-overlay');
      await form.waitFor();
      const kinds=form.locator('input[name="essentiel-kind"]'),support=form.locator('input[name="essentiel-support"]');
      const body=form.locator('.collection-sheet-body');
      assert.deepEqual(await body.locator('.essentiel-form-heading:visible,#game-sheet-purchase-title:visible').allTextContents(),['Type de contenu','Identité','Édition','Achat']);
      const platformField=form.locator('label[for="f-plateforme"]'),nameField=form.locator('label[for="f-nom"]');
      assert.ok((await platformField.boundingBox()).y<(await nameField.boundingBox()).y);
      assert.equal(await kinds.count(),3);
      await support.locator('xpath=..').first().click();
      await form.locator('#f-collector').check();
      await form.locator('input[name="essentiel-kind"][value="dlc"]').check();
      assert.equal(await form.locator('#f-content-type').inputValue(),'dlc');
      assert.equal(await form.locator('#f-media').inputValue(),'digital');
      assert.equal(await support.first().isDisabled(),true);
      assert.equal(await form.locator('#essentiel-associated-section').isVisible(),true);
      assert.equal(await form.locator('#f-collector-field').isVisible(),false);
      await form.locator('input[name="essentiel-kind"][value="game"]').check();
      assert.equal(await form.locator('#f-media').inputValue(),'physical','Returning to the game restores the support draft');
      assert.equal(await form.locator('#f-collector').isChecked(),true);
      const bundleToggle=form.locator('#essentiel-bundle-toggle');
      assert.equal(await bundleToggle.isChecked(),false);
      assert.equal(await form.locator('#f-bundle-fields').isVisible(),false);
      assert.equal(await form.locator('#f-image-options').getAttribute('open'),null);
      assert.equal(await form.locator('#f-image-options summary').isVisible(),true);
      await form.locator('#f-prix').fill('24,50');
      await bundleToggle.check();
      assert.equal(await form.locator('#f-bundle-fields').isVisible(),true);
      await form.locator('#f-bundle-add').click();
      assert.equal(await form.locator('#f-bundle-price').inputValue(),'24,50');
      await bundleToggle.uncheck();
      assert.equal(await form.locator('#f-prix').inputValue(),'24,50');
      await bundleToggle.check();
      assert.equal(await form.locator('#f-bundle-price').inputValue(),'24,50');
      await bundleToggle.uncheck();
      assert.equal(await form.locator('#f-individual-fields').isVisible(),true);
      await form.locator('#f-nom').fill('Brouillon de test');
      const geometry=await form.locator('.modal').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
      assert.ok(geometry.scroll<=geometry.width+1);
      const alignment=await form.locator('.gallery-sheet-header').evaluate(el=>{const title=el.querySelector('#modal-title').getBoundingClientRect(),close=el.querySelector('#essentiel-form-close').getBoundingClientRect();return {sameRow: Math.abs((title.top+title.height/2)-(close.top+close.height/2))<8, right:close.left>=title.right-1};});
      assert.ok(alignment.sameRow&&alignment.right,'Essentiel header title and close share one row');
      await page.screenshot({path:path.join(os.tmpdir(),"jtd-essentiel-collection-form-"+width+".png")});
      await form.locator('#essentiel-form-close').click();
      await page.locator('#confirm-modal-confirm-btn').click();
      await form.waitFor({state:'hidden'});
      assert.equal(await page.evaluate(()=>GAMES.some(game=>game.nom==='Brouillon de test')),false);
      const cards=page.locator('.gallery-grid .card');
      const overview=page.locator('#collection-overview');
      assert.equal(await overview.isVisible(),false,'Collapsed statistics reserve no header row');
      assert.equal(await page.locator('.collection-overview-count:visible').count(),0);
      assert.equal(await page.locator('#collection-overview-add').count(),0);
      assert.equal(await page.locator('#grid').getAttribute('data-presentation'),'art');
      assert.equal(await page.locator('.gallery-platform-label').first().isVisible(),false);
      await page.getByRole('button',{name:'Détails',exact:true}).click();
      assert.equal(await page.locator('.gallery-platform-label').first().isVisible(),true);
      await page.getByRole('button',{name:'Jaquettes',exact:true}).click();
      await page.screenshot({path:path.join(os.tmpdir(),`jtd-collection-reference-layout-${width}.png`)});
      const bannerOnly=page.locator('[data-dialog-trigger="game:other"] .card-banner');
      assert.match(await bannerOnly.locator('.game-art-image').getAttribute('src'),/lighthouse\.svg$/);
      assert.equal(await bannerOnly.locator('.game-art-image').evaluate(img=>getComputedStyle(img).objectFit),'contain');
      assert.equal(await page.locator('[data-dialog-trigger="game:switch"] .gallery-platform-icon').count(),1);
      const filters=page.locator('.collection-filter-summary #global-filter-toggle');
      const sidebar=page.locator('#collection-sidebar');
      assert.equal(await page.locator('#collection-overview .collection-overview-icon svg').count(),4);
      assert.equal(await page.locator('#page-collection .collection-stat-toggle, #collection-stats').count(),0);
      assert.equal(await page.locator('#collection-media-tabs [aria-pressed="true"]').getAttribute('data-media'),'all');
      const statsToggle=page.getByRole('button',{name:'Statistiques',exact:true});
      assert.equal(await statsToggle.getAttribute('aria-expanded'),'false');
      assert.equal(await page.locator('#collection-overview-stats').isVisible(),false);
      await statsToggle.click();
      assert.equal(await page.locator('#collection-overview-stats').isVisible(),true);
      const statsBox=await overview.boundingBox(),contextBanner=await page.locator('#platform-banner').boundingBox();
      assert.ok(statsBox.y+statsBox.height<=contextBanner.y,'Expanded statistics appear above the platform banner');
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await statsToggle.getAttribute('aria-expanded'),'true');
      await statsToggle.click();
      assert.equal(await overview.isVisible(),false);
      if(width===390){
        await page.locator('#search-input').fill('Aster');
        assert.equal(await filters.locator('..').locator('#results-reset-btn').isVisible(),true);
        await page.locator('#results-reset-btn').click();
        await filters.click();
        assert.equal(await page.locator('#collection-sidebar.mobile-open').isVisible(),true);
        await sidebar.getByRole('button',{name:'Numérique',exact:true}).click();
        assert.equal(await sidebar.getByRole('button',{name:'Numérique',exact:true}).getAttribute('aria-pressed'),'true');
        assert.equal(await sidebar.isVisible(),true,'Support changes leave the mobile drawer open');
        await sidebar.getByRole('button',{name:'Tout',exact:true}).click();
        for(const id of ['content-type-options','format-toggles','collection-possessions']){
          const options=sidebar.locator('#'+id+' .toggle-chip');
          const first=await options.nth(0).boundingBox(),second=await options.nth(1).boundingBox();
          assert.ok(Math.abs(first.y-second.y)<1 && first.x+first.width<=second.x+1,'Two filter choices share a row: '+id);
          assert.ok(first.height>=44 && second.height>=44,'Filter targets remain 44px tall');
        }
        await page.screenshot({path:path.join(os.tmpdir(),`jtd-collection-filter-drawer-${width}.png`)});
        await page.getByRole('button',{name:'Fermer les filtres'}).click();
        assert.equal(await sidebar.isVisible(),false);
      }
      if(width===1440){
        assert.equal(await filters.isVisible(),false);
        assert.ok((await page.locator('#page-collection .app').boundingBox()).width > 1300,'Collection makes use of a wide desktop viewport');
        const filterWidth=(await sidebar.boundingBox()).width;
        assert.ok(Math.abs(filterWidth-(width>=1440?Math.min(420,Math.max(320,width*.20)):Math.min(300,Math.max(252,width*.195))))<1,'Desktop filter pane uses the shared width');
        for(const id of ['content-type-options','format-toggles','collection-possessions']){
          const options=sidebar.locator('#'+id+' .toggle-chip');
          const first=await options.nth(0).boundingBox(),second=await options.nth(1).boundingBox();
          assert.ok(Math.abs(first.y-second.y)<1 && first.x+first.width<=second.x+1,'Two filter choices share a row: '+id);
          assert.ok(first.height>=44 && second.height>=44,'Filter targets remain 44px tall');
        }
        const platformRow=sidebar.getByRole('button',{name:/PlayStation 4/});
        assert.equal(await platformRow.locator('.mini-logo').count(),1);
        await platformRow.click();
        await page.evaluate(()=>{
          const spacer=document.createElement('div');
          spacer.id='collection-scroll-test';
          spacer.style.height='1600px';
          document.querySelector('#page-collection .main').append(spacer);
          window.scrollTo(0,800);
        });
        const sticky=page.locator('#collection-scroll-context');
        await sticky.waitFor({state:'visible'});
        const platformBanner=page.locator('#platform-banner .platform-banner-head');
        const palette=locator=>locator.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color]);
        assert.deepEqual(await palette(platformBanner),await palette(sticky),'The full and sticky banners use the same platform colour');
        assert.equal(await sticky.locator('.platform-banner-logo').getAttribute('src'),await platformBanner.locator('.platform-banner-logo').getAttribute('src'));
        await page.evaluate(()=>{
          document.getElementById('collection-scroll-test').remove();
          window.scrollTo(0,0);
          applyNavigation({page:'collection',media:'all'});
        });
        const flow=await sidebar.evaluate(el=>[getComputedStyle(el).position,getComputedStyle(el).overflowY]);
        assert.deepEqual(flow,['static','visible'],'Desktop filters share the document scroll');
        assert.equal(await page.locator('#page-collection .main').evaluate(el=>getComputedStyle(el).overflowY),'visible');
        const platformNames=()=>sidebar.locator('.plat-name').allTextContents();
        const originalPlatformNames=await platformNames();
        await sidebar.getByRole('button',{name:'Numérique',exact:true}).click();
        assert.deepEqual(await platformNames(),originalPlatformNames,'Changing support keeps the platform rows stable');
        assert.equal(await sidebar.locator('#collector-filter-section').isVisible(),true);
        await sidebar.getByRole('button',{name:'Tout',exact:true}).click();
        await page.keyboard.press('Escape');
        assert.equal(await sidebar.isVisible(),true);
        await page.locator('.topnav-nav [data-page="home"]').click();
        assert.equal(await page.locator('#home-sidebar').isVisible(),false);
        const stats=await page.locator('#rgl-home-overview').boundingBox();
        const boards=await page.locator('#home-boards').boundingBox();
        const cards=await page.locator('.rgl-home-column > .rgl-stat-card:first-child').evaluateAll(elements=>elements.map(card=>({
          y:card.getBoundingClientRect().y,
          background:getComputedStyle(card).backgroundImage,
          color:getComputedStyle(card.querySelector('h2')).color,
          iconColor:card.querySelector('h2 svg')?getComputedStyle(card.querySelector('h2 svg')).color:null,
          surface:getComputedStyle(card).backgroundColor,
          radius:parseFloat(getComputedStyle(card).borderRadius)
        })));
        assert.ok(stats.y+stats.height<=boards.y && Math.abs(stats.x-boards.x)<2);
        assert.equal(new Set(cards.map(card=>card.y)).size,1);
        assert.ok(cards.every(card=>card.background==='none'),'Desktop stats use a plain sidebar');
        assert.equal(new Set(cards.map(card=>card.color)).size,1,'Section headings are neutral');
        assert.equal(cards.length,3,'Desktop shows Collection, Statuts and Ventes as three columns');
        assert.ok(cards.every(card=>card.surface==='rgb(32, 32, 32)'&&card.radius>=18),'Statistics use the rounded panel surface');
        const arrivals=await page.locator('#arrivals-board').boundingBox();
        const wishlist=await page.locator('#home-boards .wishlist').boundingBox();
        const playing=page.locator('.rgl-dashboard-main .rgl-dashboard-activity').first();
        const recent=page.locator('#rgl-home-panel-purchases');
        assert.equal(await playing.locator('h2').innerText(),'En cours');
        assert.equal(await recent.locator('h2').innerText(),'Derniers achats');
        const playingBox=await playing.boundingBox(), recentBox=await recent.boundingBox();
        assert.ok(playingBox.x+playingBox.width < wishlist.x && playingBox.y===wishlist.y,'Dashboard activity and release catalogue start at the same height');
        assert.ok(recentBox.y+recentBox.height<=boards.y && playingBox.y+playingBox.height<=arrivals.y,'Recent purchases stay in the carousel above current games and arrivals');
        for(const layout of ['#page-home .home-app','#page-collection .app']){
          assert.equal(await page.locator(layout).evaluate(el=>getComputedStyle(el).backgroundImage),'none');
        }
        await page.locator('.topnav-nav [data-page="collection"]').click();
      }
      assert.equal(await cards.count(),4);
      const ps4Mark=page.locator('[data-dialog-trigger="game:ps4"] .gallery-platform');
      assert.equal(await ps4Mark.getAttribute('aria-label'),'PlayStation 4');
      assert.equal(await ps4Mark.innerText(),'');
      assert.match(await page.locator('[data-dialog-trigger="game:ps4"] .card-open-control').getAttribute('aria-label'),/^Ouvrir la fiche/);
      assert.match(await cards.first().locator('.game-art-image').getAttribute('src'),/garden\.svg$/);
      if(width===390){
        const columns=()=>page.locator('.gallery-grid').first().evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
        assert.equal(await columns(),2);
        await page.locator('#gallery-appearance summary').click();
        await page.getByRole('radio',{name:'4 colonnes'}).check();
        assert.equal(await columns(),4);
        assert.equal(await cards.first().locator('.card-name-text').isVisible(),false);
        assert.equal(await cards.first().locator('.gallery-marks').isVisible(),false);
        await cards.first().getByRole('button',{name:/Ouvrir la fiche de/}).press('Enter');
        await page.locator('#gallery-sheet-back').click();
        await page.locator('#rgl-mobile-nav').getByRole('button',{name:'Accueil'}).click();
        assert.equal(await page.locator('.rgl-stat-card').count(),4);
        assert.equal(await page.locator('.rgl-spending-total > span').count(),1);
        assert.match(await page.locator('.rgl-spending-total').innerText(),/2\s?812,00\s*€/);
        await page.locator('.rgl-v4-spending summary').click();
        assert.match(await page.locator('.rgl-spending-support dd').first().innerText(),/12/);
        assert.equal(await page.locator('.rgl-spending-support small').last().innerText(),'1 avec prix');
        assert.equal(await page.locator('.topnav-nav').isVisible(),false);
        assert.equal(await page.locator('.rgl-stat-pagination').isVisible(),true);
        await page.locator('.rgl-stat-pagination').getByRole('button',{name:'Ventes',exact:true}).click();
        await page.waitForFunction(()=>{const card=document.querySelector('#rgl-home-panel-sales'),track=document.querySelector('.rgl-stat-track');return card.dataset.current==='true'&&Math.abs(card.offsetLeft-track.scrollLeft)<2;});
        assert.equal(await page.locator('.rgl-stat-card[data-current=true]').count(),1);
        assert.equal(await page.getByRole('button',{name:'Voir les ventes'}).isVisible(),true);
        await page.locator('.rgl-stat-pagination').getByRole('button',{name:'Collection',exact:true}).click();
        const nav=page.locator('#rgl-mobile-nav');
        assert.deepEqual(await nav.getByRole('button').allTextContents(),['Accueil','Collection','Pokédex']);
        assert.equal(await page.locator('#cloud-sync-status').innerText(),'Sync locale');
        assert.equal(await page.locator('#cloud-sync-status').isVisible(),true);
        assert.equal(await page.locator('#home-boards').isVisible(),false);
        assert.match(await page.locator('.rgl-preview-arrivals .arrival-card-date').textContent(),/10\/12\/2026/);
        assert.equal(await page.locator('.rgl-preview-arrivals .game-art-image').count(),1);
        const previewArt=page.locator('.rgl-preview-wishlist .game-art-image');
        await previewArt.scrollIntoViewIfNeeded();
        assert.equal(await previewArt.evaluate(img=>getComputedStyle(img).objectFit),'contain');
        assert.equal(await page.locator('.rgl-preview-wishlist .game-art-backdrop').isVisible(),true);
        const wishlistTile=await page.locator('.rgl-preview-wishlist .board-thumb').boundingBox();
        assert.equal(wishlistTile.width,wishlistTile.height,'Wishlist uses a square even when only a banner is available');
        for(const [name,other] of [['arrivals','wishlist'],['wishlist','arrivals']]){
          await page.locator('.rgl-preview-'+name+' .rgl-preview-heading').click();
          assert.equal(await page.locator('#page-home.rgl-home-list').count(),1);
          assert.equal(await page.locator('#home-boards-switcher').isVisible(),false);
          assert.equal(await page.locator('#home-boards .board.'+name).isVisible(),true);
          assert.equal(await page.locator('#home-boards .board.'+other).isVisible(),false);
          if(name==='arrivals') await page.goBack();
          else await page.locator('#rgl-home-list-back').click();
          assert.equal(await page.locator('#rgl-home-overview').isVisible(),true);
          assert.equal(await page.locator('#home-boards').isVisible(),false);
        }
        const topBefore=await page.evaluate(()=>{
          const spacer=document.createElement('div');
          spacer.id='test-scroll-space';
          spacer.style.height='2400px';
          document.getElementById('page-home').append(spacer);
          window.scrollTo(0,200);
          openArrivalModal();
          return document.getElementById('page-home').getBoundingClientRect().top;
        });
        await page.mouse.move(200,450);
        await page.mouse.wheel(0,1000);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dialog-scroll-lock')),true);
        assert.equal((await page.locator('#page-home').boundingBox()).y,topBefore);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dialog-scroll-lock')),false);
        assert.equal(await page.evaluate(()=>window.scrollY),200);
        await page.locator('#test-scroll-space').evaluate(el=>el.remove());
        await page.locator('#rgl-mobile-nav').getByRole('button',{name:'Collection'}).click();
      }
      const gridBefore=await page.locator('.gallery-grid').first().boundingBox();
      await page.locator('[data-dialog-trigger="game:switch"] .card-open-control').click();
      if(width===1440){
        const overlay=page.locator('#modal-overlay'),box=await overlay.locator('> .modal').boundingBox();
        assert.equal(await overlay.getAttribute('role'),'dialog');
        assert.equal(await overlay.getAttribute('aria-modal'),'true');
        assert.ok(Math.abs((box.x+box.width/2)-width/2)<20,'The sheet is centered');
        assert.equal(await sidebar.evaluate(el=>!!el.closest('[inert]')),true);
        assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dialog-scroll-lock')),true);
        assert.equal((await page.locator('.gallery-grid').first().boundingBox()).width,gridBefore.width,'Opening a sheet does not reflow the gallery');
        await page.locator('#gallery-sheet-back').click();
        assert.equal(await page.locator('[data-dialog-trigger="game:switch"] .card-open-control').evaluate(el=>document.activeElement===el),true);
        // QHD check: more usable width without resetting collection filtering.
        await page.setViewportSize({width:2560,height:1440});
        assert.ok((await sidebar.boundingBox()).width>=419);
        assert.ok((await page.locator('.gallery-grid .card-banner').first().boundingBox()).width>=259);
        await add.click();await page.locator('#add-btn').click();
        assert.ok((await form.locator('> .modal').boundingBox()).width>=790);
        await form.locator('#essentiel-form-close').click();
        await page.setViewportSize({width:1440,height:900});
        await page.locator('[data-dialog-trigger="game:ps4"] .card-open-control').click();
        assert.equal(await page.evaluate(()=>editingId),'ps4');
        await page.locator('#gallery-sheet-back').click();
        await page.locator('[data-dialog-trigger="game:switch"] .card-open-control').click();
        assert.equal(await page.evaluate(()=>editingId),'switch');
      }
      const banner=page.locator('#f-identity-summary .game-art-image');
      assert.match(await banner.getAttribute('src'),/lighthouse\.svg$/);
      const frame=page.locator('#f-identity-summary .identity-thumb');
      const originalBanner=await banner.getAttribute('src');
      await page.route('**/preview-assets/wide-banner.svg',route=>route.fulfill({
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400"><rect width="1200" height="400" fill="#7789ad"/></svg>'
      }));
      const standardBox=await frame.boundingBox();
      assert.ok(Math.abs(standardBox.width / standardBox.height - 16 / 9)<0.02);
      await banner.evaluate(img=>{img.src=new URL('preview-assets/wide-banner.svg',location.href);});
      await page.waitForFunction(()=>document.querySelector('#f-identity-summary .identity-thumb').style.getPropertyValue('--sheet-banner-ratio')==='3');
      const wideBox=await frame.boundingBox();
      assert.ok(Math.abs(wideBox.width-standardBox.width)<1,'A wider banner still fills the sheet');
      assert.ok(Math.abs(wideBox.width/wideBox.height-3)<0.02,'A wider banner reduces the frame height to its own ratio');
      await banner.evaluate((img,src)=>{img.src=src;},originalBanner);
      await page.waitForFunction(()=>document.querySelector('#f-identity-summary .identity-thumb').style.getPropertyValue('--sheet-banner-ratio')!=='3');
      assert.ok((await page.locator('.gallery-sheet-header').boundingBox()).y+(await page.locator('.gallery-sheet-header').boundingBox()).height <= (await banner.boundingBox()).y);
      assert.equal(await page.getByRole('heading',{name:'Mes éditions',exact:true}).count(),1);
      const sheetIdentityBounds=await page.locator('#f-identity-summary').boundingBox(),sheetPurchasesBounds=await page.locator('#gallery-sheet-purchases').boundingBox();
      const sheetWide=await page.evaluate(()=>innerWidth>=1024);
      assert.ok(sheetWide?sheetPurchasesBounds.x>=sheetIdentityBounds.x+sheetIdentityBounds.width:sheetPurchasesBounds.y>=sheetIdentityBounds.y+sheetIdentityBounds.height,'Collection identity and purchases follow the shared layout');
      await page.locator('.gallery-purchase-info').click();
      assert.equal(await page.locator('#f-identity-editor').isVisible(),false);
      const actions=page.locator('#gallery-sheet-actions summary');
      const headerRect=await page.locator('.gallery-sheet-header').boundingBox();
      const actionsRect=await actions.boundingBox();
      assert.ok(actionsRect.x>=headerRect.x+headerRect.width-60);
      await actions.click();
      await page.getByRole('button',{name:'Associer un exemplaire'}).click();
      await page.locator('#gallery-link-panel input').fill('PlayStation');
      assert.equal(await page.locator('#gallery-link-panel option[value="ps4"]').count(),0);
      await page.locator('#gallery-link-panel input').fill('Aster');
      await page.locator('#gallery-link-panel select').first().selectOption('digital');
      await page.locator('#gallery-link-panel select').nth(1).selectOption('termine');
      await page.locator('#gallery-link-panel').getByRole('button',{name:'Associer',exact:true}).click();
      if(width===390){
        assert.equal(await page.locator('.topnav').evaluate(el=>getComputedStyle(el).backdropFilter),'none');
        const sheet=await page.locator('#modal-overlay > .modal').boundingBox();
        assert.equal(sheet.y,0);
        assert.equal(sheet.height,900);
      }
      assert.equal(await page.locator('.gallery-purchase-row').count(),2);
      assert.equal(await page.locator('#f-media-section').isVisible(),false);
      assert.equal(await page.locator('#f-sheet-status .game-sheet-status').innerText(),'Terminé');
      await page.getByRole('button',{name:'Retour',exact:true}).click();
      assert.equal(await cards.count(),3);
      assert.equal(await page.locator('#gallery-display').count(),0);
      if(width===390) await page.locator('#gallery-appearance summary').click();
      await page.locator('#gallery-group').selectOption('media');
      assert.deepEqual(await page.locator('.gallery-group h2').allTextContents(),['Physique','Numérique']);
      assert.equal(await cards.count(),4);
      await page.evaluate(()=>{
        ensurePlatformMeta('Switch').logo=new URL('preview-assets/switch.svg',location.href).href;
      });
      await page.locator('#gallery-group').selectOption('platform');
      assert.equal(await page.locator('.gallery-group h2').filter({hasText:/^Switch$/}).locator('img').count(),1);
      assert.equal(await cards.count(),3);
      await page.evaluate(()=>applyNavigation({page:'collection',media:'all',platform:'Switch'}));
      assert.equal(await page.locator('#gallery-group').inputValue(),'none');
      assert.equal(await page.locator('.gallery-group h2').count(),0);
      await page.evaluate(()=>applyNavigation({page:'collection',media:'all'}));
      assert.equal(await page.locator('#gallery-group').inputValue(),'platform');
      await page.locator('[data-dialog-trigger="game:ps4"] .card-open-control').click();
      assert.equal(await page.locator('.gallery-purchase-row').count(),1);
      await page.getByRole('button',{name:'Retour',exact:true}).click();
      await page.locator('[data-dialog-trigger="game:switch"] .card-open-control').click();
      assert.equal(await page.locator('.gallery-purchase-row').count(),2);
      assert.deepEqual(await page.locator('.gallery-format-heading').allTextContents(),['Édition physique','Édition numérique']);
      assert.equal(await page.locator('#f-identity-summary .gallery-sheet-platform').innerText(),'Switch');
      assert.equal(await page.locator('.gallery-purchase-row .detail-support-icon svg').count(),2);
      assert.equal(await page.locator('.detail-purchase-list > .gallery-purchase-row > .detail-square').count(),2);
      assert.equal(await page.locator('#f-sheet-status > h3').innerText(),'Complétion');
      await page.locator('#f-sheet-status summary').click();
      const abandoned=page.locator('#f-sheet-status').getByRole('button',{name:'Abandonné',exact:true});
      const completed=page.locator('#f-sheet-status').getByRole('button',{name:'Terminé',exact:true});
      assert.notEqual(await abandoned.locator('.gallery-status-symbol').evaluate(el=>getComputedStyle(el).color),await completed.locator('.gallery-status-symbol').evaluate(el=>getComputedStyle(el).color));
      await abandoned.click();
      assert.equal(await page.locator('#f-sheet-status summary').innerText(),'Abandonné');
      assert.equal(await page.evaluate(()=>GAMES.filter(item=>item.gameGroup && item.plateforme==='Switch').every(item=>item.status==='abandonne') && GAMES.find(item=>item.id==='ps4').status==='a_jouer'),true);
      assert.equal(await page.locator('.gallery-purchase-row .gallery-purchase-edit').count(),2);
      await page.locator('#gallery-sheet-actions summary').click();
      const menu=page.locator('#gallery-sheet-actions .sheet-actions-list');
      assert.equal(await menu.getByRole('button',{name:/Dissocier|Mettre en vente|Supprimer/}).count(),0);
      await menu.getByRole('button',{name:'Modifier la fiche'}).click();
      assert.equal(await page.locator('#f-nom').isVisible(),true);
      assert.equal(await page.locator('#f-prix').isVisible(),false);
      assert.equal(await page.locator('#f-square-image').isVisible(),false);
      await page.locator('#f-image-options summary').click();
      assert.equal(await page.locator('#f-square-image').isVisible(),true);
      assert.equal(await page.locator('#f-image').isVisible(),true);
      await page.locator('#f-nom').fill('Chroniques d’Aster — édition');
      await page.locator('#save-btn').click();
      assert.equal(await page.evaluate(()=>GAMES.filter(g=>['switch','digital'].includes(g.id)).every(g=>g.nom==='Chroniques d’Aster — édition')),true);
      const physicalMenu=page.locator('.gallery-purchase-menu').first();
      await physicalMenu.locator('summary').click();
      assert.equal(await physicalMenu.getByRole('button',{name:'Mettre en vente'}).isVisible(),true);
      await physicalMenu.getByRole('button',{name:'Mettre en vente'}).click();
      assert.equal(await page.evaluate(()=>saleEditingId),'switch');
      await page.locator('#sale-cancel').click();
      const digitalMenu=page.locator('.gallery-purchase-menu').last();
      await digitalMenu.locator('summary').click();
      assert.equal(await digitalMenu.getByRole('button',{name:'Mettre en vente'}).count(),0);
      await digitalMenu.getByRole('button',{name:'Modifier cet achat'}).click();
      if(width===390){
        const editor=await page.locator('#modal-overlay > .modal').boundingBox();
        assert.equal(editor.y,0);
        assert.equal(editor.height,900);
        assert.equal(await page.evaluate(()=>document.activeElement.id),'modal-title');
      }
      assert.equal(await page.locator('#f-nom').isVisible(),true);
      assert.equal(await page.locator('#f-prix').isVisible(),true);
      assert.equal(await page.locator('#f-square-image').isVisible(),false);
      await page.locator('#f-image-options summary').click();
      assert.equal(await page.locator('#f-square-image').isVisible(),true);
      assert.equal(await page.locator('#f-edit-purchase-art').isVisible(),false);
      await page.locator('#f-nom').fill('Chroniques d’Aster — numérique');
      await page.locator('#f-prix').fill('2900');
      await page.locator('#save-btn').click();
      assert.deepEqual(await page.evaluate(()=>['switch','digital'].map(id=>GAMES.find(g=>g.id===id).prix)),[12,2900]);
      assert.deepEqual(await page.locator('.gallery-purchase-title').allTextContents(),
        ['Édition physique','Chroniques d’Aster — numérique']);
      await digitalMenu.locator('summary').click();
      await digitalMenu.getByRole('button',{name:'Dissocier cet exemplaire'}).click();
      await page.locator('#confirm-modal-overlay').getByRole('button',{name:'Dissocier',exact:true}).click();
      assert.equal(await page.locator('.gallery-purchase-row').count(),1);
      await page.reload();
      await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.locator('#gallery-group').inputValue(),'platform');
      assert.equal(await page.evaluate(()=>GAMES.find(item=>item.id==='digital').gameGroup),null);
      await page.evaluate(()=>{
        const copies=GAMES.map(item=>['switch','digital'].includes(item.id) ? {...item,gameGroup:'test-switch'} : item);
        commitCollection([...copies,
          {id:'addon',nom:'Extension de test',plateforme:'Nintendo Switch',format:'Numérique',contentType:'dlc'},
          {id:'addon-3ds',nom:'Extension 3DS',plateforme:'3DS',format:'Numérique',contentType:'dlc'},
          {id:'upgrade',nom:'Upgrade de test',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade'}
        ]);
        render();
      });
      await page.locator('[data-dialog-trigger="game:switch"] .card-open-control').click();
      const groups=page.locator('.gallery-purchase-group');
      assert.equal(await groups.count(),3);
      await contextAdd('dlc','Ajouter ou rattacher un DLC');
      const content=page.locator('#collection-content-overlay');
      assert.match(await content.locator('#collection-content-base').innerText(),/Chroniques d’Aster/);
      assert.equal(await content.getByRole('button',{name:/Extension 3DS/}).count(),0);
      await content.getByRole('button',{name:/Extension de test/}).click();
      assert.equal(await page.evaluate(()=>GAMES.find(item=>item.id==='addon').parentId),'switch');
      assert.deepEqual(await groups.locator('h3').allTextContents(),['Mes éditions','DLC rattachés','Mises à niveau']);
      await contextAdd('upgrade','Ajouter ou rattacher une mise à niveau');
      await content.getByRole('button',{name:/Upgrade de test/}).click();
      assert.equal(await page.evaluate(()=>GAMES.find(item=>item.id==='upgrade').parentId),'switch');
      assert.deepEqual(await groups.locator('h3').allTextContents(),['Mes éditions','DLC rattachés','Mises à niveau']);
      assert.equal(await page.locator('.detail-content-block').count(),2);
      await page.screenshot({path:path.join(os.tmpdir(),`jtd-detail-game-${width}.png`)});
      await page.getByRole('button',{name:'Voir Extension de test',exact:true}).click();
      assert.equal(await page.evaluate(()=>editingId),'addon');
      assert.equal(await page.locator('.content-base-link').count(),1);
      const addonMenu=page.locator('#gallery-sheet-actions');
      if(width===1440){
        const modal=await page.locator('#modal-overlay > .modal').boundingBox();
        const body=await page.locator('.collection-sheet-body').boundingBox();
        const back=await page.locator('#gallery-sheet-back').boundingBox();
        const pencil=await addonMenu.locator('summary').boundingBox();
        assert.ok(modal.x+modal.width-body.x-body.width<=32,'Desktop scrollbar stays within the sheet’s visual padding');
        assert.ok(pencil.x+pencil.width<=modal.x+modal.width,'The actions menu fits inside the header');
        assert.ok(back.y-modal.y<=26,'Desktop header controls sit closer to the top');
      }
      await page.screenshot({path:path.join(os.tmpdir(),`jtd-detail-dlc-${width}.png`)});
      await page.getByRole('button',{name:'Modifier ce DLC',exact:true}).click();
      assert.equal(await page.locator('#f-nom').isVisible(),true);
      assert.equal(await page.locator('#f-prix').isVisible(),true);
      assert.equal(await page.locator('#f-edit-hero').isVisible(),false);
      assert.equal(await page.locator('#f-edit-purchase-art').isVisible(),false);
      const iconField=page.locator('#f-square-image');
      const bannerField=page.locator('#f-image');
      await page.locator('#f-image-options summary').click();
      assert.equal(await iconField.isVisible(),true);
      assert.equal(await bannerField.isVisible(),true);
      if(width===1440){
        const icon=await iconField.boundingBox();
        const banner=await bannerField.boundingBox();
        const pane=await page.locator('#modal-overlay > .modal').boundingBox();
        for(const field of [icon,banner]) assert.ok(field.x>=pane.x && field.x+field.width<=pane.x+pane.width, 'Artwork inputs fit in the centered dialog');
        assert.ok(icon.x>=banner.x+banner.width-1 || banner.x>=icon.x+icon.width-1 || icon.y>=banner.y+banner.height-1 || banner.y>=icon.y+icon.height-1, 'Artwork inputs do not overlap');
      }
      const artwork=await page.evaluate(()=>[new URL('preview-assets/garden.svg',location.href).href,new URL('preview-assets/lighthouse.svg',location.href).href]);
      await iconField.fill(artwork[0]);
      await bannerField.fill(artwork[1]);
      await page.locator('#f-nom').fill('Extension de test révisée');
      await page.locator('#f-prix').fill('19,99');
      await page.locator('#save-btn').click();
      assert.deepEqual(await page.evaluate(()=>{
        const {nom,prix,parentId,squareImage,image}=GAMES.find(item=>item.id==='addon');
        return [nom,prix,parentId,squareImage,image];
      }),['Extension de test révisée',19.99,'switch',...artwork]);
      await addonMenu.locator('summary').click();
      await addonMenu.getByRole('button',{name:'Modifier le rattachement',exact:true}).click();
      assert.equal(await page.locator('#f-parent-enabled').isVisible(),true);
      assert.equal(await page.locator('#f-individual-fields').isVisible(),false);
      assert.equal(await page.locator('#f-bundle-fields').isVisible(),false);
      await page.locator('#cancel-btn').click();
      assert.equal(await page.evaluate(()=>editingId),'addon');
      const completion=page.locator('#f-sheet-status .gallery-completion-row');
      assert.equal(await completion.count(),1);
      await completion.locator('summary').click();
      await completion.getByRole('button',{name:'Terminé',exact:true}).click();
      assert.equal(await page.evaluate(()=>GAMES.find(g=>g.id==='addon').status),'termine');
      assert.equal(await page.evaluate(()=>GAMES.find(g=>g.id==='switch').status),'abandonne');
      await page.getByRole('button',{name:'Retour',exact:true}).click();
      assert.equal(await page.evaluate(()=>editingId),'switch','Back from a linked DLC restores the parent fiche');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.detailTarget),'addon');
      assert.match(await page.locator('.detail-content-block').first().innerText(),/Terminé/);
      await page.getByRole('button',{name:'Retour',exact:true}).click();
      const linked=page.locator('[data-dialog-trigger="game:switch"] .gallery-linked');
      assert.deepEqual(await linked.evaluateAll(tags=>tags.map(tag=>tag.getAttribute('aria-label'))),['DLC','Mise à niveau']);
      for(const [media,platform,type,id] of [
        ['all','Nintendo Switch','dlc','addon'],
        ['digital','Switch 2',null,'upgrade']
      ]){
        await page.evaluate(([media,platform,contentType])=>applyNavigation({page:'collection',media,platform,contentType}),[media,platform,type]);
        await page.locator('[data-dialog-trigger="game:'+id+'"] .card-open-control').click();
        assert.equal(await page.evaluate(()=>editingId),id);
        assert.equal(await page.locator('.content-base-link').count(),1);
        assert.equal(await page.locator('#f-sheet-status .gallery-completion-row').count(),id==='addon' ? 1 : 0);
        if(id==='upgrade'){
          assert.match(await page.locator('.detail-platform-route').innerText(),/Origine[\s\S]*Switch[\s\S]*Destination[\s\S]*Switch 2/);
          await page.screenshot({path:path.join(os.tmpdir(),`jtd-detail-upgrade-${width}.png`)});
        }
        await page.getByRole('button',{name:'Retour',exact:true}).click();
      }
      for(const [platform,count] of [['Switch',1],['Switch 2',0]]){
        await page.evaluate(platform=>applyNavigation({page:'collection',media:'physical',platform}),platform);
        assert.equal(await page.locator('[data-dialog-trigger="game:switch"]').count(),count);
      }
      await page.evaluate(()=>{
        closeModal();
        const bundle={id:'bundle',name:'Trilogie du Rivage',prix:29.99,date:'2026-09-30'};
        applyRestoredData(JTDData.normalizeData({games:[
          {id:'jp-copy',nom:'Tactiques du Nord',plateforme:'Switch 2',format:'Physique',gameGroup:'two-copies',japanese:true},
          {id:'ce-copy',nom:'Tactiques du Nord',plateforme:'Switch 2',format:'Physique',gameGroup:'two-copies',collector:true},
          {id:'rivage-1',nom:'Le Rivage I',plateforme:'Switch 2',format:'Numérique',purchaseBundle:bundle},
          {id:'rivage-2',nom:'Le Rivage II',plateforme:'Switch 2',format:'Numérique',purchaseBundle:bundle}
        ]}));
        applyNavigation({page:'collection',media:'all'});
      });
      const grouped = page.locator('[data-dialog-trigger="game:jp-copy"]');
      assert.equal(await grouped.locator('.gallery-marks .japanese-flag').count(),1);
      assert.equal(await grouped.locator('.gallery-marks .star-icon').count(),1);
      assert.deepEqual(await grouped.locator('.gallery-capsule').evaluateAll(capsules=>capsules.map(capsule=>capsule.getAttribute('aria-label'))),['Physique · Japonais','Physique · Collector']);
      assert.equal(await page.locator('[data-dialog-trigger="game:rivage-1"] .gallery-capsule[aria-label="Numérique"]').count(),1);
      assert.equal(await grouped.locator('.card-name svg,.card-name .japanese-flag').count(),0);
      await grouped.locator('.card-name').click();
      assert.deepEqual(await page.locator('.gallery-format-heading').allTextContents(),['Édition japonaise','Édition collector']);
      assert.equal(await page.locator('#f-identity-summary .identity-collector,#f-identity-summary .japanese-flag').count(),0);
      await page.locator('#gallery-sheet-back').click();
      await page.locator('[data-dialog-trigger="game:rivage-1"] .card-name').click();
      await page.locator('.detail-bundle').click();
      const bundleSheet=page.locator('#collection-bundle-overlay');
      assert.match(await bundleSheet.innerText(),/Trilogie du Rivage/);
      assert.equal(await bundleSheet.locator('.detail-related-game').count(),2);
      assert.match(await bundleSheet.locator('.detail-summary-total').innerText(),/29,99/);
      await bundleSheet.getByRole('button',{name:'Retour'}).click();
      await page.locator('.gallery-purchase-edit').click();
      await page.getByRole('button',{name:'Modifier cet achat',exact:true}).click();
      await page.locator('#f-bundle-name').fill('Collection du Rivage');
      await page.locator('#f-bundle-price').fill('32,50');
      await page.locator('#save-btn').click();
      assert.deepEqual(await page.evaluate(()=>GAMES.filter(game=>game.purchaseBundle).map(game=>game.purchaseBundle.prix)),[32.50,32.50]);
      assert.match(await page.locator('.gallery-purchase-row').innerText(),/Collection du Rivage/);
      assert.match(await page.locator('.rgl-spending-support dd').last().textContent(),/32,50\s*€/);
      assert.equal(await page.locator('.rgl-spending-support small').last().textContent(),'1 avec prix');
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      await page.locator('[data-dialog-trigger="game:rivage-2"] .card-name').click();
      assert.match(await page.locator('.gallery-purchase-row').innerText(),/Collection du Rivage/);
      assert.match(await page.locator('.gallery-purchase-row').innerText(),/Inclus dans un bundle/);
      await page.evaluate(()=>{
        closeModal();
        applyRestoredData(JTDData.normalizeData({games:[
          {id:'base',gameGroup:'test-editions',nom:'Rive nord',plateforme:'Switch 2',format:'Physique'},
          {id:'digital-base',gameGroup:'test-editions',nom:'Rive nord',plateforme:'Switch 2',format:'Numérique',japanese:true},
          {id:'linked-dlc',parentId:'digital-base',nom:'Extension rattachée',plateforme:'Switch 2',format:'Numérique',contentType:'dlc'},
          {id:'linked-upgrade',parentId:'base',nom:'Mise à niveau rattachée',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade'},
          {id:'standalone',nom:'Extension indépendante',plateforme:'Switch 2',format:'Numérique',contentType:'dlc'},
          {id:'standalone-upgrade',nom:'Mise à niveau indépendante',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade'}
        ]}));
        applyNavigation({page:'collection',media:'all'});
      });
      if(width===390) await filters.click();
      const visibleIds=()=>cards.evaluateAll(items=>items.map(item=>item.dataset.dialogTrigger).sort());
      await sidebar.getByRole('button',{name:'DLC indépendants',exact:true}).click();
      assert.deepEqual(await visibleIds(),['game:standalone']);
      await sidebar.getByRole('button',{name:'Mises à niveau indépendantes',exact:true}).click();
      assert.deepEqual(await visibleIds(),['game:standalone','game:standalone-upgrade']);
      await sidebar.getByRole('button',{name:'DLC indépendants',exact:true}).click();
      await sidebar.getByRole('button',{name:'Mises à niveau indépendantes',exact:true}).click();
      await sidebar.getByRole('button',{name:'Contient des DLC',exact:true}).click();
      await sidebar.getByRole('button',{name:'Contient une mise à niveau',exact:true}).click();
      assert.deepEqual(await visibleIds(),['game:base']);
      if(width===390) await sidebar.getByRole('button',{name:'Fermer les filtres'}).click();
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.deepEqual(await visibleIds(),['game:base']);
      await page.getByRole('button',{name:'Retirer Contient des DLC'}).click();
      assert.equal(await page.getByRole('button',{name:'Retirer Contient une mise à niveau'}).count(),1);
      assert.equal(await page.evaluate(()=>GAMES.find(game=>game.id==='linked-dlc').parentId),'digital-base');
      await page.locator('[data-dialog-trigger="game:base"] .card-open-control').click();
      await contextAdd('edition','Ajouter un exemplaire');
      assert.equal(await page.locator('#f-nom').inputValue(),'Rive nord');
      await page.locator('#f-prix').fill('13,50');
      await page.locator('#save-btn').click();
      assert.equal(await page.locator('.gallery-purchase-group').first().locator('.gallery-purchase-row').count(),3);
      assert.match(await page.locator('.detail-summary-total').innerText(),/13,50/);
      assert.equal(await page.evaluate(()=>GAMES.filter(game=>game.gameGroup==='test-editions').length),3);
      await page.evaluate(()=>{
        closeModal(); openModal(null);
        setCollectionContentPlatform('Switch 2');
        const field=id=>document.getElementById(id);
        field('f-media').value='physical';updateDigitalFields();
        field('f-nom').value='Lot physique';
        field('f-purchase-mode').value='bundle';updateBundleVisibility();
        field('f-bundle-add').click();
        field('f-bundle-name').value='Bundle mixte test';
        field('f-bundle-price').value='40,50';
        field('f-bundle-source').value='Enseigne test';
        field('f-bundle-stage').click();
      });
      assert.equal(await page.locator('#f-bundle-staged li').count(),1);
      assert.equal(await page.evaluate(()=>GAMES.some(game=>game.nom==='Lot physique')),false);
      await page.evaluate(()=>{
        document.getElementById('f-media').value='digital';updateDigitalFields();
        document.getElementById('f-nom').value='Lot numérique';
        document.getElementById('f-japanese').checked=true;
        document.getElementById('save-btn').click();
      });
      assert.deepEqual(await page.evaluate(()=>{
        const games=GAMES.filter(game=>game.purchaseBundle?.name==='Bundle mixte test');
        const restored=JTDData.normalizeData({games}).games;
        return [restored.map(game=>game.format),restored[1]?.japanese,restored[0]?.purchaseBundle.source,JTDData.purchaseTotal(JTDData.uniquePurchases(restored))];
      }),[['Physique','Numérique'],true,'Enseigne test',40.50]);
      assert.deepEqual(errors,[]);
      await context.close();
    }
    const journalServer=createSandboxServer({journal:true,gallery:true});
    await new Promise(resolve=>journalServer.listen(0,'127.0.0.1',resolve));
    try{
      for(const width of [390,1440]){
        const context=await sandboxContext(browser,{viewport:{width,height:900}});
        const page=await context.newPage();
        await page.goto('http://127.0.0.1:'+journalServer.address().port+'/#collection');
        await page.locator('#app-shell').waitFor({state:'visible'});
        await page.evaluate(()=>{
          const game={id:'linked-game',nom:'Jeu lié',plateforme:'Switch',format:'Physique',status:'a_jouer',gameGroup:'links'};
          applyRestoredData(JTDData.normalizeData({games:[
            game,{...game,id:'free-copy',format:'Numérique'},
            {...game,id:'free-game',gameGroup:null,nom:'Jeu libre'},
            {...game,id:'linked-dlc',gameGroup:null,parentId:game.id,nom:'Extension liée',format:'Numérique',contentType:'dlc'},
            {...game,id:'upgrade',gameGroup:null,parentId:game.id,nom:'Mise à niveau',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade'}
          ],journal:[{regalJournal:2,entries:[
            {id:'old',group:'completed',collectionId:game.id,name:'Jeu lié',date:'2025-01-01',completion:'finished',comment:'Ancienne entrée'},
            {id:'right',group:'completed',collectionId:game.id,name:'Jeu lié',date:'2026-01-01',completion:'finished',comment:'Entrée de progression attendue'},
            {id:'dlc',group:'completed',collectionId:'linked-dlc',name:'Extension liée',date:'2026-02-01',completion:'finished'},
            {id:'playing',group:'playing',collectionId:'free-game',name:'Jeu libre'}
          ]}]}));
          applyNavigation({page:'collection',media:'all'});
        });
        const open=id=>page.locator('[data-dialog-trigger="game:'+id+'"] .card-open-control').click();
        const head=page.locator('#modal-overlay .gallery-sheet-header');
        const assertSurface=async()=>{
          for(const node of [head,page.locator('#modal-overlay > .modal'),...(width===390?[page.locator('#modal-overlay')]:[])]){
            assert.equal(await node.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(32, 32, 32)');
          }
        };
        const status=page.locator('#f-sheet-status');
        const sidebar=page.locator('#collection-sidebar');
        if(width===390) await page.locator('#global-filter-toggle').click();
        await sidebar.getByRole('button',{name:'Switch',exact:false}).first().click();
        const gamesFilter=sidebar.getByRole('button',{name:'Jeux',exact:true});
        await gamesFilter.click();
        for(const row of await sidebar.locator('.plat-item[aria-pressed="true"],.toggle-chip[aria-pressed="true"]').all()){
          assert.deepEqual(await row.evaluate(el=>{
            const marker=getComputedStyle(el,'::before');
            return [getComputedStyle(el).boxShadow,marker.borderRadius,marker.width];
          }),['none','0px','2px']);
        }
        await page.screenshot({path:path.join(os.tmpdir(),'regal-filter-'+width+'.png')});
        await gamesFilter.click();
        if(width===390) await page.getByRole('button',{name:'Fermer les filtres'}).click();
        await open('free-game');
        await assertSurface();
        assert.equal(await status.getByRole('button',{name:'Journal'}).count(),0);
        const icon=status.locator('.detail-progress-icon');
        const original=await icon.innerHTML();
        await status.locator('summary').click();
        await status.getByRole('button',{name:'Abandonné',exact:true}).hover();
        assert.equal(await icon.innerHTML(),original);
        await page.screenshot({path:path.join(os.tmpdir(),'regal-progression-libre-'+width+'.png')});
        await status.getByRole('button',{name:'Abandonné',exact:true}).click();
        assert.notEqual(await icon.innerHTML(),original);
        await page.locator('#gallery-sheet-back').click();
        await page.evaluate(()=>{setStatus('linked-game','multi');setStatus('linked-dlc','multi');setStatus('free-copy','multi');});
        assert.deepEqual(await page.evaluate(()=>['linked-game','linked-dlc','free-copy'].map(id=>GAMES.find(g=>g.id===id).status)),['a_jouer','a_jouer','multi']);
        await page.reload();
        await page.locator('#app-shell').waitFor({state:'visible'});
        assert.equal(await page.evaluate(()=>GAMES.find(g=>g.id==='free-game').status),'abandonne');
        await open('linked-game');
        await assertSurface();
        assert.equal(await status.locator('summary').count(),0);
        assert.equal(await status.locator('.detail-progress-status').innerText(),'Terminé');
        const addon=page.locator('.detail-content-block').filter({hasText:'Extension liée'});
        assert.equal(await addon.locator('.gallery-completion-menu').count(),0);
        await addon.getByRole('button',{name:'Voir Extension liée',exact:true}).click();
        await assertSurface();
        assert.equal(await status.getByRole('button',{name:'Journal'}).isVisible(),true);
        await page.locator('#gallery-sheet-back').click();
        await page.getByRole('button',{name:'Voir Mise à niveau',exact:true}).click();
        await assertSurface();
        assert.equal(await status.locator('.gallery-completion-row').count(),0);
        await page.locator('#gallery-sheet-back').click();
        await page.screenshot({path:path.join(os.tmpdir(),'regal-progression-liee-'+width+'.png')});
        await status.getByRole('button',{name:'Journal'}).click();
        assert.match(await page.locator('#journal-dialog-body').innerText(),/Entrée de progression attendue/);
        await context.close();
      }
    }finally{journalServer.close();}
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
