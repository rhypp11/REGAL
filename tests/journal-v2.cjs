const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');

const server=createSandboxServer({journal:true,gallery:true});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.JTD_CHROME,headless:true});
  try{
    for(const [width,height] of [[1920,1080],[1440,810],[390,844],[320,760],[2560,1440]]){
      const context=await sandboxContext(browser,{viewport:{width,height}});
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const origin='http://127.0.0.1:'+server.address().port;
      await page.route('https://raw.githubusercontent.com/Ephellon/game-store-catalog/main/**',route=>{
        const url=route.request().url();
        const rows=url.includes('/psn/a.json')?[{type:'game',name:'Astro Bot',platforms:['PS5'],rating:'Full Game',image:'https://image.api.playstation.com/example.png'}]:
          url.includes('/steam/m.json')?[{type:'game',name:'Muramasa',uuid:'123',image:'https://cdn.cloudflare.steamstatic.com/steam/apps/123/header.jpg'}]:[];
        return route.fulfill({json:rows,headers:{'access-control-allow-origin':'*'}});
      });
      await page.route('https://cdn.cloudflare.steamstatic.com/steam/apps/123/library_600x900.jpg',route=>route.fulfill({
        contentType:'image/png',path:path.join(__dirname,'..','logo-regal-192.png')
      }));
      await page.route('**/switch-catalog/**',route=>{
        const file=new URL(route.request().url()).pathname.split('/').pop();
        return route.fulfill({json:file==='manifest.json'?[]:file==='nintendo-fr-manifest.json'?['fixture.json']:[
          ['0400000000000000','Atelier fictif','a'.repeat(64),'','Switch 2']
        ]});
      });
      await page.goto(origin+'/#journal');
      await page.locator('#app-shell').waitFor();
      const year=await page.evaluate(()=>{
        const year=new Intl.DateTimeFormat('sv-SE').format(new Date()).slice(0,4);
        const base={group:'completed',platform:'Switch 2',format:'physical',access:'owned',completion:'finished',squareImage:new URL('preview-assets/garden.svg',location.href).href};
        applyRestoredData(JTDData.normalizeData({games:[{id:'owned-game',nom:'Chroniques d’Aster',plateforme:'Switch 2',format:'Physique',squareImage:base.squareImage}],platformMeta:{'PlayStation 5':{color:'#444444'},'Switch 2':{logo:new URL('preview-assets/switch.svg',location.href).href,color:'#C4342B'},PC:{logo:new URL('preview-assets/pc.svg',location.href).href,color:'#4F7CD9'}},wishlist:[{id:'release',nom:'Solaria',plateforme:'Switch 2',date:(Number(year)+1)+'-12-30',wishlistTags:['play','collection']},{id:'old-import',nom:'Sortie importée',plateforme:'Switch 2',date:(Number(year)+1)+'-09'},{id:'ambiguous',nom:'Intention inconnue',plateforme:'PC',date:(Number(year)+1)+'-11'}],journal:[{regalJournal:2,entries:[
          {...base,id:'legacy-release',group:'release',name:'Sortie importée',date:(Number(year)+1)+'-09'},
          {...base,id:'a',name:'Chroniques d’Aster',collectionId:'owned-game',date:year+'-10-28',feeling:'gem',notes:['A','S','A','B','S+'],comment:'Un monde à retrouver.'},
          {...base,id:'b',name:'Les Échos du rivage',date:year+'-10-15',estimated:true,platform:'PC',format:'digital',access:'family',completion:'hundred',replayed:true},
          {...base,id:'c',squareImage:'',name:'Les archives de l’Observatoire du bout du monde',date:year+'-01-01',yearOnly:true,completion:'achievements',feeling:'neutral'},
          {...base,id:'d',name:'Les Jardins du Nord',date:(Number(year)-1)+'-03-19'},
          {...base,id:'queue',group:'playing',name:'La Tour de cristal – une très longue édition Nintendo Switch 2 avec un titre particulièrement long'},
          {...base,id:'backlog',group:'backlog',name:'Les Montagnes d’Ambre',precision:'Proposé par Camille'}
          ,{...base,id:'archive-only',group:'release',name:'Muramasa : édition archive',platform:'PC',date:'TBD'}
        ]}]}));
        goToPage('journal');
        return year;
      });
      const mobile=width<821;
      const shot=async label=>{if(process.env.JOURNAL_CAPTURES) await page.screenshot({path:path.join(process.env.JOURNAL_CAPTURES,label+'-'+width+'.png')});};
      const sidebar=page.locator('#journal-sidebar');
      const history=page.locator('#journal-completed');
      const tabs=page.locator('.journal-mobile-views');
      if(mobile){
        assert.equal(await sidebar.isVisible(),true);
        assert.equal(await history.isVisible(),false);
        assert.equal(await sidebar.locator('#journal-stats-year').isVisible(),false);
        assert.equal(await sidebar.locator('#journal-lifetime-total').isVisible(),false);
        assert.equal(await sidebar.locator('#journal-mobile-counts .journal-stats-number strong').innerText(),'3');
        assert.equal(await sidebar.locator('.journal-summary-playing').count(),1);
        const summaryBounds=await sidebar.boundingBox();
        assert.ok(summaryBounds.x>=0 && summaryBounds.x+summaryBounds.width<=width);
        const tile=await sidebar.locator('.journal-summary-playing').boundingBox();
        const grid=await sidebar.locator('.journal-summary-playing-grid').boundingBox();
        assert.ok(Math.abs(tile.width-grid.width)<1,'A playing card fills the mobile summary');
        assert.equal(await sidebar.locator('.journal-summary-playing strong').evaluate(el=>getComputedStyle(el).webkitLineClamp),'2');
        await shot('journal-resume');
        await tabs.getByRole('button',{name:'En cours'}).click();
        assert.equal(await page.locator('#journal-playing').isVisible(),true);
        await shot('journal-a-jouer');
        await tabs.getByRole('button',{name:'Historique'}).click();
      }else{
        assert.equal(await sidebar.evaluate(el=>Math.round(el.getBoundingClientRect().width)),Math.round((width>=1440?Math.min(420,Math.max(320,width*.20)):Math.min(300,Math.max(252,width*.195)))));
        for(const pane of [sidebar,page.locator('[data-journal-panel=completed]'),page.locator('#journal-side')]){
          assert.equal(await pane.evaluate(el=>getComputedStyle(el).overflowY),'visible','Journal columns follow the document scroll');
        }
        await page.evaluate(()=>{
          const spacer=document.createElement('div');
          spacer.id='journal-scroll-fixture';
          spacer.style.height='2000px';
          document.querySelector('#journal-completed').append(spacer);
          window.scrollTo({top:750,behavior:'instant'});
        });
        assert.ok(await page.evaluate(()=>scrollY>=700),'Long history scrolls with the document');
        assert.equal(await history.evaluate(el=>el.scrollTop),0);
        await page.evaluate(()=>{document.querySelector('#journal-scroll-fixture').remove();window.scrollTo({top:0,behavior:'instant'});});

      }
      assert.equal(await history.locator('.journal-completion-row').count(),3);
      const completionDistribution=sidebar.locator(mobile?'#journal-mobile-counts .journal-completion-distribution':'#journal-stats .journal-completion-distribution');
      assert.equal(await completionDistribution.locator('span').count(),3);
      if(!mobile) {
        const first=await history.locator('[data-journal-entry=a]').boundingBox();
        const second=await history.locator('[data-journal-entry=b]').boundingBox();
        assert.ok(second.y>=first.y+first.height && Math.abs(first.x-second.x)<1 && Math.abs(first.width-second.width)<1,'History remains a full-width chronological list on every desktop');
        const statsBounds=await sidebar.boundingBox();
        const bottom=await sidebar.locator('#journal-report-open').boundingBox();
        assert.ok(statsBounds.y+statsBounds.height>=height-30,'Statistics extend to the bottom of the viewport');
        assert.ok(statsBounds.y+statsBounds.height-(bottom.y+bottom.height)<35,'The detailed report action anchors the statistics panel');
        assert.equal(await history.locator('[data-journal-entry=c] .board-thumb').count(),1);
      }

      assert.deepEqual(await history.locator('.journal-completion-badge').evaluateAll(items=>items.map(item=>item.dataset.completion)),['finished','hundred','achievements']);
      assert.equal(await history.locator('.journal-comment-mark').count(),1);
      if(mobile) assert.ok(parseFloat(await history.locator('.journal-row-status').first().evaluate(el=>getComputedStyle(el).columnGap))>=5);
      assert.match(await history.innerText(),/Mois inconnu/);
      assert.equal(await history.locator('[data-journal-entry=b] .journal-experience-date strong').textContent(),'');
      assert.equal(await history.locator('[data-journal-entry=c] .journal-experience-date strong').textContent(),'');
      assert.equal(await history.locator('[data-journal-entry=a] .journal-experience-date strong').textContent(),'28');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await history.locator('[data-journal-entry=a] .journal-row-platform img').count(),1);
      assert.equal(await history.locator('.calendar-group-title > span').count(),0,'No duplicate year in month headings');
      const galleryToggle=page.locator('[data-journal-history-view=gallery]');
      await galleryToggle.click();
      assert.equal(await history.locator('.journal-gallery-card').count(),3);
      assert.equal(await history.locator('.journal-gallery-card > strong,.journal-gallery-card > small').count(),0);
      assert.equal(await history.locator('.journal-gallery-status').first().evaluate(el=>getComputedStyle(el).position),'absolute');
      await page.locator('[data-journal-history-view=timeline]').click();
      assert.equal(await history.locator('.journal-completion-row').count(),3);
      if(!mobile){
        const ring=sidebar.locator('.journal-platform-ring');
        assert.equal(await ring.isVisible(),true);
        assert.equal(await sidebar.locator('.journal-platform-legend').count(),2);
        assert.match(await sidebar.locator('.journal-platform-legend').first().innerText(),/66,7 %/);
        assert.ok((await sidebar.boundingBox()).x<(await history.boundingBox()).x,'Statistics placed on the left');
      }
      await shot('journal-historique');
      await page.locator('#global-add-toggle').click();
      await page.locator('#add-journal').click();
      await page.locator('[data-journal-add=completed]').click();
      assert.equal(await page.locator('#journal-form').isVisible(),true);
      const freshForm=page.locator('#journal-form');
      assert.ok(await freshForm.locator('.essentiel-journal-identity').isVisible());
      const platformLabel=freshForm.locator('label[for="journal-platform"]'),nameLabel=freshForm.locator('label[for="journal-field-name"]');
      assert.ok((await platformLabel.boundingBox()).y<(await nameLabel.boundingBox()).y);
      assert.equal(await freshForm.locator('[data-visual=kind] .essentiel-journal-icon').count(),2);
      assert.equal(await freshForm.locator('[data-visual=completion] .essentiel-journal-icon').count(),3);
      await freshForm.locator('[data-visual=kind] input[value="dlc"]').check();
      assert.equal(await freshForm.locator('[name=format]').inputValue(),'extension');
      await freshForm.locator('[data-visual=kind] input[value="game"]').check();
      assert.equal(await freshForm.locator('[name=format]').inputValue(),'digital');
      await freshForm.locator('.essentiel-journal-option[data-value="physical"]').click();
      assert.equal(await freshForm.locator('[name=format]').inputValue(),'physical');
      await shot('journal-ajout-nouveau');
      await page.locator('.journal-origin-tiles label').filter({hasText:'Depuis ma collection'}).click();
      await page.locator('#journal-form [name=lookup]').fill('Chroniques');
      await page.locator('#journal-source-results [data-journal-source=owned-game]').click();
      assert.equal(await page.locator('#journal-game-summary .journal-sheet-identity').isVisible(),true);
      assert.match(await page.locator('#journal-game-summary .journal-sheet-support').innerText(),/Physique/);
      await shot('journal-ajout-collection');
      await page.locator('#journal-close').click();
      await page.locator('#confirm-modal-confirm-btn').click();
      const search=page.locator('#journal-history-search');
      await search.fill('echos');
      assert.equal(await search.inputValue(),'echos');
      assert.deepEqual(errors,[]);
      assert.equal(await history.locator('.journal-completion-row').count(),1);
      await search.clear();
      await page.locator('#journal-history-platform').selectOption('PC');
      assert.equal(await history.locator('.journal-completion-row').count(),1);
      await page.locator('#journal-history-platform').selectOption('');
      const yearControl=page.locator(mobile?'#journal-year':'#journal-stats-year');
      await yearControl.selectOption(String(Number(year)-1));
      assert.equal(await history.locator('.journal-completion-row').count(),1);
      assert.equal(await page.locator('#journal-summary > .journal-stat b').textContent(),'4');
      assert.equal(await page.locator('#journal-playing .journal-row').count(),1);
      if(mobile){
        await tabs.getByRole('button',{name:'Résumé'}).click();
        assert.equal(await sidebar.locator('#journal-mobile-counts .journal-stats-number strong').innerText(),'3');
        assert.match(await sidebar.locator('#journal-summary-lists').innerText(),/Chroniques d’Aster/);
      }
      await page.getByRole('button',{name:'Bilan détaillé',exact:true}).click();
      const report=page.locator('#journal-overlay');
      const period=report.locator('#journal-report-period');
      assert.equal(await period.inputValue(),year);
      const chart=report.locator('.journal-report-chart li');
      assert.equal(await chart.count(),12);
      assert.equal(await chart.nth(9).locator('b').textContent(),'2');
      assert.match(await report.locator('.journal-report-unknown').innerText(),/1 expérience sans mois connu/);
      assert.equal(await chart.nth(0).locator('i').evaluate(el=>el.style.getPropertyValue('--fraction')),'0%');
      assert.equal(await report.locator('.journal-stats-total strong').textContent(),'3');
      if(!mobile) assert.ok((await report.locator('.journal-modal').boundingBox()).width>=1100);
      await shot('journal-bilan');
      await period.selectOption('all');
      assert.equal(await chart.count(),2);
      assert.equal(await report.locator('.journal-report-unknown').count(),0);
      assert.equal(await report.locator('.journal-stats-total strong').textContent(),'4');
      await page.locator('#journal-back').click();
      if(mobile) await tabs.getByRole('button',{name:'Historique'}).click();
      assert.equal(await yearControl.inputValue(),String(Number(year)-1));
      await yearControl.selectOption(year);
      await history.locator('[data-journal-entry=a]').click();
      assert.equal(await page.locator('#journal-overlay').isVisible(),true);
      assert.match(await page.locator('#journal-dialog-body').innerText(),/Chroniques d’Aster/);
      assert.equal(await page.locator('#journal-overlay > .modal').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(32, 32, 32)');
      if(!mobile){
        assert.equal(await page.locator('#journal-overlay').getAttribute('role'),'dialog');
        assert.equal(await page.locator('#journal-overlay').getAttribute('aria-modal'),'true');
        assert.equal(await page.locator('#journal-side').isVisible(),true);
      }
      assert.equal(await page.getByRole('button',{name:/Voir dans ma collection/}).isVisible(),true);
      assert.equal(await page.locator('.journal-v4-identity [data-journal-association]').count(),1);
      const identity=page.locator('#journal-dialog-body .journal-v4-identity');
      const identityBounds=await identity.boundingBox();
      const contextBounds=await page.locator('#journal-dialog-body .journal-sheet-section').first().boundingBox();
      assert.ok(contextBounds.y>=identityBounds.y+identityBounds.height,'Journal context follows the full-width identity');
      const identityArt=await identity.locator(':scope > .board-thumb').boundingBox();
      const title=await identity.locator('h3').boundingBox();
      const association=await identity.locator('.journal-v4-association').boundingBox();
      assert.ok(identityArt.width>=72 && Math.abs(identityArt.width-identityArt.height)<1);
      assert.ok(title.x>=identityArt.x+identityArt.width+8,'Title sits comfortably beside the cover');
      assert.ok(association.width>=44 && association.height>=44);
      assert.ok(association.x>=title.x+title.width-1 && association.y<identityBounds.y+identityBounds.height-44,'Association stays at the right of the title');
      assert.equal(await identity.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      assert.deepEqual(await page.locator('.journal-sheet-section > h3').allTextContents(),['Complétion','Commentaire']);
      assert.ok(await page.locator('.journal-progress-symbol svg').evaluate(svg=>svg.getBoundingClientRect().width<=20));
      assert.equal(await page.locator('.journal-sheet-notes > li').count(),5);
      assert.equal(await page.locator('.journal-sheet-date').isVisible(),true);
      await shot('journal-fiche');
      assert.equal(await page.locator('.journal-sheet-notes').isVisible(),false);
      await page.locator('.journal-v4-optional > summary').click();
      assert.equal(await page.locator('.journal-sheet-notes').isVisible(),true);

      await page.locator('#journal-detail-actions summary').click();
      await page.getByRole('button',{name:'Modifier la fiche',exact:true}).click();
      assert.equal(await page.locator('.journal-origin-tiles').count(),0);
      await shot('journal-edition');
      await page.locator('#journal-close').click();
      assert.equal(await page.locator('#journal-overlay').isVisible(),true,'Cancel restores the Journal detail');
      assert.equal((await page.locator('#journal-overlay').getAttribute('class')).includes('board-sheet-viewing'),true);
      assert.equal(await page.locator('#journal-dialog-title').innerText(),'Journal');
      await page.locator('#journal-back').click();
      await history.locator('[data-journal-entry=a]').click();
      await page.locator('#journal-back').click();
      assert.equal(await history.locator('.journal-completion-row').count(),3);
      await history.locator('[data-journal-entry=b]').click();
      assert.equal(await page.locator('[data-journal-association]').count(),0);
      assert.equal(await page.locator('.journal-v4-context .journal-sheet-section').count(),1);
      await page.locator('#journal-detail-actions summary').click();
      assert.equal(await page.getByRole('button',{name:'Associer à un jeu',exact:true}).isVisible(),true);
      await page.locator('#journal-back').click();
      if(mobile) await tabs.getByRole('button',{name:'En cours'}).click();
      await shot('journal-backlog');
      const queue=page.locator('#journal-side');
      assert.equal(await queue.locator('.journal-queue-row, .journal-play-card summary').count(),0,'Les cartes ouvrent uniquement la consultation');
      const card=queue.locator('[data-journal-entry=queue]');
      const art=await card.locator('.board-thumb').boundingBox();
      assert.ok(Math.abs(art.width-art.height)<1 && art.width>=60 && art.width<=88);
      assert.equal(await card.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
      await queue.locator('[data-journal-entry=queue]').click();
      await shot('journal-fiche-en-cours');
      await page.locator('#journal-back').click();
      if(mobile) await tabs.getByRole('button',{name:'À faire',exact:true}).click();
      await queue.locator('[data-journal-entry=backlog]').click();
      await shot('journal-fiche-a-faire');
      await page.locator('#journal-back').click();
      assert.equal(await page.locator('#journal-catalogue,[data-journal-tab=release]').count(),0);
      const openCatalogue=async()=>{
        await page.evaluate(()=>applyNavigation({...navigationSnapshot(),page:'home',boardView:null}));
        if(mobile) await page.locator('.rgl-preview-wishlist .rgl-preview-heading').click();
      };
      await openCatalogue();
      await shot('accueil-catalogue');
      const catalogue=page.locator('#wishlist-rows');
      assert.equal(await catalogue.locator('summary,.journal-release-menu-toggle,[data-release-intent]').count(),0);
      await catalogue.locator('[data-id=old-import] .board-row-open').click();
      const releaseSheet=page.locator('#journal-release-overlay');
      const releaseIdentity=await releaseSheet.locator('.journal-sheet-identity').boundingBox();
      const releaseContext=await releaseSheet.locator('.universal-sheet-context > section').first().boundingBox();
      assert.ok(mobile?releaseContext.y>=releaseIdentity.y+releaseIdentity.height:releaseContext.x>=releaseIdentity.x+releaseIdentity.width-1,'Wishlist/release uses the shared read-only layout');
      await releaseSheet.locator('.journal-release-menu-toggle').click();
      await releaseSheet.getByRole('button',{name:'Modifier',exact:true}).click();
      assert.equal(await releaseSheet.locator('.essentiel-board-release').count(),1);
      assert.deepEqual(await releaseSheet.locator('.essentiel-board-release .essentiel-board-title').allTextContents(),['Type de contenu','Identité','Illustrations','Sortie','Intentions']);
      await releaseSheet.locator('.essentiel-board-choices [data-value=dlc]').click();
      assert.equal(await releaseSheet.locator('#release-kind').inputValue(),'dlc');
      await releaseSheet.locator('.essentiel-board-choices [data-value=game]').click();
      const square=releaseSheet.locator('[name=square]');
      await square.fill('https://example.test/manuel.png');
      for(const [name,platform,provider] of [['Introuvable','PC',''],['Muramasa','PC','Steam'],['Astro Bot','PlayStation 5','PlayStation Store'],['Atelier fictif','Switch 2','Nintendo']]){
        await releaseSheet.locator('[name=name]').fill(name);
        await releaseSheet.locator('[name=platform]').selectOption(platform);
        await releaseSheet.getByRole('button',{name:'Rechercher un carré'}).click();
        if(!provider){
          await releaseSheet.getByText('Aucun résultat.',{exact:false}).waitFor();
          assert.equal(await square.inputValue(),'https://example.test/manuel.png');
        }else{
          const result=releaseSheet.locator('.journal-art-results').getByRole('button',{name:new RegExp(provider)});
          await result.waitFor();
          await result.click();
          await releaseSheet.getByText('Illustration sélectionnée · '+provider).waitFor({timeout:6000}).catch(async error=>{throw Error((await releaseSheet.locator('[role=status]').innerText())+' '+error.message);});
          assert.equal(await releaseSheet.locator('[name=platform]').inputValue(),platform);
          assert.match(await square.inputValue(),/^https:/);
        }
      }
      await shot('journal-recherche-carre');
      await releaseSheet.locator('[name=name]').fill('Sortie importée');
      await releaseSheet.locator('[name=platform]').selectOption('Switch 2');
      await releaseSheet.getByRole('button',{name:'Enregistrer'}).click();
      await shot('journal-fiche-sortie');
      await releaseSheet.getByRole('button',{name:'Retour'}).click();
      assert.equal(await catalogue.isVisible(),true);
      const archived=catalogue.locator('[data-id=archive-only]');
      await archived.locator('.board-row-open').click();
      await shot('journal-fiche-pc');
      await releaseSheet.locator('.journal-release-menu-toggle').click();
      await releaseSheet.getByRole('button',{name:'Modifier',exact:true}).click();
      assert.equal(await releaseSheet.locator('[name=platform]').inputValue(),'PC');
      await shot('journal-edition-pc');
      await releaseSheet.getByRole('button',{name:'Retour'}).click();
      await releaseSheet.getByRole('button',{name:'Retour'}).click();
      assert.equal(await page.locator('#wishlist-rows [data-id=old-import]').count(),1);
      assert.equal(await page.locator('#wishlist-rows [data-id=ambiguous]').count(),1);
      assert.equal(await page.locator('#journal-intentions-to-confirm').count(),0);
      const ambiguous=page.locator('#wishlist-rows [data-id=ambiguous]');
      await ambiguous.locator('.board-row-open').click();
      await releaseSheet.locator('.journal-release-menu-toggle').click();
      await releaseSheet.getByText('Modifier',{exact:true}).click();
      await releaseSheet.locator('[value=play]').check();
      await releaseSheet.getByText('Enregistrer').click();
      await releaseSheet.getByRole('button',{name:'Retour'}).click();
      assert.deepEqual(await page.evaluate(()=>WISHLIST.find(item=>item.id==='ambiguous').wishlistTags),['collection','play']);
      await page.reload();
      await page.locator('#app-shell').waitFor({state:'visible'});
      await openCatalogue();
      assert.equal(await page.locator('#wishlist-rows [data-id=ambiguous]').count(),1);
      assert.equal(await page.locator('#wishlist-rows [data-id=old-import]').count(),1);
      const release=page.locator('#wishlist-rows [data-id=release]');
      await release.locator('.board-row-open').click();
      await releaseSheet.getByRole('button',{name:'Ajouter au backlog'}).click();
      assert.equal(await page.locator('#journal-complete').innerText(),'Commencer');
      assert.deepEqual(await page.evaluate(()=>[GAMES.length,WISHLIST.length,getJournalExportEntries().filter(entry=>entry.originWishlistId==='release').length]),[1,3,1]);
      await page.locator('#journal-complete').click();
      assert.equal(await page.locator('#journal-complete').innerText(),'Terminer');
      await page.locator('#journal-detail-actions summary').click();
      await page.getByRole('button',{name:'Remettre à faire',exact:true}).click();
      assert.equal(await page.locator('#journal-complete').innerText(),'Commencer');
      await page.locator('#journal-back').click();
      const backlog=page.locator('#journal-backlog');
      const newRow=backlog.locator('.journal-play-card').filter({hasText:'Solaria'});
      await newRow.click();
      await page.locator('#journal-detail-actions summary').click();
      await page.locator('#journal-detail-actions').getByRole('button',{name:'Monter',exact:true}).click();
      assert.match(await backlog.locator('.journal-row').first().innerText(),/Solaria/);
      await page.locator('#journal-back').click();
      await openCatalogue();
      await release.locator('.board-row-open').click();
      await releaseSheet.getByRole('button',{name:'Ajouter au backlog'}).click();
      assert.equal(await page.evaluate(()=>getJournalExportEntries().filter(entry=>entry.originWishlistId==='release').length),1);
      await page.locator('#journal-complete').click();
      await page.locator('#journal-complete').click();
      const form=page.locator('#journal-form');
      await form.getByRole('group',{name:'Précision de la date'}).locator('label').filter({hasText:'Mois'}).click();
      assert.equal(await form.locator('[name=date]').isVisible(),false);
      await form.locator('[name=completionMonth]').fill(year+'-06');
      const information=form.locator('[data-disclosure=information]');
      assert.equal(await form.locator('[data-disclosure=ratings]').count(),0);
      assert.equal(await information.getAttribute('open'),null);
      assert.equal(await form.locator('.essentiel-journal-progress [name=feeling]').count(),6);
      await information.locator(':scope > summary').click();
      await information.getByRole('group',{name:'Histoire'}).locator('label').filter({hasText:'S+'}).click();
      assert.equal(await information.locator('[name=note0][value="S+"]').isChecked(),true);
      await shot('journal-formulaire');
      await form.locator('[name=access]').selectOption('subscription');
      await form.locator('[name=service]').fill('Service fictif');
      await information.locator(':scope > summary').click();
      await page.locator('#journal-save').click();
      assert.deepEqual(await page.evaluate(()=>{const entry=getJournalExportEntries().find(item=>item.originWishlistId==='release');return [entry.group,entry.estimated,entry.service,entry.notes[0],GAMES.length];}),['completed',true,'Service fictif','S+',1]);
      assert.deepEqual(errors,[]);
      if(process.env.JOURNAL_REFERENCE){
        await page.goto(origin+'/.github/design/journal/maquettes.html');
        if(mobile) await page.getByRole('button',{name:'Historique',exact:true}).click();
        await shot('journal-maquette');
      }
      await context.close();
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
