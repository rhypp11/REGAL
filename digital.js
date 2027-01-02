/* Console purchases share the existing data/session boundary; no store integrations. */
const DIGITAL_ACCOUNTS_KEY = 'ludotheque:digital-accounts-v1';
let DIGITAL_ACCOUNTS = [];
function digitalPreviewAccounts(){ return [
  {id:'demo-nintendo-eu',name:'Nintendo principal',nickname:'Aster',ecosystem:'Nintendo',region:'Europe',preferred:true},
  {id:'demo-nintendo-jp',name:'Nintendo japonais',nickname:'Aster JP',ecosystem:'Nintendo',region:'Japon',preferred:false},
  {id:'demo-playstation',name:'PlayStation principal',nickname:'Rivage',ecosystem:'PlayStation',region:'Europe',preferred:true}
]; }
function digitalPreviewGames(){ return [
  {id:'demo-aster-upgrade',nom:'Les Jardins d’Aster — Switch 2 Edition',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade',parentId:'test-digital-nintendo',prix:4.99},
  {id:'test-digital-nintendo',nom:'Les Jardins d’Aster — Numérique démo',plateforme:'Switch',format:'Numérique',contentType:'game',accountId:'demo-nintendo-jp',prix:49.80},
  {id:'test-digital-ps',nom:'Échos de cristal — Numérique démo',plateforme:'PlayStation 5',format:'Numérique',contentType:'game',accountId:'demo-playstation',currency:'EUR',prix:23.99},
  {id:'test-dlc-digital',nom:'Échos de cristal — Extension démo',plateforme:'PlayStation 5',format:'Numérique',contentType:'dlc',parentId:'test-digital-ps',accountId:'demo-playstation',currency:'EUR',prix:12.99},
  {id:'test-dlc-physical',nom:'Fire Emblem — Pass démo',plateforme:'Switch 2',format:'Numérique',contentType:'dlc',accountId:'demo-nintendo-eu',currency:'EUR',prix:29.99},
  {id:'test-upgrade',nom:'Fire Emblem — Mise à niveau démo',plateforme:'Switch 2',format:'Numérique',contentType:'upgrade',accountId:'demo-nintendo-eu',currency:'EUR',prix:9.99}
]; }
const MEDIA_ICONS = {
  bundle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="10" width="13" height="11" rx="2"/><path d="M8 10V7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3M7 10v4h5v-4"/></svg>',
  game:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 7h9a4 4 0 0 1 3.9 3.2l1.1 5a2.3 2.3 0 0 1-3.8 2.2l-2.6-2.4H8.9l-2.6 2.4a2.3 2.3 0 0 1-3.8-2.2l1.1-5A4 4 0 0 1 7.5 7Z"/><path d="M8 9.5v4m-2-2h4m6 0h.01m2-2h.01"/></svg>',
  all:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  upgrade:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 17V7m-4 4 4-4 4 4"/></svg>',
  physical:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="m6 6 2 2m8 8 2 2"/></svg>',
  digital:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/></svg>',
  dlc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h3a3 3 0 1 1 6 0h4v6a3 3 0 1 0 0 6v6h-6a3 3 0 1 0-6 0H3v-6a3 3 0 1 0 0-6V3h5Z"/></svg>'
};
function selectedContentTypes(value = state.contentType){
  return [...new Set(String(value || '').split(',').filter(type => ['game','dlc','upgrade'].includes(type)))];
}
const COLLECTION_CARD_KINDS = {game:'Jeux',dlc:'DLC indépendants',upgrade:'Mises à niveau indépendantes'};
const COLLECTION_POSSESSION_FILTERS = {attachedDlc:'Contient des DLC',attachedUpgrade:'Contient une mise à niveau'};

function selectedCollectionKinds(value = state.nature){
  return selectedContentTypes(value);
}
function collectionGroupKey(game){
  return game.gameGroup && !JTDData.isAddon(game)
    ? JSON.stringify([game.gameGroup,game.plateforme]) : 'purchase:'+game.id;
}
function contentFilterLabel(types = selectedContentTypes()){
  return types.map(type => ({game:'Jeux',dlc:'DLC',upgrade:'Mises à niveau'})[type]).join(', ');
}
function isPlayablePurchase(game){
  return !(JTDData.isDigital(game) && game.contentType === 'upgrade');
}
function matchesCollectionStatus(game){
  if(!state.status) return true;
  const status = getEffectiveStatus(game);
  return isPlayablePurchase(game) && (state.status === '__none__' ? !status : status === state.status);
}
// Count purchases represented by the cards, including only children actually grouped here.
function collectionPurchases(cards, {ignorePlatform = false, search = state.search || ''} = {}){
  const purchases = new Map(cards.map(game => [game.id,game]));
  const types = selectedContentTypes();
  if(types.length) return [...purchases.values()];
  const query = JTDData.searchKey(search.trim());
  for(const game of cards){
    if(state.media === 'physical') continue;
    for(const child of gameContents(game)){
      const platform = collectionDisplayPlatform(child);
      if(!matchesCollectionVersion(child)) continue;
      if(!ignorePlatform && state.platform && platform !== state.platform) continue;
      if(types.length && !types.includes(child.contentType)) continue;
      if(!matchesCollectionStatus(child)) continue;
      if(query && !JTDData.searchKey(game.nom).includes(query) && !JTDData.searchKey(child.nom).includes(query)) continue;
      purchases.set(child.id,{...child,plateforme:platform});
    }
  }
  return [...purchases.values()];
}
function collectionPlayablePurchases(cards){
  return collectionPurchases(cards).filter(isPlayablePurchase);
}
function collectionScope(){
  const search = state.search || '';
  return collectionPurchases(collectionCardsForFilters(search),{ignorePlatform:true,search});
}
function collectionCardsForFilters(search = ''){
  const types=selectedContentTypes();
  let source = types.length ? GAMES.filter(g=>types.includes(g.contentType || 'game')) : GAMES;
  const kinds = selectedCollectionKinds();
  if(kinds.length || state.attachedDlc || state.attachedUpgrade){
    const gamesById = new Map(GAMES.map(game=>[game.id,game]));
    const attachments = new Map();
    const linkedParent = game => {
      const parent = gamesById.get(game.parentId);
      return JTDData.canAttachContent(game,parent) ? parent : null;
    };
    if(state.attachedDlc || state.attachedUpgrade){
      for(const child of GAMES){
        const parent = linkedParent(child);
        if(!parent) continue;
        const key = collectionGroupKey(parent);
        if(!attachments.has(key)) attachments.set(key,new Set());
        attachments.get(key).add(child.contentType);
      }
    }
    source = source.filter(game=>{
      const addon = JTDData.isAddon(game);
      if(kinds.length){
        if(!kinds.includes(addon ? game.contentType : 'game')) return false;
        if(addon){
          const parent = linkedParent(game);
          const separateUpgrade = game.contentType === 'upgrade' && parent && !JTDData.isDigital(parent)
            && JTDData.importPlatform(game.plateforme) !== JTDData.importPlatform(parent.plateforme);
          if(parent && !separateUpgrade) return false;
        }
      }
      const linked = attachments.get(collectionGroupKey(game));
      return (!state.attachedDlc || linked?.has('dlc')) && (!state.attachedUpgrade || linked?.has('upgrade'));
    });
  }
  const platform = window.RGLGallery?.active ? state.platform : null;
  const cards = JTDData.collectionCards(source.filter(game=>matchesCollectionStatus(game) && matchesCollectionVersion(game)),state.media || 'physical',null,search,!window.RGLGallery?.active&&!types.length&&!kinds.length,platform);
  const projected = cards.map(game=>({...game,plateforme:collectionDisplayPlatform(game)}));
  if(!window.RGLGallery?.active || types.length || kinds.length) return projected;
  const visible = new Set(projected.filter(game=>!JTDData.isAddon(game) && (!platform || game.plateforme===platform)).map(game=>game.id));
  return projected.filter(game=>{
    if(!JTDData.isAddon(game) || !visible.has(game.parentId)) return true;
    const parent=GAMES.find(item=>item.id===game.parentId);
    if(!JTDData.canAttachContent(game,parent)) return true;
    return game.contentType==='upgrade' && !JTDData.isDigital(parent) && JTDData.importPlatform(game.plateforme)!==JTDData.importPlatform(parent.plateforme);
  });
}
function collectionDisplayPlatform(game){
  if(window.RGLGallery?.active && (!JTDData.isDigital(game) || JTDData.isAddon(game))) return game.plateforme;
  return JTDData.effectivePlatform(game,GAMES);
}
function contentKind(game){ return game?.contentType === 'upgrade' ? 'Mise à niveau' : 'DLC'; }
function contentIcon(game){ return MEDIA_ICONS[game?.contentType === 'upgrade' ? 'upgrade' : 'dlc']; }
const euroPurchaseFormatter = new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
function purchaseMoney(game){
  const {prix} = JTDData.purchaseInfo(game);
  return prix == null ? '—' : euroPurchaseFormatter.format(prix);
}
function collectionValueLabel(games){
  const prix = JTDData.purchaseTotal(JTDData.uniquePurchases(games));
  return '<span class="currency-total">'+escapeHTML(purchaseMoney({prix}))+'</span>';
}
function readEuroPrice(id){
  const raw = document.getElementById(id).value.trim();
  if(!raw) return null;
  if(!/^\d+(?:[.,]\d{1,2})?$/.test(raw) || !Number.isSafeInteger(Math.round(Number(raw.replace(',','.'))*100))){
    throw {field:id,message:'Indique un prix positif en euros avec deux décimales maximum.'};
  }
  return Number(raw.replace(',','.'));
}
function editionLabels(game){
  if(JTDData.isDigital(game)) return [];
  return [game.japanese && 'Japonais',game.collector && 'Collector'].filter(Boolean);
}
function bundleNameHtml(game){
  const bundle = JTDData.purchaseInfo(game);
  return bundle === game ? '' : '<div class="purchase-bundle-name">'+MEDIA_ICONS.bundle+'<span>Bundle · '+escapeHTML(bundle.name)+'</span></div>';
}
function renderMediaControls(){
  const controls = document.getElementById('collection-media-tabs');
  const redesigned = window.RGL_GALLERY_ENABLED;
  for(const button of controls.querySelectorAll('[data-media]')){
    const mode = button.dataset.media;
    if(!button.querySelector('svg')) button.innerHTML = MEDIA_ICONS[mode]+'<span>'+({all:'Tout',physical:'Physique',digital:'Numérique'})[mode]+'</span>';
    button.setAttribute('aria-pressed',String((state.media || 'physical') === mode));
  }
  const showContentTypes = redesigned || state.media !== 'physical';
  document.getElementById('content-filter-section').classList.toggle('hidden',!showContentTypes);
  if(!showContentTypes) state.contentType = null;
  const contentOptions = document.getElementById('content-type-options');
  if(!contentOptions.children.length){
    const labels = redesigned ? COLLECTION_CARD_KINDS : {game:'Jeu',dlc:'DLC',upgrade:'Mise à niveau'};
    contentOptions.innerHTML = Object.entries(labels).map(([value,label])=>
      '<button type="button" class="toggle-chip" data-content-type="'+value+'">'+MEDIA_ICONS[value]+'<span>'+label+'</span></button>').join('');
  }
  const types = redesigned ? selectedCollectionKinds() : selectedContentTypes();
  for(const button of contentOptions.children) button.setAttribute('aria-pressed',String(types.includes(button.dataset.contentType)));
  const possessions = document.getElementById('collection-possessions');
  if(redesigned && !possessions.children.length){
    possessions.innerHTML = Object.entries(COLLECTION_POSSESSION_FILTERS).map(([key,label])=>
      '<button type="button" class="toggle-chip" data-possession="'+key+'">'+MEDIA_ICONS[key==='attachedDlc'?'dlc':'upgrade']+'<span>'+label+'</span></button>').join('');
  }
  for(const button of possessions.children) button.setAttribute('aria-pressed',String(!!state[button.dataset.possession]));
}
function collectionFilterLabel(){
  const media = state.media || 'physical';
  const label = ({physical:'Physique',digital:'Numérique',all:'Tous les formats'})[media];
  return (MEDIA_ICONS[media] || '')+'<span>'+escapeHTML(label+(state.contentType ? ' · '+contentFilterLabel() : ''))+'</span>';
}
function renderCollectionFilterContext(banner){
  const heading = banner.querySelector('.platform-banner-title')?.parentElement;
  if(!heading) return;
  const context = document.createElement('span');
  context.className = 'collection-filter-context';
  context.innerHTML = collectionFilterLabel();
  heading.appendChild(context);
}
function gameContents(game){
  return GAMES.filter(child => JTDData.contentParent(child,GAMES)?.id === game.id);
}
function decorateDigitalCard(card, game, options){
  if(options.readOnly) return;
  const digital = JTDData.isDigital(game), dlc = JTDData.isAddon(game);
  card.classList.toggle('digital-game',digital);
  card.classList.toggle('dlc-card',dlc);
  card.classList.toggle('upgrade-card',digital && game.contentType === 'upgrade');
  card.dataset.media = digital ? 'digital' : 'physical';
  if(dlc){
    if(game.contentType==='upgrade')card.querySelector('.card-status-control')?.remove();
    const banner = card.querySelector('.card-banner');
    // Keep the supplied artwork, with a visible DLC label even when no image is available.
    banner.insertAdjacentHTML('beforeend','<span class="dlc-label" title="'+escapeHTML(contentKind(game))+'">'+contentIcon(game)+'<span>'+contentKind(game)+'</span></span>');
    if(!game.image){
      banner.classList.remove('placeholder');
      banner.querySelector('.card-fallback')?.remove();
      banner.insertAdjacentHTML('afterbegin','<span class="dlc-placeholder">'+contentIcon(game)+'</span>');
    }
  }
  const body = card.querySelector('.card-body');
  if(state.media === 'all' || collectionView !== 'gallery'){
    body.querySelector('.card-identity').insertAdjacentHTML('beforeend','<span class="card-media-mark"><span>'+(digital?'Numérique':'Physique')+'</span></span>');
  }
  const contents = gameContents(game).filter(JTDData.isDLC);
  if(contents.length) body.insertAdjacentHTML('beforeend','<span class="card-dlc-count">'+MEDIA_ICONS.dlc+contents.length+' DLC'+'</span>');
  if(digital){
    const price = card.querySelector('.card-price');
    if(price) price.textContent = game.prix == null ? 'Non renseigné' : purchaseMoney(game);
  }
}
function commitCollection(games, digitalAccounts = DIGITAL_ACCOUNTS){
  try{
    const journal = JTDData.detachJournalPurchases(LEGACY_JOURNAL,games,GAMES);
    const next = JTDData.normalizeData({...buildBackupPayload().data,games,digitalAccounts,journal});
    window.persistAppData(next);
    replaceAppData(next);
    window.JTDDataChanged?.();
    return true;
  }catch(error){ console.error('Achat non enregistré',error); showToast('Enregistrement impossible. '+error.message); return false; }
}
function populateParentGames(selected){
  const value=document.getElementById('f-parent');
  const kind=document.getElementById('f-content-type').value;
  const platform=document.getElementById('f-plateforme').value;
  const child={id:editingId,format:'Numérique',contentType:kind,plateforme:kind==='upgrade' ? 'Switch 2' : platform};
  if(selected!==undefined)value.value=GAMES.some(g=>g.id===selected && !JTDData.isAddon(g)) ? selected : '';
  const query=JTDData.foldImport(document.getElementById('f-parent-search').value);
  const results=document.getElementById('f-parent-results');results.replaceChildren();
  const candidates=query ? GAMES.filter(g=>JTDData.canAttachContent({...child,plateforme:child.plateforme || g.plateforme},g)
    && JTDData.foldImport(g.nom+' '+g.plateforme).includes(query)) : [];
  const compatibility = kind==='upgrade' ? 'Plateformes compatibles : Switch et Switch 2.'
    : platform ? 'Plateforme du DLC : '+platform+'.' : 'Choisis un jeu de base pour renseigner sa plateforme.';
  document.getElementById('f-parent-search-status').textContent=!query ? (value.value ? '' : compatibility)
    : !candidates.length ? 'Aucun jeu compatible trouvé. '+compatibility
    : candidates.length>30 ? '30 premiers résultats. Précise la recherche pour affiner.' : candidates.length+' jeu(x) trouvé(s).';
  for(const game of candidates.slice(0,30)){
    const button=document.createElement('button');button.type='button';button.className='parent-search-result';button.dataset.parentId=game.id;
    button.innerHTML=relatedGameHtml(game);
    button.onclick=()=>{value.value=game.id;value.dispatchEvent(new Event('change'));document.getElementById('f-parent-search').value='';populateParentGames();document.getElementById('f-parent-clear').focus();};results.appendChild(button);
  }
  renderParentPreview();
}
function updateParentAttachment(){
  const enabled=document.getElementById('f-parent-enabled').checked;
  document.getElementById('f-parent-editor').classList.toggle('hidden',!enabled);
  document.getElementById('f-parent-enabled').setAttribute('aria-expanded',String(enabled));
}
function relatedGameHtml(game){
  const art=purchaseArtwork(game,true);
  return '<span class="content-related-thumb'+gameImageClass(art)+'">'+(art.image?gameImageHtml(art):'<span>'+escapeHTML(game.plateforme.slice(0,2).toUpperCase())+'</span>')+'</span><span class="content-related-copy"><strong>'+escapeHTML(game.nom)+'</strong><small>'+escapeHTML(JTDData.effectivePlatform(game,GAMES)+' · '+(JTDData.isAddon(game)?contentKind(game):JTDData.isDigital(game)?'Numérique':'Physique'))+'</small></span>';
}
function renderParentPreview(){
  const parent = GAMES.find(g=>g.id === document.getElementById('f-parent').value);
  const container = document.getElementById('f-parent-preview');
  container.innerHTML = parent ? relatedGameHtml(parent) : 'Aucun jeu associé';
  container.classList.toggle('content-related-card',!!parent);
  updatePurchaseChangeNote();
  document.getElementById('f-parent-clear').classList.toggle('hidden',!parent);
}
function hasIncompatibleContent(game, fields){
  return gameContents(game).some(child=>!JTDData.canAttachContent(child,{...game,...fields}));
}
function updatePurchaseChangeNote(){
  const owned = GAMES.find(game => game.id === editingId);
  const digital = document.getElementById('f-media').value === 'digital';
  const linked = digital && ['dlc','upgrade'].includes(document.getElementById('f-content-type').value)
    && document.getElementById('f-parent-enabled').checked;
  const parentId = linked ? document.getElementById('f-parent').value : '';
  const changes = [];
  if(owned?.parentId && parentId !== owned.parentId){
    changes.push(parentId ? 'Le jeu de base sera remplacé.' : 'Le rattachement au jeu de base sera retiré.');
  }
  const parent = GAMES.find(game => game.id === parentId);
  if(parent && !JTDData.canAttachContent({
    id:editingId, format:'Numérique', contentType:document.getElementById('f-content-type').value,
    plateforme:document.getElementById('f-plateforme').value
  },parent)) changes.push('Le jeu de base est incompatible avec cette plateforme. Choisis un autre jeu ou retire le rattachement.');
  if(owned && hasIncompatibleContent(owned,{
    format:digital?'Numérique':'Physique', contentType:document.getElementById('f-content-type').value,
    plateforme:document.getElementById('f-plateforme').value
  })) changes.push('Détache ou rattache ailleurs les extensions et mises à niveau de ce jeu avant de changer son type ou sa plateforme.');
  const note = document.getElementById('f-purchase-change-note');
  note.textContent = changes.join(' ');
  note.classList.toggle('hidden',!changes.length);
}

function updateDigitalFields(){
  const digital = document.getElementById('f-media').value === 'digital';
  document.getElementById('f-editor-format-title').innerHTML = MEDIA_ICONS[digital?'digital':'physical']+'<span>'+(digital?'Numérique':'Physique')+'</span>';
  const dlc = digital && ['dlc','upgrade'].includes(document.getElementById('f-content-type').value);
  const upgrade = document.getElementById('f-content-type').value === 'upgrade';
  document.querySelectorAll('[name="f-media-choice"]').forEach(input=>{
    input.checked=input.value===(dlc?(upgrade?'upgrade':'dlc'):digital?'digital':'physical');
  });
  if(dlc) document.getElementById('f-editor-format-title').innerHTML = MEDIA_ICONS[upgrade?'upgrade':'dlc']+'<span>'+(upgrade?'Mise à niveau · Switch 2 Edition':'DLC')+'</span>';
  document.querySelector('label[for="f-nom"]').textContent = dlc ? 'Nom du contenu' : 'Nom du jeu';
  if(!convertingArrivalId && editingCollection !== 'cemetery'){
    const title = document.getElementById('modal-title');
    title.textContent = editingId ? document.getElementById('f-nom').value : dlc ? (upgrade?'Ajouter une mise à niveau':'Ajouter un DLC') : 'Ajouter un jeu';
  }
  document.getElementById('f-edition-options').classList.toggle('hidden',digital && (!window.RGL_GALLERY_ENABLED || dlc));
  document.querySelector('label[for="f-collector"]').classList.toggle('hidden',digital);
  document.getElementById('f-digital-fields').classList.toggle('hidden',!dlc);
  document.getElementById('f-source-field').classList.toggle('hidden',digital);
  updateBundleVisibility(digital);
  document.getElementById('f-parent-field').classList.toggle('hidden',!dlc);
  populateParentGames();
  window.RGLCollectionForm?.sync();
}
function findBundleGames(id){
  return GAMES.filter(game=>game.purchaseBundle?.id === id);
}
function updateBundleVisibility(digital = document.getElementById('f-media').value === 'digital'){
  const supportsBundles = digital || (window.RGL_GALLERY_ENABLED && editingCollection === 'games' && !convertingArrivalId);
  const bundled = supportsBundles && document.getElementById('f-purchase-mode').value === 'bundle';
  document.getElementById('f-purchase-mode-field').classList.toggle('hidden',!supportsBundles);
  document.getElementById('f-bundle-fields').classList.toggle('hidden',!bundled);
  document.getElementById('f-individual-fields').classList.toggle('hidden',bundled);
  document.getElementById('f-source-field').classList.toggle('hidden',digital || bundled);
  window.RGLCollectionForm?.sync();
}
let newBundleDraft;
let stagedBundleItems=[];
function bundleCreationActive(){
  return document.getElementById('f-bundle-creating').value === 'yes';
}
function setBundleCreation(active){
  document.getElementById('f-bundle-creating').value = active ? 'yes' : '';
  document.getElementById('f-bundle-add').setAttribute('aria-expanded',String(active));
}
function startBundleCreation(){
  document.getElementById('f-bundle-select').value = '';
  newBundleDraft ??= {
    name:'',
    price:document.getElementById('f-prix').value,
    date:document.getElementById('f-date').value,
    source:document.getElementById('f-source').value,
    partialDate:document.getElementById('f-partial-date').value
  };
  setBundleCreation(true);
  fillBundleFields();
  renderStagedBundleItems();
}
function fillBundleFields(){
  const selected = document.getElementById('f-bundle-select').value;
  const games = findBundleGames(selected);
  const bundle = games[0]?.purchaseBundle;
  const price = document.getElementById('f-bundle-price');
  const name = document.getElementById('f-bundle-name');
  const date = document.getElementById('f-bundle-date');
  const source = document.getElementById('f-bundle-source');
  const locked = !!bundle && !games.some(game=>game.id === editingId);
  const draft = bundleCreationActive() ? newBundleDraft : null;
  document.getElementById('f-bundle-details').classList.toggle('hidden',!bundle && !draft);
  name.value = draft?.name ?? bundle?.name ?? '';
  price.value = draft?.price ?? (bundle?.prix != null ? bundle.prix.toFixed(2).replace('.',',') : '');
  date.value = draft?.date ?? bundle?.date ?? '';
  source.value = draft?.source ?? bundle?.source ?? '';
  for(const field of [name,price,date,source]) field.readOnly = locked;
  const members = document.getElementById('f-bundle-members');
  const otherGames = games.filter(game=>game.id !== editingId);
  members.textContent = otherGames.map(game=>game.nom).join(' · ');
  members.classList.toggle('hidden',!otherGames.length);
}
function openBundleFields(game){
  newBundleDraft = null;
  stagedBundleItems=[];
  setBundleCreation(false);
  const select = document.getElementById('f-bundle-select');
  const bundles = new Map(GAMES.filter(item=>item.purchaseBundle).map(item=>[item.purchaseBundle.id,item.purchaseBundle]));
  select.replaceChildren(new Option('Sélectionner un bundle',''),...[...bundles.values()]
    .sort((a,b)=>a.name.localeCompare(b.name,'fr'))
    .map(bundle=>new Option([bundle.name,bundle.date && dateFR(bundle.date),bundle.prix != null && purchaseMoney(bundle)].filter(Boolean).join(' · '),bundle.id)));
  select.value = game?.purchaseBundle?.id || '';
  document.getElementById('f-purchase-mode').value = game?.purchaseBundle ? 'bundle' : 'individual';
  fillBundleFields();
  renderStagedBundleItems();
}
function renderStagedBundleItems(){
  const visible=window.RGL_GALLERY_ENABLED && bundleCreationActive() && !editingId && !convertingArrivalId && !document.getElementById('modal-overlay').dataset.galleryEditor;
  const list=document.getElementById('f-bundle-staged');
  document.getElementById('f-bundle-stage').classList.toggle('hidden',!visible);
  list.classList.toggle('hidden',!visible || !stagedBundleItems.length);
  list.replaceChildren();
  stagedBundleItems.forEach((item,index)=>{
    const row=document.createElement('li');
    row.textContent=item.nom+' · '+item.plateforme+' ';
    const remove=document.createElement('button');
    remove.type='button';
    remove.className='btn btn-ghost';
    remove.textContent='Retirer';
    remove.setAttribute('aria-label','Retirer '+item.nom);
    remove.onclick=()=>{stagedBundleItems.splice(index,1);renderStagedBundleItems();};
    row.append(remove);
    list.append(row);
  });
}
function readBundleFields(){
  if(document.getElementById('f-purchase-mode').value !== 'bundle') return null;
  const id = document.getElementById('f-bundle-select').value;
  if(!id && !bundleCreationActive()) throw {field:'f-bundle-select',message:'Sélectionne un bundle ou crée-en un avec le bouton +.'};
  const games = findBundleGames(id);
  const existing = games[0]?.purchaseBundle;
  if(existing && !games.some(game=>game.id === editingId)) return existing;
  const name = document.getElementById('f-bundle-name').value.trim();
  if(!name) throw {field:'f-bundle-name',message:'Indique le nom du bundle.'};
  const source = document.getElementById('f-bundle-source').value.trim();
  return {
    id:id || crypto.randomUUID(),
    name,
    ...(source ? {source} : {}),
    prix:readEuroPrice('f-bundle-price'),
    date:document.getElementById('f-bundle-date').value || (existing?.date?.length < 10 ? existing.date : !id && newBundleDraft?.partialDate || null)
  };
}
function openDigitalFields(game, content){
  const physicalOnly = editingCollection === 'cemetery' || !!convertingArrivalId;
  const digital = !physicalOnly && (game ? JTDData.isDigital(game) : !!content || state.media === 'digital');
  document.getElementById('f-media').value = digital ? 'digital' : 'physical';
  const types = selectedContentTypes();
  const newContentType = digital && types.length === 1 ? types[0] : 'game';
  document.getElementById('f-content-type').value = game ? (JTDData.isAddon(game) ? game.contentType : 'game') : content?.kind || newContentType;
  document.getElementById('f-media-field').classList.toggle('hidden',physicalOnly);
  openBundleFields(game);
  document.getElementById('f-parent-search').value = '';
  document.getElementById('f-parent-enabled').checked=!!(content?.parentId || JTDData.contentParent(game,GAMES));
  updateParentAttachment();
  populateParentGames(game?.parentId || content?.parentId || '');
  if(content) setCollectionContentPlatform(content.platform);
  renderContentDetails(game);
  updateDigitalFields();
  window.RGLCollectionForm?.reset();
}
function readDigitalFields(){
  const digital = editingCollection !== 'cemetery' && !convertingArrivalId && document.getElementById('f-media').value === 'digital';
  if(!digital){
    const original = [...GAMES,...CEMETERY].find(g=>g.id === editingId);
    if(!original || !JTDData.isDigital(original)) return {format:original?.format || 'Physique'};
    return {format:'Physique',contentType:'game',accountId:null,currency:null,parentId:null,japaneseAccount:false,bundle:false,purchaseBundle:null};
  }
  const kind = document.getElementById('f-content-type').value;
  const dlc = ['dlc','upgrade'].includes(kind);
  const parentId = dlc && document.getElementById('f-parent-enabled').checked ? document.getElementById('f-parent').value || null : null;
  const parent = GAMES.find(g=>g.id === parentId);
  if(parentId && !JTDData.canAttachContent({id:editingId,format:'Numérique',contentType:kind,plateforme:document.getElementById('f-plateforme').value},parent)){
    throw {field:'f-parent-search',message:'Choisis un jeu sur la même plateforme, ou un jeu Switch pour sa mise à niveau Switch 2.'};
  }
  return {format:'Numérique',contentType:dlc?kind:'game',parentId,collector:false,japanese:!!window.RGL_GALLERY_ENABLED && !dlc && document.getElementById('f-japanese').checked,...(kind==='upgrade'?{status:null}:{})};
}
function readPurchaseFields(digital){
  const supportsBundles = digital || (window.RGL_GALLERY_ENABLED && editingCollection === 'games' && !convertingArrivalId);
  const purchaseBundle = supportsBundles ? readBundleFields() : null;
  const date = document.getElementById('f-date').value || document.getElementById('f-partial-date').value || null;
  let prix;
  try {
    prix = readEuroPrice('f-prix');
  } catch(error){
    if(purchaseBundle){
      document.getElementById('f-purchase-mode').value = 'individual';
      updateBundleVisibility();
    }
    throw error;
  }
  return {
    prix,
    date,
    source:document.getElementById('f-source').value.trim() || null,
    ...(supportsBundles ? {purchaseBundle} : {}),
    ...(digital ? {currency:null,japaneseAccount:false,bundle:false} : {})
  };
}
function updateBundleMember(game,bundle){
  return bundle && game.purchaseBundle?.id === bundle.id ? {...game,purchaseBundle:bundle} : game;
}
function renderGameSheetStatus(game){
  const section = document.getElementById('f-sheet-status');
  section.replaceChildren();
  if(!game || !isPlayablePurchase(game)) return;
  const status = STATUS_OPTIONS.find(option => option.key === getEffectiveStatus(game));
  const completion = window.getLinkedJournalCompletion?.(game.id);
  const heading = document.createElement('h3');
  heading.className = 'form-section-title';
  heading.textContent = 'Statut';
  const badge = document.createElement('span');
  badge.className = 'game-sheet-status';
  badge.style.setProperty('--status-color',status?.color || 'var(--ui-text-muted)');
  badge.style.setProperty('--status-fill',status?.fill || 'var(--ui-border)');
  badge.innerHTML = (status?.icon || '') + escapeHTML(status?.label || 'Sans statut');
  const card = document.createElement('div');
  card.className = 'game-status-panel';
  card.append(badge);
  section.append(heading,card);
  if(completion){
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'sheet-navigation-icon';
    link.title = 'Voir dans le Journal';
    link.setAttribute('aria-label',link.title);
    link.innerHTML = document.querySelector('.nav-tab[data-page="journal"] svg')?.outerHTML || '';
    link.onclick = () => {closeModal();window.openJournalEntry(completion.id);};
    const summary = document.createElement('dl');
    summary.className = 'game-status-completion';
    summary.innerHTML = [
      ['Type de complétion',completion.result], ['Date de complétion',completion.date]
    ].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escapeHTML(value)+'</dd></div>').join('');
    card.append(summary,link);
  }
}
function renderContentDetails(game){
  const container = document.getElementById('f-content-details');
  container.replaceChildren();
  if(!game) return;
  const parent = JTDData.contentParent(game,GAMES);
  const versions = typeof collectionGameVersions === 'function' ? collectionGameVersions(game) : [game];
  const children = versions.flatMap(gameContents);
  const section = document.createElement('section');
  section.className = 'content-purchases';
  if(game.dekuNote){const note=document.createElement('p');note.className='content-parent-note';note.textContent='Note Deku Deals : '+game.dekuNote;section.appendChild(note);}
  if(window.RGLGallery?.active){
    if(section.childNodes.length) container.append(section);
    return;
  }
  if(parent){
    const title = document.createElement('h3');title.className='form-section-title';title.textContent='Fait partie de';section.appendChild(title);
    const button = document.createElement('button');button.type='button';button.className='content-purchase-link content-base-link';
    button.innerHTML = '<span class="content-related-identity">'+relatedGameHtml(parent)+'</span>';
    button.onclick=()=>withBoardEditorChanges('modal-overlay','f',()=>openModal(parent.id));section.appendChild(button);
  }
  if(children.length){
    const title=document.createElement('h3');
    title.className='form-section-title';
    title.textContent='DLC et mises à niveau';
    section.append(title);
    for(const child of children){
      const button = document.createElement('button');button.type='button';button.className='content-purchase-link content-addon-link content-type-'+child.contentType;
      const status=JTDData.isDLC(child)?STATUS_OPTIONS.find(s=>s.key===getEffectiveStatus(child)):null;
      const art=purchaseArtwork(child,true);
      const thumb='<span class="content-related-thumb'+gameImageClass(art)+'">'+(art.image?gameImageHtml(art):'<span>'+escapeHTML(child.plateforme.slice(0,2).toUpperCase())+'</span>')+'</span>';
      button.innerHTML=thumb+
        '<span class="content-related-copy"><strong>'+escapeHTML(child.nom)+'</strong>'+
        '<span class="content-related-meta"><span class="content-kind-label"><span class="content-kind-icon" aria-hidden="true">'+contentIcon(child)+'</span>'+contentKind(child)+'</span>'+
        '<span>'+escapeHTML(child.plateforme)+'</span>'+
        (status?'<span class="content-dlc-status">'+escapeHTML(status.label)+'</span>':'')+'</span></span>'+
        (JTDData.purchaseInfo(child).prix != null?'<span class="content-related-price">'+escapeHTML(purchaseMoney(child))+'</span>':'')+
        '<svg class="content-row-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';
      button.onclick=()=>withBoardEditorChanges('modal-overlay','f',()=>openModal(child.id));
      section.append(button);
    }

    const prix = JTDData.purchaseTotal(JTDData.uniquePurchases([...versions,...children]));
    if(prix != null){
      const total = document.createElement('div');
      total.className='content-purchase-total';
      total.textContent = 'Total jeu et contenus : '+purchaseMoney({prix});
      section.appendChild(total);
    }
  }
  if(section.childNodes.length) container.appendChild(section);
}
function isSwitchUpgradeParent(game){
  return ['Nintendo Switch','Nintendo Switch 2'].includes(JTDData.importPlatform(game.plateforme));
}
function collectionContentPlatform(parent, kind){
  if(kind === 'dlc' || JTDData.importPlatform(parent.plateforme)==='Nintendo Switch 2') return parent.plateforme;
  return allPlatformNames().find(platform => JTDData.importPlatform(platform)==='Nintendo Switch 2') || 'Switch 2';
}
function setCollectionContentPlatform(platform){
  if(!platform) return;
  const select = document.getElementById('f-plateforme');
  if(![...select.options].some(option => option.value === platform)) select.add(new Option(platform,platform));
  setSelectValueAndSync('f-plateforme',platform);
}
function openCollectionContent(game, kind){
  const gallery=window.RGLGallery?.active;
  const versions=gallery ? collectionGameVersions(game) : [game];
  const eligible=versions;
  let parent=eligible.find(copy=>copy.id===game.id) || eligible[0];
  const overlay = 'collection-content-overlay';
  const close = () => window.JTDDialogs.close(overlay);
  const create = () => {
    close();
    openModal(null,'games',{kind,parentId:parent?.id || null,platform:collectionContentPlatform(parent || game,kind)});
  };
  const search = document.getElementById('collection-content-search');
  const results = document.getElementById('collection-content-results');
  const empty = document.getElementById('collection-content-empty');
  const add = document.getElementById('collection-content-create');
  const base = document.getElementById('collection-content-base');
  const edition = document.getElementById('collection-content-edition');
  document.getElementById('collection-content-title').textContent = kind === 'dlc' ? 'Ajouter ou rattacher un DLC' : 'Ajouter ou rattacher une mise à niveau';
  add.textContent = kind === 'dlc' ? 'Créer un DLC' : 'Créer une mise à niveau';
  add.onclick = create;
  document.getElementById('collection-content-cancel').onclick = close;
    document.getElementById('collection-content-close').onclick = close;
  search.parentElement.classList.toggle('hidden',!parent);
  base.classList.remove('hidden');
  document.getElementById('collection-content-edition-field').classList.toggle('hidden',eligible.length<2);
  edition.replaceChildren(...eligible.map((copy,index)=>{
    const {prix,date}=JTDData.purchaseInfo(copy);
    const format=JTDData.isDigital(copy) ? 'Numérique' : 'Physique';
    const label=[format,...editionLabels(copy),date && dateFR(date),prix!=null && purchaseMoney(copy),eligible.length>1 && 'Exemplaire '+(index+1)];
    return new Option(label.filter(Boolean).join(' · '),copy.id);
  }));
  edition.value=parent?.id || '';
  edition.onchange=()=>{
    parent=eligible.find(copy=>copy.id===edition.value);
    renderCandidates();
  };
  search.value = '';
  function renderCandidates(){
    base.textContent=parent
      ? 'Jeu de base : '+parent.nom+' · '+parent.plateforme+' · '+(JTDData.isDigital(parent) ? 'Numérique' : 'Physique')
      : '';
    const query = JTDData.foldImport(search.value);
    const candidates = GAMES.filter(child => child.contentType === kind && !JTDData.contentParent(child,GAMES)
      && JTDData.canAttachContent(child,parent) && JTDData.foldImport(child.nom).includes(query));
    results.replaceChildren();
    for(const child of candidates.slice(0,30)){
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'parent-search-result';
      button.innerHTML = relatedGameHtml(child);
      button.onclick = () => {
        const currentParent = GAMES.find(item => item.id === parent?.id);
        const candidate = GAMES.find(item => item.id === child.id);
        if(!JTDData.canAttachContent(candidate,currentParent) || JTDData.contentParent(candidate,GAMES)){
          renderCandidates();
          return;
        }
        if(!commitCollection(GAMES.map(item => item.id === child.id ? {...item,parentId:currentParent.id} : item))) return;
        close();
        openModal(game.id);
        buildPlatformList();
        render();
        showToast('Contenu rattaché.');
      };
      results.append(button);
    }
    empty.textContent = !parent || candidates.length ? '' : 'Aucun contenu compatible à rattacher sur '+collectionContentPlatform(parent,kind)+'.';
  }
  search.oninput = renderCandidates;
  renderCandidates();
  window.JTDDialogs.open(overlay,{onDismiss:close,initialFocus:parent ? '#collection-content-search' : '#collection-content-create'});
}

function initDigitalControls(){
  document.querySelectorAll('[data-format-icon]').forEach(element=>{element.innerHTML=MEDIA_ICONS[element.dataset.formatIcon];});
  document.querySelectorAll('[name="f-media-choice"]').forEach(input=>input.addEventListener('change',()=>{
    if(!input.checked)return;
    const addon=['dlc','upgrade'].includes(input.value);
    document.getElementById('f-content-type').value=addon?input.value:'game';
    if(!editingId && !convertingArrivalId) document.getElementById('modal-overlay').classList.toggle('collection-quick-add',!addon);
    const select=document.getElementById('f-media');select.value=input.value==='physical'?'physical':'digital';
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }));
  const setCollectionMedia = media => {
    state.media = media;
    if(media==='digital') state.collector=false;
    if(!window.RGL_GALLERY_ENABLED){
      if(state.media === 'physical') state.contentType = null;
      if(state.media === 'digital') state.collector = state.japanese = false;
    }
    persistNavigation(true);
    buildPlatformList();buildFormatToggles();buildStatusToggles();render();
  };
  document.getElementById('collection-media-tabs').addEventListener('click',event=>{
    const button = event.target.closest('[data-media]');
    if(!button) return;
    if(state.media !== button.dataset.media) setCollectionMedia(button.dataset.media);
    if(!window.RGL_GALLERY_ENABLED) closeMobileDrawers();
  });
  document.getElementById('content-type-options').onclick=event=>{
    const button=event.target.closest('[data-content-type]');if(!button)return;
    const redesigned = window.RGL_GALLERY_ENABLED;
    const field = redesigned ? 'nature' : 'contentType';
    const types = new Set(redesigned ? selectedCollectionKinds() : selectedContentTypes());
    const type = button.dataset.contentType;
    if(types.has(type)) types.delete(type);
    else types.add(type);
    state[field] = [...types].join(',') || null;
    if(redesigned) state.contentType = null;
    render();
  };
  document.getElementById('collection-possessions').addEventListener('click',event=>{
    const possession = event.target.closest('[data-possession]')?.dataset.possession;
    if(!Object.hasOwn(COLLECTION_POSSESSION_FILTERS,possession)) return;
    state[possession] = !state[possession];
    render();
  });
  document.getElementById('f-media').addEventListener('change',()=>{setGameSheetViewing(false);updateDigitalFields();updatePurchaseChangeNote();});
  document.getElementById('f-purchase-mode').addEventListener('change',()=>updateBundleVisibility());
  document.getElementById('f-bundle-select').addEventListener('change',()=>{
    setBundleCreation(false);
    fillBundleFields();
  });
  document.getElementById('f-bundle-stage').addEventListener('click',()=>saveModal({stageBundle:true}));
  document.getElementById('f-bundle-add').addEventListener('click',()=>{
    if(!bundleCreationActive()) startBundleCreation();
  });
  for(const [id,key] of [['name','name'],['price','price'],['date','date'],['source','source']]){
    document.getElementById('f-bundle-'+id).addEventListener('input',event=>{
      if(!bundleCreationActive()) return;
      newBundleDraft[key] = event.target.value;
      if(key==='date') newBundleDraft.partialDate = null;
    });
  }
  document.getElementById('f-parent-enabled').onchange=()=>{
    setGameSheetViewing(false);
    updateParentAttachment();
    updatePurchaseChangeNote();
    if(document.getElementById('f-parent-enabled').checked)document.getElementById('f-parent-search').focus();
  };
  document.getElementById('f-parent-search').oninput=()=>populateParentGames();
  document.getElementById('f-parent-clear').onclick=()=>{setGameSheetViewing(false);document.getElementById('f-parent').value='';populateParentGames();document.getElementById('f-parent-search').focus();};
  document.getElementById('f-parent').onchange=event=>{
    setGameSheetViewing(false);
    const parent=GAMES.find(g=>g.id===event.target.value);if(!parent)return;
    const upgrade = document.getElementById('f-content-type').value === 'upgrade';
    if(upgrade || !document.getElementById('f-plateforme').value) setCollectionContentPlatform(collectionContentPlatform(parent, upgrade ? 'upgrade' : 'dlc'));
    renderParentPreview();
  };
  document.getElementById('f-plateforme').addEventListener('change',()=>populateParentGames());
}
document.addEventListener('DOMContentLoaded',initDigitalControls);


