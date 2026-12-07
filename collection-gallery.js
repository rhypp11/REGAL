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
  const groupKey = game => game.gameGroup && !JTDData.isAddon(game) ? JSON.stringify([game.gameGroup,game.plateforme]) : 'purchase:'+game.id;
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
      topRow.insertBefore(appearance,byId('add-btn'));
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
  back.addEventListener('click',closeModal);

  function platformLogo(platform){
    const builtIn=/^(?:Nintendo )?Switch(?: [12])?$/i.test(platform) ? 'switch'
      : /^(?:PlayStation\s*|PS)[1-5]$/i.test(platform) ? 'playstation'
      : /^PC$/i.test(platform) ? 'pc' : null;
    return getPlatformLogo(platform) || (builtIn ? new URL('preview-assets/'+builtIn+'.svg',location.href).href : null);
  }
  function renderTile(game, copies, linked, loading){
    const card=renderCard(game,{imageLoading:loading});
    const cover=card.querySelector('.card-banner');
    card.classList.toggle('gallery-cover-only',!!cover.querySelector('img'));
    const marks=document.createElement('div');
    marks.className='gallery-marks';
    const platform=platformOf(game);
    const platformLabel=document.createElement('span');
    platformLabel.className='gallery-platform';
    platformLabel.title=platform;
    platformLabel.setAttribute('role','img');
    platformLabel.setAttribute('aria-label',platform);
    const logo=platformLogo(platform);
    if(logo){
      const icon=document.createElement('img');
      icon.className='gallery-platform-icon';
      icon.src=logo;
      icon.alt='';
      platformLabel.append(icon);
    }else platformLabel.innerHTML=ICON_STATUS_PLAYING;
    marks.append(platformLabel);
    const editions=physicalEditionMarks(copies);
    if(editions){
      const label=document.createElement('span');
      label.className='gallery-platform-label';
      label.textContent=shortPlatform(platform);
      label.title=platform;
      marks.append(label);
      marks.insertAdjacentHTML('beforeend',editions);
    }
    const formats=new Map();
    for(const copy of copies){
      const key=JTDData.isAddon(copy) ? copy.contentType : JTDData.isDigital(copy) ? 'digital' : 'physical';
      formats.set(key,(formats.get(key) || 0)+1);
    }
    for(const [key,count] of formats){
        const format=document.createElement('span');
        const label={digital:'Numérique',physical:'Physique',dlc:'DLC',upgrade:'Mise à niveau'}[key];
        format.className='gallery-format';
      format.setAttribute('aria-label',label+' · '+count);
        format.setAttribute('role','img');
        format.title=label;
      format.innerHTML=MEDIA_ICONS[key]+(copies.length>1 ? '<span aria-hidden="true">'+count+'</span>' : '');
        marks.append(format);
    }
    const contents=document.createElement('div');
    contents.className='gallery-content-counts';
    for(const [kind,count] of linked || []){
      const badge=document.createElement('span');
      badge.className='gallery-linked gallery-linked-'+kind;
      const label=kind==='dlc' ? 'DLC' : count===1 ? 'mise à niveau' : 'mises à niveau';
      badge.title=count+' '+label;
      badge.setAttribute('role','img');
      badge.setAttribute('aria-label',badge.title);
      badge.innerHTML=MEDIA_ICONS[kind]+'<span aria-hidden="true">+'+count+'</span>';
      contents.append(badge);
    }
    if(contents.childElementCount) cover.append(contents);
    if(copies.length>1) card.classList.add('gallery-multiple-copies');
    card.querySelector('.card-identity').append(marks);
    if(JTDData.isAddon(game)){
      const label=document.createElement('span');
      label.className='gallery-addon-ribbon';
      label.textContent=game.contentType==='upgrade' ? 'Mise à niveau' : 'DLC';
      card.querySelector('.card-banner').append(label);
    }
    return card;
  }
  function renderGallery(grid,games){
    grid.dataset.view='rgl';
    grid.dataset.density=controls.querySelector('input[name="gallery-density"]:checked').value;
    const singlePlatform=!!state.platform;
    group.querySelector('[value="platform"]').disabled=singlePlatform;
    group.value=singlePlatform && preferredGroup==='platform' ? 'none' : preferredGroup;
    const sections=new Map();
    const originals=new Map(GAMES.map(game=>[game.id,game]));
    const linkedByGroup=new Map();
    for(const child of GAMES){
      const parent=originals.get(child.parentId);
      if(!JTDData.canAttachContent(child,parent)) continue;
      const key=groupKey(parent);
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
      const key=groupKey(game);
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
          const logo=platformLogo(label);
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
        row.append(renderTile(game,copies,linkedByGroup.get(groupKey(originals.get(game.id) || game)),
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
  function returnFromEditor(){
    if(!editor) return false;
    openModal(editor.returnId);
    return true;
  }
  function saveEditor(){
    if(!editor) return false;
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
          ...(digital ? {} : {collector:byId('f-collector').checked,japanese:byId('f-japanese').checked})};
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
        candidate.plateforme===game.plateforme && groupKey(candidate)!==groupKey(game) && JTDData.searchKey(candidate.nom+' '+candidate.plateforme).includes(needle)).slice(0,30) : [];
      target.replaceChildren(new Option('Choisir un autre achat',''),...choices.map(candidate=>new Option(candidate.nom+' · '+candidate.plateforme,candidate.id)));
      optionsFor(null);
    });
    target.addEventListener('change',()=>optionsFor(GAMES.find(item=>item.id===target.value)));
    submit.addEventListener('click',()=>{
      const selected=GAMES.find(item=>item.id===target.value);
      const current=sheetGame();
      if(!selected || !current || selected.plateforme!==current.plateforme || groupKey(selected)===groupKey(current)) return;
      const ids=new Set([...collectionGameVersions(current),...collectionGameVersions(selected)].map(copy=>copy.id));
      const gameGroup=crypto.randomUUID();
      saveGroup(GAMES.map(copy=>ids.has(copy.id)?{...copy,gameGroup,status:status.value || null}:copy),current.id);
    });
    return panel;
  }
  function clearSheet(){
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
  function renderSheet(game){
    clearSheet();
    if(!game) return;
    overlay.classList.add('gallery-sheet');
    back.classList.remove('hidden');
    const existingMenu=byId('f-game-actions');
    if(existingMenu) actionSlot.append(existingMenu);
    const copies=collectionGameVersions(game);
    const canonical=copies[0];
    const art=copies.find(copy=>copy.image) || copies.find(copy=>copy.squareImage) || canonical;
    const identity=byId('f-identity-summary');
    const upgraded=JTDData.isDigital(game) && !JTDData.isAddon(game) && collectionDisplayPlatform(game)!==game.plateforme;
    const platform=collectionDisplayPlatform(game);
    identity.innerHTML=identitySummaryHtml({...art,nom:canonical.nom,plateforme:platform,collector:false,japanese:false},
      upgraded ? 'Nintendo Switch 2 Edition' : '');
    identity.querySelector('.identity-edit-btn')?.remove();
    const platformLine=identity.querySelector('.identity-copy > span');
    platformLine?.classList.add('gallery-sheet-platform');
    const fallback=platformLine?.querySelector('.identity-platform-dot');
    const logo=fallback && platformLogo(platform);
    if(logo){
      const icon=document.createElement('img');
      icon.src=logo;
      icon.alt='';
      fallback.replaceWith(icon);
    }
    const addon=JTDData.isAddon(game);
    const children=addon ? [] : copies.flatMap(gameContents);
    const sorted=[...copies].sort((a,b)=>Number(JTDData.isDigital(a))-Number(JTDData.isDigital(b)));
    if(!addon) purchaseSection.append(groupingPanel(game));
    appendPurchaseGroup(addon ? (JTDData.isDLC(game) ? 'DLC' : 'Nintendo Switch 2 Edition') : 'Jeu',sorted,copies.length>1);
    appendPurchaseGroup('DLC',children.filter(JTDData.isDLC));
    appendPurchaseGroup('Nintendo Switch 2 Edition',children.filter(child=>child.contentType==='upgrade'));
    purchaseSection.classList.remove('hidden');
    overlay.classList.add('gallery-sheet-purchases-visible');
    renderCompletion(game,copies);
  }
  function appendPurchaseGroup(label,purchases,canDetach=false){
    if(!purchases.length) return;
    const group=document.createElement('section');
    group.className='gallery-purchase-group';
    const heading=document.createElement('h3');
    heading.textContent=label;
    group.append(heading);
    const showPurchaseNames=purchases.some(copy=>copy.nom!==purchases[0].nom);
    for(const copy of purchases){
      const row=document.createElement('div');
      row.className='gallery-purchase-row';
      const addon=JTDData.isAddon(copy);
      row.classList.toggle('gallery-purchase-addon',addon);
      const info=document.createElement('div');
      info.className='gallery-purchase-info';
      const name=document.createElement('strong');
      name.className='gallery-purchase-title';
      name.textContent=copy.nom;
      const kind=document.createElement('span');
      kind.className='gallery-format-heading';
      const digital=JTDData.isDigital(copy);
      kind.textContent=addon ? formatOf(copy) : ['Version '+formatOf(copy).toLowerCase(),...editionLabels(copy)].join(' · ');
      const details=document.createElement('div');
      details.className='gallery-purchase-details';
      const {prix,date}=JTDData.purchaseInfo(copy);
      details.textContent=[prix!=null ? purchaseMoney(copy) : '',date ? dateFR(date) : '',copy.source].filter(Boolean).join(' · ');
      const art=addon ? purchaseArtwork(copy) : null;
      const thumb=document.createElement('div');
      thumb.className='gallery-purchase-thumb'+(art ? gameImageClass(art) : '');
      thumb.innerHTML=art?.image ? gameImageHtml(art) : addon ? contentIcon(copy) : MEDIA_ICONS[digital?'digital':'physical'];
      if(addon || showPurchaseNames) info.append(name);
      info.append(kind);
      info.insertAdjacentHTML('beforeend',bundleNameHtml(copy));
      if(details.textContent) info.append(details);
      row.append(thumb,info,purchaseActions(copy,canDetach));
      group.append(row);
    }
    purchaseSection.append(group);
  }
  function renderCompletion(game,copies){
    const statusSection=byId('f-sheet-status');
    statusSection.replaceChildren();
    if(!isPlayablePurchase(game)) return;
    const children=JTDData.isAddon(game) ? [] : copies.flatMap(gameContents).filter(JTDData.isDLC);
    const heading=document.createElement('h3');
    heading.className='form-section-title';
    heading.textContent='Journal';
    statusSection.append(heading);
    const included=HAS_PREVIEW_COLLECTION_DEMO && game.gameGroup==='demo-galaxy-compilation'
      ? (window.getJournalExportEntries?.() || []).filter(entry=>['journal-demo-galaxy-1','journal-demo-galaxy-2'].includes(entry.id)) : [];
    for(const entry of included){
      const row=document.createElement('div');
      row.className='gallery-completion-row';
      const label=document.createElement('span');
      label.textContent=entry.name;
      const button=document.createElement('button');
      button.type='button';
      button.className='btn btn-ghost';
      button.textContent=({completed:'Terminé',playing:'En cours',backlog:'À faire'})[entry.group] || 'Voir dans le journal';
      button.setAttribute('aria-label','Ouvrir dans le journal · '+entry.name+' · '+button.textContent);
      button.onclick=()=>{ closeModal(); window.openJournalEntry?.(entry.id); };
      row.append(label,button);
      statusSection.append(row);
    }
    for(const item of [...(included.length ? [] : [game]),...children]){
      const row=document.createElement('div');
      row.className='gallery-completion-row';
      row.dataset.completionId=item.id;
      const label=document.createElement('span');
      label.textContent=JTDData.isDLC(item) ? item.nom : 'Jeu de base';
      row.append(label,completionMenu(item));
      statusSection.append(row);
    }
  }
  function completionMenu(game){
    const change=key=>{
      if(key!==(getEffectiveStatus(GAMES.find(copy=>copy.id===game.id)) || null)) setStatus(game.id,key);
      [...byId('f-sheet-status').querySelectorAll('[data-completion-id]')]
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
      icon.innerHTML=status?.icon || '—';
      button.prepend(icon);
      button.style.setProperty('--choice-color',status?.color || 'var(--ui-text-muted)');
      button.style.setProperty('--choice-bg',status?.bg || 'var(--ui-surface)');
      button.style.setProperty('--choice-border',status?.border || 'var(--ui-border)');
    });
    const tag=menu.querySelector('summary');
    tag.className='game-sheet-status';
    function updateTag(){
      const current=GAMES.find(copy=>copy.id===game.id);
      const key=current ? getEffectiveStatus(current) || null : null;
      const status=STATUS_OPTIONS.find(option=>option.key===key);
      tag.style.setProperty('--status-color',status?.color || 'var(--ui-text-muted)');
      tag.style.setProperty('--status-fill',status?.fill || 'var(--ui-border)');
      tag.innerHTML=(status?.icon || '')+'<span>'+escapeHTML(status?.label || 'Sans statut')+'</span><svg class="gallery-status-chevron" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 6 4 4 4-4"/></svg>';
      tag.setAttribute('aria-label','Modifier le statut de complétion · '+(status?.label || 'Sans statut'));
      menu.querySelectorAll('button').forEach((button,index)=>{
        button.setAttribute('aria-pressed',String((STATUS_OPTIONS[index]?.key || null)===key));
      });
    }
    updateTag();
    return menu;
  }
  window.RGLGallery={active:true,render:renderGallery,sheet:renderSheet,clearSheet,
    edit,addonEditLabel,resetEditor,returnFromEditor,saveEditor,
    refreshCompletion(){
      const game=sheetGame();
      if(!game || !overlay.classList.contains('gallery-sheet')) return;
      renderContentDetails(game);
      renderCompletion(game,collectionGameVersions(game));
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
