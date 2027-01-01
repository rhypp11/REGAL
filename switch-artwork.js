/* French eShop index. Artwork stays on Nintendo's CDN. */
const switchArtworkMarket = (() => {
  const base = new URL('switch-catalog/', document.currentScript.src);
  const build = document.querySelector('meta[name="regal-build"]')?.content || '';
  const imageUrl = value => {
    if (/^[a-f0-9]{64}$/i.test(value)) return 'https://img-eshop.cdn.nintendo.net/i/'+value+'.jpg';
    if (/^https:\/\/www\.nintendo\.com\/eu\/media\/images\/[^?#]+\.(?:jpe?g|png|webp)$/i.test(value)) return value;
    if (typeof value==='string' && /^\/[\w%./-]+\.(?:jpe?g|png|webp)$/i.test(value)) return 'https://www.nintendo.com/eu/media/images'+value;
    if (/^https:\/\/assets\.nintendo\.eu\/image\/private\/[\w,/-]+$/.test(value)) return value;
    return '';
  };
  let pending;
  function load(){
    if(!pending){
      const get=async name=>{
        const url=new URL(name,base);
        url.searchParams.set('v',build);
        const response=await fetch(url);
        if(!response.ok) throw Error('Catalogue eShop indisponible.');
        return response.json();
      };
      pending=Promise.all([get('manifest.json'),get('nintendo-fr-manifest.json')])
        .then(async ([legacy,official])=>{
          const [legacyParts,officialParts]=await Promise.all([
            Promise.all(legacy.map(get)),Promise.all(official.map(get))
          ]);
          const rows=officialParts.flat().map(([id,name,square,banner,platform])=>({id,name,square,banner,platform}));
          const key=row=>row.platform+'|'+JTDData.foldImport(row.name);
          const known=new Map(rows.map(row=>[key(row),row]));
          for(const [id,name,square,banner] of legacyParts.flat()){
            const row={id,name,square,banner,platform:id.startsWith('04')?'Switch 2':'Switch'};
            const official=known.get(key(row));
            if(!official) rows.push(row);
            else if(!official.id) official.id=id;
          }
          return rows.map(row=>({...row,key:JTDData.foldImport(row.name),square:imageUrl(row.square),banner:imageUrl(row.banner)}));
        })
        .catch(error=>{pending=null;throw error;});
    }
    return pending;
  }
  function platformOf(value){
    const platform=JTDData.importPlatform(value);
    return /^Nintendo Switch(?: 2)?$/i.test(platform) ? platform.replace(/^Nintendo /i,'') :
      /^Switch(?: 2)?$/i.test(platform) ? platform : '';
  }
  function search(rows, title, platform, limit=8){
    const key=JTDData.foldImport(title);
    if(key.length<2) return [];
    const ranked=[[],[],[]];
    for(const row of rows){
      if(platform && row.platform!==platform) continue;
      if(row.key===key) ranked[0].push(row);
      else if(row.key.startsWith(key)) ranked[1].push(row);
      else if(row.key.includes(key)) ranked[2].push(row);
    }
    return ranked.flat().slice(0,limit);
  }
  // A non-Nintendo purchase can reuse an ordinary Switch illustration, never a
  // Switch 2 Edition asset or Nintendo title ID. This is a visual match only.
  function visualMatches(rows,title,platform,limit=8){
    const native=platformOf(platform);
    if(!platform || native) return search(rows,title,native,limit);
    const ordinary=rows.filter(row=>row.platform==='Switch' && !/switch\s*2/i.test(row.name.replace(/[™®]/g,'')));
    return search(ordinary,title,'Switch',limit);
  }
  return {load,search,visualMatches,platformOf};
})();

function fillArtworkFields(prefix,item){
  const square=document.getElementById(prefix+'-square-image');
  const title=document.getElementById(prefix+'-nintendo-id');
  const fit=document.getElementById(prefix+'-square-image-fit');
  if(fit) fit.value=item?.squareImageFit==='cover'?'cover':'contain';
  if(square){square.value=item?.squareImage || '';square.dataset.hadValue=item?.squareImage?'1':'';square.dispatchEvent(new Event('input'));}
  if(title){title.value=item?.nintendoTitleId || '';title.dataset.hadValue=item?.nintendoTitleId?'1':'';title.dispatchEvent(new Event('change'));}
  const suggestions=document.getElementById(prefix+'-eshop-results');
  suggestions?.replaceChildren();
}
function readArtworkFields(prefix){
  const squareImage=safeURL(document.getElementById(prefix+'-square-image')?.value.trim(),true) || null;
  const id=document.getElementById(prefix+'-nintendo-id')?.value;
  const fit=document.getElementById(prefix+'-square-image-fit');
  return {...(squareImage || document.getElementById(prefix+'-square-image')?.dataset.hadValue ? {squareImage,...(fit ? {squareImageFit:fit.value} : {})} : {}), ...(id || document.getElementById(prefix+'-nintendo-id')?.dataset.hadValue ? {nintendoTitleId:id||null} : {})};
}

function mountSwitchArtwork(editor,{prefix,name,platform,image}){
  if(!editor || !name || !platform || !image) return;
  const id=document.createElement('input');
  id.type='hidden'; id.id=prefix+'-nintendo-id'; id.name='nintendoTitleId';
  const squareField=document.createElement('div');
  squareField.className='field';
  squareField.innerHTML='<label for="'+prefix+'-square-image">Icône carrée <span class="optional-label">optionnel</span></label>'+
    '<input type="url" id="'+prefix+'-square-image" name="squareImage" placeholder="https://…">';
  const square=squareField.querySelector('input');
  const squarePreview=document.createElement('div');
  squarePreview.className='switch-square-preview';
  const squareFitField=document.createElement('div');
  squareFitField.className='field image-fit-field';
  squareFitField.innerHTML='<label for="'+prefix+'-square-image-fit">Affichage de l’icône</label>'+
    '<select id="'+prefix+'-square-image-fit"><option value="contain">Image entière</option><option value="cover">Remplir le cadre</option></select>';
  const squareFit=squareFitField.querySelector('select');
  function previewSquare(){
    const url=safeURL(square.value.trim(),true);
    squarePreview.textContent='Aperçu de l’icône';
    if(!url) return;
    const preview=new Image();
    preview.alt='Aperçu de l’icône'; preview.src=url;
    preview.style.objectFit=squareFit.value;
    preview.onerror=()=>{if(preview.isConnected) squarePreview.textContent='Image introuvable';};
    squarePreview.replaceChildren(preview);
  }
  square.addEventListener('input',previewSquare);
  squareFit.addEventListener('change',previewSquare);
  squarePreview.textContent='Aperçu de l’icône';
  image.labels[0].firstChild.textContent='Bannière 16:9 ';
  const banner=image.closest('.image-url-row');
  const fit=banner.nextElementSibling;
  const artwork=document.createElement('div');
  artwork.className='switch-artwork-grid';
  const [bannerPanel,squarePanel]=[
    ['switch-banner-field',image.closest('.field'),banner.querySelector('.image-preview'),fit],
    ['switch-square-field',squareField,squarePreview,squareFitField]
  ].map(([className,urlField,preview,fitField])=>{
    const panel=document.createElement('div');
    panel.className=className;
    const stage=document.createElement('div');
    stage.className='collection-artwork-preview';
    stage.append(preview);
    panel.append(urlField,stage,fitField);
    return panel;
  });
  artwork.append(bannerPanel,squarePanel);
  banner.replaceWith(artwork);
  artwork.after(id);
  const home=document.createElement('button');
  home.type='button'; home.className='manage-link hidden'; home.textContent='Essayer l’icône HOME';
  const homeStatus=document.createElement('small');
  homeStatus.setAttribute('role','status');
  squarePanel.append(home,homeStatus);
  id.addEventListener('change',()=>{
    home.classList.toggle('hidden',!/^01[0-9A-F]{14}$/.test(id.value));
    homeStatus.textContent='';
  });
  home.onclick=()=>{
    const selected=id.value, generation=window.JTDAccountGeneration;
    const priorSquare=square.value;
    if(!/^01[0-9A-F]{14}$/.test(selected)) return;
    const url='https://api.nlib.cc/nx/'+selected+'/icon';
    const picture=new Image();
    homeStatus.textContent='Vérification de l’icône HOME…';
    const stillCurrent=()=>id.value===selected && generation===window.JTDAccountGeneration &&
      square.value===priorSquare && !!squarePanel.closest('.modal-overlay:not(.hidden)');
    picture.onload=()=>{
      if(!stillCurrent()) return;
      square.value=url;
      previewSquare();
      homeStatus.textContent='Icône HOME sélectionnée.';
    };
    picture.onerror=()=>{
      if(stillCurrent()) homeStatus.textContent='Icône HOME indisponible chez Nlib.';
    };
    picture.src=url;
  };

  window.RGLCatalogue?.mount(editor,{prefix,name,platform,image});

  const results=document.createElement('div');
  results.id=prefix+'-eshop-results';
  results.className='switch-art-results';
  results.setAttribute('aria-label','Suggestions eShop');
  const anchor=document.createElement('div');
  anchor.className='switch-art-anchor';
  name.before(anchor);
  anchor.append(name,results);
  name.setAttribute('autocomplete','off');
  name.setAttribute('aria-controls',results.id);
  results.setAttribute('aria-live','polite');
  let timer,revision=0;
  function update(){
    clearTimeout(timer);
    const current=++revision;
    results.replaceChildren();
    const selectedPlatform=switchArtworkMarket.platformOf(platform.value);
    const query=name.value.trim();
    if(query.length<3 || editor.classList.contains('hidden')) return;
    const requestedPlatform=platform.value;
    const crossPlatform=!!requestedPlatform && !selectedPlatform;
    const generation=window.JTDAccountGeneration;
    timer=setTimeout(async()=>{
      try{
        const rows=await switchArtworkMarket.load().catch(error=>{if(crossPlatform)return [];throw error;});
        if(current!==revision || query!==name.value.trim() || requestedPlatform!==platform.value || generation!==window.JTDAccountGeneration || !results.isConnected ||
            !name.closest('.modal-overlay:not(.hidden)')) return;
        const choices=switchArtworkMarket.visualMatches(rows,query,requestedPlatform);
        // Existing personal artwork is reused only after an exact title match and a click.
        if(crossPlatform && typeof GAMES!=='undefined'){
          const exact=JTDData.foldImport(query);
          const seen=new Set(choices.map(row=>row.square+'|'+row.banner));
          for(const game of GAMES){
            if(JTDData.isAddon(game) || switchArtworkMarket.platformOf(game.plateforme)==='Switch 2' || /^04/i.test(game.nintendoTitleId||'') ||
                JTDData.foldImport(game.nom)!==exact || !game.squareImage && !game.image) continue;
            const candidate={name:game.nom,platform:game.plateforme,square:safeURL(game.squareImage,true),banner:safeURL(game.image,true),local:true,squareFit:game.squareImageFit,imageFit:game.imageFit};
            const key=candidate.square+'|'+candidate.banner;
            if((candidate.square || candidate.banner) && !seen.has(key)){seen.add(key);choices.unshift(candidate);}
            if(choices.length>=8)break;
          }
        }
        if(!choices.length) results.textContent=selectedPlatform
          ? 'Aucun titre '+selectedPlatform+' trouvé dans le catalogue Nintendo.'
          : 'Aucun visuel trouvé. Tu peux renseigner les liens manuellement.';
        for(const row of choices.slice(0,8)){
          const button=document.createElement('button');
          button.type='button';
          button.className='switch-art-choice';
          const title=document.createElement('strong');
          title.textContent=row.name;
          const detail=document.createElement('small');
          const alias=[...platform.options].find(option=>switchArtworkMarket.platformOf(option.value)===row.platform);
          const label=row.local?row.platform:(alias?.textContent || (row.platform==='Switch' ? 'Nintendo Switch' : 'Nintendo Switch 2'));
          detail.innerHTML=getPlatformOptionIconHtml(alias?.value || row.platform);
          detail.append(label);
          if(crossPlatform) detail.replaceChildren(document.createTextNode((row.local?'Collection · ':'Nintendo · ')+label+' · Illustration'));
          const thumb=document.createElement('span');thumb.className='switch-art-choice-thumb';
          const artURL=row.square||row.banner;
          if(artURL){
            const pic=document.createElement('img');pic.alt='';pic.loading='lazy';pic.src=artURL;
            pic.addEventListener('error',()=>pic.remove(),{once:true});thumb.append(pic);
          }
          const copy=document.createElement('span');copy.className='switch-art-choice-copy';copy.append(title,detail);
          button.title=row.id||row.name;
          button.append(thumb,copy);
          button.onclick=()=>{
            // Selecting artwork from a different platform never changes the
            // title, platform, purchase details or Nintendo-linked identity.
            if(!crossPlatform) name.value=row.name;
            if(!platform.value){
              if(!alias) platform.add(new Option(row.platform,row.platform));
              setSelectValueAndSync(platform.id,alias?.value || row.platform);
              platform.dispatchEvent(new Event('change',{bubbles:true}));
            }
            if(row.banner){image.value=row.banner;if(row.local && fit?.querySelector('select')){const select=fit.querySelector('select');select.value=row.imageFit==='cover'?'cover':'contain';select.dispatchEvent(new Event('change',{bubbles:true}));}image.dispatchEvent(new Event('input',{bubbles:true}));}
            if(row.square){square.value=row.square;if(row.local)squareFit.value=row.squareFit==='cover'?'cover':'contain';square.dispatchEvent(new Event('input',{bubbles:true}));}
            const details=artwork.closest('details');
            if(details) details.open=true;
            id.value=crossPlatform?'':row.id || '';
            id.dispatchEvent(new Event('change'));
            clear();
            name.focus({preventScroll:true});
          };
          results.appendChild(button);
        }
      }catch{
        if(current===revision && query===name.value.trim() && results.isConnected) results.textContent='Catalogue indisponible. Tu peux utiliser des liens manuels.';
      }
    },220);
  }
  function clear(){
    clearTimeout(timer);
    revision++;
    results.replaceChildren();
  }
  let pointerInside=false;
  // Mobile Safari can blur the input before delivering the suggestion's click.
  results.addEventListener('pointerdown',()=>{pointerInside=true;});
  results.addEventListener('pointercancel',()=>{pointerInside=false;});
  results.addEventListener('pointerup',()=>setTimeout(()=>{pointerInside=false;},350));
  anchor.addEventListener('focusout',event=>{
    if(!pointerInside && event.relatedTarget && !anchor.contains(event.relatedTarget)) clear();
  });
  anchor.addEventListener('keydown',event=>{
    if(event.key==='Escape' && results.childNodes.length){
      event.preventDefault();
      event.stopPropagation();
      clear();
      name.focus();
    }
  });
  name.addEventListener('input',update);
  platform.addEventListener('change',update);
  name.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown' && results.firstElementChild){
      event.preventDefault();results.firstElementChild.focus();
    }
  });
}

for(const prefix of ['f','a','w']){
  const bySuffix=suffix=>document.getElementById(prefix+'-'+suffix);
  mountSwitchArtwork(bySuffix('identity-editor'),{prefix,name:bySuffix('nom'),platform:bySuffix('plateforme'),image:bySuffix('image')});
}
