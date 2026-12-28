const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {seal}=require('../scripts/igdb-preview.cjs');
const {normalize}=require('../experiments/igdb/catalogue.js');
const fixtures=require('../experiments/igdb/fixtures.js');
const {createSandboxServer,sandboxContext}=require('./sandbox.cjs');
const server=createSandboxServer({gallery:true});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true,executablePath:process.env.JTD_CHROME,args:['--no-sandbox']});
  try {
    for(const width of [320,390,1440]){
      const context=await sandboxContext(browser,{viewport:{width,height:900}});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto('http://127.0.0.1:'+server.address().port);
      await page.locator('#app-shell').waitFor({state:'visible'});
      await page.evaluate(()=>{openModal(null);populatePlatformSelect('f-plateforme','PlayStation 5',['PlayStation 5','PC']);});
      const form=page.locator('#modal-overlay');
      await form.waitFor();
      if(width===1440){
        const pass='synthetic browser test phrase only';
        const sample=fixtures.map(normalize);
        const box=await seal(sample,pass);
        await page.route('**/igdb-preview.enc.json',route=>route.fulfill({json:box}));
        await form.getByRole('button',{name:'Déverrouiller le catalogue IGDB réel'}).click();
        await form.locator('#igdb-preview-passphrase').fill('incorrect passphrase');
        await form.getByRole('button',{name:'Déverrouiller',exact:true}).click();
        await form.getByText('Déverrouillage impossible.',{exact:false}).waitFor();
        await form.locator('#igdb-preview-passphrase').fill(pass);
        await form.getByRole('button',{name:'Déverrouiller',exact:true}).click();
        await form.getByRole('button',{name:'Rechercher dans IGDB',exact:true}).waitFor();
        await form.locator('#f-nom').fill('Les Jardins de verre');
        await form.getByRole('button',{name:'Rechercher dans IGDB',exact:true}).click();
        await form.locator('.igdb-demo-result').filter({hasText:'Les Jardins de verre'}).click();
        assert.match(await form.getByRole('region',{name:'Jeu rattaché à IGDB'}).innerText(),/Jeu rattaché · IGDB/);
        await form.getByRole('button',{name:'Dissocier le jeu IGDB'}).click();
        await form.getByRole('button',{name:'Revenir au catalogue fictif'}).click();
        await form.locator('#f-nom').fill('');
        assert.equal(await form.locator('#igdb-preview-passphrase').inputValue(),'');
      }
      const order=await form.locator(':is(#essentiel-type-section,#f-identity-editor,#essentiel-edition-section,#f-quick-hide-fields,#essentiel-pictures-section):visible').evaluateAll(elements=>elements.map(el=>({id:el.id,top:el.getBoundingClientRect().top,left:el.getBoundingClientRect().left})));
      assert.deepEqual(order.map(x=>x.id),['essentiel-type-section','f-identity-editor','essentiel-edition-section','f-quick-hide-fields','essentiel-pictures-section']);
      if(width<1024){
        assert.ok(order.every((x,i)=>i===0||x.top>order[i-1].top),'Same vertical section order on mobile');
      }else{
        assert.ok(order[0].top<order[1].top && order[0].top<order[2].top,'Type precedes both columns');
        assert.ok(order[1].left<order[2].left && order[2].top<order[3].top && order[3].top<order[4].top,'Identity left, edition and purchase on right');
        const desktopWidth=(await form.locator('.modal').boundingBox()).width;
        assert.ok(desktopWidth>=1000&&desktopWidth<=1080,'Readable wide desktop dialog');
      }
      assert.equal(await form.locator('#f-identity-editor').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','No nested identity background');
      const manual=await page.evaluate(()=>new URL('preview-assets/lighthouse.svg',location.href).href);
      await page.locator('#f-image').evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));},manual);
      await form.locator('#f-prix').fill('24,50');
      await form.locator('#f-date').fill('2026-12-28');
      await form.locator('#f-source').fill('Boutique fictive');
      await form.locator('#f-nom').fill('Les Jardins de verre');
      await form.getByRole('button',{name:'Rechercher dans IGDB (démo)'}).click();
      await form.locator('.igdb-demo-result').filter({hasText:'Les Jardins de verre'}).click();
      const card=form.getByRole('region',{name:'Jeu rattaché à IGDB'});
      assert.equal(await card.isVisible(),true);
      assert.match(await card.innerText(),/Jeu rattaché · IGDB/);
      assert.match(await card.innerText(),/Les Jardins de verre/);
      assert.match(await card.innerText(),/PlayStation 5/);
      assert.match(await card.innerText(),/10\/10\/2024/);
      assert.match(await card.innerText(),/Studio fictif/);
      assert.equal(await card.locator('img').count(),1);
      assert.equal(await form.getByRole('button',{name:'Rechercher dans IGDB (démo)'}).isVisible(),false);
      assert.equal(await form.locator('#f-igdb-demo-release-date').inputValue(),'2024-10-10');
      assert.equal(await form.locator('#f-image').inputValue(),manual,'Existing manual artwork retained');
      assert.ok(await form.locator('#f-square-image').inputValue());
      assert.equal(await form.locator('#f-prix').inputValue(),'24,50');
      assert.equal(await form.locator('#f-date').inputValue(),'2026-12-28');
      assert.equal(await form.locator('#f-source').inputValue(),'Boutique fictive');
      assert.ok(await form.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'No horizontal overflow');
      await page.screenshot({path:'/tmp/regal-igdb-form-'+width+'.png'});
      await card.getByRole('button',{name:'Dissocier le jeu IGDB'}).click();
      assert.equal(await card.isVisible(),false);
      assert.equal(await form.getByRole('button',{name:'Rechercher dans IGDB (démo)'}).isVisible(),true);
      assert.equal(await form.locator('#f-nom').inputValue(),'Les Jardins de verre');
      assert.equal(await form.locator('#f-igdb-demo-release-date').inputValue(),'');
      assert.equal(await form.locator('#f-image').inputValue(),manual);
      assert.equal(await form.locator('#f-square-image').inputValue(),'');
      await form.getByRole('button',{name:'Rechercher dans IGDB (démo)'}).click();
      await form.locator('.igdb-demo-result').filter({hasText:'Les Jardins de verre'}).click();
      await form.locator('#f-nom').fill('Titre manuel');
      assert.equal(await card.isVisible(),false);
      assert.equal(await form.locator('#f-igdb-demo-release-date').inputValue(),'');
      assert.equal(await form.locator('#f-image').inputValue(),manual);
      assert.equal(await form.locator('#f-square-image').inputValue(),'');
      await form.locator('#f-nom').fill('Les Jardins de verre');
      await form.getByRole('button',{name:'Rechercher dans IGDB (démo)'}).click();
      await form.locator('.igdb-demo-result').filter({hasText:'Les Jardins de verre'}).click();
      await form.locator('#save-btn').click();
      await page.waitForFunction(()=>GAMES.some(game=>game.nom==='Les Jardins de verre'));
      const item=await page.evaluate(()=>GAMES.find(game=>game.nom==='Les Jardins de verre'));
      assert.equal(item.releaseDate,'2024-10-10');
      assert.equal(item.date,'2026-12-28');assert.equal(item.prix,24.5);assert.equal(item.source,'Boutique fictive');
      assert.equal(item.image,manual);assert.ok(item.squareImage);
      await page.reload();await page.locator('#app-shell').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>GAMES.find(game=>game.nom==='Les Jardins de verre')?.releaseDate),'2024-10-10');
      assert.deepEqual(errors,[]);
      await context.close();console.log('PASS IGDB demo form',width);
    }
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
