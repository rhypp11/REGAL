const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');

const server=createSandboxServer({journal:true,gallery:true});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.JTD_CHROME,headless:true});
  try{
    for(const [width,height] of [[1920,1080],[1440,810],[390,844],[320,760]]){
      const context=await sandboxContext(browser,{viewport:{width,height}});
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const origin='http://127.0.0.1:'+server.address().port;
      await page.goto(origin+'/#journal');
      await page.locator('#app-shell').waitFor();
      const year=await page.evaluate(()=>{
        const year=new Intl.DateTimeFormat('sv-SE').format(new Date()).slice(0,4);
        const base={group:'completed',platform:'Switch 2',format:'physical',access:'owned',completion:'finished',squareImage:new URL('preview-assets/garden.svg',location.href).href};
        applyRestoredData(JTDData.normalizeData({games:[],platformMeta:{'Switch 2':{logo:new URL('preview-assets/switch.svg',location.href).href,color:'#C4342B'},PC:{logo:new URL('preview-assets/pc.svg',location.href).href,color:'#4F7CD9'}},wishlist:[{id:'release',nom:'Solaria',plateforme:'Switch 2',date:year+'-12-30',tags:['play']}],journal:[{regalJournal:2,entries:[
          {...base,id:'a',name:'Chroniques d’Aster',date:year+'-10-28',feeling:'gem',comment:'Un monde à retrouver.'},
          {...base,id:'b',name:'Les Échos du rivage',date:year+'-10-15',estimated:true,platform:'PC',format:'digital',access:'family',completion:'hundred',replayed:true},
          {...base,id:'c',name:'Les archives de l’Observatoire du bout du monde',date:year+'-01-01',yearOnly:true},
          {...base,id:'d',name:'Les Jardins du Nord',date:(Number(year)-1)+'-03-19'},
          {...base,id:'queue',group:'playing',name:'La Tour de cristal'},
          {...base,id:'backlog',group:'backlog',name:'Les Montagnes d’Ambre',precision:'Proposé par Camille'}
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
        await shot('journal-resume');
        await tabs.getByRole('button',{name:'À jouer'}).click();
        assert.equal(await page.locator('#journal-playing').isVisible(),true);
        await shot('journal-a-jouer');
        await tabs.getByRole('button',{name:'Historique'}).click();
      }else{
        assert.equal(await sidebar.evaluate(el=>Math.round(el.getBoundingClientRect().width)),250);
        for(const pane of [sidebar,page.locator('[data-journal-panel=completed]'),page.locator('#journal-side')]){
          assert.equal(await pane.evaluate(el=>getComputedStyle(el).overflowY),'auto');
        }
      }
      assert.equal(await history.locator('.journal-completion-row').count(),3);
      assert.match(await history.innerText(),/Mois inconnu/);
      assert.equal(await history.locator('[data-journal-entry=b] .journal-experience-date strong').textContent(),'');
      assert.equal(await history.locator('[data-journal-entry=c] .journal-experience-date strong').textContent(),'');
      assert.equal(await history.locator('[data-journal-entry=a] .journal-experience-date strong').textContent(),'28');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.equal(await history.locator('[data-journal-entry=a] .journal-row-platform img').count(),1);
      await shot('journal-historique');
      await page.locator('#journal-history-add').click();
      assert.equal(await page.locator('#journal-form').isVisible(),true);
      await page.locator('#journal-close').click();
      const search=page.locator('#journal-history-search');
      await search.fill('echos');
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
      await yearControl.selectOption(year);
      await history.locator('[data-journal-entry=a]').click();
      assert.equal(await page.locator('#journal-overlay').isVisible(),true);
      assert.match(await page.locator('#journal-dialog-body').innerText(),/Chroniques d’Aster/);
      assert.equal(await page.locator('#journal-overlay > .modal').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(41, 41, 41)');
      await shot('journal-fiche');
      await page.locator('#journal-back').click();
      assert.equal(await history.locator('.journal-completion-row').count(),3);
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
