function collectionGameVersions(game){
  if(!window.RGLGallery?.active || !game.gameGroup || JTDData.isAddon(game)) return [game];
  return GAMES.filter(copy => copy.gameGroup === game.gameGroup && copy.plateforme === game.plateforme && !JTDData.isAddon(copy));
}

(() => {
  if(!window.RGL_GALLERY_ENABLED) return;
  const byId = id => document.getElementById(id);
  const controls = byId('collection-gallery-controls');
  const group = byId('gallery-group');
  const purchaseSection = byId('gallery-sheet-purchases');
  const actionSlot = byId('gallery-sheet-actions');
  const back = byId('gallery-sheet-back');
  const overlay = byId('modal-overlay');
  const sheetGame = () => GAMES.find(game => game.id === editingId);
  const platformOf = game => game.plateforme;
  const formatOf = game => JTDData.isAddon(game) ? contentKind(game) : JTDData.isDigital(game) ? 'Numérique' : 'Physique';
  const shortPlatform = name => name.replace(/^PlayStation\s*(\d+)$/i,'PS$1').replace(/^Nintendo /i,'');
  const densityChoices = controls.querySelectorAll('input[name="gallery-density"]');
  let preferredGroup = group.value;
  try {
    const savedGroup = localStorage.getItem('rgl:gallery-group');
    if ([...group.options].some(option => option.value === savedGroup)) preferredGroup = group.value = savedGroup;
    const savedDensity = localStorage.getItem('rgl:gallery-density');
    for (const choice of densityChoices) if (choice.value === savedDensity) choice.checked = true;
  } catch {}
  controls.addEventListener('change', event => {
    const field = event.target;
    if (field === group) preferredGroup = group.value;
    try { localStorage.setItem('rgl:' + (field.name || field.id), field.value); } catch {}
    render();
  });
  controls.classList.remove('hidden');
  byId('collection-view-switch').classList.add('hidden');
  const presentation=document.createElement('div');
  presentation.id='collection-presentation';
  presentation.setAttribute('role','group');
  presentation.setAttribute('aria-label','Présentation de la collection');
  let presentationMode='art';
  try { if(localStorage.getItem('rgl:gallery-presentation')==='detail') presentationMode='detail'; } catch {}
  for(const [mode,label] of [['art','Jaquettes'],['detail','Détails']]){
    const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.presentation=mode;
    button.addEventListener('click',()=>{
      presentationMode=mode;
      try { localStorage.setItem('rgl:gallery-presentation',mode); } catch {}
      render();
    });
    presentation.append(button);
  }
  byId('collection-view-switch').before(presentation);
  const appearance = byId('gallery-appearance');
  const appearanceFields = byId('gallery-appearance-fields');
  const sort = byId('sort-select').closest('label');
  const topRow = appearance.parentElement;
  const mobile = matchMedia('(max-width:820px)');
  function placeAppearance(){
    appearance.classList.toggle('hidden',!mobile.matches);
    if(mobile.matches){
      document.querySelector('.collection-filter-summary').append(appearance);
      appearanceFields.append(sort,controls);
    }else{
      appearance.open=false;
      topRow.append(appearance);
      appearance.after(sort,controls);
    }
  }
  mobile.addEventListener('change',placeAppearance);
  placeAppearance();
  document.addEventListener('pointerdown',event=>{
    if(appearance.open && !appearance.contains(event.target)) appearance.open=false;
  });
  appearance.addEventListener('keydown',event=>{
    if(event.key!=='Escape' || !appearance.open) return;
    appearance.open=false;
    appearance.querySelector('summary').focus();
  });
  const sheetTrail = [];
  function openRelatedSheet(id){
    if(id===editingId) return;
    const body=overlay.querySelector('.collection-sheet-body');
    sheetTrail.push({id:editingId,scrollTop:body.scrollTop,target:id});
    openModal(id);
  }
  function backFromSheet(){
    const origin=sheetTrail.pop();
    if(!origin || !GAMES.some(game=>game.id===origin.id)) return false;
    openModal(origin.id);
    const body=overlay.querySelector('.collection-sheet-body');
    body.scrollTop=origin.scrollTop;
    [...body.querySelectorAll('[data-detail-target]')].find(button=>button.dataset.detailTarget===origin.target)?.focus({preventScroll:true});
    return true;
  }
  back.addEventListener('click',()=>{if(!backFromSheet()) closeModal();});

  function platformMark(platform){
    const logo=getCollectionPlatformLogo(platform);
    return '<span class="gallery-platform" title="'+escapeHTML(platform)+'" aria-label="'+escapeHTML(platform)+'">'+
      (logo ? '<img src="'+escapeHTML(logo)+'" alt="">' : escapeHTML(shortPlatform(platform)))+'</span>';
  }
  function renderTile(game, copies, linked, loading){
    const card=renderCard(game,{imageLoading:loading});
    const marks=document.createElement('div');
    marks.className='gallery-marks';
    const platform=platformOf(game);
    const platformLabel=document.createElement('span');
    platformLabel.className='gallery-platform';
    platformLabel.title=platform;
    platformLabel.setAttribute('role','img');
    platformLabel.setAttribute('aria-label',platform);
    const logo=getCollectionPlatformLogo(platform);
    if(logo){
      const icon=document.createElement('img');
      icon.className='gallery-platform-icon';
      icon.src=logo;
      icon.alt='';
      platformLabel.append(icon);
    }else platformLabel.innerHTML=ICON_STATUS_PLAYING;
    const line=document.createElement('span');
    line.className='gallery-platform-line';
    const name=document.createElement('span');
    name.className='gallery-platform-label';
    name.textContent=platform;
    line.append(platformLabel,name);
    marks.append(line);

    const artTags=document.createElement('div');artTags.className='gallery-art-tags';
    if(!JTDData.isAddon(game)){
      const possessions=document.createElement('div');
      possessions.className='gallery-possessions';
      const editions=new Map();
      for(const copy of copies){
        const support=JTDData.isDigital(copy) ? 'digital' : 'physical';
        const collector=support==='physical' && copy.collector === true;
        const japanese=copy.japanese === true;
        const key=JSON.stringify([support,collector,japanese]);
        const edition=editions.get(key) || {support,collector,japanese,count:0};
        edition.count++;
        editions.set(key,edition);
      }
      for(const {support,collector,japanese,count} of editions.values()){
        const badge=document.createElement('span');
        badge.className='gallery-capsule';
        badge.setAttribute('role','img');
        badge.title=[support==='physical' ? 'Physique' : 'Numérique',collector ? 'Collector' : '',japanese ? 'Japonais' : '',count>1 ? '×'+count : ''].filter(Boolean).join(' · ');
        badge.setAttribute('aria-label',badge.title);
        badge.innerHTML=MEDIA_ICONS[support]+(collector ? FORMAT_ICON_STAR : '')+
          (japanese ? '<span class="japanese-flag" aria-hidden="true"></span>' : '')+
          (count>1 ? '<span aria-hidden="true">'+count+'</span>' : '');
        possessions.append(badge);
      }
      for(const [kind,count] of linked || []){
        const badge=document.createElement('span');
        badge.className='gallery-capsule gallery-linked gallery-linked-'+kind;
        badge.title=kind==='dlc' ? (count>1 ? count+' DLC' : 'DLC') : 'Mise à niveau';
        badge.setAttribute('role','img');
        badge.setAttribute('aria-label',badge.title);
        badge.innerHTML=MEDIA_ICONS[kind]+'<span>'+escapeHTML(badge.title)+'</span>';
        artTags.append(badge);
      }
      marks.append(possessions);
    }
    card.querySelector('.card-identity').append(marks);
    if(JTDData.isAddon(game)){
      const label=document.createElement('span');
      label.className='gallery-addon-ribbon';
      label.classList.add('gallery-linked', 'gallery-linked-'+game.contentType);
      label.innerHTML=MEDIA_ICONS[game.contentType]+(game.contentType==='upgrade'?'Mise à niveau':'DLC seul');
      artTags.append(label);
    }
    if(artTags.childElementCount) card.querySelector('.card-banner').append(artTags);
    return card;
  }
  function renderGallery(grid,games){
    grid.dataset.view='rgl';
    grid.dataset.presentation=presentationMode;
    for(const button of presentation.children) button.setAttribute('aria-pressed',String(button.dataset.presentation===presentationMode));
    grid.dataset.density=presentationMode==='detail'?'2':controls.querySelector('input[name="gallery-density"]:checked').value;
    controls.querySelector('.rgl-density').classList.toggle('hidden',presentationMode==='detail');
    const singlePlatform=!!state.platform;
    group.querySelector('[value="platform"]').disabled=singlePlatform;
    group.value=singlePlatform && preferredGroup==='platform' ? 'none' : preferredGroup;
    const sections=new Map();
    const originals=new Map(GAMES.map(game=>[game.id,game]));
    const linkedByGroup=new Map();
    for(const child of GAMES){
      const parent=originals.get(child.parentId);
      if(!JTDData.canAttachContent(child,parent)) continue;
      const key=collectionGroupKey(parent);
      if(!linkedByGroup.has(key)) linkedByGroup.set(key,new Map());
      const counts=linkedByGroup.get(key);
      counts.set(child.contentType,(counts.get(child.contentType) || 0)+1);
    }
    const statusLabels=new Map(STATUS_OPTIONS.map(option=>[option.key,option.label]));
    const supportOf=game=>JTDData.isDigital(game) ? 'Numérique' : 'Physique';
    for(const game of games){
      const section = group.value==='platform' ? platformOf(game)
        : group.value==='media' ? supportOf(game)
        : group.value==='status' ? statusLabels.get(getEffectiveStatus(game)) || 'Sans statut' : '';
      if(!sections.has(section)) sections.set(section,new Map());
      const tiles=sections.get(section);
      const key=collectionGroupKey(game);
      if(!tiles.has(key)) tiles.set(key,[]);
      tiles.get(key).push(game);
    }
    let index=0;
    const ordered=group.value==='media'
      ? ['Physique','Numérique'].filter(label=>sections.has(label)).map(label=>[label,sections.get(label)])
      : sections;
    for(const [label,tiles] of ordered){
      const section=document.createElement('section');
      section.className='gallery-group';
      if(label){
        const heading=document.createElement('h2');
        if(group.value==='platform'){
          const logo=getCollectionPlatformLogo(label);
          if(logo){
            const icon=document.createElement('img');
            icon.src=logo;
            icon.alt='';
            heading.append(icon);
          }else{
            const marker=document.createElement('span');
            marker.className='gallery-platform-dot';
            marker.style.backgroundColor=getPlatformColor(label);
            marker.setAttribute('aria-hidden','true');
            heading.append(marker);
          }
        }
        heading.append(label);
        section.append(heading);
      }
      const row=document.createElement('div');
      row.className='gallery-grid';
      for(const copies of tiles.values()){
        const game=copies.find(copy=>copy.squareImage) || copies[0];
        row.append(renderTile(game,copies,linkedByGroup.get(collectionGroupKey(originals.get(game.id) || game)),
          navigationPage==='collection' && index++<12?'eager':'lazy'));
      }
      section.append(row);
      grid.append(section);
    }
    return true;
  }

  let editor = null;
  const editorTitles = {identity:'Modifier la fiche',purchase:'Modifier cet achat',link:'Modifier le rattachement'};
  function addonEditLabel(game){
    return JTDData.isDLC(game) ? 'Modifier ce DLC' : 'Modifier cette mise à niveau';
  }
  function resetEditor(){
    editor=null;
    delete overlay.dataset.galleryEditor;
  }
  function edit(scope, game){
    const returnId=editingId;
    const target=scope==='identity' ? collectionGameVersions(game)[0] : game;
    if(target.id!==editingId) openModal(target.id);
    editor={scope,returnId};
    overlay.dataset.galleryEditor=scope;
    byId('modal-title').textContent=scope==='addon' ? addonEditLabel(target) : editorTitles[scope];
    editCollectionSheet({identity:'f-nom',addon:'f-nom',purchase:'f-nom',link:'f-parent-enabled'}[scope]);
  }
  function addEdition(game){
    openModal(null,'games',{kind:'game',platform:game.plateforme,editionOf:game.id});
    byId('f-nom').value = game.nom;
    byId('f-image').value = game.image || '';
    byId('f-image-fit').value = game.imageFit || 'contain';
    fillArtworkFields('f',game);
    byId('f-media').value = JTDData.isDigital(game) ? 'digital' : 'physical';
    updateDigitalFields();
    editor={scope:'edition',returnId:game.id};
    overlay.dataset.galleryEditor='edition';
    byId('modal-title').textContent='Ajouter une édition';
    openBoardEditor('modal-overlay','f',dismissCollectionEditor);
  }
  function saveEdition(){
    const original=GAMES.find(game=>game.id===editor.returnId);
    if(!original) return returnFromEditor();
    window.JTDDialogs.clearErrors(overlay);
    const {nom,plateforme,collector,japanese,image,imageFit,...artwork}=readIdentityFields('f');
    if(!nom){window.JTDDialogs.error('f-nom','Indique le nom de cet exemplaire.');return true;}
    if(plateforme!==original.plateforme){
      window.JTDDialogs.error('f-plateforme','Une édition doit utiliser la plateforme de cette fiche.');
      return true;
    }
    let fields;
    try{
      const digital=readDigitalFields();
      if(JTDData.isAddon(digital)) throw {field:'f-nom',message:'Ajoute les DLC et mises à niveau depuis la section Contenus additionnels.'};
      fields={nom,plateforme,collector,japanese,image,imageFit,...artwork,...digital,...readPurchaseFields(JTDData.isDigital(digital))};
    }catch(error){window.JTDDialogs.error(error.field || 'f-nom',error.message);return true;}
    const gameGroup=original.gameGroup || crypto.randomUUID();
    const next=GAMES.map(item=>{
      if(item.id===original.id) return {...updateBundleMember(item,fields.purchaseBundle),gameGroup};
      return updateBundleMember(item,fields.purchaseBundle);
    });
    next.push({id:crypto.randomUUID(),status:original.status || null,...fields,gameGroup});
    if(!commitCollection(next)) return true;
    render();
    returnFromEditor();
    showToast('Édition ajoutée à la fiche.');
    return true;
  }
  function returnFromEditor(){
    if(!editor) return false;
    openModal(editor.returnId);
    return true;
  }
  function saveEditor(){
    if(!editor) return false;
    if(editor.scope==='edition') return saveEdition();
    const game=sheetGame();
    if(!game) { closeModal(); return true; }
    window.JTDDialogs.clearErrors(overlay);
    const fail=(field,message)=>{window.JTDDialogs.error(field,message);return true;};
    let fields={};
    let copies=[game];
    if(editor.scope==='identity' || editor.scope==='addon'){
      const {nom,plateforme,image,imageFit,...artwork}=readIdentityFields('f');
      if(!nom) return fail('f-nom','Indique le nom du jeu.');
      if(!plateforme) return fail('f-plateforme','Choisis une plateforme.');
      // Only changes to the shared fields should overwrite another copy's data.
      fields=Object.fromEntries(Object.entries({nom,plateforme,image,imageFit,...artwork}).filter(([key,value])=>
        value!==(game[key] ?? (['imageFit','squareImageFit'].includes(key) ? 'contain' : null))));
      copies=collectionGameVersions(game);
      if(fields.plateforme && copies.some(copy=>hasIncompatibleContent(copy,fields) ||
        (JTDData.contentParent(copy,GAMES) && !JTDData.canAttachContent({...copy,...fields},JTDData.contentParent(copy,GAMES))))){
        return fail('f-plateforme','Cette plateforme est incompatible avec un rattachement existant. Modifie le rattachement avant de changer de plateforme.');
      }
    }else if(editor.scope==='link'){
      const parentId=byId('f-parent-enabled').checked ? byId('f-parent').value : null;
      const parent=GAMES.find(item=>item.id===parentId);
      if(parentId!==null && !JTDData.canAttachContent(game,parent)){
        return fail('f-parent-search','Choisis un jeu de base compatible ou désactive le rattachement.');
      }
      fields={parentId};
    }
    if(editor.scope==='purchase'){
      const {nom,image,imageFit}=readIdentityFields('f');
      if(!nom) return fail('f-nom','Indique le nom de cet exemplaire.');
      fields={nom,image,imageFit};
    }
    if(editor.scope==='purchase' || editor.scope==='addon'){
      const digital=JTDData.isDigital(game);
      try {
        fields={...fields,...readPurchaseFields(digital),...(editor.scope==='purchase' ? readArtworkFields('f') : {}),
          ...(digital ? (JTDData.isAddon(game) ? {} : {japanese:byId('f-japanese').checked}) : {collector:byId('f-collector').checked,japanese:byId('f-japanese').checked})};
      } catch(error){ return fail(error.field,error.message); }
    }
    const ids=new Set(copies.map(copy=>copy.id));
    if(Object.keys(fields).length){
      const next=GAMES.map(copy=>{
        if(!ids.has(copy.id)) return updateBundleMember(copy,fields.purchaseBundle);
        const customName=editor.scope==='identity' && copy.nom!==game.nom;
        return {...copy,...fields,...(customName ? {nom:copy.nom} : {})};
      });
      if(!commitCollection(next)) return true;
    }
    buildPlatformList();
    render();
    returnFromEditor();
    showToast('Modifications enregistrées.');
    return true;
  }
  function saveGroup(next,id){
    if(!commitCollection(next)) return;
    render();
    openModal(id);
  }
  function detach(copy){
    confirmAction('Cet achat ouvrira sa propre fiche. Son statut et ses contenus rattachés seront repris.',()=>{
      saveGroup(GAMES.map(game=>game.id===copy.id?{...game,gameGroup:null}:game),copy.id);
    },{title:'Dissocier cet exemplaire ?',confirmLabel:'Dissocier'});
  }
  function groupingPanel(game){
    const panel=document.createElement('div');
    panel.id='gallery-link-panel';
    panel.className='hidden';
    panel.innerHTML='<div class="gallery-link-form">'+
      '<label>Rechercher <input type="search" placeholder="Titre du jeu"></label>'+
      '<label>Jeu à regrouper <select><option value="">Choisir un autre achat</option></select></label>'+
      '<label class="hidden">Statut commun <select></select></label>'+
      '<div class="gallery-link-actions"><button type="button" class="btn btn-ghost">Annuler</button><button type="button" class="btn btn-primary" disabled>Associer</button></div></div>';
    const search=panel.querySelector('input');
    const [target,status]=panel.querySelectorAll('select');
    const [cancel,submit]=panel.querySelectorAll('button');
    cancel.onclick=()=>{
      panel.classList.add('hidden');
      byId('f-game-actions')?.querySelector('summary').focus();
    };
    const optionsFor=selected=>{
      const possible=[game.status || null,selected?.status || null];
      const choices=[...new Set(possible)];
      status.replaceChildren(...choices.map(key=>new Option(STATUS_OPTIONS.find(item=>item.key===key)?.label || 'Sans statut',key || '')));
      status.parentElement.classList.toggle('hidden',!selected || choices.length===1);
      submit.disabled=!selected;
    };
    search.addEventListener('input',()=>{
      const needle=JTDData.searchKey(search.value.trim());
      const choices=needle ? GAMES.filter(candidate=>!JTDData.isAddon(candidate) &&
        candidate.plateforme===game.plateforme && collectionGroupKey(candidate)!==collectionGroupKey(game) && JTDData.searchKey(candidate.nom+' '+candidate.plateforme).includes(needle)).slice(0,30) : [];
      target.replaceChildren(new Option('Choisir un autre achat',''),...choices.map(candidate=>new Option(candidate.nom+' · '+candidate.plateforme,candidate.id)));
      optionsFor(null);
    });
    target.addEventListener('change',()=>optionsFor(GAMES.find(item=>item.id===target.value)));
    submit.addEventListener('click',()=>{
      const selected=GAMES.find(item=>item.id===target.value);
      const current=sheetGame();
      if(!selected || !current || selected.plateforme!==current.plateforme || collectionGroupKey(selected)===collectionGroupKey(current)) return;
      const ids=new Set([...collectionGameVersions(current),...collectionGameVersions(selected)].map(copy=>copy.id));
      const gameGroup=crypto.randomUUID();
      saveGroup(GAMES.map(copy=>ids.has(copy.id)?{...copy,gameGroup,status:status.value || null}:copy),current.id);
    });
    return panel;
  }
  function clearSheet(){
    const context=overlay.querySelector('.universal-sheet-context');
    if(context) context.replaceWith(...context.children);
    overlay.classList.remove('gallery-sheet','gallery-sheet-purchases-visible');
    purchaseSection.classList.add('hidden');
    purchaseSection.replaceChildren();
    back.classList.add('hidden');
    actionSlot.replaceChildren();
  }
  function purchaseActions(copy, canDetach){
    const addon=JTDData.isAddon(copy);
    const actions=[addon ? [addonEditLabel(copy),()=>edit('addon',copy),null,'edit']
      : ['Modifier cet achat',()=>edit('purchase',copy),null,'edit']];
    if(canDetach) actions.push(['Dissocier cet exemplaire',()=>detach(copy),null,'link']);
    if(addon){
      actions.push(['Modifier le rattachement',()=>edit('link',copy),null,'link']);
    }
    if(!JTDData.isDigital(copy)) actions.push(['Mettre en vente',()=>openSaleModal(copy.id,'new'),null,'sale']);
    actions.push(['Supprimer cet achat',()=>{
      if(editingId!==copy.id) openModal(copy.id);
      deleteGame();
    },null,'delete']);
    const menu=sheetActions(actions);
    menu.classList.add('gallery-purchase-menu');
    const toggle=menu.querySelector('summary');
    toggle.className='gallery-purchase-edit';
    toggle.setAttribute('aria-label','Actions de l’achat · '+[formatOf(copy),...editionLabels(copy)].join(' · '));
    toggle.innerHTML=contextEditIcon();
    return menu;
  }
  const chevron = '<svg class="detail-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';

  function detailButton(label,action,className='detail-link'){
    const button=document.createElement('button');
    button.type='button';
    button.className=className;
    button.textContent=label;
    button.onclick=action;
    return button;
  }
  function detailSection(title, action){
    const group=document.createElement('section');
    group.className='gallery-purchase-group';
    const header=document.createElement('header');
    header.className='detail-section-heading';
    const heading=document.createElement('h3');
    heading.textContent=title;
    header.append(heading);
    if(action) header.append(action);
    const panel=document.createElement('div');
    panel.className='detail-panel';
    group.append(header,panel);
    purchaseSection.append(group);
    return panel;
  }
  function detailArtwork(item){
    return sheetArtworkHtml(item,true,'detail-square') ||
      '<span class="detail-square detail-placeholder">'+platformMark(item.plateforme)+'</span>';
  }
  function purchaseMetadata(item){
    const purchase=JTDData.purchaseInfo(item);
    const bundled=purchase!==item;
    return {
      line:[purchase.date ? dateFR(purchase.date) : '',purchase.source || item.source].filter(Boolean).join(' · '),
      price:bundled ? 'Inclus dans un bundle' : purchase.prix == null ? '—' : purchaseMoney(item),
      bundle:bundled ? purchase.name : ''
    };
  }
  function openPurchaseBundle(bundle){
    const id='collection-bundle-overlay';
    const close=()=>window.JTDDialogs.close(id);
    byId('collection-bundle-back').onclick=close;
    byId('collection-bundle-title').textContent=bundle.name;
    const body=byId('collection-bundle-body');
    const members=GAMES.filter(item=>item.purchaseBundle?.id===bundle.id);
    body.innerHTML='<p>'+escapeHTML([bundle.date && dateFR(bundle.date),bundle.source].filter(Boolean).join(' · '))+'</p>'+
      '<h3>Contenus du bundle</h3><div class="detail-panel"></div><div class="detail-summary-total"><span>Prix total du bundle</span><strong>'+
      escapeHTML(purchaseMoney(bundle))+'</strong></div>';
    const panel=body.querySelector('.detail-panel');
    for(const member of members){
      const entry=detailButton(member.nom,()=>{
        close();
        openRelatedSheet(member.id);
      },'detail-related-game');
      entry.innerHTML=detailArtwork(member)+'<span><strong>'+escapeHTML(member.nom)+'</strong><small>'+
        detailPlatform(member.plateforme)+' · '+escapeHTML(formatOf(member))+'</small></span>'+chevron;
      panel.append(entry);
    }
    window.JTDDialogs.open(id,{onDismiss:close,initialFocus:'#collection-bundle-title'});
  }
  function editionTitle(item,canonical){
    if(item.nom!==canonical.nom) return item.nom;
    if(JTDData.isDigital(item)) return item.japanese ? 'Édition numérique japonaise' : 'Édition numérique';
    if(item.collector) return item.japanese ? 'Édition collector japonaise' : 'Édition collector';
    return item.japanese ? 'Édition japonaise' : 'Édition physique';
  }
  function purchaseRow(item,canonical,options={}){
    const {content=false,canDetach=false}=options;
    const addon=JTDData.isAddon(item);
    const row=document.createElement('div');
    row.className='gallery-purchase-row';
    const info=document.createElement('div');
    info.className='gallery-purchase-info';
    const digital=JTDData.isDigital(item);
    const symbol=document.createElement('span');
    symbol.className='detail-support-icon';
    symbol.innerHTML=MEDIA_ICONS[digital?'digital':'physical'];
    const marks=(item.collector && !digital ? '<span class="detail-collector" aria-label="Collector">'+FORMAT_ICON_STAR+'</span>' : '')+
      (item.japanese ? '<span class="japanese-flag" role="img" aria-label="Édition japonaise"></span>' : '');
    const {line,price,bundle}=purchaseMetadata(item);
    const title=addon ? (content ? item.nom : 'Contenu numérique') : editionTitle(item,canonical);
    info.innerHTML='<strong class="gallery-purchase-title gallery-format-heading">'+
      (addon && content ? '<span class="detail-kind-icon" data-kind="'+item.contentType+'">'+contentIcon(item)+'</span>' : symbol.outerHTML)+
      escapeHTML(title)+(addon ? '' : marks)+'</strong>'+
      (item.plateforme!==canonical.plateforme && !addon ? '<small>'+escapeHTML(item.plateforme)+'</small>' : '')+
      (line ? '<small class="gallery-purchase-details">'+escapeHTML(line)+'</small>' : '');
    const amount=document.createElement('span');
    amount.className='detail-amount';
    amount.textContent=price;
    if(bundle) amount.classList.add('detail-amount-bundle');
    row.insertAdjacentHTML('beforeend',detailArtwork(item));
    info.append(amount);
    row.append(info);
    if(content){
      const open=detailButton('Voir '+item.nom,()=>openRelatedSheet(item.id),'detail-chevron-button');
      open.setAttribute('aria-label',open.textContent);
      open.dataset.detailTarget=item.id;
      open.innerHTML=chevron;
      row.append(open);
    }else if(!addon) row.append(purchaseActions(item,canDetach));
    if(bundle){
      const bundleLink=detailButton(bundle,()=>openPurchaseBundle(JTDData.purchaseInfo(item)),'detail-bundle');
      bundleLink.innerHTML=MEDIA_ICONS.bundle+'<span><small>Acheté dans un bundle</small><strong>'+escapeHTML(bundle)+'</strong></span>'+chevron;
      row.append(bundleLink);
    }
    return row;
  }
  function addPurchaseSummary(copies,children){
    const categories=[['Éditions',copies],['DLC',children.filter(JTDData.isDLC)],['Mises à niveau',children.filter(item=>item.contentType==='upgrade')]];
    // Bundle prices are shared between fiches and belong to the collection-wide total.
    const individual=items=>JTDData.uniquePurchases(items.filter(item=>JTDData.purchaseInfo(item)===item));
    const total=JTDData.purchaseTotal(individual([...copies,...children]));
    
    const summary=document.createElement('section');
    summary.className='detail-purchase-total';
    const breakdown=categories.map(([label,items])=>[label,JTDData.purchaseTotal(individual(items))]).filter(([,amount])=>amount!=null);
    summary.innerHTML='<h3>Informations complémentaires</h3><p class="detail-purchase-counts">'+categories.map(([label,items])=>items.length+' '+(label==='DLC'?'DLC':label==='Éditions'?(items.length===1?'édition':'éditions'):(items.length===1?'mise à niveau':'mises à niveau'))).join(' · ')+'</p>'+ (total==null?'':'<div class="detail-summary-total"><span>Total des achats individuels</span><strong>'+escapeHTML(purchaseMoney({prix:total}))+'</strong></div>');
    if(breakdown.length>1){
      const bar=document.createElement('div');
      bar.className='detail-spending-bar';
      bar.setAttribute('aria-hidden','true');
      const list=document.createElement('dl');
      list.className='detail-spending-breakdown';
      for(const [label,amount] of breakdown){
        const index=categories.findIndex(([title])=>title===label);
        const segment=document.createElement('span');
        segment.dataset.category=index;
        segment.style.flexGrow=amount;
        bar.append(segment);
        const row=document.createElement('div');
        row.dataset.category=index;
        row.innerHTML='<dt>'+label+'</dt><dd>'+escapeHTML(purchaseMoney({prix:amount}))+'</dd>';
        list.append(row);
      }
      summary.append(bar,list);
    }
    purchaseSection.append(summary);
  }
  function detailPlatform(name){
    if(!name) return 'Non renseignée';
    const logo=getCollectionPlatformLogo(name);
    return '<span class="detail-platform-name">'+(logo ? '<img src="'+escapeHTML(logo)+'" alt="">' : '')+escapeHTML(name)+'</span>';
  }
  function renderAddonSheet(game){
    const parent=JTDData.contentParent(game,GAMES);
    if(game.contentType==='upgrade'){
      const platforms=detailSection('Plateformes');
      platforms.innerHTML='<div class="detail-platform-route"><span><small>Origine</small><strong>'+
        detailPlatform(parent?.plateforme)+'</strong></span><span class="detail-kind-icon" data-kind="upgrade" aria-hidden="true">→</span>'+
        '<span><small>Destination</small><strong>'+detailPlatform(game.plateforme)+'</strong></span></div>';
    }
    const related=detailSection(game.contentType==='upgrade' ? 'Jeu d’origine' : 'Jeu associé');
    if(parent){
      const open=detailButton(parent.nom,()=>openRelatedSheet(parent.id),'detail-related-game content-base-link');
      open.dataset.detailTarget=parent.id;
      open.innerHTML=detailArtwork(parent)+'<span><strong>'+escapeHTML(parent.nom)+'</strong><small>'+
        detailPlatform(parent.plateforme)+'</small></span>'+chevron;
      related.append(open);
    }else{
      related.append(detailButton('Associer à un jeu',()=>edit('link',game)));
    }
    const purchase=detailSection('Informations d’achat');
    purchase.append(purchaseRow(game,game),detailButton(addonEditLabel(game),()=>edit('addon',game)));
  }
  function renderSheet(game){
    clearSheet();
    if(!game) return;
    overlay.classList.add('gallery-sheet');
    back.classList.remove('hidden');
    byId('modal-title').textContent='Collection';
    const existingMenu=byId('f-game-actions');
    if(existingMenu) actionSlot.append(existingMenu);
    const copies=collectionGameVersions(game);
    const canonical=copies[0];
    const addon=JTDData.isAddon(game);
    const art=copies.find(copy=>copy.squareImage) || copies.find(copy=>copy.image) || canonical;
    const displayPlatform=collectionDisplayPlatform(game);
    const identity=byId('f-identity-summary');
    identity.classList.toggle('detail-addon-identity',addon);
    identity.innerHTML=identitySummaryHtml({...art,nom:canonical.nom,plateforme:displayPlatform,collector:false,japanese:false},'',true);
    identity.querySelector('.identity-edit-btn')?.remove();
    const platformLine=identity.querySelector('.identity-copy > span');
    platformLine?.classList.add('gallery-sheet-platform');
    const color=getPlatformColor(displayPlatform);
    identity.style.setProperty('--detail-platform',color);
    const fallback=platformLine?.querySelector('.identity-platform-dot');
    const logo=fallback && getCollectionPlatformLogo(displayPlatform);
    if(logo){
      const icon=document.createElement('img');
      icon.src=logo;
      icon.alt='';
      fallback.replaceWith(icon);
    }
    if(addon){
      identity.querySelector('.identity-thumb')?.remove();
      identity.insertAdjacentHTML('afterbegin',detailArtwork(game));
      identity.querySelector('.identity-copy').insertAdjacentHTML('afterbegin','<span class="detail-kind-icon" data-kind="'+game.contentType+'">'+
        contentIcon(game)+escapeHTML(contentKind(game))+'</span>');
      renderAddonSheet(game);
    }else{
      const children=copies.flatMap(gameContents);
      const sorted=[...copies].sort((a,b)=>Number(JTDData.isDigital(a))-Number(JTDData.isDigital(b)));
      purchaseSection.append(groupingPanel(game));
      const editions=detailSection('Mes éditions');
      editions.classList.add('detail-purchase-list');
      for(const copy of sorted) editions.append(purchaseRow(copy,{...canonical,plateforme:displayPlatform},{canDetach:copies.length>1}));
      for(const [title,items] of [['DLC rattachés',children.filter(JTDData.isDLC)],['Mises à niveau',children.filter(item=>item.contentType==='upgrade')]]){
        const extras=detailSection(title);
        extras.classList.add('detail-purchase-list');
        if(!items.length){
          const empty=document.createElement('p');
          empty.className='detail-empty';
          empty.textContent=title==='DLC rattachés'?'Aucun DLC rattaché':'Aucune mise à niveau';
          extras.append(empty);
        }
        for(const child of items){
          const block=document.createElement('div');
          block.className='detail-content-block';
          block.append(purchaseRow(child,canonical,{content:true}));
          if(JTDData.isDLC(child)) block.append(progressionRow(child,'Progression du DLC'));
          else block.insertAdjacentHTML('beforeend','<small class="detail-upgrade-route">'+detailPlatform(game.plateforme)+' → '+detailPlatform(child.plateforme)+'</small>');
          extras.append(block);
        }
      }
      addPurchaseSummary(copies,children);
    }
    identity.insertAdjacentHTML('afterbegin','<div class="journal-v4-backdrop" aria-hidden="true">'+boardThumb({...art,nom:canonical.nom,plateforme:displayPlatform},true)+'</div>');
    const statusSection=byId('f-sheet-status');
    if(statusSection.nextElementSibling!==purchaseSection) purchaseSection.before(statusSection);
    purchaseSection.classList.remove('hidden');
    overlay.classList.add('gallery-sheet-purchases-visible');
    renderCompletion(game);
    const context=document.createElement('div');
    context.className='universal-sheet-context';
    statusSection.before(context);
    context.append(statusSection,purchaseSection,byId('f-content-details'));
  }
  function progressionRow(game,label){
    const row=document.createElement('div');
    row.className='gallery-completion-row';
    row.dataset.completionId=game.id;
    const status=STATUS_OPTIONS.find(option=>option.key===getEffectiveStatus(game));
    row.innerHTML='<span class="detail-progress-icon" aria-hidden="true">'+(status?.icon || ICON_STATUS_TODO)+
      '</span><span class="detail-progress-copy">'+(label?'<span class="detail-progress-label">'+label+'</span>':'')+'</span>';
    const linked=window.getLinkedJournalCompletion?.(game.id);
    const copy=row.querySelector('.detail-progress-copy');
    if(!linked){
      copy.append(completionMenu(game));
      return row;
    }
    const current=document.createElement('strong');
    current.className='detail-progress-status';
    current.textContent=status?.label || 'Sans statut';
    copy.append(current);
    if(linked.date||linked.feeling){
      const details=document.createElement('small');details.className='gallery-journal-summary';
      details.textContent=[linked.date,linked.feeling].filter(Boolean).join(' · ');copy.append(details);
    }
    if(JOURNAL_ENABLED){
      const journal=detailButton('Journal',()=>{
        closeModal();
        window.openJournalEntry(linked.id);
      });
      journal.insertAdjacentHTML('beforeend',chevron);
      row.append(journal);
    }
    return row;
  }
  function renderCompletion(game){
    const statusSection=byId('f-sheet-status');
    statusSection.replaceChildren();
    if(!isPlayablePurchase(game)) return;
    const heading=document.createElement('h3');
    heading.textContent='Complétion';
    statusSection.append(heading,progressionRow(game,''));
  }
  function completionMenu(game){
    const change=key=>{
      if(key!==(getEffectiveStatus(GAMES.find(copy=>copy.id===game.id)) || null)) setStatus(game.id,key);
      [...overlay.querySelectorAll('[data-completion-id]')]
        .find(row=>row.dataset.completionId===game.id)?.querySelector('summary').focus({preventScroll:true});
    };
    const menu=sheetActions([
      ...STATUS_OPTIONS.map(option=>[option.label,()=>change(option.key)]),
      ['Sans statut',()=>change(null)]
    ]);
    menu.classList.add('gallery-completion-menu');
    menu.querySelectorAll('button').forEach((button,index)=>{
      const status=STATUS_OPTIONS[index];
      const icon=document.createElement('span');
      icon.className='gallery-status-symbol';
      icon.setAttribute('aria-hidden','true');
      icon.innerHTML=status?.icon || '—';
      button.prepend(icon);
      button.style.setProperty('--choice-color',status?.color || 'var(--ui-text-muted)');
    });
    const tag=menu.querySelector('summary');
    tag.className='game-sheet-status';
    function updateTag(){
      const current=GAMES.find(copy=>copy.id===game.id);
      const key=current ? getEffectiveStatus(current) || null : null;
      const status=STATUS_OPTIONS.find(option=>option.key===key);
      tag.style.setProperty('--status-color',status?.color || 'var(--ui-text-muted)');
      tag.style.setProperty('--status-fill',status?.fill || 'var(--ui-border)');
      tag.innerHTML='<span>'+escapeHTML(status?.label || 'Sans statut')+'</span><svg class="gallery-status-chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 6 4 4 4-4"/></svg>';
      tag.setAttribute('aria-label','Modifier le statut de complétion · '+(status?.label || 'Sans statut'));
      menu.querySelectorAll('button').forEach((button,index)=>{
        button.setAttribute('aria-pressed',String((STATUS_OPTIONS[index]?.key || null)===key));
      });
    }
    updateTag();
    return menu;
  }
  window.RGLGallery={active:true,render:renderGallery,sheet:renderSheet,clearSheet,
    backFromSheet,resetSheetNavigation(){sheetTrail.length=0;},
    edit,addEdition,addonEditLabel,resetEditor,returnFromEditor,saveEditor,editingEdition:()=>editor?.scope==='edition',
    refreshCompletion(){
      const game=sheetGame();
      if(!game || !overlay.classList.contains('gallery-sheet')) return;
      renderContentDetails(game);
      renderCompletion(game);
      for(const row of purchaseSection.querySelectorAll('[data-completion-id]')){
        const child=GAMES.find(item=>item.id===row.dataset.completionId);
        if(child) row.replaceWith(progressionRow(child,'Progression du DLC'));
      }
    },
    openGrouping(){
      const panel=byId('gallery-link-panel');
      if(!panel) return;
      panel.classList.remove('hidden');
      panel.querySelector('input').focus();
    }
  };
  if(IS_PREVIEW_MODE) render();
})();
