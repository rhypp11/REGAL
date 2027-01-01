const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {createSandboxServer,sandboxContext} = require('./sandbox.cjs');

// The sandbox server forces preview mode, never authenticates, and blocks remote requests.
const server=createSandboxServer({journal:true,gallery:true});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.JTD_CHROME,headless:true,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[2560,1440],[1920,1080],[1440,810],[1024,768],[390,844],[320,760]]){
      const context=await sandboxContext(browser,{viewport:{width,height},colorScheme:'dark'});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      try{
        await page.goto('http://127.0.0.1:'+server.address().port);
        await page.locator('#app-shell').waitFor({state:'visible'});
        await page.evaluate(()=>{
          const asset=name=>new URL('preview-assets/'+name+'.svg',location.href).href;
          const art={image:asset('garden'),squareImage:asset('lighthouse'),squareImageFit:'cover'};
          // Distinct fixtures for the four recent purchases: all artwork paths, not just the thumbnail shell.
          const purchase={plateforme:'Switch 2',format:'Physique'};
          GAMES.unshift(
            {...purchase,id:'recent-contain',nom:'Achat démo contain',date:'2099-12-04',squareImage:asset('garden'),squareImageFit:'contain'},
            {...purchase,id:'recent-cover',nom:'Achat démo cover',date:'2099-12-03',squareImage:asset('lighthouse'),squareImageFit:'cover'},
            {...purchase,id:'recent-banner',nom:'Achat démo bannière',date:'2099-12-02',image:asset('mountains'),imageFit:'cover'},
            {...purchase,id:'recent-fallback',nom:'Achat démo sans image',date:'2099-12-01'}
          );

          ARRIVALS=[
            {id:'a-exact',nom:'Arrivage exact fictif',plateforme:'Switch 2',date:'2027-06-15',prix:59.90,source:'Boutique démo',...art},
            {id:'a-month',nom:'Arrivage au mois fictif',plateforme:'PC',date:'2027-07',prix:0,...art},
            {id:'a-none',nom:'Arrivage sans date fictif',plateforme:'PC',...art}
          ];
          WISHLIST=[
            {id:'w-exact',nom:'Sortie exacte fictive',plateforme:'Switch 2',date:'2027-08-22',wishlistTags:['collection','play'],...art},
            {id:'w-month',nom:'Sortie au mois fictive',plateforme:'PC',date:'2027-09',wishlistTags:['collection','play'],...art},
            {id:'w-none',nom:'Sortie indéterminée fictive',plateforme:'PC',date:'TBD',wishlistTags:[],...art}
          ];
          renderArrivals();renderWishlist();window.RGLHome?.refresh();goToPage('home');
        });
        const mobile=width<=820;
        const carousel=page.locator('.rgl-stat-track');
        const panelNav=page.locator('.rgl-stat-pagination');
        const selectSlide=async key=>{
          await panelNav.locator('button[aria-controls~="rgl-home-panel-'+key+'"]').click();
          await page.waitForFunction(key=>{
            const track=document.querySelector('.rgl-stat-track'),card=document.getElementById('rgl-home-panel-'+key);
            const t=track.getBoundingClientRect(),r=card.getBoundingClientRect();
            return card.dataset.current==='true' && r.left>=t.left-2 && r.right<=t.right+2;
          },key);
        };
        assert.equal(await carousel.locator('.rgl-stat-card').count(),3);
        assert.equal(await carousel.locator('.rgl-stat-card[data-current=true]').count(),mobile?1:3);
        assert.equal(await panelNav.locator('button').count(),mobile?3:0);
        const initialHeight=(await carousel.boundingBox()).height;
        if(mobile){
          assert.equal(await panelNav.locator('button[aria-current=true]').getAttribute('aria-controls'),'rgl-home-panel-collection');
          assert.equal(await carousel.evaluate(el=>getComputedStyle(el).scrollSnapType),'x mandatory');
          const heights=await carousel.locator('.rgl-stat-card').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
          assert.ok(Math.max(...heights)-Math.min(...heights)<1,'Every mobile carousel card has the same height');
        }else{
          assert.equal(await page.locator('.rgl-carousel-controls').isVisible(),false);
          assert.equal(await carousel.evaluate(el=>getComputedStyle(el).overflowY),'visible');
          const columns=await carousel.locator('.rgl-home-column').evaluateAll(columns=>columns.map(col=>{const r=col.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
          assert.ok(columns.length===3&&columns[0].x<columns[1].x&&columns[1].x<columns[2].x);
          assert.ok(new Set(columns.map(col=>Math.round(col.y))).size===1);
          assert.ok(Math.max(...columns.map(col=>col.h))-Math.min(...columns.map(col=>col.h))<2,'Desktop panels align at the bottom');
          assert.ok(Math.max(...columns.map(col=>col.w))-Math.min(...columns.map(col=>col.w))<2,'Desktop has three balanced columns');
        }
        assert.ok((await page.locator('#page-home .home-heading').boundingBox()).height<=1,'No redundant home title row');
        assert.equal(await page.evaluate(()=>document.documentElement.dataset.environment),'sandbox');
        const homePlaying=page.locator((mobile?'#rgl-home-overview':'#home-boards')+' .rgl-dashboard-playing .rgl-dashboard-tile').first();
        const activeGeometry=await homePlaying.locator('.board-thumb').boundingBox();
        assert.ok(activeGeometry && Math.abs(activeGeometry.width-activeGeometry.height)<1);
        assert.ok(mobile?Math.abs(activeGeometry.width-68)<1:activeGeometry.width>=79&&activeGeometry.width<=89,'Playing artwork stays bounded');
        assert.equal(await homePlaying.locator('strong').evaluate(el=>el.nextElementSibling?.classList.contains('rgl-activity-platform')),true);

        if(mobile){await selectSlide('collection');assert.ok(Math.abs((await carousel.boundingBox()).height-initialHeight)<1,'Carousel height does not jump to purchases');}
        const recent=page.locator('#rgl-home-panel-purchases .rgl-dashboard-tile');
        assert.equal(await recent.count(),4);
        for(const tile of await recent.all()){
          const layout=await tile.evaluate(el=>{
            const art=el.querySelector('.board-thumb').getBoundingClientRect(),copy=el.lastElementChild.getBoundingClientRect(),row=el.getBoundingClientRect();
            return {width:art.width,height:art.height,gap:copy.x-art.right,copyRight:copy.right,rowRight:row.right};
          });
          assert.ok(Math.abs(layout.width-48)<1&&Math.abs(layout.height-layout.width)<1,'Recent purchase art is compact and square at '+width+'px');
          assert.ok(layout.gap>=0&&layout.gap<=12&&layout.copyRight<=layout.rowRight+1,'Recent purchase text sits beside its artwork');
        }
        for(const [index,fit] of [[0,'contain'],[1,'cover'],[2,'contain']]){
          const frame=recent.nth(index).locator('.board-thumb');
          await frame.scrollIntoViewIfNeeded();
          const art=await frame.evaluate(el=>{
            const foreground=el.querySelector('.game-art-image'), backdrop=el.querySelector('.game-art-backdrop');
            const r=el.getBoundingClientRect(), f=foreground.getBoundingClientRect();
            const style=getComputedStyle(foreground), bg=getComputedStyle(backdrop);
            return {square:Math.abs(r.width-r.height)<1,
              aligned:Math.abs(r.x-f.x)<1&&Math.abs(r.y-f.y)<1&&Math.abs(r.width-f.width)<1&&Math.abs(r.height-f.height)<1,
              fit:style.objectFit,transform:style.transform, backdropPosition:bg.position, backdropDisplay:bg.display};
          });
          assert.ok(art.square&&art.aligned,'The foreground fills its frame without cutting or swapping halves: '+width+'px');
          assert.equal(art.fit,fit);
          assert.equal(art.transform,'none');
          assert.equal(art.backdropPosition,'absolute','Backdrop never participates in thumbnail flex layout');
          assert.equal(art.backdropDisplay==='none',fit==='cover');
        }
        assert.equal(await recent.nth(3).locator('.game-art-image').count(),0);
        assert.equal(await recent.nth(3).locator('.board-image-fallback').isVisible(),true);
        if(mobile){
          await selectSlide('journal');
          assert.equal(await carousel.locator('[data-home-panel=collection]').getAttribute('data-current'),'false');
          assert.ok(Math.abs((await carousel.boundingBox()).height-initialHeight)<1,'Carousel height does not jump to Journal');
          assert.ok(Math.abs((await carousel.boundingBox()).height-initialHeight)<1,'Carousel height does not jump to recent games');
        }
        assert.equal(await page.locator('#rgl-home-panel-catalogued .journal-completion-badge').first().isVisible(),true);
        assert.equal(await page.locator('#rgl-home-panel-catalogued .rgl-report').count(),0,'Only one journal link in the whole carousel');
        assert.equal(await page.locator('#rgl-home-panel-journal .rgl-stat-journal-link').count(),1);
        if(mobile){
          await carousel.focus();
          await page.keyboard.press('ArrowRight');
          await page.waitForFunction(()=>document.querySelector('#rgl-home-panel-sales').dataset.current==='true');
          assert.ok(Math.abs((await carousel.boundingBox()).height-initialHeight)<1,'Carousel height does not jump to sales');
        }
        assert.equal(await page.getByRole('button',{name:'Voir les ventes'}).isVisible(),true);
        await page.getByRole('button',{name:'Voir les ventes'}).click();
        assert.equal(await page.locator('#page-cemetery').isVisible(),true);
        await page.evaluate(()=>goToPage('home'));
        if(mobile){
          await selectSlide('collection');
          const section=await page.locator('.rgl-home-carousel').boundingBox();
          const playing=await page.locator('.rgl-home-previews .rgl-dashboard-playing').boundingBox();
          assert.ok(playing.y>=section.y+section.height+20,'Carousel is separated from current games');
          // Simulate native swiping by scrolling to a snap point, not clicking a tab.
          await carousel.evaluate(el=>el.scrollTo({left:el.querySelector('[data-home-panel=journal]').offsetLeft,behavior:'instant'}));
          await page.waitForFunction(()=>document.querySelector('#rgl-home-panel-journal').dataset.current==='true');
          assert.equal(await panelNav.locator('button[aria-current=true]').getAttribute('aria-controls'),'rgl-home-panel-journal');
          await selectSlide('collection');
        }

        const arrivalCard=mobile?page.locator('.rgl-preview-arrivals .rgl-preview-row').filter({hasText:'Arrivage exact fictif'}):page.locator('#arrivals-rows [data-id=a-exact] .board-row-open');
        if(mobile){
          for(const row of await page.locator('.rgl-preview-arrivals .rgl-preview-row').all()){
            const layout=await row.evaluate(el=>{
              const art=el.querySelector('.board-thumb').getBoundingClientRect(),copy=el.querySelector('.arrival-card-info'),r=copy.getBoundingClientRect(),style=getComputedStyle(copy);
              return {gap:r.x-art.right,column:style.gridColumnStart,columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,alignment:style.textAlign,children:[...copy.children].map(child=>Math.abs(child.getBoundingClientRect().x-r.x)<1)};
            });
            assert.equal(layout.columns,2,'Arrival preview must not create an implicit third column');
            assert.equal(layout.column,'2');
            assert.ok(layout.gap>=8&&layout.gap<=12&&layout.children.every(Boolean),'All arrival labels align immediately beside the artwork');
            assert.equal(layout.alignment,'left');
          }
        }
        await arrivalCard.click();
        const arrivalSheet=page.locator('#arrival-modal-overlay');
        await arrivalSheet.waitFor({state:'visible'});
        assert.deepEqual(await arrivalSheet.locator('.arrival-read-section h3').allTextContents(),['Livraison','Édition','Achat']);
        assert.match(await arrivalSheet.locator('#a-context-summary').innerText(),/En attente[\s\S]*15\/06\/2027[\s\S]*Physique[\s\S]*59,90[\s\S]*Boutique démo/);
        const wide=width>=1024;
        const arrivalArt=await arrivalSheet.locator(wide?'#a-identity-summary .universal-sheet-banner':'#a-identity-summary .identity-thumb').boundingBox();
        assert.ok(Math.abs(arrivalArt.width/arrivalArt.height-(wide?16/9:1))<0.03);
        assert.ok((await arrivalSheet.locator('#a-identity-summary .game-art-image:visible').getAttribute('src')).endsWith(wide?'garden.svg':'lighthouse.svg'));
        const arrivalContext=await arrivalSheet.locator('#a-context-summary').boundingBox();
        assert.ok(wide?arrivalContext.x>=arrivalArt.x+arrivalArt.width:arrivalContext.y>=arrivalArt.y+arrivalArt.height,'Arrival context follows the responsive identity');
        assert.equal(await arrivalSheet.locator('#a-received-btn').isVisible(),true);
        assert.equal(await arrivalSheet.locator('.board-sheet-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
        await arrivalSheet.locator('#a-sheet-actions summary').click();
        await arrivalSheet.locator('#a-edit-sheet').click();
        assert.deepEqual(await arrivalSheet.locator('.essentiel-board-title').allTextContents(),['Identité','Édition','Achat','Livraison','Illustrations']);
        assert.equal(await arrivalSheet.locator('#a-identity-editor .essentiel-board-card').first().locator('#a-plateforme').count(),1);
        await arrivalSheet.locator('#a-prix').fill('12,34');
        await arrivalSheet.locator('#a-cancel-btn').click();
        await page.getByRole('button',{name:'Abandonner',exact:true}).click();
        assert.match(await arrivalSheet.locator('#a-context-summary').innerText(),/59,90/);
        await arrivalSheet.locator('#a-back-btn').click();
        assert.equal(await arrivalSheet.isVisible(),false);
        if(!mobile){
          const positions=await page.evaluate(()=>{
            const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,width:r.width};};
            return [rect('#rgl-home-overview'),rect('#arrivals-board'),rect('#home-boards .board.wishlist')];
          });
          assert.ok(positions[1].x<positions[2].x,'Arrivals precede wishlist');
          assert.ok(positions[0].y<positions[1].y,'Statistics are above the dashboard');
          assert.equal(await page.locator('#arrivals-rows .board-row').count(),3);
          assert.equal(await page.locator('#wishlist-rows .board-row[data-id^=w-]').count(),3);
          for(const selector of ['#arrivals-rows .board-thumb','#wishlist-rows .board-thumb']){
            const thumb=await page.locator(selector).first().evaluate(el=>{const r=el.getBoundingClientRect();return {w:r.width,h:r.height,source:el.querySelector('.game-art-image')?.getAttribute('src')};});
            assert.ok(Math.abs(thumb.w-thumb.h)<1,'Board artwork is square: '+selector);
            assert.ok((thumb.source||'').endsWith('lighthouse.svg'),'The square artwork takes priority');
          }
          assert.equal(await page.locator('#arrivals-rows [data-id="a-exact"] .board-date-reminder').count(),0);
          assert.match(await page.locator('#arrivals-rows [data-id="a-month"] .board-date-reminder').innerText(),/juillet/i);
          assert.equal(await page.locator('#wishlist-rows [data-id="w-exact"] .wishlist-release-date').count(),0);
          assert.equal(await page.locator('#wishlist-rows [data-id="w-exact"] .calendar-day').count(),1);
          assert.match(await page.locator('#wishlist-rows [data-id="w-month"] .wishlist-release-date').innerText(),/septembre/i);
          assert.equal(await page.locator('#home-boards .wishlist-filters').isVisible(),false);
          assert.equal(await page.locator('#wishlist-rows .board-row[data-id^=w-]').count(),3);
          assert.equal(await page.locator('#wishlist-rows [data-id=w-none] .wishlist-tags').count(),0);
          for(const selector of ['.home-app','.home-main','#rgl-home-overview','#home-boards','.rgl-dashboard-main','#arrivals-rows','#wishlist-rows']){
            const pane=page.locator('#page-home '+selector);
            assert.equal(await pane.evaluate(el=>getComputedStyle(el).overflowY),'visible','No nested vertical scroller: '+selector);
          }
          // Force a long list, and verify scrolling anywhere moves the document rather than a dashboard pane.
          await page.evaluate(()=>{
            const spacer=document.createElement('div');
            spacer.id='home-scroll-fixture';
            spacer.style.height='2000px';
            document.querySelector('#arrivals-rows').append(spacer);
            window.scrollTo({top:750,behavior:'instant'});
          });
          assert.ok(await page.evaluate(()=>scrollY>=700),'Long arrivals scroll with the page');
          assert.equal(await page.locator('#arrivals-rows').evaluate(el=>el.scrollTop),0);
          await page.evaluate(()=>{document.querySelector('#home-scroll-fixture').remove();window.scrollTo({top:0,behavior:'instant'});});
          await page.evaluate(()=>goToPage('journal'));
          assert.equal(await page.locator('#journal-catalogue,[data-journal-tab=release]').count(),0);
          const playing=page.locator('[data-journal-drop=playing]'), backlog=page.locator('[data-journal-drop=backlog]');
          assert.ok(await playing.isVisible() && await backlog.isVisible());
          const journalArt=await playing.locator('.journal-play-card > .board-thumb').first().boundingBox();
          const backlogArt=await backlog.locator('.journal-play-card > .board-thumb').first().boundingBox();
          assert.ok(Math.abs(journalArt.width-activeGeometry.width)<1,'Same artwork size on Home and Journal');
          assert.ok(backlogArt.width<journalArt.width,'Backlog is more compact');

          const upper=await playing.boundingBox(), lower=await backlog.boundingBox();
          assert.ok(lower.y>=upper.y+upper.height+8,'Separate cards with a visible gap');
          assert.equal(await page.locator('#journal-side').evaluate(el=>getComputedStyle(el).overflowY),'visible');
        }else{
          assert.equal(await page.locator('#home-boards').isVisible(),false,'Home keeps its preview-first mobile route');
          assert.equal(await page.locator('.rgl-preview-arrivals .rgl-preview-row').count(),2);
          assert.equal(await page.locator('.rgl-preview-wishlist .rgl-preview-row').count(),3);
          assert.equal(await page.locator('.rgl-mobile-nav').isVisible(),true);
          const thumbs=await page.locator('.rgl-home-previews .board-thumb').evaluateAll(elements=>elements.map(el=>{const r=el.getBoundingClientRect();return Math.abs(r.width-r.height)<1;}));
          assert.ok(thumbs.every(Boolean),'All mobile previews use square art');
          assert.ok((await page.locator('.rgl-preview-arrivals').innerText()).includes('Arrivage exact fictif'),'Mobile preview retains arrival details');
          await page.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
          assert.equal(await page.locator('#home-boards .board.wishlist').isVisible(),true);
          await page.locator('#rgl-home-list-back').click();
          assert.equal(await page.locator('.rgl-preview-arrivals').isVisible(),true);
          await page.evaluate(()=>goToPage('journal'));
          const tabs=page.locator('.journal-mobile-views');
          assert.equal(await tabs.locator('button').count(),4);
          assert.deepEqual(await tabs.locator('button').allTextContents(),['Résumé','Historique','En cours','À faire']);
          assert.equal(await page.locator('#journal-catalogue,[data-journal-tab=release]').count(),0);
          await tabs.getByRole('button',{name:'En cours',exact:true}).click();
          assert.equal(await page.locator('#journal-playing').isVisible(),true);
          const journalArt=await page.locator('#journal-playing .journal-play-card > .board-thumb').first().boundingBox();
          assert.ok(Math.abs(journalArt.width-activeGeometry.width)<1,'Same mobile artwork size');

          assert.equal(await page.locator('#journal-backlog').isVisible(),false);
          await tabs.getByRole('button',{name:'À faire',exact:true}).click();
          assert.equal(await page.locator('#journal-playing').isVisible(),false);
          assert.equal(await page.locator('#journal-backlog').isVisible(),true);
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'No horizontal overflow');
        if(process.env.HOME_V2_CAPTURES) await page.screenshot({path:path.join(process.env.HOME_V2_CAPTURES,'accueil-v2-'+width+'.png'),fullPage:true});
        await page.evaluate(()=>goToPage('pokedex'));
        await page.waitForFunction(()=>!document.getElementById('add-pokedex-btn').disabled);
        await page.evaluate(()=>document.getElementById('add-pokedex-btn').click());
        const dex=page.locator('#dex-editor-overlay');
        await dex.waitFor({state:'visible'});
        assert.deepEqual(await dex.locator('.essentiel-board-title').allTextContents(),['Nom du suivi','Catalogue']);
        await dex.locator('[data-dex-choice="home-shiny"]').click();
        assert.equal(await dex.locator('[data-dex-choice="home-shiny"]').getAttribute('aria-pressed'),'true');
        await dex.getByRole('button',{name:'Fermer',exact:true}).click();
        assert.equal(await dex.isVisible(),false);
        if(!mobile){
          await page.evaluate(()=>{
            POKEDEX_TRACKERS=[{id:'pokedex-layout',catalogId:'home',name:'Suivi fictif',states:{1:1,2:2}}];
            refreshPokedex();
          });
          await page.locator('[data-tracker="pokedex-layout"]').click();
          const summary=page.locator('.dex-summary');
          const detail=page.locator('#dex-detail');
          const statsArea=await summary.boundingBox(), layout=await detail.boundingBox();
          const boxes=await page.locator('.dex-content').boundingBox();
          assert.ok(statsArea.x>=layout.x+12 && statsArea.y>=layout.y+12,'Statistics keep an outer gutter');
          assert.ok(boxes.x>=statsArea.x+statsArea.width+12,'Rounded panel is separated from boxes');
          assert.ok(parseFloat(await summary.evaluate(el=>getComputedStyle(el).borderTopLeftRadius))>=16);
          assert.equal(await summary.evaluate(el=>getComputedStyle(el).overflowY),'visible');
          assert.equal(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
          assert.equal(await page.locator('.dex-content').evaluate(el=>getComputedStyle(el).overflowY),'visible');
          await page.locator('#dex-back').click();
        }
        await page.evaluate(()=>goToPage('cemetery'));
        assert.ok((await page.locator('#page-cemetery .cemetery-title-row').boundingBox()).height<=1,'No redundant sales title row');
        assert.equal(await page.locator('#cemetery-view-controls > #global-filter-toggle').count(),1);
        assert.equal(await page.locator('#cemetery-view-controls > #global-filter-toggle').isVisible(),width<=1100);
        assert.deepEqual(errors,[]);
        console.log('PASS Accueil V2 sandbox',width,'dark');
      }finally{await context.close();}
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
