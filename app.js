const IS_PREVIEW_MODE = window.JTD_PREVIEW_MODE === true;
const JOURNAL_ENABLED = window.REGAL_JOURNAL_ENABLED === true;
document.documentElement.toggleAttribute('data-journal-enabled', JOURNAL_ENABLED);
document.querySelector('.nav-tab[data-page="journal"]').classList.toggle('hidden', !JOURNAL_ENABLED);
const mobileFilterToggle = document.getElementById('global-filter-toggle');
const filterToggleIcon = mobileFilterToggle.innerHTML;
window.JTD_PREVIEW_MODE = IS_PREVIEW_MODE;
if(IS_PREVIEW_MODE){
  document.documentElement.dataset.environment = 'sandbox';
  window.addEventListener('DOMContentLoaded', () => {
    const badge = document.createElement('div');
    badge.id = 'sandbox-environment-badge';
    badge.textContent = 'ENVIRONNEMENT TEST';
    badge.style.cssText = 'position:fixed;z-index:99999;right:12px;bottom:12px;padding:7px 10px;border-radius:999px;background:#f5b942;color:#17130a;font:700 11px/1 system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:none';
    document.body.appendChild(badge);
  });
}
const PREVIEW_SEED = {
  games: [
    {id:'test-fe',japanese:true,nom:'Fire Emblem — Test',plateforme:'Switch 2',prix:59.99,format:'Physique',collector:false,type:null,status:'a_jouer',date:'2026-09-17',source:'Test',image:null},
    {id:'test-party',nom:'Jeu Multi — Test',plateforme:'Switch 2',prix:39.99,format:'Physique',collector:false,type:null,status:'multi',date:'2026-05-01',source:'Test',image:null},
    {id:'test-elsewhere',nom:'Terminé ailleurs — Test',plateforme:'PlayStation 5',prix:24.99,format:'Physique',collector:true,type:null,status:'termine_ailleurs',date:'2025-12-01',source:'Test',image:null}
  ],
  arrivals:[{id:'test-arrival',nom:'Arrivage — Test',plateforme:'Switch 2',prix:49.99,date:'2026-11-20',source:'Test',image:null}],
  wishlist:[
    {id:'test-wish',nom:'Wishlist — Test 2027',plateforme:'PC',prix:null,date:'2027',source:'Test',image:null,wishlistTags:['play']},
    {id:'test-wish-nov-12',nom:'Avant dans l’alphabet — Test du 12',plateforme:'Switch 2',date:'2026-11-12',image:null},
    {id:'test-wish-nov-5',nom:'Plus tard dans l’alphabet — Test du 5',plateforme:'Switch 2',date:'2026-11-05',image:null},
    {id:'test-wish-year',nom:'Wishlist — Test 2026',plateforme:'PC',date:'2026',image:null},
    {id:'test-wish-tbd',nom:'Wishlist — Test TBD',plateforme:'PC',date:'TBD',image:null,wishlistTags:['collection','play']},
    {id:'test-wish-released',nom:'Déjà sorti — Test',plateforme:'Switch 2',date:'2026-09-17',image:null}
  ]
};
PREVIEW_SEED.cemetery = [
  {id:'sale-pending-1',nom:'Kena: Bridge of Spirits — Test',plateforme:'PlayStation 5',format:'Physique',prix:35,date:'2025-06-15',source:'Fnac',status:'termine',saleStatus:'pending',saleVenue:'Vinted',saleChannel:'online',estimatedPrice:20},
  {id:'sale-pending-2',nom:'Rayman Legends — Test',plateforme:'PlayStation 4',format:'Physique',prix:15,source:'Micromania',status:'termine',saleStatus:'pending'},
  {id:'sale-sold-1',nom:'Deathloop — Test',plateforme:'PlayStation 5',format:'Physique',prix:30,source:'Fnac',saleStatus:'sold',saleId:'test-sale-1',saleOrder:1,salePrice:18,saleVenue:'Vinted',saleChannel:'online'},
  {id:'sale-lot-1',nom:'Hidden Agenda — Test',plateforme:'PlayStation 4',format:'Physique',prix:10,saleStatus:'sold',saleId:'test-sale-lot',saleOrder:2,salePrice:25,saleVenue:'Micromania',saleChannel:'store'},
  {id:'sale-lot-2',nom:'Detroit: Become Human — Test',plateforme:'PlayStation 4',format:'Physique',prix:20,saleStatus:'sold',saleId:'test-sale-lot',saleOrder:2,salePrice:25,saleVenue:'Micromania',saleChannel:'store'}
];
const SEED_GAMES = [];
const {escapeHTML, safeURL} = window.JTDData;
const accountStorage = JTDData.createStorage(localStorage);
window.JTDStorage = accountStorage;
function writeStoredValue(key, value){
  if(IS_PREVIEW_MODE){
    try { savePreviewData(); return true; }
    catch(error){ console.error('Sauvegarde sandbox impossible', error); showToast('Sauvegarde locale impossible. Télécharge une sauvegarde pour conserver tes changements.'); return false; }
  }
  try{
    accountStorage.setItem(key, value);
    if(window.JTDDataChanged) window.JTDDataChanged();
    return true;
  }catch(error){
    console.error('Sauvegarde locale impossible', error);
    showToast('Sauvegarde locale impossible. Télécharge une sauvegarde pour conserver tes changements.');
    return false;
  }
}
// A single sandbox-only snapshot keeps transfers atomic and survives refreshes.
// It never reads account keys or contacts Firebase.
// Hosted previews get a generous fictional collection; local regression fixtures stay small.
const HAS_PREVIEW_COLLECTION_DEMO = IS_PREVIEW_MODE && location.hostname.startsWith('jtd-sandbox-rhypp11');
function buildPreviewCollectionDemo(){
  const titles = ['Les Jardins d’Aster','Chroniques du rivage','La Tour des saisons','Échos de cristal',
    'L’Archipel oublié','Les Voyageurs de l’aube','Le Dernier atelier','Sous les lunes jumelles',
    'La Route des étoiles','Mémoires de la forêt','Les Gardiens du phare','Un été à Solaria'];
  const statuses = ['en_cours','a_jouer','termine','termine_ailleurs','multi',null];
  const games = Array.from({length:72}, (_,i) => ({
    id:'demo-collection-'+i,
    nom:titles[i % titles.length] + ' ' + (Math.floor(i / titles.length) + 1) + ' — Démo',
    plateforme:i < 48 ? 'Switch 2' : i < 64 ? 'PlayStation 5' : 'PlayStation 4',
    format:'Physique', collector:i % 7 === 0, japanese:i % 11 === 0,
    prix:i % 9 === 0 ? null : (1999 + (i % 5) * 1000) / 100,
    date:i % 8 === 0 ? null : '2026-' + String(i % 10 + 1).padStart(2,'0') + '-15',
    source:i % 3 === 0 ? 'Boutique démo' : 'Enseigne démo',
    status:statuses[i % statuses.length], image:new URL('preview-assets/'+['garden','lighthouse','mountains'][i % 3]+'.svg',location.href).href
  }));
  if(window.RGL_GALLERY_ENABLED){
    for(const game of games){
      game.squareImage=game.image;
      game.squareImageFit='cover';
    }
    const first=games[0];
    first.gameGroup='demo-jardins-aster';
    first.status='termine';
    first.collector=false;
    games.push({...first,id:'demo-collection-aster-collector',collector:true,japanese:false,prix:79.99});
    const bundle={id:'demo-bundle-aster',name:'Collection Aster',prix:39.99,date:'2026-10-15'};
    games.push({...first,id:'demo-collection-aster-digital',format:'Numérique',japanese:false,prix:null,purchaseBundle:bundle});
    games.push({...games[1],id:'demo-collection-aster-bundle',nom:'Les Archives d’Aster',format:'Numérique',japanese:false,collector:false,prix:null,purchaseBundle:bundle});
    games.push(
      {id:'demo-collection-aster-dlc',parentId:first.id,nom:'Les Jardins d’Aster — Extension démo',plateforme:first.plateforme,
        format:'Numérique',contentType:'dlc',date:'2026-10-16',source:'Boutique démo',prix:19.99,status:'a_jouer',
        squareImage:new URL('preview-assets/garden.svg',location.href).href},
      {id:'demo-collection-aster-upgrade',parentId:first.id,nom:'Les Jardins d’Aster — Mise à niveau démo',plateforme:first.plateforme,
        format:'Numérique',contentType:'upgrade',date:'2026-10-17',source:'Boutique démo',prix:9.99,
        squareImage:new URL('preview-assets/lighthouse.svg',location.href).href}
    );
  }
  return games;
}
function decoratePreviewData(data){
  const art = ['garden','lighthouse','mountains'];
  for(const key of ['games','arrivals','wishlist','cemetery']){
    data[key].forEach((item,index) => {
      if(!item.image && /^(demo-collection-|test-|sale-)/.test(item.id)){
        item.image = new URL('preview-assets/'+art[index % art.length]+'.svg',location.href).href;
      }
    });
  }
  const icons = {'Switch 2':['switch','#C4342B'],'PlayStation 5':['playstation','#245594'],'PlayStation 4':['playstation','#2C4C7C'],'PC':['pc','#4F7CD9']};
  for(const [name,[icon,color]] of Object.entries(icons)){
    if(!data.platformMeta[name]) data.platformMeta[name] = {color};
    if(!data.platformMeta[name].logo) data.platformMeta[name].logo = new URL('preview-assets/'+icon+'.svg',location.href).href;
  }
  return data;
}
const PREVIEW_STORAGE_KEY = 'jtd:sandbox:cemetery-poc-v1' + (HAS_PREVIEW_COLLECTION_DEMO ? ':collection-demo-v3' : '');
let previewData;
function hasPreviewSnapshot(){try {const raw=localStorage.getItem(PREVIEW_STORAGE_KEY);return raw!==null;}catch{return true;}}
function loadPreviewData(){
  if(previewData) return previewData;
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if(raw){
      const source = JSON.parse(raw);
      window.JTDMigratePreviewPokedex = !Object.hasOwn(source,'pokedex');
      const parsed = JTDData.normalizeData(source);
      return previewData = HAS_PREVIEW_COLLECTION_DEMO ? decoratePreviewData(parsed) : parsed;
    }
  } catch(error){ console.error('Lecture sandbox impossible', error); }
  window.JTDMigratePreviewPokedex = !hasPreviewSnapshot();
  const initial = JTDData.normalizeData({...PREVIEW_SEED,
    games:HAS_PREVIEW_COLLECTION_DEMO ? [...PREVIEW_SEED.games,...buildPreviewCollectionDemo(),...digitalPreviewGames()] : PREVIEW_SEED.games,
    arrivals:HAS_PREVIEW_COLLECTION_DEMO ? [
      ...PREVIEW_SEED.arrivals,
      {id:'test-arrival-atelier',nom:'Le Dernier Atelier',plateforme:'Switch 2',prix:49.99,date:'2026-12-11',source:'Boutique démo'},
      {id:'test-arrival-archipel',nom:'L’Archipel oublié',plateforme:'PlayStation 5',prix:59.99,date:'2026-12-18',source:'Enseigne démo'},
      {id:'test-arrival-aster',nom:'Les Jardins d’Aster',plateforme:'Switch 2',prix:54.99,date:'2027-01-08',source:'Boutique démo'}
    ] : PREVIEW_SEED.arrivals,
    digitalAccounts:HAS_PREVIEW_COLLECTION_DEMO ? digitalPreviewAccounts() : [],
    profileName:'Mode test'});
  return previewData = HAS_PREVIEW_COLLECTION_DEMO ? decoratePreviewData(initial) : initial;
}
function savePreviewData(overrides = {}){
  const data = {...{games:GAMES, arrivals:ARRIVALS, wishlist:WISHLIST, cemetery:CEMETERY, journal:LEGACY_JOURNAL, pokedex:POKEDEX_TRACKERS, digitalAccounts:DIGITAL_ACCOUNTS, platformMeta, platformOrder, profileName:PROFILE_NAME, profileAvatar:PROFILE_AVATAR}, ...overrides};
  localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(data));
  previewData = data;
}
function restoredStorageEntries(data){
  return [
    [STORAGE_KEY, JSON.stringify(data.games)],
    [ARRIVALS_KEY, JSON.stringify(data.arrivals)],
    [WISHLIST_KEY, JSON.stringify(data.wishlist)],
    [CEMETERY_KEY, JSON.stringify(data.cemetery || [])],
    [LEGACY_JOURNAL_KEY, JSON.stringify(data.journal || [])],
    [POKEDEX_KEY, JSON.stringify(data.pokedex || [])],
    [DIGITAL_ACCOUNTS_KEY, JSON.stringify(data.digitalAccounts || [])],
    [PLATFORM_META_KEY, JSON.stringify(data.platformMeta)],
    [PLATFORM_ORDER_KEY, JSON.stringify(data.platformOrder)],
    [PROFILE_KEY, JSON.stringify({name:data.profileName, avatar:data.profileAvatar})]
  ];
}
function replaceAppData(data){
  GAMES = data.games;
  ARRIVALS = data.arrivals;
  WISHLIST = data.wishlist;
  CEMETERY = data.cemetery || [];
  LEGACY_JOURNAL = data.journal || [];
  POKEDEX_TRACKERS = data.pokedex || [];
  DIGITAL_ACCOUNTS = data.digitalAccounts || [];
  window.renderCemetery?.();
  platformMeta = data.platformMeta;
  platformOrder = data.platformOrder;
  PROFILE_NAME = data.profileName;
  PROFILE_AVATAR = data.profileAvatar;
  window.refreshJournal?.();
  window.refreshPokedex?.();
}
window.replaceAppData = replaceAppData;
window.persistAppData = data => {
  JTDData.assertCloudSize({...data,shareToken:SHARE_TOKEN,updatedAt:Date.now()});
  return IS_PREVIEW_MODE ? savePreviewData(data) : accountStorage.atomicWrite(restoredStorageEntries(data));
};

const STORAGE_KEY = 'ludotheque:games-v2';
const ARRIVALS_KEY = 'ludotheque:arrivals-v1';
const WISHLIST_KEY = 'ludotheque:wishlist-v1';
const MONTH_NAMES_FULL = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
// Palette mensuelle de la référence de Rom, de janvier à décembre.
const MONTH_COLORS = ['#45818E','#38761D','#6AA84F','#F1C232','#E69138','#B45F06','#E06666','#990000','#741B47','#351C75','#0B5394','#6D9EEB'];
const MONTH_DATE_COLORS = ['#A2C4C9','#93C47D','#B6D7A8','#FFD966','#F6B26B','#E69138','#EA9999','#E06666','#A64D79','#B4A7D6','#9FC5E8','#C9DAF8'];
function calendarTextColor(color) {
  const rgb = color.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel,16) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  const luminance = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  return 1.05 / (luminance + .05) >= 4.5 ? '#FFFFFF' : '#000000';
}
const MONTH_TEXT_COLORS = MONTH_COLORS.map(calendarTextColor);
const MONTH_DATE_TEXT_COLORS = MONTH_DATE_COLORS.map(calendarTextColor);
const PROFILE_KEY = 'ludotheque:profile-v1';


let PROFILE_NAME = '';
let PROFILE_AVATAR = null;
let SHARE_TOKEN = null;

function loadProfile(){
  if(IS_PREVIEW_MODE){ const data = loadPreviewData(); PROFILE_NAME = data.profileName; PROFILE_AVATAR = data.profileAvatar; return; }
  try{
    const raw = accountStorage.getItem(PROFILE_KEY);
    if(raw){
      const p = JSON.parse(raw);
      PROFILE_NAME = p.name || '';
      PROFILE_AVATAR = p.avatar || null;
    }
  }catch(e){ /* ignore */ }
}
function saveProfile(){
  return writeStoredValue(PROFILE_KEY, JSON.stringify({ name: PROFILE_NAME, avatar: PROFILE_AVATAR }));
}
function profileInitials(){
  const trimmed = PROFILE_NAME.trim();
  if(!trimmed) return '';
  return trimmed.split(/\s+/).slice(0,2).map(w => w[0].toUpperCase()).join('');
}
function renderProfileAvatar(){
  const initials = profileInitials();
  document.querySelectorAll('[data-avatar-img]').forEach(el => {
    if(PROFILE_AVATAR) el.src = PROFILE_AVATAR;
    else el.removeAttribute('src');
    el.classList.toggle('hidden', !PROFILE_AVATAR);
  });
  document.querySelectorAll('[data-avatar-initials]').forEach(el => {
    el.textContent = initials;
    el.classList.toggle('hidden', !!PROFILE_AVATAR || !initials);
  });
  document.querySelectorAll('[data-avatar-fallback]').forEach(el => {
    el.classList.toggle('hidden', !!PROFILE_AVATAR || !!initials);
  });
  document.getElementById('profile-menu-name').textContent = PROFILE_NAME || 'Profil';
}
function resizeImageToDataUrl(file, size){
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch(error){ reject(error); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
    img.src = url;
  });
}

const PLATFORM_COLORS = {
  "Switch 2": "#C4342B",
  "Switch": "#E4483C",
  "Nintendo Switch 2": "#C4342B",
  "Nintendo Switch": "#E4483C",
  "Nintendo 3DS": "#6E4FA3",
  "Nintendo Wii": "#C9CCD1",
  "Nintendo Wii U": "#4A6FA5",
  "Nintendo DS": "#6BAED6",
  "Nintendo Gamecube": "#4B3F72",
  "PlayStation 5": "#E5E5E5",
  "PlayStation 4": "#2C4C7C",
  "PlayStation 3": "#5A5D66",
  "PlayStation 2": "#8B95A1",
  "PlayStation Vita": "#3A4A66",
  "PlayStation Portable": "#71787F",
  "PlayStation 1": "#A9A9A9"
};
const FALLBACK_PALETTE = ["#D9A441","#4FC7B5","#8B7CD9","#D97757","#5EA8D9","#C97BB0"];
const PLATFORM_META_KEY = 'ludotheque:platform-meta-v1';
let platformMeta = Object.create(null); // { [nom]: { color, logo } }

function loadPlatformMeta(){
  if(IS_PREVIEW_MODE){ platformMeta = loadPreviewData().platformMeta; return; }
  try{
    const raw = accountStorage.getItem(PLATFORM_META_KEY);
    platformMeta = raw ? JSON.parse(raw) : {};
  }catch(e){
    platformMeta = {};
  }
}

function savePlatformMeta(){
  return writeStoredValue(PLATFORM_META_KEY, JSON.stringify(platformMeta));
}

function hashColor(name){
  let hash = 0;
  for(let i=0;i<name.length;i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length];
}

function getPlatformColor(name){
  if(platformMeta[name] && /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(platformMeta[name].color || '')) return platformMeta[name].color;
  if(Object.hasOwn(PLATFORM_COLORS, name)) return PLATFORM_COLORS[name];
  return hashColor(name);
}

function getPlatformLogo(name){
  return safeURL(platformMeta[name] && platformMeta[name].logo, true) || null;
}

function getCollectionPlatformLogo(platform){
  const builtIn = /^(?:Nintendo )?Switch(?: [12])?$/i.test(platform) ? 'switch'
    : /^(?:PlayStation\s*|PS)[1-5]$/i.test(platform) ? 'playstation'
    : /^PC$/i.test(platform) ? 'pc' : null;
  return getPlatformLogo(platform) || (builtIn ? new URL('preview-assets/'+builtIn+'.svg',location.href).href : null);
}

function ensurePlatformMeta(name){
  if(!Object.hasOwn(platformMeta, name)) platformMeta[name] = { color: getPlatformColor(name), logo: null };
  return platformMeta[name];
}

function seedPcPlatformOnce(){
  try{
    let changed = false;
    if(!platformMeta['PC']){
      ensurePlatformMeta('PC').color = '#4F7CD9';
      changed = true;
    }
    if(!platformMeta['Nintendo Game Boy Advance']){
      ensurePlatformMeta('Nintendo Game Boy Advance').color = '#8B5FBF';
      changed = true;
    }
    if(changed) savePlatformMeta();
  }catch(e){}
}

function renamePlatform(oldName, newName){
  newName = newName.trim();
  if(!newName || newName === oldName) return false;
  [GAMES, ARRIVALS, WISHLIST, CEMETERY].forEach(items => items.forEach(g => { if(g.plateforme === oldName) g.plateforme = newName; }));
  const meta = platformMeta[oldName];
  delete platformMeta[oldName];
  platformMeta[newName] = meta || { color: getPlatformColor(oldName), logo: null };
  if(state.platform === oldName) state.platform = newName;
  const orderIdx = platformOrder.indexOf(oldName);
  if(orderIdx !== -1) platformOrder[orderIdx] = newName;
  savePlatformOrder();
  saveGames();
  saveArrivals();
  saveWishlist();
  writeStoredValue(CEMETERY_KEY, JSON.stringify(CEMETERY));
  savePlatformMeta();
  window.renderCemetery?.();
  renderArrivals();
  renderWishlist();
  return true;
}


function migrateImportedPlatformAliases(){
  const aliases = new Map([['NSW','Nintendo Switch'],['PSV','PlayStation Vita']]);
  let gamesChanged = false, arrivalsChanged = false, wishlistChanged = false, cemeteryChanged = false;
  const remap = (items, markChanged) => items.forEach(game => {
    const canonical = aliases.get(String(game.plateforme || '').trim().toUpperCase());
    if(canonical && game.plateforme !== canonical){ game.plateforme = canonical; markChanged(); }
  });
  remap(GAMES, () => { gamesChanged = true; });
  remap(ARRIVALS, () => { arrivalsChanged = true; });
  remap(WISHLIST, () => { wishlistChanged = true; });
  remap(CEMETERY, () => { cemeteryChanged = true; });

  let metaChanged = false;
  for(const [alias, canonical] of aliases){
    if(Object.hasOwn(platformMeta, alias)){
      if(!Object.hasOwn(platformMeta, canonical)) platformMeta[canonical] = platformMeta[alias];
      delete platformMeta[alias];
      metaChanged = true;
    }
  }
  const previousOrder = JSON.stringify(platformOrder);
  platformOrder = [...new Set(platformOrder.map(name => aliases.get(String(name).trim().toUpperCase()) || name))];
  const orderChanged = previousOrder !== JSON.stringify(platformOrder);
  const changed = gamesChanged || arrivalsChanged || wishlistChanged || cemeteryChanged || metaChanged || orderChanged;
  if(!changed) return;

  if(IS_PREVIEW_MODE){
    savePreviewData();
  } else {
    const writes = [];
    if(gamesChanged) writes.push([STORAGE_KEY, JSON.stringify(GAMES)]);
    if(arrivalsChanged) writes.push([ARRIVALS_KEY, JSON.stringify(ARRIVALS)]);
    if(wishlistChanged) writes.push([WISHLIST_KEY, JSON.stringify(WISHLIST)]);
    if(cemeteryChanged) writes.push([CEMETERY_KEY, JSON.stringify(CEMETERY)]);
    if(metaChanged) writes.push([PLATFORM_META_KEY, JSON.stringify(platformMeta)]);
    if(orderChanged) writes.push([PLATFORM_ORDER_KEY, JSON.stringify(platformOrder)]);
    if(writes.length){
      accountStorage.atomicWrite(writes);
      window.JTDDataChanged?.();
    }
  }
  buildPlatformList();
  render();
  window.renderCemetery?.();
  renderArrivals();
  renderWishlist();
}

window.JTDMigratePlatformAliases = migrateImportedPlatformAliases;
/* ---------- Ordre personnalisé des plateformes ---------- */
const PLATFORM_ORDER_KEY = 'ludotheque:platform-order-v1';
let platformOrder = [];

function loadPlatformOrder(){
  if(IS_PREVIEW_MODE){ platformOrder = loadPreviewData().platformOrder; return; }
  try{
    const raw = accountStorage.getItem(PLATFORM_ORDER_KEY);
    platformOrder = raw ? JSON.parse(raw) : [];
  }catch(e){
    platformOrder = [];
  }
}

function savePlatformOrder(){
  return writeStoredValue(PLATFORM_ORDER_KEY, JSON.stringify(platformOrder));
}

function getOrderedPlatformNames(){
  const all = allPlatformNames();
  const known = platformOrder.filter(p => all.includes(p));
  const missing = all.filter(p => !known.includes(p)).sort((a,b) => a.localeCompare(b));
  return [...known, ...missing];
}

function movePlatformOrder(name, direction){
  const order = getOrderedPlatformNames();
  const idx = order.indexOf(name);
  const swapIdx = idx + direction;
  if(idx === -1 || swapIdx < 0 || swapIdx >= order.length) return;
  [order[idx], order[swapIdx]] = [order[swapIdx], order[idx]];
  platformOrder = order;
  savePlatformOrder();
}

/* ---------- Tri de la liste de plateformes (filtres) ---------- */
const PLATFORM_SORT_MODE_KEY = 'ludotheque:platform-sort-mode-v1';
let platformSortMode = 'count'; // 'count' | 'custom'
try{
  const storedMode = IS_PREVIEW_MODE ? null : accountStorage.getItem(PLATFORM_SORT_MODE_KEY);
  if(storedMode === 'count' || storedMode === 'custom') platformSortMode = storedMode;
}catch(e){ /* ignore */ }

function togglePlatformSortMode(){
  platformSortMode = platformSortMode === 'count' ? 'custom' : 'count';
  try{ accountStorage.setItem(PLATFORM_SORT_MODE_KEY, platformSortMode); }catch(e){ /* ignore */ }
  buildPlatformList();
}

function updateSortButtonUI(){
  const btn = document.getElementById('sort-platforms-btn');
  if(!btn) return;
  if(platformSortMode === 'custom'){
    btn.classList.add('active-sort');
    btn.title = 'Tri : ordre personnalisé (cliquer pour trier par nombre de jeux)';
  } else {
    btn.classList.remove('active-sort');
    btn.title = 'Tri : nombre de jeux (cliquer pour utiliser l\'ordre personnalisé défini dans la gestion des plateformes)';
  }
}

const ICON_STATUS_TODO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"></circle><line x1="12" y1="9" x2="12" y2="15"></line><rect x="6" y="15" width="12" height="5" rx="1.5"></rect></svg>`;
const ICON_STATUS_DONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
const ICON_STATUS_MULTI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15c-1.66 0-3-1.34-3-3s1.34-3 3-3c2.5 0 4 3 6 3s3.5-3 6-3c1.66 0 3 1.34 3 3s-1.34 3-3 3c-2.5 0-4-3-6-3s-3.5 3-6 3z"></path></svg>`;
const ICON_STATUS_PLAYING = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 7h9c2 0 3.2 1.5 3.6 3.4l1.2 6.1c.5 2.5-2.2 3.9-3.8 2.1L15 16H9l-2.5 2.6c-1.6 1.8-4.3.4-3.8-2.1l1.2-6.1C4.3 8.5 5.5 7 7.5 7Z"/><path d="M7 10v4m-2-2h4"/><circle cx="16" cy="11" r=".6" fill="currentColor"/><circle cx="18" cy="13" r=".6" fill="currentColor"/></svg>`;
const STATUS_OPTIONS = [
  { key: "a_jouer", label: "À faire", icon: ICON_STATUS_TODO, color: "var(--status-todo)", fill: "var(--status-todo-fill)", bg: "color-mix(in srgb,var(--status-todo-fill) 28%,var(--surface))", border: "color-mix(in srgb,var(--status-todo-fill) 55%,var(--surface))" },
  { key: "multi", label: "Multi", icon: ICON_STATUS_MULTI, color: "var(--status-multi)", fill: "var(--status-multi-fill)", bg: "color-mix(in srgb,var(--status-multi-fill) 28%,var(--surface))", border: "color-mix(in srgb,var(--status-multi-fill) 55%,var(--surface))" },
  { key: "termine", label: "Terminé", icon: ICON_STATUS_DONE, color: "var(--status-done)", fill: "var(--status-done-fill)", bg: "color-mix(in srgb,var(--status-done-fill) 28%,var(--surface))", border: "color-mix(in srgb,var(--status-done-fill) 55%,var(--surface))" },
  { key: "termine_ailleurs", label: "Terminé ailleurs", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h5v5"></path><path d="m10 14 10-10"></path><path d="M20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h6"></path></svg>`, color: "var(--status-elsewhere)", fill: "var(--status-elsewhere-fill)", bg: "color-mix(in srgb,var(--status-elsewhere-fill) 28%,var(--surface))", border: "color-mix(in srgb,var(--status-elsewhere-fill) 55%,var(--surface))" },
  { key: "abandonne", label: "Abandonné", icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>', color: "var(--status-abandoned)", fill: "var(--status-abandoned-fill)", bg: "color-mix(in srgb,var(--status-abandoned-fill) 28%,var(--surface))", border: "color-mix(in srgb,var(--status-abandoned-fill) 55%,var(--surface))" }
];

let GAMES = [];
let ARRIVALS = [];
let WISHLIST = [];
let CEMETERY = [];
// Inert private archive: preserve old backups and account data without collection links.
let LEGACY_JOURNAL = [];
const LEGACY_JOURNAL_KEY = 'ludotheque:journal-v1';
let POKEDEX_TRACKERS = [];
const POKEDEX_KEY = 'ludotheque:pokedex-v1';
const CEMETERY_KEY = 'ludotheque:cemetery-v1';
let editingId = null; // null = ajout, sinon id du jeu en édition
let editingCollection = 'games';
let editingArrivalId = null;
let editingWishlistId = null;
let convertingWishlistId = null; // id de l'item wishlist en cours de bascule vers arrivage
let convertingArrivalId = null; // id de l'arrivage en cours de bascule vers la collection
let convertingArrivalToWishlistId = null; // id de l'arrivage en cours de bascule vers la wishlist

let state = {
  media: window.RGL_GALLERY_ENABLED ? 'all' : 'physical',
  contentType: null,
  nature: null,
  attachedDlc: false,
  attachedUpgrade: false,
  platform: null,
  collector: false,
  japanese: false,
  status: null,
  search: "",
  sort: "name-asc"
};

/* ---------- Toasts & confirmation réutilisables ---------- */
let toastCleanup = null;
function showToast(message, actionLabel, onAction, duration){
  const stack = document.getElementById('toast-stack');
  if(!stack) return;
  toastCleanup?.();
  let toastTimer;
  let live = true;
  toastCleanup = () => {live=false;clearTimeout(toastTimer);};
  const trigger = document.activeElement;
  stack.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = 'toast';
  const actionHtml = actionLabel ? `<button type="button" class="toast-action">${escapeHTML(actionLabel)}</button>` : '';
  toast.innerHTML = `<span class="toast-message">${escapeHTML(message)}</span>${actionHtml}<button type="button" class="toast-close" aria-label="Fermer">✕</button>`;
  stack.appendChild(toast);

  const remove = () => {
    if(!live) return;
    toastCleanup();
    clearTimeout(toastTimer);
    if(toast.contains(document.activeElement)) {
      const target = trigger?.isConnected && !trigger.closest('[inert],.hidden') ? trigger : document.querySelector('.nav-tab.active');
      target?.focus({preventScroll:true});
    }
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 160);
  };
  if(actionLabel){
    toast.querySelector('.toast-action').addEventListener('click', () => {
      clearTimeout(toastTimer);
      remove();
      onAction && onAction();
    });
  }
  toast.querySelector('.toast-close').addEventListener('click', () => {
    clearTimeout(toastTimer);
    remove();
  });
  let remaining = duration || 6000;
  let started = performance.now();
  let paused = true;
  const resume = () => {
    if(!live) return;
    if(toast.matches(':hover') || toast.contains(document.activeElement)) return;
    clearTimeout(toastTimer);
    paused = false;
    started = performance.now();
    toastTimer = setTimeout(remove, remaining);
  };
  const pause = () => {
    if(paused) return;
    clearTimeout(toastTimer);
    remaining = Math.max(0,remaining-(performance.now()-started));
    paused = true;
  };
  toast.addEventListener('pointerenter',pause);
  toast.addEventListener('pointerleave',resume);
  toast.addEventListener('focusin',pause);
  toast.addEventListener('focusout',()=>queueMicrotask(resume));
  resume();
}

let activeConfirmationCleanup = null;
window.cancelPendingConfirmation = () => { if(activeConfirmationCleanup) activeConfirmationCleanup(); };
function confirmAction(message, onConfirm, opts){
  window.cancelPendingConfirmation();
  const overlay = document.getElementById('confirm-modal-overlay');
  document.getElementById('confirm-modal-title').textContent = (opts && opts.title) || 'Confirmer la suppression';
  document.getElementById('confirm-modal-message').textContent = message;
  const confirmBtn = document.getElementById('confirm-modal-confirm-btn');
  confirmBtn.textContent = (opts && opts.confirmLabel) || 'Supprimer';
  const destructive = ['Supprimer','Abandonner','Restaurer','Dissocier','Désactiver'].includes(confirmBtn.textContent);
  confirmBtn.classList.toggle('btn-danger',destructive);
  confirmBtn.classList.toggle('btn-primary',!destructive);

  const cleanup = () => {
    window.JTDDialogs.close('confirm-modal-overlay');
    confirmBtn.removeEventListener('click', onConfirmClick);
    cancelBtn.removeEventListener('click', onCancelClick);
    activeConfirmationCleanup = null;
  };
  const onConfirmClick = () => { cleanup(); onConfirm(); };
  const onCancelClick = () => { cleanup(); };
  const cancelBtn = document.getElementById('confirm-modal-cancel-btn');
  confirmBtn.addEventListener('click', onConfirmClick);
  cancelBtn.addEventListener('click', onCancelClick);
  activeConfirmationCleanup = cleanup;
  window.JTDDialogs.open('confirm-modal-overlay', {onDismiss:cleanup,initialFocus:'#confirm-modal-cancel-btn'});
}

function euros(n){
  if(n === null || n === undefined) return "—";
  return n.toLocaleString('fr-FR', {minimumFractionDigits:2, maximumFractionDigits:2}) + " €";
}

function dateFR(iso){
  if(!iso) return "—";
  const [y,m,d] = iso.split("-");
  if(!m) return y;
  if(!d) return `${m}/${y}`;
  return `${d}/${m}/${y}`;
}

function parsePriceInput(s){
  if(!s) return null;
  s = s.trim().replace(',', '.').replace('€','').trim();
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

async function loadGames(){
  if(IS_PREVIEW_MODE){ GAMES = loadPreviewData().games.map(g => ({...g})); return; }
  try{
    const raw = accountStorage.getItem(STORAGE_KEY);
    if(raw){
      GAMES = JSON.parse(raw);
      return;
    }
  }catch(e){ console.error('Lecture locale impossible', e); }
  // Premier lancement (ou stockage local vide) : on part des données du CSV
  GAMES = SEED_GAMES.map(g => ({...g, image: null, status:null}));
  await saveGames();
}

function normalizeCollectionEditions(){
  GAMES.forEach(g => {
    if(g.format === 'Collector'){
      g.format = 'Physique';
      g.collector = true;
    } else if(g.collector === undefined){
      g.collector = false;
    }
  });
}

function saveGames(){
  return writeStoredValue(STORAGE_KEY, JSON.stringify(GAMES));
}


async function loadArrivals(){
  if(IS_PREVIEW_MODE){ ARRIVALS = loadPreviewData().arrivals.map(g => ({...g})); return; }
  try{
    const raw = accountStorage.getItem(ARRIVALS_KEY);
    ARRIVALS = raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('Lecture des arrivages impossible', e);
    ARRIVALS = [];
  }
}

function saveArrivals(){
  return writeStoredValue(ARRIVALS_KEY, JSON.stringify(ARRIVALS));
}

async function loadWishlist(){
  if(IS_PREVIEW_MODE){ WISHLIST = loadPreviewData().wishlist.map(g => ({...g})); return; }
  try{
    const raw = accountStorage.getItem(WISHLIST_KEY);
    WISHLIST = raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('Lecture de la wishlist impossible', e);
    WISHLIST = [];
  }
}

function saveWishlist(){
  return writeStoredValue(WISHLIST_KEY, JSON.stringify(WISHLIST));
}

const BACKUP_VERSION = 5;
const LAST_BACKUP_KEY = 'ludotheque:last-backup-v2';
function updateBackupNote(){
  const el = document.getElementById('backup-note');
  if(!el) return;
  let raw;
  try { raw = IS_PREVIEW_MODE ? localStorage.getItem(PREVIEW_STORAGE_KEY+':last-backup') : accountStorage.getItem(LAST_BACKUP_KEY); } catch {}
  const date = raw ? new Date(raw) : null;
  el.textContent = date && Number.isFinite(date.getTime())
    ? 'Dernière sur cet appareil : ' + date.toLocaleString('fr-FR', {dateStyle:'short',timeStyle:'short'})
    : 'Aucune sauvegarde complète sur cet appareil';
}

function buildBackupPayload(){
  return {
    app: 'Jeux Tout Doux',
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    data: {
      games: GAMES,
      arrivals: ARRIVALS,
      wishlist: WISHLIST,
      cemetery: CEMETERY,
      journal: LEGACY_JOURNAL,
      pokedex: POKEDEX_TRACKERS,
      digitalAccounts: DIGITAL_ACCOUNTS,
      platformMeta,
      platformOrder,
      profile: { name: PROFILE_NAME, avatar: PROFILE_AVATAR }
    }
  };
}

function downloadBackup(suffix){
  const payload = buildBackupPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().slice(0,10);
  a.href = url;
  a.download = 'regal-sauvegarde-' + (suffix && suffix !== 'sauvegarde' ? suffix + '-' : 'complete-') + date + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function backupData(){
  downloadBackup('sauvegarde');
  try{
    const date = new Date().toISOString();
    if(IS_PREVIEW_MODE) localStorage.setItem(PREVIEW_STORAGE_KEY+':last-backup',date);
    else accountStorage.setItem(LAST_BACKUP_KEY,date);
  }catch(e){ /* Le téléchargement reste disponible sans mémorisation de sa date. */ }
  updateBackupNote();
  showToast('Sauvegarde téléchargée.');
}

function cleanBackupData(parsed){
  return JTDData.parseBackup(parsed, {profileName:PROFILE_NAME, profileAvatar:PROFILE_AVATAR});
}
function applyRestoredData(data){
  window.persistAppData(data);
  replaceAppData(data);
  state.platform = null;
  buildPlatformList();
  buildFormatToggles();
  buildStatusToggles();
  render();
  renderArrivals();
  renderWishlist();
  renderProfileAvatar();
  window.renderCemetery?.();
  if(window.JTDDataChanged) window.JTDDataChanged();
}

// Cemetery imports write only the boards they actually change.
window.JTDApplyCemeteryImport = (games, cemetery) => {
  games = [...games,...GAMES.filter(game => JTDData.isDigital(game))];
  const journal = JTDData.detachJournalPurchases(LEGACY_JOURNAL,games,GAMES);
  JTDData.assertCloudSize({...buildBackupPayload().data,games,cemetery,journal,shareToken:SHARE_TOKEN,updatedAt:Date.now()});
  if(IS_PREVIEW_MODE) savePreviewData({games, cemetery, journal});
  else accountStorage.atomicWrite([
    [STORAGE_KEY, JSON.stringify(games)],
    [CEMETERY_KEY, JSON.stringify(cemetery)],
    ...(journal === LEGACY_JOURNAL ? [] : [[LEGACY_JOURNAL_KEY, JSON.stringify(journal)]])
  ]);
  GAMES = games;
  CEMETERY = cemetery;
  LEGACY_JOURNAL = journal;
  buildPlatformList();
  render();
  window.renderCemetery?.();
  window.JTDDataChanged?.();
};
window.JTDGetCemeteryImportState = () => ({
  games: GAMES.filter(game => !JTDData.isDigital(game)).map(game => ({...game})),
  cemetery: CEMETERY.map(game => ({...game})),
  usedIds: [...GAMES,...CEMETERY,...ARRIVALS,...WISHLIST].map(item=>item.id)
});

function restoreBackup(file){
  const accountGeneration = window.JTDAccountGeneration;
  const reader = new FileReader();
  reader.onload = (e) => {
    if(accountGeneration !== window.JTDAccountGeneration) return;
    try{
      const parsed = JSON.parse(e.target.result);
      const data = cleanBackupData(parsed);
      JTDData.assertCloudSize({...data,shareToken:SHARE_TOKEN,updatedAt:Date.now()});
      const current = cleanBackupData(buildBackupPayload());
      const rows = [
        ['Jeux', value=>value.games.filter(game=>!JTDData.isAddon(game)).length],
        ['DLC', value=>value.games.filter(JTDData.isDLC).length],
        ['Mises à niveau', value=>value.games.filter(game=>JTDData.isAddon(game) && game.contentType==='upgrade').length],
        ['Wishlist', value=>value.wishlist.length],
        ['Arrivages', value=>value.arrivals.length],
        ['Cimetière', value=>value.cemetery.length],
        ['Pokédex', value=>value.pokedex.length],
        ['Comptes numériques', value=>value.digitalAccounts.length]
      ];
      const summary = rows.map(([label,count])=>`${label} : ${count(current)} → ${count(data)}`).join('\n');
      confirmAction(
        `Fichier : ${file.name}\n\nDonnées actuelles → Après restauration\n${summary}\n\nToutes les listes, le journal, le profil et les réglages de plateformes seront remplacés par ceux du fichier. Les sections absentes d’une ancienne sauvegarde seront vidées. Tu peux annuler pour télécharger une sauvegarde complète avant de continuer.`,
        () => {
          if(accountGeneration !== window.JTDAccountGeneration) return;
          try{
            applyRestoredData(data);
            showToast('Sauvegarde restaurée.' + (IS_PREVIEW_MODE ? '' : ' Synchronisation cloud en attente.'));
          }catch(error){
            console.error('Restauration impossible', error);
            showToast(error.message || 'Restauration impossible.');
          }
        },
        { title:'Restaurer la sauvegarde ?', confirmLabel:'Restaurer' }
      );
    }catch(err){
      console.error('Restauration impossible', err);
      showToast(err.message || "Ce fichier n’est pas une sauvegarde Jeux Tout Doux valide.");
    }
  };
  reader.onerror = () => showToast('Lecture du fichier impossible.');
  reader.readAsText(file);
}

function setStatus(id, statusKey){
  const g = GAMES.find(x => x.id === id);
  if(!g || !isPlayablePurchase(g)) return;
  if(window.getLinkedJournalCompletion?.(id)) return;
  const ids = new Set((window.RGLGallery?.active ? collectionGameVersions(g) : [g]).map(game=>game.id));
  const matches = game => ids.has(game.id) && !window.getLinkedJournalCompletion?.(game.id);
  const previousStatuses = new Map(GAMES.filter(matches).map(game => [game.id,game.status]));
  const nextStatus = (getEffectiveStatus(g) === statusKey) ? null : statusKey;
  const generation = window.JTDAccountGeneration;
  if(!commitCollection(GAMES.map(game => matches(game) ? {...game,status:nextStatus} : game))) return;
  const cards = [...document.querySelectorAll('#grid .card')];
  const index = cards.findIndex(card=>card.dataset.dialogTrigger==='game:'+id);
  render();
  window.RGLGallery?.refreshCompletion();
  const updated = [...document.querySelectorAll('#grid .card')];
  const same = updated.find(card=>card.dataset.dialogTrigger==='game:'+id);
  const target = same?.querySelector('.card-status-badge') || updated[Math.min(index,updated.length-1)]?.querySelector('.card-open-control') || document.getElementById('search-input');
  target?.focus({preventScroll:true});
  const label = STATUS_OPTIONS.find(option => option.key === nextStatus)?.label || 'Sans statut';
  showToast(`« ${g.nom} » : ${label}.`, 'Annuler', () => {
    if(generation !== window.JTDAccountGeneration) return;
    const current = GAMES.find(game => game.id === id);
    if(!current || current.status !== nextStatus) return;
    if(!commitCollection(GAMES.map(game => previousStatuses.has(game.id) && matches(game) && game.status === nextStatus ? {...game,status:previousStatuses.get(game.id)} : game))) return;
    render();
    window.RGLGallery?.refreshCompletion();
    const card = [...document.querySelectorAll('#grid .card')].find(card => card.dataset.dialogTrigger === 'game:'+id);
    card?.querySelector('.card-status-badge')?.focus({preventScroll:true});
  });
}

function closeCardStatusMenus(restoreFocus = false){
  document.querySelectorAll('.card-status-menu:not(.hidden)').forEach(menu=>{
    const badge = menu.parentElement.querySelector('.card-status-badge');
    menu.classList.add('hidden');
    badge.setAttribute('aria-expanded','false');
    if(restoreFocus) badge.focus({preventScroll:true});
  });
}
document.addEventListener('click',event=>{
  if(!event.target.closest('.card-status-control')) closeCardStatusMenus();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && document.querySelector('.card-status-menu:not(.hidden)')){
    event.preventDefault();
    closeCardStatusMenus(true);
  }
});

// A long desktop sidebar follows the document, then pins when its last filter is visible.
function updateCollectionSidebarPosition(){
  const sidebar=document.getElementById('collection-sidebar');
  if(!sidebar || matchMedia('(max-width:1100px)').matches)return;
  const navHeight=document.querySelector('.topnav').getBoundingClientRect().height;
  const top=Math.min(navHeight,innerHeight-sidebar.getBoundingClientRect().height-12);
  sidebar.style.setProperty('--collection-sidebar-top',top+'px');
}
document.addEventListener('DOMContentLoaded',()=>{
  const observer=new ResizeObserver(updateCollectionSidebarPosition);
  observer.observe(document.getElementById('collection-sidebar'));
  observer.observe(document.querySelector('.topnav'));
  window.addEventListener('resize',updateCollectionSidebarPosition,{passive:true});
  updateCollectionSidebarPosition();
});

function buildPlatformList({keepSelection = false} = {}){
  const redesigned = window.RGL_GALLERY_ENABLED;
  const scoped = collectionScope();
  const counts = Object.create(null);
  scoped.forEach(g => { counts[g.plateforme] = (counts[g.plateforme]||0) + 1; });
  if(state.platform && !Object.hasOwn(counts,state.platform)){
    if(redesigned || keepSelection) counts[state.platform] = 0;
    else state.platform = null;
  }
  const platformTotals = redesigned ? Object.create(null) : counts;
  if(redesigned){
    for(const game of GAMES) platformTotals[game.plateforme] = (platformTotals[game.plateforme] || 0) + 1;
    if(state.platform && !Object.hasOwn(platformTotals,state.platform)) platformTotals[state.platform] = 0;
  }
  const platforms = platformSortMode === 'custom'
    ? getOrderedPlatformNames().filter(p => Object.hasOwn(platformTotals,p))
    : Object.keys(platformTotals).sort((a,b) => platformTotals[b]-platformTotals[a]);

  updateSortButtonUI();

  const container = document.getElementById('platform-list');
  container.innerHTML = "";

  const allItem = document.createElement('div');
  allItem.className = 'plat-item' + (state.platform === null ? ' active' : '');
  allItem.style.setProperty('--spine', 'var(--muted)');
  allItem.tabIndex = 0;
  setFilterAccessibility(allItem, state.platform === null);
  const allIconSvg = `<svg class="gamepad-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="2.5"></circle></svg>`;
  allItem.innerHTML = `${allIconSvg}<span class="plat-name">${redesigned ? 'Toutes les plateformes' : 'Toutes'}</span><span class="plat-count">${scoped.length}</span>`;
  allItem.onclick = () => { state.platform = null; buildPlatformList(); render(); if(!redesigned) closeMobileDrawers(); };
  container.appendChild(allItem);

  platforms.forEach(p => {
    const item = document.createElement('div');
    const color = getPlatformColor(p);
    const logo = redesigned ? getCollectionPlatformLogo(p) : getPlatformLogo(p);
    item.title = p;
    item.className = 'plat-item' + (state.platform === p ? ' active' : '');
    item.style.setProperty('--spine', color);
    item.tabIndex = 0;
  setFilterAccessibility(item, state.platform === p);
    const iconHtml = logo
      ? `<img class="mini-logo" src="${escapeHTML(safeURL(logo, true))}" alt="">`
      : `<span class="spine-chip"></span>`;
    item.innerHTML = `${iconHtml}<span class="plat-name">${escapeHTML(p)}</span><span class="plat-count">${counts[p] || 0}</span>`;
    item.onclick = () => { state.platform = (state.platform === p ? null : p); buildPlatformList(); render(); if(!redesigned) closeMobileDrawers(); };
    container.appendChild(item);
  });
}

function setFilterAccessibility(element, active){
  element.setAttribute('role', 'button');
  element.setAttribute('aria-pressed', String(active));
  element.addEventListener('keydown', event => {
    if(event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    const parent = element.parentElement;
    const index = [...parent.children].indexOf(element);
    element.click();
    const replacement = parent.children[index];
    const sidebar = parent.closest('.sidebar');
    const closedDrawer = matchMedia(window.RGL_GALLERY_ENABLED && sidebar?.id === 'collection-sidebar' ? '(max-width:820px)' : '(max-width:1100px)').matches && sidebar && !sidebar.classList.contains('mobile-open');
    if(!closedDrawer && replacement?.getClientRects().length) replacement.focus({preventScroll:true});
  });
}

function buildFormatToggles(){
  const container = document.getElementById('format-toggles');
  container.innerHTML = "";
  const collectorChip = document.createElement('div');
  collectorChip.className = 'toggle-chip' + (state.collector ? ' active' : '');
  collectorChip.tabIndex = 0;
  setFilterAccessibility(collectorChip, state.collector);
  collectorChip.innerHTML = `<span class="toggle-chip-label">${FORMAT_ICON_STAR}<span>Collector</span></span>`;
  collectorChip.onclick = () => { state.collector = !state.collector; buildFormatToggles(); render(); };
  container.appendChild(collectorChip);
  const japaneseChip = document.createElement('div');
  japaneseChip.className = 'toggle-chip' + (state.japanese ? ' active' : '');
  japaneseChip.tabIndex = 0;
  setFilterAccessibility(japaneseChip, state.japanese);
  japaneseChip.innerHTML = '<span class="toggle-chip-label"><span class="japanese-flag" aria-hidden="true"></span><span>Japonais</span></span>';
  japaneseChip.onclick = () => { state.japanese = !state.japanese; buildFormatToggles(); render(); };
  container.appendChild(japaneseChip);
  document.getElementById('collector-filter-section').classList.toggle('hidden',!window.RGL_GALLERY_ENABLED && state.media === 'digital');
}

function buildStatusToggles(){
  const container = document.getElementById('status-toggles');
  container.innerHTML = "";
  STATUS_OPTIONS.forEach(s => {
    const chip = document.createElement('div');
    const isActive = state.status === s.key;
    chip.className = 'toggle-chip status-chip' + (isActive ? ' active' : '');
    chip.tabIndex = 0;
  setFilterAccessibility(chip, isActive);
    chip.innerHTML = `<span class="toggle-chip-label"><span class="status-chip-icon" style="color:${s.color}">${s.icon}</span><span>${s.label}</span></span>`;
    if(isActive){
      chip.style.borderColor = s.border;
      chip.style.background = s.bg;
    }
    chip.onclick = () => { state.status = (state.status === s.key ? null : s.key); buildStatusToggles(); render(); };
    container.appendChild(chip);
  });

  const noneChip = document.createElement('div');
  const noneActive = state.status === '__none__';
  noneChip.className = 'toggle-chip status-chip' + (noneActive ? ' active' : '');
  noneChip.tabIndex = 0;
  setFilterAccessibility(noneChip, noneActive);
  noneChip.innerHTML = `<span class="toggle-chip-label"><span class="status-chip-icon" style="color:var(--muted)">—</span><span>Sans statut</span></span>`;
  if(noneActive){
    noneChip.style.borderColor = 'var(--hairline)';
    noneChip.style.background = 'var(--surface-raised)';
  }
  noneChip.onclick = () => { state.status = (state.status === '__none__' ? null : '__none__'); buildStatusToggles(); render(); };
  container.appendChild(noneChip);
}

function getEffectiveStatus(g){
  if(window.getLinkedJournalCompletion?.(g.id)) return 'termine';
  return g.status === 'en_cours' ? 'a_jouer' : g.status;
}

function matchesCollectionVersion(game){
  if(!state.collector && !state.japanese) return true;
  const digital = JTDData.isDigital(game);
  if(digital && !window.RGL_GALLERY_ENABLED) return false;
  return (!state.collector || (!digital && game.collector)) && (!state.japanese || game.japanese);
}

function filteredGames(){
  const q = JTDData.searchKey(state.search.trim());
  return collectionCardsForFilters(q).filter(g => {
      if(state.platform && g.plateforme !== state.platform) return false;
      if(q && !JTDData.searchKey(g.nom).includes(q)) return false;
      if(state.status){
        if(state.status === '__none__'){
          if(getEffectiveStatus(g)) return false;
        } else if(getEffectiveStatus(g) !== state.status){
          return false;
        }
      }
      return true;
    });
}

function sortGames(games){
  const arr = [...games];
  switch(state.sort){
    case 'name-asc': arr.sort((a,b) => a.nom.localeCompare(b.nom)); break;
    case 'name-desc': arr.sort((a,b) => b.nom.localeCompare(a.nom)); break;
    case 'price-desc': arr.sort((a,b) => (JTDData.purchaseInfo(b).prix ?? -1) - (JTDData.purchaseInfo(a).prix ?? -1)); break;
    case 'price-asc': arr.sort((a,b) => (JTDData.purchaseInfo(a).prix ?? 999999) - (JTDData.purchaseInfo(b).prix ?? 999999)); break;
    case 'date-desc': arr.sort((a,b) => (JTDData.purchaseInfo(b).date || '').localeCompare(JTDData.purchaseInfo(a).date || '')); break;
    case 'date-asc': arr.sort((a,b) => (JTDData.purchaseInfo(a).date || '9999').localeCompare(JTDData.purchaseInfo(b).date || '9999')); break;
  }
  return arr;
}

function platformBandText(color){
  let hex=String(color).replace('#','');
  if(hex.length===3) hex=hex.split('').map(c=>c+c).join('');
  if(!/^[0-9a-f]{6}$/i.test(hex)) return 'var(--ui-text)';
  const channels=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const luminance=.2126*channels[0]+.7152*channels[1]+.0722*channels[2];
  return luminance>.179 ? '#111111' : '#ffffff';
}

// The compact context appears only once the full collection heading has left view.
let collectionContextFrame = null;
function requestCollectionContextUpdate(){
  if(collectionContextFrame !== null) return;
  collectionContextFrame = requestAnimationFrame(() => {
    collectionContextFrame = null;
    updateCollectionScrollContext();
  });
}
function updateCollectionScrollContext(){
  let context = document.getElementById('collection-scroll-context');
  if(!context){
    context = document.createElement('div');
    context.id = 'collection-scroll-context';
    context.className = 'collection-scroll-context hidden';
    context.setAttribute('role','region');
    context.setAttribute('aria-label','Collection filtrée');
    context.innerHTML = '<button type="button" class="collection-context-filters" aria-label="Ouvrir les filtres" aria-expanded="false" aria-controls="collection-sidebar"></button><span class="collection-context-icon" aria-hidden="true"></span><span class="collection-context-labels"><strong></strong><span class="collection-context-media"></span></span><span class="collection-context-count"></span>';
    context.querySelector('button').innerHTML = filterToggleIcon;
    context.querySelector('button').addEventListener('click', () => mobileFilterToggle.click());
    document.getElementById('page-collection').appendChild(context);
  }
  if(navigationPage !== 'collection'){
    context.classList.add('hidden');
    return;
  }
  const banner = document.getElementById('platform-banner');
  const nav = document.querySelector('.topnav').getBoundingClientRect();
  const heading = banner.getBoundingClientRect();
  const main = document.querySelector('#page-collection .main').getBoundingClientRect();
  const top = Math.max(0, nav.bottom, window.RGLGallery?.active && collectionDesktopPane.matches ? main.top : 0);
  const show = heading.bottom <= top;
  context.classList.toggle('hidden', !show);
  if(!show) return;
  context.style.top = top + 'px';
  context.style.left = main.left + 'px';
  context.style.width = main.width + 'px';
  context.style.setProperty('--platform-accent',state.platform ? getPlatformColor(state.platform) : 'var(--ui-accent)');
  context.style.setProperty('--platform-band-text',state.platform ? platformBandText(getPlatformColor(state.platform)) : 'var(--ui-text)');
  context.classList.toggle('platform-filtered',!!state.platform);
  const iconHtml=banner.querySelector('.platform-banner-logo,.platform-banner-fallback')?.outerHTML || '';
  const icon=context.querySelector('.collection-context-icon');
  if(icon.innerHTML!==iconHtml) icon.innerHTML=iconHtml;
  context.querySelector('strong').textContent = state.platform || 'Tous les jeux';
  context.querySelector('.collection-context-media').innerHTML = collectionFilterLabel();
  const count = Number(banner.dataset.resultCount || 0);
  context.querySelector('.collection-context-count').textContent = count + (state.media && state.media !== 'physical' ? ' élément'+(count > 1 ? 's' : '') : count > 1 ? ' jeux' : ' jeu');
}
// Capture document and nested scrolling, including other views and drawers.
document.addEventListener('scroll', requestCollectionContextUpdate, {passive:true, capture:true});
window.addEventListener('resize', requestCollectionContextUpdate);

let collectionStatsOpen=false;
const overviewStatsKey='regal:collection-stats-visible';
let overviewStatsVisible=false;
try { overviewStatsVisible=localStorage.getItem(overviewStatsKey)==='true'; } catch {}
function renderPlatformBanner(cards){
  const games = collectionPurchases(cards);
  const banner = document.getElementById('platform-banner');
  if(!banner) return;

  banner.dataset.resultCount = games.length;
  requestCollectionContextUpdate();
  const total = games.length;
  const playableGames = games.filter(isPlayablePurchase);
  const collectors = games.filter(g => g.collector).length;
  const platformsCount = new Set(games.map(g => g.plateforme)).size;
  const statIcons = {
    games:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/></svg>',
    abandonne:STATUS_OPTIONS.find(option=>option.key==='abandonne').icon,
    platforms:ICON_STATUS_PLAYING,
    spent:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M16 7.5a5 5 0 1 0 0 9M6 10h8M6 14h7"/></svg>',
    collectors:FORMAT_ICON_STAR,
    physical:MEDIA_ICONS.physical, digital:MEDIA_ICONS.digital, japanese:ICON_EDITION_REGION,
    a_jouer:ICON_STATUS_TODO,
    termine:ICON_STATUS_DONE,
    multi:ICON_STATUS_MULTI
  };
  const stat = (value, label, key) =>
    `<span class="library-stat" data-stat="${key}"><strong>${value}</strong><span class="library-stat-label"><span class="library-stat-icon" aria-hidden="true">${statIcons[key] || ''}</span>${key === 'platforms' ? `<span class="library-stat-label-wide">${escapeHTML(label)}</span><span class="library-stat-label-short">${platformsCount > 1 ? 'Supports' : 'Support'}</span>` : escapeHTML(label)}</span></span>`;
  const collectionStats = [
    stat(total, state.media && state.media !== 'physical' ? 'Éléments' : total > 1 ? 'Jeux' : 'Jeu', 'games'),
    ...(state.media !== 'physical' ? [
      stat(games.filter(g=>!JTDData.isAddon(g)).length,'Jeux','base-games'),
      stat(games.filter(JTDData.isDLC).length,'DLC','dlc'),
      stat(games.filter(g=>JTDData.isAddon(g) && g.contentType==='upgrade').length,'Mises à niveau','upgrades')
    ] : []),
    !state.platform ? stat(platformsCount, platformsCount > 1 ? 'Plateformes' : 'Plateforme', 'platforms') : '',
    stat(games.filter(g=>!JTDData.isDigital(g)).length,'Physique','physical'),
    stat(games.filter(g=>JTDData.isDigital(g)).length,'Numérique','digital'),
    collectors ? stat(collectors, collectors > 1 ? 'Collectors' : 'Collector', 'collectors') : '',
    games.some(g=>g.japanese) ? stat(games.filter(g=>g.japanese).length,'Éditions japonaises','japanese') : ''
  ].join('');
  const completionStats = [
    stat(playableGames.filter(g => !getEffectiveStatus(g) || getEffectiveStatus(g)==='a_jouer').length,'À faire','a_jouer'),
    stat(playableGames.filter(g => ['termine','termine_ailleurs'].includes(getEffectiveStatus(g))).length,'Terminés','termine'),
    stat(playableGames.filter(g => getEffectiveStatus(g)==='multi').length,'Multi','multi'),
    stat(playableGames.filter(g => getEffectiveStatus(g)==='abandonne').length,'Abandonnés','abandonne')
  ].join('');
  const statsHtml = `<section class="library-stat-group" aria-labelledby="collection-stats-title">
    <h3 id="collection-stats-title">Collection</h3><div class="library-stat-values library-collection-values">${collectionStats}</div>
    </section><section class="library-stat-group" aria-labelledby="completion-stats-title">
    <h3 id="completion-stats-title">${playableGames.some(JTDData.isDLC) ? 'Complétion des jeux et DLC' : 'Complétion'}</h3><div class="library-stat-values library-completion-values">${completionStats}</div></section><section class="library-stat-group library-value-group" aria-label="Valeur des achats">${stat(collectionValueLabel(games), 'Valeur', 'spent')}</section>`;

  const color = state.platform ? getPlatformColor(state.platform) : (window.RGL_GALLERY_ENABLED ? 'var(--muted)' : 'var(--teal)');
  const logo = state.platform ? (window.RGL_GALLERY_ENABLED ? getCollectionPlatformLogo(state.platform) : getPlatformLogo(state.platform)) : '';
  const redesigned = window.RGL_GALLERY_ENABLED;
  const title = state.platform || (redesigned ? 'Toutes les plateformes' : 'Tous les jeux');
  const logoHtml = state.platform
    ? (logo
      ? `<img class="platform-banner-logo" src="${escapeHTML(safeURL(logo, true))}" alt="">`
      : `<span class="platform-banner-fallback">${escapeHTML(state.platform.slice(0,2).toUpperCase())}</span>`)
    : '<span class="platform-banner-fallback"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12a4 4 0 0 1 3.7 5.5l-1.2 3a2 2 0 0 1-3.2.8L15 15H9l-2.3 2.3a2 2 0 0 1-3.2-.8l-1.2-3A4 4 0 0 1 6 8Z"></path><path d="M7 12h4M9 10v4"></path><circle cx="16.5" cy="11.5" r=".7" fill="currentColor" stroke="none"></circle><circle cx="18.5" cy="13.5" r=".7" fill="currentColor" stroke="none"></circle></svg></span>';
  banner.classList.remove('hidden');
  banner.classList.toggle('neutral',!state.platform);
  banner.style.background = '';
  banner.style.color = '';
  banner.style.setProperty('--platform-accent',color);
  banner.style.setProperty('--platform-band-text',platformBandText(color));
  const countUnit = total > 1 ? 'éléments' : 'élément';
  const statsToggle = `
      <button type="button" class="collection-stat-toggle" aria-label="${total} ${countUnit}, statistiques" aria-expanded="${collectionStatsOpen}" aria-controls="collection-stats">
        <span>${total}<span class="collection-stat-unit"> ${countUnit}</span></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>`;
  const statsPanel = `<div class="platform-banner-stats" id="collection-stats"${collectionStatsOpen ? '' : ' hidden'}>${statsHtml}</div>`;
  banner.innerHTML = `
    <div class="platform-banner-head">
      ${logoHtml}
      <div class="platform-banner-label">
        ${redesigned ? `<h2 class="platform-banner-title">${escapeHTML(title)}</h2><p>Collection de jeux</p>`
          : `<h1 class="platform-banner-title">${escapeHTML(title)}</h1>`}
      </div>
      ${redesigned ? `<button type="button" class="btn btn-ghost" id="collection-overview-toggle" aria-label="Statistiques" aria-controls="collection-overview-stats" aria-expanded="${overviewStatsVisible}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h16M8 16v-5m4 5V5m4 11V8"/></svg></button>` : statsToggle}
    </div>
    ${redesigned ? '' : statsPanel}
  `;
  if(redesigned){
    const overview = document.getElementById('collection-overview');
    overview.hidden = false;
    const statsRoot = document.getElementById('collection-overview-stats');
    statsRoot.hidden=!overviewStatsVisible;
    banner.querySelector('#collection-overview-toggle').onclick=event=>{
      overviewStatsVisible=!overviewStatsVisible;
      statsRoot.hidden=!overviewStatsVisible;
      event.currentTarget.setAttribute('aria-expanded',String(overviewStatsVisible));
      try { localStorage.setItem(overviewStatsKey,String(overviewStatsVisible)); } catch {}
      requestCollectionContextUpdate();
    };
    const baseGames = GAMES.filter(game => !JTDData.isAddon(game));
    const physical = baseGames.filter(game => !JTDData.isDigital(game));
    const entries = [
      [new Set(baseGames.map(game => JSON.stringify([game.plateforme,game.gameGroup || game.id]))).size,'Jeux',statIcons.games],
      [physical.length,'Physiques',statIcons.physical],
      [baseGames.length - physical.length,'Numériques',statIcons.digital],
      [physical.filter(game => game.collector).length,'Collectors',statIcons.collectors]
    ];
    statsRoot.innerHTML = `<div class="collection-overview-counts">${entries.map(([value,label,icon]) =>
      `<div class="collection-overview-count"><strong>${value}</strong><span>${label}</span><span class="collection-overview-icon" aria-hidden="true">${icon}</span></div>`).join('')}</div>`;
  } else {
    const stats = banner.querySelector('#collection-stats');
    const toggle = banner.querySelector('.collection-stat-toggle');
    toggle.addEventListener('click',()=>{
      collectionStatsOpen = !collectionStatsOpen;
      toggle.setAttribute('aria-expanded',String(collectionStatsOpen));
      stats.hidden = !collectionStatsOpen;
      requestCollectionContextUpdate();
    });
    renderCollectionFilterContext(banner);
  }
  if(navigationPage === 'collection'){
    if(window.RGL_GALLERY_ENABLED){
      const summary=document.querySelector('.collection-filter-summary');
      if(mobileFilterToggle.parentElement !== summary){
        document.querySelector('#page-collection .top-row').append(summary);
        summary.prepend(mobileFilterToggle);
      }
    } else banner.querySelector('.platform-banner-head').prepend(mobileFilterToggle);
  }
}

function renderCard(g, options = {}){
  const color = getPlatformColor(g.plateforme);
  const logo = getPlatformLogo(g.plateforme);

  const card = document.createElement('div');
  card.className = 'card' + (g.collector ? ' collector' : '');
  card.dataset.dialogTrigger = (options.readOnly ? 'sale:' : 'game:') + g.id;
  card.style.setProperty('--spine', color);

  const activeStatus = STATUS_OPTIONS.find(s => s.key === getEffectiveStatus(g));
  const journalStatus = !options.readOnly && window.getLinkedJournalCompletion?.(g.id);
  const journalIcon = journalStatus && document.querySelector('.nav-tab[data-page="journal"] svg');
  const statusIcon = journalIcon ? journalIcon.outerHTML : activeStatus ? activeStatus.icon : '<span class="card-status-empty-dot"></span>';
  const statusTitle = activeStatus ? activeStatus.label : 'Définir le statut';
  const statusColor = activeStatus ? activeStatus.color : 'var(--muted)';
  const statusFill = activeStatus ? activeStatus.fill : 'var(--muted)';
  const statusMenu = STATUS_OPTIONS.map(s => `
    <button type="button" class="card-status-option${g.status === s.key ? ' active' : ''}" data-status="${s.key}" aria-pressed="${getEffectiveStatus(g) === s.key}" style="--option-color:${s.color};" title="${s.label}" aria-label="${s.label}">
      ${s.icon}<span>${s.label}</span>
    </button>`).join('');

  const statusBadgeHtml = `<div class="card-status-control">
      <button type="button" class="card-status-badge" style="--status-color:${statusColor};--status-fill:${statusFill};" title="${statusTitle}${journalStatus ? ' · Journal' : ''}" aria-label="Statut : ${statusTitle}${journalStatus ? ' · Journal' : ''}" aria-expanded="false">
        <span class="card-status-face">${statusIcon}<span class="card-status-label">${activeStatus ? activeStatus.label : 'Statut'}</span></span>
      </button>
      <div class="card-status-menu hidden">${statusMenu}</div>
    </div>`;

  const editionMarks = options.readOnly ? physicalEditionMarks([g]) : '';
  const purchase = JTDData.purchaseInfo(g);

  const art = window.RGLGallery?.active ? collectionSquareArtwork(g) : purchaseArtwork(g,!options.readOnly && collectionView !== 'cards');
  const bannerInner = art.image
    ? gameImageHtml(art, g.nom, false, options.imageLoading || 'lazy')
    : '';

  const bannerHtml = `<div class="card-banner${gameImageClass(art)}${art.image ? '' : ' placeholder'}">
      ${bannerInner}
      <span class="card-fallback${art.image ? ' hidden' : ''}">${escapeHTML(g.plateforme.slice(0,2).toUpperCase())}</span>
    </div>`;

  const platformHtml = `${logo
    ? `<img class="mini-logo" src="${escapeHTML(safeURL(logo, true))}" alt="">`
    : `<span class="dot" style="--spine:${color}"></span>`}<span>${escapeHTML(g.plateforme)}</span>`;

  // Only expose the acquisition value that explains the collection's active sort.
  // Sale cards keep their own metadata and must not inherit collection sorting.
  let acquisitionHtml = '';
  if(options.readOnly){
    const bits = [];
    if(g.source) bits.push(`<span class="card-source" title="${escapeHTML(g.source)}">${escapeHTML(g.source)}</span>`);
    if(g.prix != null) bits.push(`<span class="card-price">${euros(g.prix)}</span>`);
    const dateHtml = g.date ? `<time class="card-purchase-date" datetime="${escapeHTML(g.date)}" title="Date d'achat">${escapeHTML(dateFR(g.date))}</time>` : '';
    if(dateHtml || bits.length) acquisitionHtml = `<div class="card-acquisition">${dateHtml}${bits.length ? `<div class="card-purchase">${bits.join('')}</div>` : ''}</div>`;
  } else if(state.sort.startsWith('price-')){
    acquisitionHtml = `<div class="card-acquisition"><span class="card-sort-label">Prix d'achat</span><span class="card-price">${purchase.prix != null ? purchaseMoney(g) : 'Non renseigné'}</span></div>`;
  } else if(state.sort.startsWith('date-')){
    const dateHtml = purchase.date
      ? `<time class="card-purchase-date" datetime="${escapeHTML(purchase.date)}">${escapeHTML(dateFR(purchase.date))}</time>`
      : '<span class="card-purchase-date">Non renseignée</span>';
    acquisitionHtml = `<div class="card-acquisition"><span class="card-sort-label">Date d'achat</span>${dateHtml}</div>`;
  }

  card.innerHTML = `
    ${bannerHtml}
    <div class="card-body">
      <button type="button" class="card-name card-open-control" aria-label="${options.onOpen ? 'Modifier la vente de ' : 'Ouvrir la fiche de '}${escapeHTML(g.nom)}" title="${escapeHTML(g.nom)}">${editionMarks}<span class="card-name-text">${escapeHTML(g.nom)}</span></button>
      <div class="card-summary card-identity">
        ${(options.readOnly || collectionView === 'list' || state.platform !== g.plateforme) ? `<span class="card-platform">${platformHtml}</span>` : ''}
        ${!options.readOnly && !window.RGLGallery?.active ? physicalEditionMarks([g]) : ''}${statusBadgeHtml}
      </div>
      ${acquisitionHtml}
    </div>
  `;

  if(options.readOnly){
    const control = card.querySelector('.card-status-control');
    if(activeStatus) control.innerHTML = '<span class="card-status-badge" style="--status-color:' + statusColor + ';--status-fill:' + statusFill + ';">' + statusIcon + '<span class="card-status-label">' + escapeHTML(activeStatus.label) + '</span></span>';
    else control.remove();
  } else {
  const badge = card.querySelector('.card-status-badge');
  const menu = card.querySelector('.card-status-menu');
  badge.addEventListener('click', (e) => {
    e.stopPropagation();
    if(journalStatus){openModal(g.id);return;}
    const willOpen = menu.classList.contains('hidden');
    closeCardStatusMenus();
    menu.classList.toggle('hidden', !willOpen);
    badge.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if(willOpen && e.detail===0) (menu.querySelector('[aria-pressed="true"]') || menu.querySelector('button'))?.focus();
  });
  menu.querySelectorAll('.card-status-option').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setStatus(g.id, btn.dataset.status);
    });
  });
  }
  if(!options.readOnly){
    const detail=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
    const digital=JTDData.isDigital(g);
    const details=document.createElement('dl');details.className='card-list-details';
    details.innerHTML=detail('Prix',purchase.prix != null ? escapeHTML(purchaseMoney(g)) : '—')+detail('Date d’achat',purchase.date ? escapeHTML(dateFR(purchase.date)) : '—')+(digital ? '' : detail('Enseigne',escapeHTML(g.source || '—')));
    card.querySelector('.card-body').appendChild(details);
  }
  decorateDigitalCard(card, g, options);
  if(!options.readOnly){
    const identity = card.querySelector('.card-identity');
    const gallery = collectionView === 'gallery' && !window.RGLGallery?.active;
    const metadata = document.createElement('div');
    metadata.className = 'card-state-row';
    const formatLine = document.createElement('div');
    formatLine.className = 'card-format-line';
    for(const selector of ['.card-platform','.card-media-mark']){
      const element = card.querySelector(selector);
      if(element) formatLine.appendChild(element);
    }
    if(formatLine.childNodes.length) metadata.appendChild(formatLine);
    for(const selector of ['.card-dlc-count','.card-status-control']){
      const element = card.querySelector(selector);
      if(element) metadata.appendChild(element);
    }
    identity.appendChild(metadata);
    if(gallery){
      const banner = card.querySelector('.card-banner');
      const control = card.querySelector('.card-open-control');
      control.querySelector('.card-name-text').remove();
      const editions = [...control.children];
      if(editions.length){
        const marks = document.createElement('span');
        marks.className = 'gallery-editions';
        marks.append(...editions);
        banner.appendChild(marks);
      }
      banner.appendChild(control);
    }
  }
  const onOpen = options.onOpen || (() => openCollectionCard(g.id));
  card.addEventListener('click', onOpen);
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', g.nom);
  return card;
}

function renderResultsBar(){
  const bar = document.getElementById('results-bar');
  if(!bar) return;

  const filters = [];
  if(window.RGL_GALLERY_ENABLED && state.media && state.media !== 'all') filters.push(['media',state.media === 'digital' ? 'Numérique' : 'Physique']);
  if(state.platform) filters.push(['platform',state.platform]);
  for(const type of selectedContentTypes()) filters.push(['contentType',contentFilterLabel([type]),type]);
  for(const type of selectedCollectionKinds()) filters.push(['nature',COLLECTION_CARD_KINDS[type],type]);
  for(const [key,label] of Object.entries(COLLECTION_POSSESSION_FILTERS)) if(state[key]) filters.push([key,label]);
  if(state.collector) filters.push(['collector','Collector']);
  if(state.japanese) filters.push(['japanese','Japonais']);
  if(state.status){
    const status = STATUS_OPTIONS.find(option => option.key === state.status);
    filters.push(['status',state.status === '__none__' ? 'Sans statut' : (status?.label || state.status)]);
  }
  if(state.search.trim()) filters.push(['search',`« ${state.search.trim()} »`]);

  let html = '';
  if(filters.length){
    const chips = filters.map(([key,label,type]) => `
      <button type="button" class="results-filter" data-filter="${key}"${type ? ` data-filter-value="${type}"` : ''}
        title="Retirer ${escapeHTML(label)}" aria-label="Retirer ${escapeHTML(label)}">
        ${key === 'japanese' ? '<span class="japanese-flag" aria-hidden="true"></span>' : ''}
        ${key === 'collector' ? FORMAT_ICON_STAR : ''}
        <span class="results-filter-label">${escapeHTML(label)}</span><span class="results-filter-cross" aria-hidden="true">×</span>
      </button>`).join('');
    html += `<span class="results-filters">${chips}<button type="button" class="results-reset-btn" id="results-reset-btn">Réinitialiser</button></span>`;
  }
  bar.innerHTML = html;
}

document.getElementById('results-bar').addEventListener('click',event=>{
  if(event.target.closest('#results-reset-btn')){
    document.getElementById('reset-btn').click();
    return;
  }
  const chip = event.target.closest('.results-filter');
  if(!chip) return;
  const bar = event.currentTarget;
  const index = [...bar.querySelectorAll('.results-filter')].indexOf(chip);
  const key = chip.dataset.filter;
  const search = document.getElementById('search-input');
  if(key === 'contentType'){
    state.contentType = selectedContentTypes().filter(type => type !== chip.dataset.filterValue).join(',') || null;
  } else if(key === 'nature'){
    state.nature = selectedCollectionKinds().filter(type => type !== chip.dataset.filterValue).join(',') || null;
  } else if(key === 'search'){
    state.search = search.value = '';
  } else if(key === 'media'){
    state.media = 'all';
  } else {
    state[key] = typeof state[key] === 'boolean' ? false : null;
  }
  buildPlatformList({keepSelection:true});
  buildFormatToggles();
  buildStatusToggles();
  render();
  const remaining = bar.querySelectorAll('.results-filter');
  (remaining[Math.min(index,remaining.length-1)] || search).focus({preventScroll:true});
});

let collectionView = 'cards';
try { const saved=localStorage.getItem('regal:collection-view');if(['cards','gallery','list'].includes(saved)) collectionView=saved; } catch(error) {}
document.getElementById('collection-view-switch').addEventListener('click',event=>{
  const button=event.target.closest('[data-view]');if(!button)return;
  collectionView=button.dataset.view;
  try { localStorage.setItem('regal:collection-view',collectionView); } catch(error) {}
  render();
});
function syncCollectionView(){
  document.querySelectorAll('#collection-view-switch [data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===collectionView)));
}

function render(){
  syncCollectionView();
  renderMediaControls();
  // Keep sidebar counts in sync with every render path (filters, search and status edits).
  buildPlatformList({keepSelection:true});
  persistNavigation();
  const games = sortGames(filteredGames());
  renderPlatformBanner(games);
  renderResultsBar();

  const grid = document.getElementById('grid');
  grid.innerHTML = "";
  grid.dataset.view = collectionView;

  renderHomeStats();
  if(games.length === 0){
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.style.gridColumn = '1 / -1';
    empty.innerHTML = GAMES.length === 0
      ? '<div class="big">Ta collection est vide</div>Ajoute ton premier jeu avec « Ajouter un jeu ».'
      : `<div class="big">Aucun jeu ne correspond</div>Essaie d'élargir tes filtres ou ta recherche.`;
    grid.appendChild(empty);
    return;
  }

  if(window.RGLGallery?.render(grid,games)) return;
  games.forEach((g,index) => grid.appendChild(renderCard(g,{imageLoading:navigationPage === 'collection' && index < 12 ? 'eager' : 'lazy'})));
}

/* ---------- Modal ajout / édition ---------- */

function allPlatformNames(){
  const names = new Set([...GAMES,...ARRIVALS,...WISHLIST,...CEMETERY].map(g => g.plateforme));
  Object.keys(platformMeta).forEach(p => names.add(p));
  return [...names].sort();
}

/* ---------- Combo avec icône (plateforme) ---------- */
/* Le <select> natif reste la source de vérité (valeur, focus clavier, formulaire) ;
   on l'habille visuellement d'un déclencheur + liste custom pour pouvoir y afficher
   des logos de plateforme, ce qu'un <select> natif
   ne permet pas. */

const iconSelectRegistry = {};

function getPlatformOptionIconHtml(name){
  const color = getPlatformColor(name);
  const logo = getPlatformLogo(name);
  return logo
    ? `<img class="icon-select-icon" src="${escapeHTML(safeURL(logo, true))}" alt="">`
    : `<span class="icon-select-dot" style="background:${color}"></span>`;
}

function japaneseEditionMark(item){
  return !JTDData.isDigital(item) && item?.japanese
    ? '<span class="japanese-edition-mark japanese-flag" role="img" title="Édition japonaise" aria-label="Édition japonaise"></span>' : '';
}
function physicalEditionMarks(copies){
  const physical = copies.filter(copy=>!JTDData.isDigital(copy));
  const japanese = physical.find(copy=>copy.japanese);
  const collector = physical.some(copy=>copy.collector)
    ? '<span class="card-title-collector" role="img" title="Édition collector" aria-label="Édition collector">'+FORMAT_ICON_STAR+'</span>' : '';
  return japaneseEditionMark(japanese)+collector;
}

const ICON_EDITION_REGION = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z"/></svg>`;
const FORMAT_ICON_STAR = `<svg class="format-icon star-icon icon-select-icon-svg" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" title="Collector"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;

function iconSelectify(selectId, getIcon, signal){
  iconSelectRegistry[selectId] = { getIcon };
  const select = document.getElementById(selectId);
  if(!select || select.dataset.iconified){
    rebuildIconSelectList(selectId);
    syncIconSelectTrigger(selectId);
    return;
  }
  select.dataset.iconified = '1';

  const wrap = document.createElement('div');
  wrap.className = 'icon-select-wrap';
  select.parentNode.insertBefore(wrap, select);
  wrap.appendChild(select);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'icon-select-trigger';
  wrap.appendChild(trigger);

  const list = document.createElement('div');
  list.className = 'icon-select-list hidden';
  wrap.appendChild(list);

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = list.classList.contains('hidden');
    document.querySelectorAll('.icon-select-list').forEach(l => l.classList.add('hidden'));
    if(willOpen) list.classList.remove('hidden');
  });
  document.addEventListener('click', (e) => {
    if(!wrap.contains(e.target)) list.classList.add('hidden');
  },{signal});

  select.addEventListener('change', () => syncIconSelectTrigger(selectId));

  rebuildIconSelectList(selectId);
  syncIconSelectTrigger(selectId);
}

function rebuildIconSelectList(selectId){
  const cfg = iconSelectRegistry[selectId];
  const select = document.getElementById(selectId);
  if(!cfg || !select) return;
  const wrap = select.closest('.icon-select-wrap');
  if(!wrap) return;
  const list = wrap.querySelector('.icon-select-list');
  list.innerHTML = '';
  Array.from(select.options).forEach(opt => {
    const row = document.createElement('div');
    row.className = 'icon-select-option';
    row.innerHTML = `${cfg.getIcon(opt.value)}<span>${escapeHTML(opt.textContent)}</span>`;
    row.onclick = () => {
      select.value = opt.value;
      select.dispatchEvent(new Event('change'));
      list.classList.add('hidden');
    };
    list.appendChild(row);
  });
}

function syncIconSelectTrigger(selectId){
  const cfg = iconSelectRegistry[selectId];
  const select = document.getElementById(selectId);
  if(!cfg || !select) return;
  const wrap = select.closest('.icon-select-wrap');
  if(!wrap) return;
  const trigger = wrap.querySelector('.icon-select-trigger');
  const val = select.value;
  const opt = select.options[select.selectedIndex];
  const label = opt ? opt.textContent : 'Choisir...';
  trigger.innerHTML = `${cfg.getIcon(val)}<span class="icon-select-trigger-label">${escapeHTML(label)}</span><svg class="icon-select-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
}

function populatePlatformSelect(selectId, initial, extra=[]){
  const select = document.getElementById(selectId);
  if(!select) return;
  const current = initial || select.value;
  const platforms = [...new Set([...allPlatformNames(),...extra,current].filter(Boolean))].sort();
  select.innerHTML = platforms.map(p => `<option value="${escapeHTML(p)}">${escapeHTML(p)}</option>`).join('');
  if(current && platforms.includes(current)) select.value = current;
  else if(platforms.length) select.value = platforms[0];
  rebuildIconSelectList(selectId);
  syncIconSelectTrigger(selectId);
}

function setSelectValueAndSync(selectId, value){
  const select = document.getElementById(selectId);
  if(!select) return;
  select.value = value;
  syncIconSelectTrigger(selectId);
}

function getLastUsed(key, fallback){
  try {
    const v = accountStorage.getItem('jtd-last-'+key);
    return (v !== null && v !== '') ? v : fallback;
  } catch(e){ return fallback; }
}
function setLastUsed(key, value){
  try { accountStorage.setItem('jtd-last-'+key, value); } catch(e){}
}

function collectionSquareArtwork(item){
  if(JTDData.isAddon(item)){
    const art=purchaseArtwork(item);
    return {...art,imageFit:'contain',formatFallback:!!art.image};
  }
  return purchaseArtwork(item,true);
}

function purchaseArtwork(item, preferSquare = false){
  const banner = safeURL(item?.image,true), square = safeURL(item?.squareImage,true);
  const useSquare = square && (preferSquare || !banner);
  const formatFallback = preferSquare ? !square && !!banner : !banner && !!square;
  return {...item,image:useSquare ? square : banner, formatFallback,
    imageFit:formatFallback ? 'contain' : useSquare ? item?.squareImageFit : item?.imageFit,
    alternateImage:useSquare ? banner : square};
}

/* One image treatment for cards, board thumbnails and editing previews. */
function gameImageHtml(item, alt = '', board = false, loading = 'eager'){
  const url = safeURL(item?.image, true);
  if(!url) return '';
  const src = escapeHTML(url);
  // Defer both layers: an eager decorative backdrop would fetch the same art early.
  const load = loading === 'lazy' ? 'lazy' : 'eager';
  return `<img class="game-art-backdrop" loading="${load}" src="${src}" alt="" aria-hidden="true" decoding="async"><img class="game-art-image" loading="${load}" ${board ? 'data-board-art' : ''} src="${src}" alt="${escapeHTML(alt)}"${item.alternateImage && item.alternateImage !== url ? ` data-art-fallback="${escapeHTML(item.alternateImage)}"` : ''} decoding="async">`;
}
function gameImageClass(item){
  return ' game-art-frame image-fit-' + (item?.imageFit === 'cover' ? 'cover' : 'contain') + (item?.formatFallback ? ' artwork-format-fallback' : '');
}

function sheetArtworkHtml(item, square, className){
  const art = purchaseArtwork(item,square);
  return art.image ? '<div class="'+className+gameImageClass(art)+'">'+gameImageHtml(art)+'</div>' : '';
}

function identitySummaryHtml(item, detail = '', preferSquare = false){
  if(item) item = purchaseArtwork(item,preferSquare);
  const name = item && item.nom ? item.nom : 'Jeu';
  const platform = item && item.plateforme ? item.plateforme : 'Plateforme';
  const image = item && item.image ? item.image : null;
  const color = getPlatformColor(platform);
  const logo = getPlatformLogo(platform);
  const thumb = image
    ? gameImageHtml(item)
    : escapeHTML(platform.slice(0,2).toUpperCase());
  const platformIcon = logo
    ? `<img src="${escapeHTML(safeURL(logo, true))}" alt="">`
    : `<span class="identity-platform-dot" style="background:${color}"></span>`;
  const collectorMark = item && item.collector
    ? `<span class="identity-collector" title="Édition collector" aria-label="Édition collector">${FORMAT_ICON_STAR}</span>`
    : '';
  return `
    <div class="identity-thumb${gameImageClass(item)}" style="${image ? '' : `background:${color}`}">${thumb}</div>
    <div class="identity-copy">
      <strong>${collectorMark}${japaneseEditionMark(item)}<span>${escapeHTML(name)}</span></strong>
      <span>${platformIcon}${escapeHTML(platform)}</span>
      ${detail ? `<small class="identity-detail">${escapeHTML(detail)}</small>` : ''}
    </div>
    <button type="button" class="identity-edit-btn" title="Modifier les infos du jeu" aria-label="Modifier les infos du jeu">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"></path></svg>
    </button>
  `;
}

function setIdentityEditor(prefix, item, compact){
  const summary = document.getElementById(prefix+'-identity-summary');
  const editor = document.getElementById(prefix+'-identity-editor');
  if(!summary || !editor) return;

  const showSummary = !!compact;
  summary.classList.toggle('hidden', !showSummary);
  editor.classList.toggle('hidden', showSummary);
  if(item) summary.innerHTML = identitySummaryHtml(item,'',prefix==='a' || prefix==='w');
  if(prefix === 'f'){
    const game = editingCollection === 'games' && editingId && !convertingArrivalId ? item : null;
    const hero = document.getElementById('f-edit-hero');
    if(item || !editingId){
      hero.innerHTML = game ? sheetArtworkHtml(game,false,'identity-thumb') : '';
    }
  }

  const editBtn = summary.querySelector('.identity-edit-btn');
  if(editBtn && prefix === 'f' && editingCollection === 'games' && !convertingArrivalId && item){
    const game = GAMES.find(game => game.id === editingId);
    const gallery = window.RGLGallery;
    const addon = JTDData.isAddon(game);
    const editLabel = gallery && addon ? gallery.addonEditLabel(game) : 'Modifier la fiche';
    const actions = [[editLabel, () => gallery ? gallery.edit(addon ? 'addon' : 'identity',game) : editCollectionSheet('f-nom'), 'f-edit-game', 'edit']];
    if(addon){
      actions.push(['Modifier le rattachement', () => gallery ? gallery.edit('link',game) : editCollectionSheet('f-parent-enabled'), null, 'link']);
    }else{
      if(gallery) actions.push(['Ajouter un exemplaire', () => gallery.addEdition(game), null, 'transfer']);
      actions.push(['Ajouter ou rattacher un DLC', () => openCollectionContent(game, 'dlc'), null, 'dlc']);
      if(isSwitchUpgradeParent(game)){
        actions.push(['Ajouter ou rattacher une mise à niveau', () => openCollectionContent(game, 'upgrade'), null, 'upgrade']);
      }
      if(!gallery && !JTDData.isDigital(game)) actions.push(['Mettre en vente', () => openSaleModal(game.id, 'new'), 'f-sell-btn', 'sale']);
    }
    if(window.RGLGallery?.active && !JTDData.isAddon(game)) actions.push(['Associer un exemplaire', () => window.RGLGallery.openGrouping(), null, 'link']);
    if(!gallery) actions.push(['Supprimer', () => document.getElementById('delete-btn').click(), null, 'delete']);
    editBtn.replaceWith(sheetActions(actions, 'f-game-actions'));
  }else if(editBtn){
    editBtn.addEventListener('click', () => {
      if(prefix === 'f') setGameSheetViewing(false);
      summary.classList.add('hidden');
      editor.classList.remove('hidden');
      const nameInput = editor.querySelector('input[type="text"]');
      if(nameInput) nameInput.focus();
    }, {once:true});
  }
}

function sheetActions(actions, id){
  const menu = document.createElement('details');
  menu.className = 'sheet-actions-menu';
  if(id) menu.id = id;
  const toggle = document.createElement('summary');
  toggle.className = 'identity-edit-btn';
  toggle.setAttribute('aria-label','Actions de la fiche');
  toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  const list = document.createElement('div');
  list.className = 'sheet-actions-list';
  for(const [label, action, buttonId, kind] of actions){
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = sheetActionIcon(kind) + '<span>'+escapeHTML(label)+'</span>';
    if(kind === 'delete') button.classList.add('sheet-action-danger');
    if(id==='f-game-actions' && ['transfer','dlc','upgrade'].includes(kind)) button.classList.add('sheet-context-add');
    if(buttonId) button.id = buttonId;
    button.onclick = () => {
      menu.open = false;
      toggle.focus({preventScroll:true});
      action();
    };
    list.appendChild(button);
  }
  menu.append(toggle,list);
  return menu;
}

function sheetActionIcon(kind){
  if(kind === 'edit') return contextEditIcon();
  if(kind === 'dlc' || kind === 'upgrade') return MEDIA_ICONS[kind];
  const paths = {
    link:'<path d="m10 13 4-4m-6 6-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m2 3a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1"/>',
    sale:'<path d="M20 13 12 21l-9-9V3h9l8 8a1.4 1.4 0 0 1 0 2Z"/><circle cx="7.5" cy="7.5" r="1"/>',
    delete:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
    transfer:'<path d="M4 12h16m-6-6 6 6-6 6"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[kind] || '')+'</svg>';
}

function editCollectionSheet(field){
  setGameSheetViewing(false);
  const overlay = document.getElementById('modal-overlay');
  if(overlay.dataset.galleryEditor && matchMedia('(max-width:820px)').matches){
    overlay.querySelector('.collection-sheet-body').scrollTop = 0;
    document.getElementById('modal-title').focus({preventScroll:true});
  }else document.getElementById(field).focus();
}

function contextEditIcon(){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"></path></svg>`;
}

function contextSummaryHtml(item, type){
  if(type === 'purchase'){
    const {prix,date} = JTDData.purchaseInfo(item);
    const bits = [
      `<span><small>Prix payé</small><strong>${prix != null ? purchaseMoney(item) : '—'}</strong></span>`,
      `<span><small>Date d'achat</small><strong>${escapeHTML(date ? dateFR(date) : '—')}</strong></span>`,
      JTDData.isDigital(item) ? '' : `<span><small>Source</small><strong>${escapeHTML(item.source || '—')}</strong></span>`
    ].join('');
    return `${bundleNameHtml(item)}<div class="context-summary-values">${bits}</div><button type="button" class="context-edit-btn" title="Modifier l'achat" aria-label="Modifier l'achat">${contextEditIcon()}</button>`;
  }
  if(type === 'arrival'){
    if(window.RGL_GALLERY_ENABLED){
      const field = (label,value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
      const section = (title,body) => `<section class="arrival-read-section"><h3>${title}</h3><dl class="arrival-read-card">${body}</dl></section>`;
      return section('Livraison',field('Statut','En attente')+field('Date prévue',escapeHTML(arrivalDateLabel(item.date))))+
        section('Édition',field('Support',MEDIA_ICONS.physical+' Physique')+
          (item.collector||item.japanese ? field('Particularités',escapeHTML(arrivalEditionLabels(item).slice(1).join(' · '))) : ''))+
        section('Achat',field('Prix payé',item.prix!=null?euros(item.prix):'—')+field('Source',escapeHTML(item.source||'—')));
    }
    const bits = [
      `<span><small>Livraison prévue</small><strong>${escapeHTML(item.date ? dateFR(item.date) : '—')}</strong></span>`,
      `<span><small>Prix payé</small><strong>${item.prix != null ? euros(item.prix) : '—'}</strong></span>`,
      `<span><small>Source</small><strong>${escapeHTML(item.source || '—')}</strong></span>`
    ].join('');
    return `<div class="context-summary-values">${bits}</div><button type="button" class="context-edit-btn" title="Modifier l'arrivage" aria-label="Modifier l'arrivage">${contextEditIcon()}</button>`;
  }
  const parsed = parseWishlistDate(item.date);
  const dateLabel = parsed && parsed.label ? parsed.label : '—';
  const linkLabel = item.lien ? 'Lien renseigné' : 'Aucun lien';
  return `<div class="context-summary-values">
    <span><small>Date de sortie</small><strong>${escapeHTML(dateLabel)}</strong></span>
    <span><small>Lien</small><strong>${linkLabel}</strong></span>
    <span><small>Suivi</small><strong>${JTDData.wishlistTags(item).map(tag=>WISHLIST_TAG_LABELS[tag]).join(' · ')}</strong></span>
  </div><button type="button" class="context-edit-btn" title="Modifier la wishlist" aria-label="Modifier la wishlist">${contextEditIcon()}</button>`;
}

function setContextEditor(prefix, item, type, compact){
  const summary = document.getElementById(prefix+'-context-summary');
  const editor = document.getElementById(prefix+'-context-editor');
  if(prefix==='f' && (item || !editingId)){
    document.getElementById('f-edit-purchase-art').innerHTML = item && editingId && editingCollection==='games' && !convertingArrivalId
      ? sheetArtworkHtml(item,true,'purchase-square') : '';
  }
  if(!summary || !editor) return;
  const showSummary = !!compact;
  summary.classList.toggle('hidden', !showSummary);
  editor.classList.toggle('hidden', showSummary);
  if(item) summary.innerHTML = contextSummaryHtml(item, type);
  if(prefix==='f' && editingCollection==='games' && !convertingArrivalId){
    summary.querySelector('.context-edit-btn')?.remove();
    if(item){
      const format = JTDData.isDigital(item) ? 'digital' : 'physical';
      const label = JTDData.isAddon(item) ? contentKind(item) : format === 'digital' ? 'Numérique' : 'Physique';
      summary.insertAdjacentHTML('afterbegin',sheetArtworkHtml(item,true,'purchase-square')+'<div id="f-format-title">'+MEDIA_ICONS[format]+escapeHTML([label,...editionLabels(item)].join(' · '))+'</div>');
    }
  }
  const btn = summary.querySelector('.context-edit-btn');
  if(btn){
    btn.addEventListener('click', () => {
      if(prefix === 'f') setGameSheetViewing(false);
      summary.classList.add('hidden');
      editor.classList.remove('hidden');
      const first = editor.querySelector('input,select,button');
      if(first) first.focus();
    }, {once:true});
  }
}

function fillIdentityFields(prefix, item = {}){
  fillArtworkFields(prefix,item);
  populatePlatformSelect(prefix+'-plateforme',item.plateforme);
  document.getElementById(prefix+'-nom').value = item.nom || '';
  setSelectValueAndSync(prefix+'-plateforme', item.plateforme || '');
  document.getElementById(prefix+'-collector').checked = !!item.collector;
  document.getElementById(prefix+'-japanese').checked = !!item.japanese;
  document.getElementById(prefix+'-image').value = item.image || '';
  document.getElementById(prefix+'-image-fit').value = item.imageFit === 'cover' ? 'cover' : 'contain';
  updateImagePreviewFor(prefix+'-image', prefix === 'f' ? 'image-preview' : prefix+'-image-preview');
}
function readIdentityFields(prefix){
  return {
    nom:document.getElementById(prefix+'-nom').value.trim(),
    plateforme:document.getElementById(prefix+'-plateforme').value.trim(),
    collector:document.getElementById(prefix+'-collector').checked,
    japanese:document.getElementById(prefix+'-japanese').checked,
    image:safeURL(document.getElementById(prefix+'-image').value.trim(), true) || null,
    ...readArtworkFields(prefix),
    imageFit:document.getElementById(prefix+'-image-fit').value === 'cover' ? 'cover' : 'contain'
  };
}
function commitBoardTransfer(from, to, id, draft){
  if(to === 'cemetery' && JTDData.isDigital(draft)){ showToast('Seuls les jeux physiques peuvent être mis en vente.'); return null; }
  const lists = {games:GAMES, arrivals:ARRIVALS, wishlist:WISHLIST, cemetery:CEMETERY};
  const keys = {games:STORAGE_KEY, arrivals:ARRIVALS_KEY, wishlist:WISHLIST_KEY, cemetery:CEMETERY_KEY};
  try {
    const order=from==='wishlist' && to==='arrivals' && orderRelease;
    const original=order?order.item:lists[from].find(item=>item.id===id);
    const keepPlay=window.RGL_GALLERY_ENABLED && from==='wishlist' && to==='arrivals' && wishlistIntentions(original).includes('play');
    const linked=from==='arrivals' && to==='wishlist' && lists.wishlist.find(item=>item.id===original?.originWishlistId);
    const moved = JTDData.transferItem(lists[from], lists[to], id, draft);
    if(keepPlay){
      moved.source=lists.wishlist.map(item=>item.id===id?{...original,wishlistTags:['play']}:item);
      moved.target[moved.target.length-1]={...draft,id:crypto.randomUUID(),originWishlistId:id,wishlistTags:['collection']};
    }else if(linked){
      moved.target=lists.wishlist.map(item=>item===linked?{...linked,...draft,id:linked.id}:item);
    }
    lists[from] = moved.source; lists[to] = moved.target;
    const journal = from === 'games' ? JTDData.detachJournalPurchases(LEGACY_JOURNAL,lists.games,GAMES)
      : order ? window.releaseTransferJournal(original,order.version) : LEGACY_JOURNAL;
    if(order) JTDData.assertCloudSize({...buildBackupPayload().data,...lists,journal,shareToken:SHARE_TOKEN,updatedAt:Date.now()});
    if(IS_PREVIEW_MODE) savePreviewData({...lists,journal});
    else accountStorage.atomicWrite([
      [keys[from], JSON.stringify(moved.source)], [keys[to], JSON.stringify(moved.target)],
      ...(journal === LEGACY_JOURNAL ? [] : [[LEGACY_JOURNAL_KEY, JSON.stringify(journal)]])
    ]);
    GAMES = lists.games; ARRIVALS = lists.arrivals; WISHLIST = lists.wishlist; CEMETERY = lists.cemetery;
    LEGACY_JOURNAL = journal;
    if(window.JTDDataChanged) window.JTDDataChanged();
    return moved.target.at(-1);
  } catch(error) {
    console.error('Transfert impossible', error);
    showToast('Transfert impossible. Tes listes sont conservées ; réessaie après avoir téléchargé une sauvegarde.');
    return null;
  }
}
function setGameSheetViewing(viewing){
  if(!viewing){
    const menu = document.getElementById('f-game-actions');
    if(menu) menu.open = false;
    setContextEditor('f',null,'purchase',false);
    if(editingCollection==='games' && editingId && !convertingArrivalId){
      setIdentityEditor('f',null,false);
      document.getElementById('f-image-options').open = !window.RGL_GALLERY_ENABLED;
    }
  }
  document.getElementById('modal-overlay').classList.toggle('game-sheet-viewing', viewing);
  if(!viewing) window.RGLGallery?.clearSheet();
  document.getElementById('cancel-btn').textContent = viewing ? 'Fermer' : 'Annuler';
}

const boardEditorSnapshots = new Map();

function boardEditorSnapshot(id, prefix){
  const fields = document.getElementById(id).querySelectorAll(
    'input[id^="' + prefix + '-"], select[id^="' + prefix + '-"]'
  );
  const values = [...fields]
    .filter(field => !['f-parent-search', 'w-release-search', 'w-date', 'w-year'].includes(field.id))
    .map(field => field.type === 'checkbox' ? field.checked : field.value);
  if(prefix === 'w') values.push(getFlexibleDate('w'));
  return JSON.stringify(values);
}

function withBoardEditorChanges(id, prefix, action, transfer = false){
  if(boardEditorSnapshots.get(id) === boardEditorSnapshot(id, prefix)){
    action();
    return;
  }
  confirmAction(
    transfer
      ? 'Les champs communs seront repris. Le transfert sera enregistré à la validation du formulaire suivant.'
      : 'Les modifications de ce formulaire seront perdues.',
    action,
    transfer
      ? {title:'Continuer avec la saisie en cours ?', confirmLabel:'Continuer'}
      : {title:'Abandonner la saisie ?', confirmLabel:'Abandonner'}
  );
}

const collectionDesktopPane=matchMedia('(min-width:1280px)');
function syncCollectionDetailLayout(eligible){
  const overlay=document.getElementById('modal-overlay');
  const pane=document.getElementById('collection-detail-pane');
  const docked=eligible && collectionDesktopPane.matches && window.RGLGallery?.active && navigationPage==='collection';
  const wasDocked=overlay.classList.contains('collection-detail-docked');
  if(wasDocked!==!!docked){
    const wasOpen=!overlay.classList.contains('hidden');
    if(wasOpen && !wasDocked) window.JTDDialogs.close('modal-overlay');
    if(docked) pane.append(overlay);
    else document.getElementById('collection-detail-home').after(overlay);
    overlay.classList.toggle('collection-detail-docked',!!docked);
    overlay.setAttribute('role',docked?'region':'dialog');
    if(docked) overlay.removeAttribute('aria-modal');
    else overlay.setAttribute('aria-modal','true');
    pane.hidden=!docked;
    if(wasOpen){
      if(docked) overlay.classList.remove('hidden');
      else window.JTDDialogs.open('modal-overlay',{onDismiss:()=>withBoardEditorChanges('modal-overlay','f',dismissCollectionEditor)});
    }
    requestCollectionContextUpdate();
  }
  return !!docked;
}
collectionDesktopPane.addEventListener('change',()=>{
  const overlay=document.getElementById('modal-overlay');
  if(!overlay.classList.contains('hidden')) syncCollectionDetailLayout(editingCollection==='games' && !!(editingId || window.RGLGallery?.editingEdition?.()));
});
function openCollectionCard(id){
  const overlay=document.getElementById('modal-overlay');
  const open=()=>{
    window.RGLGallery?.resetSheetNavigation();
    openModal(id);
  };
  if(overlay.classList.contains('collection-detail-docked') && !overlay.classList.contains('game-sheet-viewing')){
    withBoardEditorChanges('modal-overlay','f',open);
  }else open();
}
function openBoardEditor(id, prefix, close){
  if(window.RGL_GALLERY_ENABLED && (prefix==='a'||prefix==='w')) EssentielBoards.board(id,prefix);
  boardEditorSnapshots.set(id, boardEditorSnapshot(id, prefix));
  if(id==='modal-overlay' && document.getElementById(id).classList.contains('collection-detail-docked')){
    const overlay=document.getElementById(id);
    overlay.classList.remove('hidden');
    overlay.querySelector('#modal-title').focus({preventScroll:true});
  }else window.JTDDialogs.open(id, {onDismiss:() => withBoardEditorChanges(id, prefix, close)});
  if(prefix === 'f') document.querySelector('#modal-overlay .collection-sheet-body').scrollTop = 0;
}

function setPurchaseDate(date = ''){
  const input = document.getElementById('f-date');
  const partial = document.getElementById('f-partial-date');
  const note = document.getElementById('f-partial-date-note');
  input.value = date || '';
  partial.value = !input.value && /^\d{4}(?:-\d{2})?$/.test(date) ? date : '';
  note.querySelector('span').textContent = 'Date conservée : ' + dateFR(partial.value);
  note.classList.toggle('hidden', !partial.value);
}

function openModal(id, collection = 'games', content = null){
  window.RGLGallery?.resetEditor();
  editingCollection = collection === 'cemetery' ? 'cemetery' : 'games';
  const items = editingCollection === 'cemetery' ? CEMETERY : GAMES;
  editingId = id || null;
  if(editingId && !items.some(game => game.id === editingId)) return;
  convertingArrivalId = null; // ouverture normale (pas une bascule depuis les arrivages)
  const keepDock=content?.editionOf && document.getElementById('modal-overlay').classList.contains('collection-detail-docked');
  syncCollectionDetailLayout(editingCollection==='games' && !!(editingId || keepDock));

  const title = document.getElementById('modal-title');
  const deleteBtn = document.getElementById('delete-btn');

  if(editingId){
    const g = items.find(x => x.id === editingId);
    title.textContent = editingCollection === 'cemetery' ? 'Modifier les infos du jeu' : 'Fiche du jeu';
    deleteBtn.classList.toggle('hidden', editingCollection === 'cemetery');
    document.getElementById('f-quick-hide-fields').classList.remove('hidden');
    document.getElementById('f-nom').value = g.nom || '';
    populatePlatformSelect('f-plateforme');
    setSelectValueAndSync('f-plateforme', g.plateforme);
    document.getElementById('f-collector').checked = !!g.collector;
  document.getElementById('f-japanese').checked = !!g.japanese;
    document.getElementById('f-prix').value = g.prix != null ? Number(g.prix).toFixed(2).replace('.',',') : '';
    setPurchaseDate(g.date);
    document.getElementById('f-source').value = g.source || '';
    document.getElementById('f-image').value = g.image || '';
  } else {
    title.textContent = 'Ajouter un jeu';
    deleteBtn.classList.add('hidden');
    document.getElementById('f-nom').value = '';
    populatePlatformSelect('f-plateforme');
    if(state.platform){
      setSelectValueAndSync('f-plateforme', state.platform);
    } else {
      const lastPlatform = getLastUsed('platform', '');
      if(lastPlatform) setSelectValueAndSync('f-plateforme', lastPlatform);
    }
    document.getElementById('f-collector').checked = false;
  document.getElementById('f-japanese').checked = false;
    document.getElementById('f-prix').value = '';
    setPurchaseDate();
    document.getElementById('f-source').value = '';
    document.getElementById('f-image').value = '';
  }
  document.getElementById('f-image-fit').value = editingId && items.find(x => x.id === editingId)?.imageFit === 'cover' ? 'cover' : 'contain';
  updateImagePreview();
  const identityItem = editingId ? items.find(x => x.id === editingId) : null;
  document.getElementById('f-image-options').open = !window.RGL_GALLERY_ENABLED && !editingId;
  fillArtworkFields('f',identityItem);
  openDigitalFields(identityItem, content);
  const quickAdd = !editingId && editingCollection === 'games' && document.getElementById('f-content-type').value === 'game';
  document.getElementById('modal-overlay').classList.toggle('collection-quick-add',quickAdd);
  setIdentityEditor('f', identityItem && editingCollection==='games' ? {...identityItem,plateforme:JTDData.effectivePlatform(identityItem,GAMES)} : identityItem, !!editingId);
  renderGameSheetStatus(editingCollection === 'games' ? identityItem : null);
  setContextEditor('f', identityItem, 'purchase', !!editingId);
  document.getElementById('modal-overlay').classList.toggle('cemetery-game-editor', editingCollection === 'cemetery');
  setGameSheetViewing(!!editingId && editingCollection === 'games');
  window.RGLGallery?.sheet(editingCollection === 'games' ? identityItem : null);
  document.getElementById('save-btn').textContent = editingId ? 'Enregistrer' : 'Ajouter';
  openBoardEditor('modal-overlay', 'f', dismissCollectionEditor);
  if(!editingId) document.getElementById(window.RGL_GALLERY_ENABLED?'modal-title':'f-nom').focus({preventScroll:true});
}

function closeModal(){
  window.RGLGallery?.resetEditor();
  window.RGLGallery?.resetSheetNavigation();
  document.getElementById('receipt-status-note').classList.add('hidden');
  document.getElementById('modal-overlay').classList.remove('collection-quick-add');
  document.getElementById('save-btn').textContent = 'Enregistrer';
  const wasDocked=document.getElementById('modal-overlay').classList.contains('collection-detail-docked');
  const previousId=editingId;
  window.JTDDialogs.close('modal-overlay');
  syncCollectionDetailLayout(false);
  setGameSheetViewing(false);
  document.getElementById('modal-overlay').classList.remove('cemetery-game-editor');
  editingId = null;
  editingCollection = 'games';
  convertingArrivalId = null; // annuler = l'arrivage reste où il était
  document.getElementById('f-content-details').replaceChildren();
  renderGameSheetStatus(null);
  if(wasDocked){
    const card=[...document.querySelectorAll('#grid .card')].find(item=>item.dataset.dialogTrigger==='game:'+previousId);
    (card?.querySelector('.card-open-control') || document.getElementById('search-input')).focus({preventScroll:true});
  }
}

function updateImagePreview(){
  updateImagePreviewFor('f-image', 'image-preview');
}

function dismissCollectionEditor(){
  if(!window.RGLGallery?.returnFromEditor() && !window.RGLGallery?.backFromSheet()) closeModal();
}

function saveModal({stageBundle=false}={}){
  if(window.RGLGallery?.saveEditor()) return;
  const {nom, plateforme, collector, japanese, image, imageFit, ...artwork} = readIdentityFields('f');
  window.JTDDialogs.clearErrors(document.getElementById('modal-overlay'));
  if(!nom){ window.JTDDialogs.error('f-nom','Indique le nom du jeu.'); return; }
  if(!plateforme){ window.JTDDialogs.error('f-plateforme','Choisis une plateforme.'); return; }
  const owned = GAMES.find(game => game.id === editingId);
  const fields = {nom, plateforme, collector, japanese, image, imageFit, ...artwork};
  try {
    Object.assign(fields, readDigitalFields());
    Object.assign(fields, readPurchaseFields(JTDData.isDigital(fields)));
  } catch(error){
    window.JTDDialogs.error(error.field || 'f-parent',error.message);
    return;
  }
  if(editingCollection === 'games' && owned && hasIncompatibleContent(owned,fields)){
    const note = document.getElementById('f-purchase-change-note');
    updatePurchaseChangeNote();
    note.scrollIntoView({block:'nearest'});
    return;
  }
  if(stageBundle){
    if(editingId || convertingArrivalId || !bundleCreationActive() || !fields.purchaseBundle) return;
    stagedBundleItems.push(fields);
    renderStagedBundleItems();
    document.getElementById('f-nom').value = '';
    document.getElementById('f-image').value = '';
    fillArtworkFields('f',null);
    document.getElementById('f-collector').checked = false;
    document.getElementById('f-japanese').checked = false;
    document.getElementById('f-parent-enabled').checked = false;
    document.getElementById('f-parent-search').value = '';
    updateParentAttachment();
    updateImagePreview();
    document.getElementById('f-nom').focus();
    return;
  }
  const editedCemetery = editingCollection === 'cemetery' && !!editingId;
  const wasEditing = !!editingId;
  const quickAdd = document.getElementById('modal-overlay').classList.contains('collection-quick-add');
  const savedId = editingId || convertingArrivalId || crypto.randomUUID();
  const received = convertingArrivalId
    ? commitBoardTransfer('arrivals', 'games', convertingArrivalId, {...fields, format:'Physique', type:null, status:'a_jouer'})
    : null;
  if(convertingArrivalId && !received) return;
  if(editedCemetery){
    if(!window.updateCemeteryGame?.(editingId, fields)) return;
  } else if(!convertingArrivalId){
    const next = GAMES.map(game=>game.id === editingId ? {...game,...fields} : updateBundleMember(game,fields.purchaseBundle));
    if(!editingId){
      if(bundleCreationActive() && fields.purchaseBundle){
        for(const item of stagedBundleItems) next.push({id:crypto.randomUUID(),type:null,status:null,...item,purchaseBundle:fields.purchaseBundle});
      }
      next.push({id:savedId,type:null,status:null,...fields});
    }
    if(!commitCollection(next)) return;
  } else renderArrivals();

  setLastUsed('platform', plateforme);
  const savedMedia = JTDData.isDigital(fields) ? 'digital' : 'physical';
  if(editingCollection === 'games' && state.media !== 'all') state.media = savedMedia;
  closeModal();
  buildPlatformList();
  render();
  if(editedCemetery){
    window.renderCemetery?.();
    showToast('Infos du jeu mises à jour.');
    return;
  }
  const saved = received || GAMES.find(game => game.id === savedId);
  if(saved){
    if(quickAdd) openModal(saved.id);
    const generation = window.JTDAccountGeneration;
    showToast(`« ${saved.nom} » ${wasEditing ? 'modifié' : 'ajouté à la collection'}.`, 'Voir', () => {
      if(generation !== window.JTDAccountGeneration) return;
      revealCollectionPurchase(saved.id);
    });
  }
}

function revealCollectionPurchase(id){
  const game = GAMES.find(item => item.id === id);
  if(!game) return;
  // An explicit content filter keeps a newly saved DLC visible independently of its parent.
  applyNavigation({page:'collection',media:JTDData.isDigital(game) ? 'digital' : 'physical',
    platform:collectionDisplayPlatform(game),contentType:JTDData.isAddon(game) ? game.contentType : null,
    search:game.nom,sort:state.sort,board:navigationBoard});
  const card = [...document.querySelectorAll('#grid .card')].find(card => card.dataset.dialogTrigger === 'game:'+id);
  card?.scrollIntoView({block:'center'});
  card?.querySelector('.card-open-control')?.focus({preventScroll:true});
}

function deleteGame(){
  if(!editingId) return;
  const g = GAMES.find(x => x.id === editingId);
  if(!g) return;
  confirmAction(`Supprimer « ${g.nom} » de la ludothèque ?`, () => {
    const idx = GAMES.indexOf(g);
    if(!commitCollection(GAMES.filter(x => x.id !== editingId))) return;
    closeModal();
    buildPlatformList();
    render();
    showToast(`« ${g.nom} » supprimé`, 'Annuler', () => {
      const next = [...GAMES];
      next.splice(Math.min(idx, next.length), 0, g);
      if(!commitCollection(next)) return;
      buildPlatformList();
      render();
    });
  });
}

/* ---------- Accueil : Stats ---------- */

function renderHomeStats(){
  const games=GAMES.filter(g=>!JTDData.isAddon(g));
  const physical=games.filter(g=>!JTDData.isDigital(g));
  const digital=games.filter(g=>JTDData.isDigital(g));
  const total=games.length;
  const totalEl=document.getElementById('home-total-games');if(totalEl) totalEl.textContent=total;
  const icon=(content)=>`<span class="stats-icon" aria-hidden="true">${content}</span>`;
  const row=(label,value,content='')=>`<div class="home-summary-stat">${content ? icon(content) : ''}<span>${label}</span><strong>${value}</strong></div>`;
  const meta=document.getElementById('home-summary-meta');
  const purchaseValue = purchaseMoney({prix:JTDData.purchaseTotal(JTDData.uniquePurchases(GAMES))});
  if(meta) meta.innerHTML=row('Physique',physical.length,MEDIA_ICONS.physical)+row('Numérique',digital.length,MEDIA_ICONS.digital)+row('Plateformes',new Set(games.map(g=>JTDData.effectivePlatform(g,GAMES))).size,document.querySelector('#manage-platforms-btn svg').outerHTML)+row('Collectors',physical.filter(g=>g.collector).length,FORMAT_ICON_STAR)+row('Éditions japonaises',physical.filter(g=>g.japanese).length,ICON_EDITION_REGION)+row('DLC et mises à niveau',GAMES.filter(g=>JTDData.isAddon(g)).length,MEDIA_ICONS.dlc)+`<button type="button" class="home-value-stat" id="purchase-report-open" aria-label="Valeur d’achat, ouvrir le bilan annuel" aria-haspopup="dialog"><span>Valeur d’achat</span><strong>${escapeHTML(purchaseValue)}</strong></button>`;
  const breakdown=document.getElementById('home-status-breakdown');
  if(breakdown) breakdown.innerHTML = [['physical','Physique'],['digital','Numérique']].map(([format,label])=>{
    const playable=GAMES.filter(game=>isPlayablePurchase(game) && JTDData.isDigital(game)===(format==='digital'));
    const finished=playable.filter(game=>['termine','termine_ailleurs'].includes(getEffectiveStatus(game))).length;
    const multi=playable.filter(game=>getEffectiveStatus(game)==='multi').length;
    const abandoned=playable.filter(game=>getEffectiveStatus(game)==='abandonne').length;
    const todo=playable.length-finished-multi-abandoned;
    const dropped=playable.length?abandoned/playable.length*100:0;
    const done=playable.length?finished/playable.length*100:0;
    const shared=playable.length?multi/playable.length*100:0;
    return `<div class="home-completion-group" data-home-progress="${format}">
      <h4>${icon(MEDIA_ICONS[format])}${label}</h4>
      <div class="home-completion">
        <div class="home-completion-ring" role="img" aria-label="${finished} jeux et DLC terminés sur ${playable.length}" style="background:conic-gradient(var(--status-done) 0 ${done}%,var(--status-multi) ${done}% ${done+shared}%,var(--status-abandoned) ${done+shared}% ${done+shared+dropped}%,var(--ui-border) ${done+shared+dropped}% 100%)"><span><strong>${Math.round(done)} %</strong><small>Terminés</small></span></div>
        <div class="home-completion-legend"><span><i class="completion-dot done"></i>Terminés<strong>${finished}</strong></span><span><i class="completion-dot multi"></i>Multi<strong>${multi}</strong></span><span><i class="completion-dot todo"></i>À faire<strong>${todo}</strong></span><span><i class="completion-dot abandoned"></i>Abandonnés<strong>${abandoned}</strong></span></div>
      </div></div>`;
  }).join('');
  window.RGLHome?.refresh();
}

/* ---------- Accueil : Arrivages & Wishlist ---------- */


function boardThumb(item, preferSquare = false){
  item = purchaseArtwork(item,preferSquare);
  const initials = (item.plateforme || item.nom || '??').slice(0,2).toUpperCase();
  const logo = getPlatformLogo(item.plateforme);
  const color = item.plateforme ? getPlatformColor(item.plateforme) : 'var(--muted)';
  const fallback = logo
    ? `<img src="${escapeHTML(logo)}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px;">`
    : `<span style="color:${color};font-weight:700;">${escapeHTML(initials)}</span>`;
  const image = safeURL(item.image, true);
  return `<div class="board-thumb${gameImageClass(item)}"><span class="board-image-fallback${image ? ' hidden' : ''}">${fallback}</span>${image ? gameImageHtml(item, '', true, 'lazy') : ''}</div>`;
}

document.querySelectorAll('[data-sheet-icon]').forEach(heading=>{
  const icon = document.querySelector(heading.dataset.sheetIcon);
  if(icon) heading.prepend(icon.cloneNode(true));
});

function calendarDayHtml(date, opts = {}){
  const raw = String(date || '').trim();
  const exact = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(exact){
    const d = new Date(Number(exact[1]), Number(exact[2]) - 1, Number(exact[3]));
    const weekday = d.toLocaleDateString('fr-FR', {weekday:'short'}).replace('.', '');
    const monthIndex = d.getMonth();
    return `<div class="calendar-day${opts.released ? ' released' : ''}" style="--calendar-day-bg:${MONTH_DATE_COLORS[monthIndex]};--calendar-day-ink:${MONTH_DATE_TEXT_COLORS[monthIndex]}">
      <strong>${Number(exact[3])}</strong><span>${weekday}</span>
    </div>`;
  }
  const parsed = parseWishlistDate(raw);
  const label = parsed.label || '—';
  return `<div class="calendar-day calendar-day-loose"><strong>${escapeHTML(label)}</strong></div>`;
}

function calendarGroupHtml(label, year, color, loose = false){
  return `<div class="calendar-group-head${loose ? ' calendar-group-head-loose' : ''}"${color ? ` style="--calendar-accent:${color};--calendar-ink:${MONTH_TEXT_COLORS[MONTH_COLORS.indexOf(color)]}"` : ''}>
    <div class="calendar-group-title">
      <strong>${escapeHTML(label)}</strong>
      ${year ? `<span>${year}</span>` : ''}
    </div>
  </div>`;
}

function setBoardSheetViewing(prefix, viewing){
  const back = document.getElementById(prefix+'-back-btn');
  const overlay = back.closest('.sheet-dialog');
  overlay.classList.toggle('board-sheet-viewing', viewing);
  back.classList.toggle('hidden', !viewing);
  document.getElementById(prefix+'-sheet-actions').classList.toggle('hidden', !viewing);
  overlay.querySelector('.board-sheet-body').scrollTop = 0;
}
function isBoardSheetViewing(prefix){
  return document.getElementById(prefix+'-back-btn').closest('.sheet-dialog').classList.contains('board-sheet-viewing');
}
function openBoardSheetFields(prefix){
  document.getElementById(prefix+'-image-options').open=false;
  window.JTDDialogs.clearErrors(document.getElementById(prefix+'-back-btn').closest('.sheet-dialog'));
  setIdentityEditor(prefix,null,false);
  setContextEditor(prefix,null,prefix==='a' ? 'arrival' : 'wishlist',false);
  setBoardSheetViewing(prefix,false);
  document.getElementById(prefix==='a'?'arrival-modal-title':'wishlist-modal-title').focus({preventScroll:true});
}
function boardSheetActions(prefix, item){
  const slot = document.getElementById(prefix+'-sheet-actions');
  slot.replaceChildren();
  setBoardSheetViewing(prefix,!!item);
  if(!item) return;
  document.getElementById(prefix+'-identity-summary').innerHTML = prefix==='a' && window.RGL_GALLERY_ENABLED
    ? identitySummaryHtml({...item,collector:false,japanese:false},'',true) : identitySummaryHtml(item);
  document.querySelector('#'+prefix+'-identity-summary .identity-edit-btn')?.remove();
  document.querySelector('#'+prefix+'-context-summary .context-edit-btn')?.remove();
  slot.append(sheetActions([
    ['Modifier la fiche', () => openBoardSheetFields(prefix), prefix+'-edit-sheet', 'edit'],
    ['Supprimer', prefix==='a' ? deleteArrival : deleteWishlist, null, 'delete']
  ]));
}

function bindWishlistCard(row, id, label, catalogue){
  const primary = document.createElement('button');
  primary.type = 'button';
  primary.className = 'board-row-open';
  primary.setAttribute('aria-label','Consulter '+label);
  primary.dataset.dialogTrigger = (catalogue?'catalogue:':'wishlist:')+id;
  row.append(primary);
  row.addEventListener('click',event=>{
    if(!event.target.closest('.board-link')){
      if(!window.openJournalRelease?.(id)) openWishlistModal(id);
    }
  });
}

function arrivalDateLabel(date){
  const raw = String(date || '').trim();
  if(window.RGL_GALLERY_ENABLED && (!raw || raw.toUpperCase()==='TBD')) return 'Date à confirmer';
  return raw ? parseWishlistDate(raw).label : 'Date à préciser';
}

function arrivalEditionLabels(item){
  return ['Physique',...(item.collector?['Collector']:[]),...(item.japanese?['Japonaise']:[])];
}

function arrivalCardContentHtml(item,showSource=false){
  const dateClass=parseWishlistDate(item.date).priority===0?'arrival-card-date':'arrival-card-date board-date-reminder';
  return boardThumb(item,true)+`<div class="board-info arrival-card-info">
    <div class="board-name"><span>${escapeHTML(item.nom)}</span></div>
    <div class="board-plat">${getPlatformOptionIconHtml(item.plateforme)}<span>${escapeHTML(item.plateforme)}</span></div>
    <div class="arrival-card-edition">${MEDIA_ICONS.physical}<span>${escapeHTML(arrivalEditionLabels(item).join(' · '))}</span></div>
    <div class="${dateClass}">${escapeHTML(arrivalDateLabel(item.date))}</div>
    ${showSource&&item.source?`<div class="arrival-card-source">${escapeHTML(item.source)}</div>`:''}
  </div>`;
}

function arrivalRowHtml(item, showSource){
  if(window.RGL_GALLERY_ENABLED){
    const label='Ouvrir l’arrivage : '+item.nom+' · '+item.plateforme;
    return `<div class="board-row arrival-essentiel-row" data-id="${escapeHTML(item.id)}" draggable="true"><div class="arrival-card">
      <button type="button" class="board-row-open" aria-label="${escapeHTML(label)}" data-dialog-trigger="arrival:${escapeHTML(item.id)}"></button>
      ${arrivalCardContentHtml(item,showSource)}
    </div></div>`;
  }
  const color = getPlatformColor(item.plateforme);
  const logo = getPlatformLogo(item.plateforme);
  const platIconHtml = logo
    ? `<img class="mini-logo-sm" src="${escapeHTML(safeURL(logo, true))}" alt="">`
    : `<span class="dot"></span>`;
  const purchaseBits = [];
  if(item.source) purchaseBits.push(`<span class="arrival-source" title="${escapeHTML(item.source)}">${escapeHTML(item.source)}</span>`);
  if(item.prix != null) purchaseBits.push(`<span class="arrival-price">${euros(item.prix)}</span>`);
  const purchaseHtml = purchaseBits.length
    ? `<div class="arrival-purchase">${purchaseBits.join('<span class="arrival-meta-sep">·</span>')}</div>`
    : '';
  const label = 'Ouvrir l’arrivage : '+item.nom+' · '+item.plateforme;
  const parsedArrivalDate = parseWishlistDate(item.date);
  const dateIsExact = parsedArrivalDate.priority === 0;
  const dateReminder = !dateIsExact && item.date ? '<span class="board-date-reminder">'+escapeHTML(parsedArrivalDate.label)+'</span>' : '';
  return `
    <div class="board-row" data-id="${escapeHTML(item.id)}" draggable="true" style="--spine:${color}">
      ${calendarDayHtml(item.date)}
      <div class="arrival-card">
        <button type="button" class="board-row-open" aria-label="${escapeHTML(label)}" data-dialog-trigger="arrival:${escapeHTML(item.id)}"></button>
        ${boardThumb(item,window.RGL_GALLERY_ENABLED)}
        <div class="board-info">
          <div class="board-name" title="${escapeHTML(item.nom)}">${item.collector ? `<span class="board-collector-star" title="Édition collector">${FORMAT_ICON_STAR}</span>` : ''}${japaneseEditionMark(item)}<span>${escapeHTML(item.nom)}</span></div>
          <div class="board-plat">${platIconHtml}${escapeHTML(item.plateforme)}${showSource && item.source ? `<span class="arrival-mobile-source"> · ${escapeHTML(item.source)}</span>` : ''}</div>
          ${dateReminder}
          ${purchaseHtml}
        </div>
      </div>
    </div>`;
}

function renderArrivals(){
  const container = document.getElementById('arrivals-rows');
  if(!container) return;
  container.innerHTML = "";

  renderHomeStats();
  wireArrivalsDropZone();

  if(ARRIVALS.length === 0){
    container.innerHTML = `<div class="board-empty">Aucun jeu en précommande pour l'instant.</div>`;
    return;
  }

  const sorted = [...ARRIVALS].sort((a,b) => (a.date || '9999').localeCompare(b.date || '9999'));

  const groups = [];
  const groupMap = new Map();
  sorted.forEach(item => {
    const rawDate = String(item.date || '');
    const m = rawDate.match(window.RGL_GALLERY_ENABLED?/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/:/^(\d{4})-(\d{2})-(\d{2})$/);
    const key = m ? `${m[1]}-${m[2]}` : '__none__';
    const monthIndex = m ? parseInt(m[2], 10) - 1 : null;
    const group = {
      key,
      label: m ? MONTH_NAMES_FULL[monthIndex] : window.RGL_GALLERY_ENABLED?'Date à confirmer':'Sans date',
      year: m ? m[1] : '',
      color: m ? MONTH_COLORS[monthIndex] : null,
      loose: !m,
      items: []
    };
    if(!groupMap.has(key)){
      groupMap.set(key, group);
      groups.push(group);
    }
    groupMap.get(key).items.push(item);
  });

  const orderKey = item => JSON.stringify([item.nom.trim().toLocaleLowerCase('fr'),item.plateforme]);
  const orderCounts = new Map();
  for(const item of ARRIVALS) orderCounts.set(orderKey(item),(orderCounts.get(orderKey(item)) || 0) + 1);
  container.innerHTML = groups.map(g => `
    <section class="calendar-group${g.loose ? ' calendar-group-loose' : ''}">
      ${calendarGroupHtml(g.label, g.year, g.color, g.loose)}
      <div class="calendar-items">${g.items.map(item=>arrivalRowHtml(item,orderCounts.get(orderKey(item)) > 1)).join('')}</div>
    </section>
  `).join('');

  container.querySelectorAll('.board-row').forEach(row => {
    const id = row.dataset.id;
    row.querySelector('.board-row-open').addEventListener('click', () => openArrivalModal(id));
    row.addEventListener('dragstart', () => {
      homeDragArrivalId = id;
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      homeDragArrivalId = null;
      const zone = document.querySelector('.board.wishlist');
      if(zone) zone.classList.remove('drag-over');
    });
  });
}

let homeDragWishlistId = null;
let homeDragArrivalId = null;

function wireArrivalsDropZone(){
  const zone = document.getElementById('arrivals-board');
  if(!zone) return;
  zone.ondragover = (e) => {
    if(!homeDragWishlistId) return;
    e.preventDefault();
    zone.classList.add('drag-over');
  };
  zone.ondragleave = () => zone.classList.remove('drag-over');
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if(homeDragWishlistId) moveWishlistToArrivals(homeDragWishlistId);
    homeDragWishlistId = null;
  };
}

function wireWishlistDropZone(){
  const zone = document.querySelector('.board.wishlist');
  if(!zone) return;
  zone.ondragover = (e) => {
    if(!homeDragArrivalId) return;
    e.preventDefault();
    zone.classList.add('drag-over');
  };
  zone.ondragleave = () => zone.classList.remove('drag-over');
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if(homeDragArrivalId) moveArrivalToWishlist(homeDragArrivalId);
    homeDragArrivalId = null;
  };
}

function parseWishlistDate(str){
  const s = (str || '').trim();
  if(!s) return { priority:4, key:'zzz', label:'—' };

  // Date ISO : AAAA-MM-JJ
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(m){
    const iso = `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
    return { priority:0, key:iso, label:dateFR(iso) };
  }
  // Mois connu, sans inventer de jour.
  m = s.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if(m) return { priority:0.5, precision:'month', key:s, label:MONTH_NAMES_FULL[Number(m[2])-1]+' '+m[1] };

  // Date JJ/MM/AAAA
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(m){
    const iso = `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    return { priority:0, key:iso, label:`${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${m[3]}` };
  }
  // Date JJ/MM (année manquante) : on la considère plus précise qu'une simple année,
  // donc juste après les dates complètes et avant les années.
  m = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if(m){
    return { priority:1, key:`${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`, label:`${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}` };
  }
  // Année seule : AAAA
  m = s.match(/^(\d{4})$/);
  if(m) return { priority:2, key:m[1], label:m[1] };

  // Tout le reste (TBD, texte libre...)
  return { priority:3, key:s.toLowerCase(), label:/^tbd$/i.test(s) ? 'À préciser' : s };
}

function wishlistGroupInfo(str){
  const parsed = parseWishlistDate(str);
  if(parsed.priority === 0 || parsed.precision === 'month'){
    const [y, m] = parsed.key.split('-');
    const mi = parseInt(m, 10) - 1;
    return { key:`${y}-${m}`, label:`${MONTH_NAMES_FULL[mi]} ${y}`, color: MONTH_COLORS[mi], order:0 };
  }
  if(parsed.priority === 1){
    const m = parsed.key.split('-')[0];
    const mi = parseInt(m, 10) - 1;
    return { key:`month-${m}`, label:MONTH_NAMES_FULL[mi], color: MONTH_COLORS[mi], order:1 };
  }
  if(parsed.priority === 2) return {key:'__year__', label:'Année connue', color:null, order:2, loose:true};
  return {key:'__none__', label:window.RGL_GALLERY_ENABLED?'Date à confirmer':'Date à préciser', color:null, order:3, loose:true};
}

function wishlistIsReleased(str){
  const parsed = parseWishlistDate(str);
  if(parsed.priority === 0) return parsed.key <= new Date().toISOString().slice(0,10);
  return false;
}

function comparePendingWishlistItems(a, b){
  const ga = wishlistGroupInfo(a.date), gb = wishlistGroupInfo(b.date);
  if(ga.order !== gb.order) return ga.order - gb.order;
  if(ga.key !== gb.key) return ga.key.localeCompare(gb.key);
  const da = parseWishlistDate(a.date), db = parseWishlistDate(b.date);
  return da.priority - db.priority || da.key.localeCompare(db.key) || (a.nom || '').localeCompare(b.nom || '');
}

const WISHLIST_TAG_LABELS = {collection:window.RGL_GALLERY_ENABLED?'À acheter':'Collection',play:'À jouer'};
const wishlistViews = [
  {rows:document.getElementById('wishlist-rows'),filter:'all',catalogue:false},
  ...(JOURNAL_ENABLED && window.RGL_GALLERY_ENABLED
    ? [{rows:document.getElementById('journal-wishlist-rows'),filter:'all',catalogue:true}] : [])
];
for(const view of wishlistViews){
  if(window.RGL_GALLERY_ENABLED){
    view.rows.classList.add('release-catalogue-rows');
    if(!view.catalogue) view.rows.previousElementSibling.classList.add('hidden');
    continue;
  }
  const filters=view.rows.previousElementSibling.querySelectorAll('button');
  for(const button of filters) button.addEventListener('click', () => {
    view.filter = button.dataset.wishlistFilter;
    filters.forEach(filter => filter.setAttribute('aria-pressed',String(filter === button)));
    renderWishlistView(view);
  });
}

function wishlistIntentions(item){
  if(window.RGL_GALLERY_ENABLED && item && item.wishlistTags===undefined &&
    window.hasHistoricalJournalRelease?.(item)) return ['collection','play'];
  return JTDData.wishlistTags(item);
}
function wishlistForHome(){
  return window.sharedReleases?.() || WISHLIST;
}
function wishlistTagsHtml(item){
  const tags=wishlistIntentions(item);
  if(!tags.length && !item.wishlistDlc) return '';
  return '<span class="wishlist-tags">'+(item.wishlistDlc?'<span class="wishlist-dlc-tag">DLC</span>':'')+tags.map(tag =>
    '<span data-wishlist-tag="'+tag+'">'+(WISHLIST_TAG_LABELS[tag])+'</span>'
  ).join('')+'</span>';
}

function renderWishlist(){
  renderHomeStats();
  wireWishlistDropZone();
  for(const view of wishlistViews) if(!view.catalogue || navigationPage!=='journal') renderWishlistView(view);
  if(navigationPage==='journal') window.renderJournal?.();
}

function renderWishlistView({rows:container,filter,catalogue}){
  container.replaceChildren();
  const source=wishlistForHome();
  const items=window.RGL_GALLERY_ENABLED||filter==='all'?source:source.filter(item=>wishlistIntentions(item).includes(filter));
  if(items.length === 0){
    container.innerHTML = window.RGL_GALLERY_ENABLED ? '<div class="board-empty">Aucune sortie dans le catalogue.</div>' : WISHLIST.length
      ? '<div class="board-empty">Aucun jeu dans cette vue.</div>'
      : '<div class="board-empty">La wishlist est vide pour l’instant.</div>';
    return;
  }

  function makeWishlistRow(item, released){
    const color = getPlatformColor(item.plateforme);
    const logo = getPlatformLogo(item.plateforme);
    const platIconHtml = logo
      ? `<img class="mini-logo-sm" src="${escapeHTML(safeURL(logo, true))}" alt="">`
      : `<span class="dot"></span>`;
    const row = document.createElement('div');
    row.className = 'board-row' + (released ? ' wishlist-row-released' : '');
    row.dataset.id = item.id;
    row.style.setProperty('--spine', color);
    row.draggable = !catalogue && (!window.RGL_GALLERY_ENABLED || wishlistIntentions(item).includes('collection'));
    if(row.draggable) row.title = 'Glisse ce jeu vers les Arrivages pour le basculer';
    const linkHtml = safeURL(item.lien)
      ? `<a class="board-link" href="${escapeHTML(safeURL(item.lien))}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(item.lien)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h5v5"></path><path d="m10 14 10-10"></path><path d="M20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h6"></path></svg><span>Voir le lien</span></a>`
      : '';
    const parsedDate = parseWishlistDate(item.date);
    const showCalendar = !released && parsedDate.priority === 0;
    row.classList.toggle('wishlist-row-dated',showCalendar);
    const releaseDateHtml = item.date && !showCalendar
      ? `<span class="wishlist-release-date" title="Date de sortie">${escapeHTML(parsedDate.label)}</span>`
      : '';
    row.innerHTML = `
      ${showCalendar ? calendarDayHtml(parsedDate.key) : ''}
      ${boardThumb(item,window.RGL_GALLERY_ENABLED)}
      <div class="board-info">
        <div class="board-name" title="${escapeHTML(item.nom)}">${item.collector ? `<span class="board-collector-star" title="Édition collector">${FORMAT_ICON_STAR}</span>` : ''}${japaneseEditionMark(item)}<span>${escapeHTML(item.nom)}</span></div>
        <div class="board-plat">${platIconHtml}<span>${escapeHTML(item.plateforme)}</span>${releaseDateHtml}</div>
        ${wishlistTagsHtml(item)}
      </div>
      ${linkHtml}
    `;
    bindWishlistCard(row,item.id,item.nom,catalogue);
    if(!row.draggable) return row;
    row.addEventListener('dragstart', () => {
      homeDragWishlistId = item.id;
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      homeDragWishlistId = null;
      const zone = document.getElementById('arrivals-board');
      if(zone) zone.classList.remove('drag-over');
    });
    return row;
  }

  const pending = items.filter(w => !wishlistIsReleased(w.date));
  const released = items.filter(w => wishlistIsReleased(w.date));

  const sortedPending = [...pending].sort(comparePendingWishlistItems);
  const sortedReleased = [...released].sort((a,b) => parseWishlistDate(b.date).key.localeCompare(parseWishlistDate(a.date).key));

  const pendingGroups = [];
  const pendingMap = new Map();
  sortedPending.forEach(item => {
    const info = wishlistGroupInfo(item.date);
    if(!pendingMap.has(info.key)){
      const parsed = parseWishlistDate(item.date);
      let year = '';
      if(parsed.priority === 0 || parsed.precision === 'month') year = parsed.key.split('-')[0];
      const group = {...info, year, items:[]};
      pendingMap.set(info.key, group);
      pendingGroups.push(group);
    }
    pendingMap.get(info.key).items.push(item);
  });

  pendingGroups.forEach(group => {
    const section = document.createElement('section');
    section.className = 'calendar-group' + (group.loose ? ' calendar-group-loose' : '');
    const label = group.label.replace(/\s+\d{4}$/, '');
    section.innerHTML = calendarGroupHtml(label, group.year, group.color, !!group.loose) + '<div class="calendar-items"></div>';
    const itemsEl = section.querySelector('.calendar-items');
    group.items.forEach(item => itemsEl.appendChild(makeWishlistRow(item, false)));
    container.appendChild(section);
  });

  if(sortedReleased.length){
    const section = document.createElement('section');
    section.className = 'calendar-group calendar-group-released';
    section.innerHTML = calendarGroupHtml('Déjà sorti', '', null, true) + '<div class="calendar-items"></div>';
    const itemsEl = section.querySelector('.calendar-items');
    sortedReleased.forEach(item => itemsEl.appendChild(makeWishlistRow(item, true)));
    container.appendChild(section);
  }
}

function flexibleDateMode(prefix, mode){
  const wrap = document.querySelector('[data-date-mode="'+prefix+'"]');
  if(!wrap) return;
  wrap.querySelectorAll('.date-mode-btn').forEach(btn => {
    const active=btn.dataset.mode===mode;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',String(active));
  });
  for(const kind of ['date','month','year']) document.getElementById(prefix+'-'+kind)?.classList.toggle('hidden',mode!==kind);
  wrap.dataset.currentMode = mode;
}
function markFlexibleDateChanged(prefix){
  const wrap=document.querySelector('[data-date-mode="'+prefix+'"]');
  if(!wrap) return;
  delete wrap.dataset.originalDate;
  wrap.parentElement.querySelector('.flexible-date-original')?.classList.add('hidden');
}
function setFlexibleDate(prefix, value){
  const v=String(value||'').trim();
  const wrap=document.querySelector('[data-date-mode="'+prefix+'"]');
  if(!wrap) return;
  markFlexibleDateChanged(prefix);
  for(const kind of ['date','month','year']){const input=document.getElementById(prefix+'-'+kind);if(input) input.value='';}
  const preserveOriginal=()=>{
    wrap.dataset.originalDate=v;
    let note=wrap.parentElement.querySelector('.flexible-date-original');
    if(!note){note=document.createElement('p');note.className='flexible-date-original';wrap.parentElement.appendChild(note);}
    note.textContent='Date conservée : '+v;note.classList.remove('hidden');
  };
  let mode='date';
  if(/^\d{4}-\d{2}-\d{2}$/.test(v)){const input=document.getElementById(prefix+'-date');input.value=v;if(input.value!==v) preserveOriginal();}
  else if(/^\d{4}-(0[1-9]|1[0-2])$/.test(v)){mode='month';document.getElementById(prefix+'-month').value=v;}
  else if(/^\d{4}$/.test(v)){mode='year';document.getElementById(prefix+'-year').value=v;}
  else if(v.toUpperCase()==='TBD') mode='tbd';
  else if(v) preserveOriginal();
  flexibleDateMode(prefix,mode);
  if(!wrap.dataset.dateInputBound){
    wrap.parentElement.addEventListener('input',()=>markFlexibleDateChanged(prefix));
    wrap.dataset.dateInputBound='true';
  }
}
function getFlexibleDate(prefix){
  const wrap=document.querySelector('[data-date-mode="'+prefix+'"]');
  if(wrap?.dataset.originalDate) return wrap.dataset.originalDate;
  const mode=wrap?.dataset.currentMode||'date';
  if(mode==='tbd') return 'TBD';
  return document.getElementById(prefix+'-'+mode)?.value.trim()||null;
}

document.querySelectorAll('.date-mode').forEach(group => {
  group.addEventListener('click', e => {
    const btn=e.target.closest('.date-mode-btn'); if(!btn) return;
    if(btn.dataset.mode!==group.dataset.currentMode) markFlexibleDateChanged(group.dataset.dateMode);
    flexibleDateMode(group.dataset.dateMode,btn.dataset.mode);
  });
});

/* ----- Modal Arrivage ----- */

function openArrivalModal(id){
  document.getElementById('a-image-options').open=false;
  editingArrivalId = id || null;
  convertingWishlistId = null; // ouverture normale (pas une bascule depuis la wishlist)
  const identityItem = editingArrivalId ? ARRIVALS.find(x => x.id === editingArrivalId) : null;
  if(editingArrivalId && !identityItem) return;
  fillIdentityFields('a', identityItem || {});
  document.getElementById('a-save-btn').textContent = editingArrivalId ? 'Enregistrer' : 'Ajouter';
  const title = document.getElementById('arrival-modal-title');
  const receivedBtn = document.getElementById('a-received-btn');

  if(editingArrivalId){
    const item = ARRIVALS.find(x => x.id === editingArrivalId);
    title.textContent = 'Arrivage';
    receivedBtn.classList.remove('hidden');
    document.getElementById('a-date').value = /^\d{4}-\d{2}-\d{2}$/.test(item.date || '') ? item.date : '';
    document.getElementById('a-prix').value = item.prix != null ? String(item.prix).replace('.',',') : '';
    document.getElementById('a-source').value = item.source || '';
  } else {
    title.textContent = 'Ajouter un arrivage';
    receivedBtn.classList.add('hidden');
    document.getElementById('a-date').value = '';
    document.getElementById('a-prix').value = '';
    document.getElementById('a-source').value = '';
  }
  setIdentityEditor('a', identityItem, !!editingArrivalId);
  setContextEditor('a', identityItem, 'arrival', !!editingArrivalId);
  boardSheetActions('a',identityItem);
  openBoardEditor('arrival-modal-overlay', 'a', dismissArrivalModal);
  (editingArrivalId ? document.getElementById('a-back-btn') : title).focus({preventScroll:true});
}

function dismissArrivalModal(){
  if(editingArrivalId && !isBoardSheetViewing('a')) openArrivalModal(editingArrivalId);
  else closeArrivalModal();
}

function closeArrivalModal(){
  document.getElementById('a-save-btn').textContent = 'Enregistrer';
  window.JTDDialogs.close('arrival-modal-overlay');
  editingArrivalId = null;
  convertingWishlistId = null; // annuler = l'item reste dans la wishlist
}

function saveArrivalModal(){
  const {nom, plateforme, collector, japanese, image, imageFit, ...artwork} = readIdentityFields('a');
  window.JTDDialogs.clearErrors(document.getElementById('arrival-modal-overlay'));
  if(!nom){ window.JTDDialogs.error('a-nom','Indique le nom du jeu.'); return; }
  if(!plateforme){ window.JTDDialogs.error('a-plateforme','Choisis une plateforme.'); return; }

  const originalDate = ARRIVALS.find(item=>item.id===editingArrivalId)?.date;
  const legacyDate = originalDate && !/^\d{4}-\d{2}-\d{2}$/.test(originalDate) ? originalDate : null;
  const date = document.getElementById('a-date').value || legacyDate;
  const prix = parsePriceInput(document.getElementById('a-prix').value);
  const source = document.getElementById('a-source').value.trim() || null;

  const fields = {nom, plateforme, date, prix, source, collector, japanese, image, imageFit, ...artwork};
  const ordered = !!convertingWishlistId;
  if(ordered){
    const wishlistItem = orderRelease?.item || WISHLIST.find(item => item.id === convertingWishlistId);
    if(wishlistItem?.lien) fields.lien=wishlistItem.lien;
    if(wishlistItem?.date) fields.releaseDate=wishlistItem.date;
    if(wishlistItem?.wishlistDlc) fields.wishlistDlc=true;
    fields.wishlistTags=JTDData.wishlistTags(wishlistItem);
    if(!commitBoardTransfer('wishlist', 'arrivals', convertingWishlistId, fields)) return;
    renderWishlist();
  } else {
    const previous = ARRIVALS;
    ARRIVALS = editingArrivalId ? previous.map(item=>item.id===editingArrivalId ? {...item,...fields} : item)
      : [...previous,{id:crypto.randomUUID(),...fields}];
    if(!saveArrivals()){ ARRIVALS = previous; return; }
  }

  ensurePlatformMeta(plateforme);
  savePlatformMeta();
  buildPlatformList();
  renderArrivals();
  if(editingArrivalId){
    openArrivalModal(editingArrivalId);
    showToast('Modifications enregistrées.');
  } else closeArrivalModal();
  if(ordered){
    if(navigationPage==='journal' && window.RGL_GALLERY_ENABLED) homeBoardView='arrivals';
    setHomeBoard('arrivals');
    goToPage('home');
    showToast(`« ${nom} » ajouté aux arrivages.`);
  }
}

function deleteArrival(){
  if(!editingArrivalId) return;
  const item = ARRIVALS.find(x => x.id === editingArrivalId);
  if(!item) return;
  confirmAction(`Supprimer l'arrivage « ${item.nom} » ?`, () => {
    const idx = ARRIVALS.indexOf(item);
    ARRIVALS = ARRIVALS.filter(x => x.id !== editingArrivalId);
    saveArrivals();
    closeArrivalModal();
    renderArrivals();
    showToast(`« ${item.nom} » supprimé`, 'Annuler', () => {
      ARRIVALS.splice(Math.min(idx, ARRIVALS.length), 0, item);
      saveArrivals();
      renderArrivals();
    });
  });
}

function addArrivalToCollection(id, draft){
  const item = draft || ARRIVALS.find(x => x.id === id);
  if(!item) return;

  setGameSheetViewing(false);

  convertingArrivalId = id;
  document.getElementById('receipt-status-note').classList.remove('hidden');
  editingId = null;
  editingCollection = 'games';
  fillIdentityFields('f', item);
  document.getElementById('f-image-options').open = false;
  openDigitalFields(item);

  document.getElementById('modal-title').textContent = 'Confirmer la réception';
  document.getElementById('delete-btn').classList.add('hidden');
  document.getElementById('f-prix').value = item.priceInput ?? (item.prix != null ? String(item.prix).replace('.',',') : '');
  setPurchaseDate();
  document.getElementById('f-source').value = item.source || '';
  setIdentityEditor('f', item, true);
  setContextEditor('f', {...item, date:null}, 'purchase', true);
  document.getElementById('f-quick-hide-fields').classList.remove('hidden');
  document.getElementById('save-btn').textContent = 'Ajouter à la collection';
  openBoardEditor('modal-overlay', 'f', closeModal);
}

/* ----- Modal Wishlist ----- */

function resetWishlistOriginPicker(visible){
  const picker=document.getElementById('w-origin-picker');
  picker.classList.toggle('hidden',!visible || !JOURNAL_ENABLED || !window.getJournalReleases?.().length);
  picker.open=false;
  picker.querySelector('[value="manual"]').checked=true;
  document.getElementById('w-release-picker').classList.add('hidden');
  document.getElementById('w-release-search').value='';
  document.getElementById('w-release-results').replaceChildren();
}
function renderWishlistReleaseResults(){
  const query=JTDData.searchKey(document.getElementById('w-release-search').value.trim());
  const releases=window.getJournalReleases?.()||[];
  const matches=query?releases.filter(item=>JTDData.searchKey(item.nom+' '+item.plateforme).includes(query)).slice(0,12):[];
  document.getElementById('w-release-results').innerHTML=matches.map(item=>'<button type="button" data-w-release="'+escapeHTML(item.id)+'"><strong>'+escapeHTML(item.nom)+'</strong><small>'+escapeHTML(item.plateforme)+'</small></button>').join('')+(query&&!matches.length?'<p class="journal-empty">Aucun jeu trouvé.</p>':'');
}
document.getElementById('w-origin-picker').addEventListener('change',()=>{
  const fromRelease=document.querySelector('[name="w-origin"]:checked').value==='release';
  document.getElementById('w-release-picker').classList.toggle('hidden',!fromRelease);
  if(fromRelease) document.getElementById('w-release-search').focus();
});
document.getElementById('w-release-search').addEventListener('input',renderWishlistReleaseResults);
document.getElementById('w-release-search').addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing){event.preventDefault();document.querySelector('#w-release-results button')?.click();}
});
document.getElementById('w-release-results').addEventListener('click',event=>{
  const button=event.target.closest('[data-w-release]');
  const item=button&&(window.getJournalReleases?.()||[]).find(item=>item.id===button.dataset.wRelease);
  if(!item) return;
  fillIdentityFields('w',item);
  const platform=document.getElementById('w-plateforme');
  if(item.plateforme&&![...platform.options].some(option=>option.value===item.plateforme)) platform.add(new Option(item.plateforme,item.plateforme));
  setSelectValueAndSync('w-plateforme',item.plateforme||'');
  setFlexibleDate('w',item.date||'TBD');
  setIdentityEditor('w',item,true);
  resetWishlistOriginPicker(false);
  document.getElementById('w-save-btn').focus();
});

const wishlistTagInputs = [...document.querySelectorAll('.wishlist-tag-fields input')];
function setWishlistTagFields(item){
  const tags = wishlistIntentions(item);
  for(const input of wishlistTagInputs) input.checked = tags.includes(input.value);
}

function openWishlistModal(id, defaultTag){
  document.getElementById('w-image-options').open=false;
  editingWishlistId = id || null;
  convertingArrivalToWishlistId = null; // ouverture normale (pas une bascule depuis les arrivages)
  const identityItem = editingWishlistId ? WISHLIST.find(x => x.id === editingWishlistId) : null;
  if(editingWishlistId && !identityItem) return;
  resetWishlistOriginPicker(!editingWishlistId);
  fillIdentityFields('w', identityItem || {});
  setWishlistTagFields(identityItem || (defaultTag ? {wishlistTags:[defaultTag]} : null));
  document.getElementById('w-dlc').checked = !!identityItem?.wishlistDlc;
  document.getElementById('w-save-btn').textContent = editingWishlistId ? 'Enregistrer' : 'Ajouter';
  const title = document.getElementById('wishlist-modal-title');
  const orderBtn = document.getElementById('w-order-btn');

  if(editingWishlistId){
    const item = WISHLIST.find(x => x.id === editingWishlistId);
    title.textContent = 'Wishlist';
    orderBtn.classList.remove('hidden');
    setFlexibleDate('w', item.date);
    document.getElementById('w-lien').value = item.lien || '';
  } else {
    title.textContent = 'Ajouter à la wishlist';
    orderBtn.classList.add('hidden');
    setFlexibleDate('w', '');
    document.getElementById('w-lien').value = '';
  }
  setIdentityEditor('w', identityItem, !!editingWishlistId);
  setContextEditor('w', identityItem, 'wishlist', !!editingWishlistId);
  boardSheetActions('w',identityItem);
  openBoardEditor('wishlist-modal-overlay', 'w', dismissWishlistModal);
  (editingWishlistId ? document.getElementById('w-back-btn') : title).focus({preventScroll:true});
}

function dismissWishlistModal(){
  if(editingWishlistId && !isBoardSheetViewing('w')) openWishlistModal(editingWishlistId);
  else closeWishlistModal();
}

function closeWishlistModal(){
  resetWishlistOriginPicker(false);
  window.JTDDialogs.close('wishlist-modal-overlay');
  editingWishlistId = null;
  convertingArrivalToWishlistId = null; // annuler = l'arrivage reste où il était
}

function saveWishlistModal(){
  const {nom, plateforme, collector, japanese, image, imageFit, ...artwork} = readIdentityFields('w');
  window.JTDDialogs.clearErrors(document.getElementById('wishlist-modal-overlay'));
  if(!nom){ window.JTDDialogs.error('w-nom','Indique le nom du jeu.'); return; }
  if(!plateforme){ window.JTDDialogs.error('w-plateforme','Choisis une plateforme.'); return; }

  const date = getFlexibleDate('w');
  if(document.querySelector('[data-date-mode="w"]').dataset.currentMode==='month' && date && !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(date)){window.JTDDialogs.error('w-month','Indique un mois valide.');return;}
  const lien = document.getElementById('w-lien').value.trim() || null;
  const wishlistTags = wishlistTagInputs.filter(input => input.checked).map(input => input.value);
  if(!wishlistTags.length && !editingWishlistId){ window.JTDDialogs.error('w-tag-collection','Choisis au moins un suivi.'); return; }

  const fields = {nom, plateforme, date, lien, collector, japanese, image, imageFit, wishlistTags, wishlistDlc:document.getElementById('w-dlc').checked || undefined, ...artwork};
  if(convertingArrivalToWishlistId){
    if(!commitBoardTransfer('arrivals', 'wishlist', convertingArrivalToWishlistId, fields)) return;
    renderArrivals();
  } else {
    const previous = WISHLIST;
    WISHLIST = editingWishlistId ? previous.map(item=>{
      if(item.id!==editingWishlistId) return item;
      const updated = {...item,...fields};
      delete updated.prix;
      return updated;
    }) : [...previous,{id:crypto.randomUUID(),...fields}];
    if(!saveWishlist()){ WISHLIST = previous; return; }
  }

  ensurePlatformMeta(plateforme);
  savePlatformMeta();
  buildPlatformList();
  renderWishlist();
  if(editingWishlistId){
    openWishlistModal(editingWishlistId);
    showToast('Modifications enregistrées.');
  } else closeWishlistModal();
}

function deleteWishlist(){
  if(!editingWishlistId) return;
  const item = WISHLIST.find(x => x.id === editingWishlistId);
  if(!item) return;
  confirmAction(`Retirer « ${item.nom} » de la wishlist ?`, () => {
    const idx = WISHLIST.indexOf(item);
    WISHLIST = WISHLIST.filter(x => x.id !== editingWishlistId);
    saveWishlist();
    closeWishlistModal();
    renderWishlist();
    showToast(`« ${item.nom} » retiré de la wishlist`, 'Annuler', () => {
      WISHLIST.splice(Math.min(idx, WISHLIST.length), 0, item);
      saveWishlist();
      renderWishlist();
    });
  });
}

let orderRelease;
function moveWishlistToArrivals(id, draft, version){
  document.getElementById('a-image-options').open=false;
  const release=window.sharedReleases?.().find(row=>row.id===id);
  if(version && !release){showToast('Sortie modifiée. Rouvre la fiche.');return;}
  orderRelease=release?{item:release,version:version??window.releaseVersion(release)}:null;
  const item = draft || release || WISHLIST.find(x => x.id === id);
  if(!item) return;

  convertingWishlistId = id;
  editingArrivalId = null;
  fillIdentityFields('a', item);

  document.getElementById('arrival-modal-title').textContent = 'Confirmer la commande';
  boardSheetActions('a',null);
  document.getElementById('a-received-btn').classList.add('hidden');
  document.getElementById('a-save-btn').textContent = 'Confirmer la commande';
  document.getElementById('a-date').value = '';
  document.getElementById('a-prix').value = '';
  document.getElementById('a-source').value = '';
  setIdentityEditor('a', item, true);
  setContextEditor('a', item, 'arrival', false);
  openBoardEditor('arrival-modal-overlay', 'a', closeArrivalModal);
}

function moveArrivalToWishlist(id){
  document.getElementById('w-image-options').open=false;
  const item = ARRIVALS.find(x => x.id === id);
  if(!item) return;

  convertingArrivalToWishlistId = id;
  document.getElementById('w-dlc').checked = !!item.wishlistDlc || !!WISHLIST.find(entry=>entry.id===item.originWishlistId)?.wishlistDlc;
  editingWishlistId = null;
  resetWishlistOriginPicker(false);
  fillIdentityFields('w', item);
  const linked=WISHLIST.find(entry=>entry.id===item.originWishlistId);
  setWishlistTagFields(linked?{wishlistTags:[...new Set(['collection',...wishlistIntentions(linked)])]}:item);

  document.getElementById('wishlist-modal-title').textContent = 'Remettre en wishlist';
  boardSheetActions('w',null);
  document.getElementById('w-save-btn').textContent = 'Remettre en wishlist';
  document.getElementById('w-order-btn').classList.add('hidden');
  setFlexibleDate('w', linked?.date||item.releaseDate||'');
  document.getElementById('w-lien').value = linked?.lien||item.lien||'';
  setIdentityEditor('w', item, true);
  setContextEditor('w', item, 'wishlist', false);
  openBoardEditor('wishlist-modal-overlay', 'w', closeWishlistModal);
}

function updateImagePreviewFor(inputId, previewId){
  const prefix = inputId.slice(0,1);
  const item = {image:document.getElementById(inputId).value.trim(), imageFit:document.getElementById(prefix+'-image-fit').value};
  renderArtworkPreview(document.getElementById(previewId),item);
}
function renderArtworkPreview(preview,item){
  const filled = item.imageFit === 'cover';
  preview.classList.add('game-art-frame');
  preview.classList.toggle('image-fit-cover', filled);
  preview.classList.toggle('image-fit-contain', !filled);
  preview.replaceChildren();
  if(safeURL(item.image, true)){
    preview.innerHTML = gameImageHtml(item);
    preview.querySelector('.game-art-image').addEventListener('error', event => { if(preview.contains(event.target)) preview.textContent = 'Image introuvable'; });
  }else preview.textContent = "Aperçu de l'image";
}
for(const prefix of ['f','a','w']){
  document.getElementById(prefix+'-image-fit').addEventListener('change', () => updateImagePreviewFor(prefix+'-image', prefix === 'f' ? 'image-preview' : prefix+'-image-preview'));
}

document.getElementById('add-arrival-btn').addEventListener('click', () => openArrivalModal(null));
document.getElementById('a-cancel-btn').addEventListener('click', () => withBoardEditorChanges('arrival-modal-overlay', 'a', dismissArrivalModal));
document.getElementById('a-save-btn').addEventListener('click', saveArrivalModal);
document.getElementById('a-back-btn').addEventListener('click', closeArrivalModal);
document.getElementById('a-image').addEventListener('input', () => updateImagePreviewFor('a-image','a-image-preview'));
document.getElementById('a-received-btn').addEventListener('click', () => {
  if(!editingArrivalId) return;
  const id = editingArrivalId;
  withBoardEditorChanges('arrival-modal-overlay', 'a', () => {
    const priceInput = document.getElementById('a-prix').value;
    const source = document.getElementById('a-source').value.trim();
    const draft = {...readIdentityFields('a'), priceInput, prix:parsePriceInput(priceInput), source};
    closeArrivalModal();
    addArrivalToCollection(id, draft);
  }, true);
});
/* Un clic en dehors de la fenêtre d'édition d'un arrivage ne la ferme plus (évite les pertes accidentelles) */

document.getElementById('add-wishlist-btn').addEventListener('click', () => {
  const view = wishlistViews.find(view => view.catalogue);
  const tag = navigationPage === 'journal' && view ? (view.filter === 'collection' ? 'collection' : 'play') : undefined;
  if(!window.openJournalRelease?.(null,true,tag||'collection')) openWishlistModal(null, tag);
});
document.getElementById('w-cancel-btn').addEventListener('click', () => withBoardEditorChanges('wishlist-modal-overlay', 'w', dismissWishlistModal));
document.getElementById('w-save-btn').addEventListener('click', saveWishlistModal);
document.getElementById('w-back-btn').addEventListener('click', closeWishlistModal);
document.getElementById('w-order-btn').addEventListener('click', () => {
  if(!editingWishlistId) return;
  const id = editingWishlistId;
  withBoardEditorChanges('wishlist-modal-overlay', 'w', () => {
    const draft = readIdentityFields('w');
    closeWishlistModal();
    moveWishlistToArrivals(id, draft);
  }, true);
});
document.getElementById('w-image').addEventListener('input', () => updateImagePreviewFor('w-image','w-image-preview'));
/* Un clic en dehors de la fenêtre d'édition d'un élément wishlist ne la ferme plus (évite les pertes accidentelles) */

/* ---------- Modal gestion des plateformes ---------- */

function openPlatformModal(){
  closeMobileDrawers();
  buildPlatformRows();
  window.JTDDialogs.open('platform-modal-overlay', {onDismiss:closePlatformModal,initialFocus:'#new-platform-toggle'});
}

function closePlatformModal(){
  window.JTDDialogs.close('platform-modal-overlay');
  buildPlatformList();
  render();
}

function buildPlatformRows(){
  const counts = Object.create(null);
  [GAMES, ARRIVALS, WISHLIST, CEMETERY.filter(g => g.saleStatus !== 'sold')].forEach(items => items.forEach(g => { counts[g.plateforme] = (counts[g.plateforme]||0) + 1; }));
  allPlatformNames().forEach(p => { if(!(p in counts)) counts[p] = 0; });
  const platforms = getOrderedPlatformNames();

  const container = document.getElementById('platform-rows');
  container.innerHTML = "";

  platforms.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'platform-row';
    row.dataset.currentName = p;

    const color = getPlatformColor(p);
    const logo = getPlatformLogo(p);
    const count = counts[p] || 0;
    const initials = p.slice(0,2).toUpperCase();

    row.innerHTML = `
      <div class="platform-row-main">
        <div class="row-order-btns" aria-label="Ordre de la plateforme">
          <button type="button" class="order-btn" data-dir="-1" title="Monter" aria-label="Monter ${escapeHTML(p)}"${idx === 0 ? ' disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>
          <button type="button" class="order-btn" data-dir="1" title="Descendre" aria-label="Descendre ${escapeHTML(p)}"${idx === platforms.length - 1 ? ' disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        </div>
        <div class="swatch-preview" data-role="swatch">
          ${logo ? `<img src="${escapeHTML(safeURL(logo, true))}" alt="">` : escapeHTML(initials)}
        </div>
        <div class="platform-row-info">
          <strong class="platform-row-name">${escapeHTML(p)}</strong>
        </div>
        <button type="button" class="platform-edit-btn" aria-label="Modifier ${escapeHTML(p)}" title="Modifier">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"></path></svg>
        </button>
      </div>
      <div class="platform-row-editor hidden">
        <div class="platform-editor-topline">
          <label class="platform-editor-field platform-editor-name">
            <span>Nom</span>
            <input type="text" data-role="name" value="${escapeHTML(p)}">
          </label>
          <label class="platform-editor-field platform-editor-color">
            <span>Couleur</span>
            <input type="color" data-role="color" value="${toHexColor(color)}">
          </label>
        </div>
        <label class="platform-editor-field">
          <span>Image du logo</span>
          <input type="text" data-role="logo" placeholder="https://…" value="${escapeHTML(safeURL(logo, true))}">
        </label>
        <div class="platform-editor-actions">
          ${count === 0 ? `<button type="button" class="platform-delete-btn">Supprimer</button>` : ''}
          <div class="platform-editor-spacer"></div>
          <button type="button" class="platform-cancel-btn">Annuler</button>
          <button type="button" class="platform-save-btn">Enregistrer</button>
        </div>
      </div>
    `;

    row.style.setProperty('--platform-editor-accent',color);
    const swatch = row.querySelector('[data-role="swatch"]');
    if(!logo) swatch.style.background = color;
    swatch.style.color = platformBandText(color);

    row.querySelector('[data-dir="-1"]').addEventListener('click', () => {
      movePlatformOrder(row.dataset.currentName, -1);
      buildPlatformRows();
    });
    row.querySelector('[data-dir="1"]').addEventListener('click', () => {
      movePlatformOrder(row.dataset.currentName, 1);
      buildPlatformRows();
    });

    const editor = row.querySelector('.platform-row-editor');
    const editBtn = row.querySelector('.platform-edit-btn');
    const nameInput = row.querySelector('[data-role="name"]');
    const colorInput = row.querySelector('[data-role="color"]');
    const logoInput = row.querySelector('[data-role="logo"]');

    const closeOtherEditors = () => {
      container.querySelectorAll('.platform-row.editing').forEach(other => {
        if(other !== row){
          other.classList.remove('editing');
          other.querySelector('.platform-row-editor').classList.add('hidden');
        }
      });
    };

    editBtn.addEventListener('click', () => {
      const willOpen = editor.classList.contains('hidden');
      closeOtherEditors();
      row.classList.toggle('editing', willOpen);
      editor.classList.toggle('hidden', !willOpen);
      if(willOpen) nameInput.focus();
    });

    const refreshDraftPreview = () => {
      row.style.setProperty('--platform-editor-accent',colorInput.value);
      swatch.style.color = platformBandText(colorInput.value);
      const url = safeURL(logoInput.value.trim(), true);
      const draftName = nameInput.value.trim() || p;
      swatch.innerHTML = '';
      if(url){
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.addEventListener('error', () => {
          img.remove();
          swatch.textContent = draftName.slice(0,2).toUpperCase();
          swatch.style.background = colorInput.value;
        });
        swatch.appendChild(img);
        swatch.style.background = 'var(--surface-raised)';
      }else{
        swatch.textContent = draftName.slice(0,2).toUpperCase();
        swatch.style.background = colorInput.value;
      }
    };
    colorInput.addEventListener('input', refreshDraftPreview);
    logoInput.addEventListener('input', refreshDraftPreview);
    nameInput.addEventListener('input', () => { if(!logoInput.value.trim()) refreshDraftPreview(); });

    row.querySelector('.platform-cancel-btn').addEventListener('click', () => buildPlatformRows());

    row.querySelector('.platform-save-btn').addEventListener('click', () => {
      const current = row.dataset.currentName;
      const newName = nameInput.value.trim();
      if(!newName){ window.JTDDialogs.error(nameInput,'Indique le nom de la plateforme.'); return; }
      const duplicate = allPlatformNames().find(name => name !== current && name.toLowerCase() === newName.toLowerCase());
      if(duplicate){
        window.JTDDialogs.error(nameInput,`La plateforme « ${duplicate} » existe déjà.`);
        return;
      }

      let finalName = current;
      if(newName !== current){
        if(!renamePlatform(current, newName)) return;
        finalName = newName;
      }
      const meta = ensurePlatformMeta(finalName);
      meta.color = colorInput.value;
      meta.logo = logoInput.value.trim() || null;
      savePlatformMeta();
      buildPlatformList();
      render();
      renderArrivals();
      renderWishlist();
      buildPlatformRows();
      showToast(`« ${finalName} » mise à jour`);
    });

    const deleteBtn = row.querySelector('.platform-delete-btn');
    if(deleteBtn){
      deleteBtn.addEventListener('click', () => {
        const current = row.dataset.currentName;
        confirmAction(`Supprimer la plateforme « ${current} » ?`, () => {
          delete platformMeta[current];
          platformOrder = platformOrder.filter(name => name !== current);
          if(state.platform === current) state.platform = null;
          savePlatformMeta();
          savePlatformOrder();
          buildPlatformRows();
          buildPlatformList();
          render();
          showToast(`« ${current} » supprimée`);
        }, {title:'Supprimer la plateforme', confirmLabel:'Supprimer'});
      });
    }

    container.appendChild(row);
  });
}
function toHexColor(color){
  // Les couleurs sont déjà en hex dans ce projet ; on sécurise au cas où.
  if(/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  return '#8B8FA3';
}

function setAddPlatformOpen(open){
  const form = document.getElementById('add-platform-row');
  window.JTDDialogs.clearErrors(form);
  const toggle = document.getElementById('new-platform-toggle');
  form.classList.toggle('hidden', !open);
  toggle.classList.toggle('hidden', open);
  if(open) document.getElementById('new-platform-name').focus();
  else toggle.focus();
}

function addPlatform(){
  const input = document.getElementById('new-platform-name');
  const name = input.value.trim();
  if(!name) { window.JTDDialogs.error(input.id,'Indique le nom de la plateforme.'); return; }
  const existing = allPlatformNames().find(p => p.toLowerCase() === name.toLowerCase());
  if(existing){
    window.JTDDialogs.error(input.id,`La plateforme « ${existing} » existe déjà.`);
    return;
  }
  ensurePlatformMeta(name);
  platformOrder = [...getOrderedPlatformNames().filter(p => p !== name), name];
  savePlatformMeta();
  savePlatformOrder();
  input.value = '';
  setAddPlatformOpen(false);
  buildPlatformRows();
  showToast(`« ${name} » ajoutée`);
}

document.getElementById('new-platform-toggle').addEventListener('click', () => setAddPlatformOpen(true));
document.getElementById('cancel-add-platform-btn').addEventListener('click', () => {
  document.getElementById('new-platform-name').value = '';
  setAddPlatformOpen(false);
});
document.getElementById('add-platform-btn').addEventListener('click', addPlatform);
document.getElementById('new-platform-name').addEventListener('keydown', (e) => {
  if(e.key === 'Enter'){ e.preventDefault(); addPlatform(); }
  if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); e.target.value=''; setAddPlatformOpen(false); }
});

document.getElementById('sort-platforms-btn').addEventListener('click', togglePlatformSortMode);
document.getElementById('manage-platforms-btn').addEventListener('click', openPlatformModal);
document.getElementById('close-platform-modal-btn').addEventListener('click', closePlatformModal);

document.getElementById('backup-btn').addEventListener('click', backupData);

const restoreInput = document.getElementById('restore-input');
restoreInput.addEventListener('click', () => {
  // Permet de sélectionner à nouveau exactement le même fichier.
  restoreInput.value = '';
});
restoreInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if(file) restoreBackup(file);
});

function downloadCollectionSnapshot(){
  try{
    const payload = JTDData.createCollectionPayload(buildBackupPayload().data);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'regal-export-collection-' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Export JSON téléchargé.');
  }catch(error){
    console.error('Export JSON impossible', error);
    showToast('Impossible de préparer l’export JSON.');
  }
}

document.getElementById('collection-export-btn').addEventListener('click', downloadCollectionSnapshot);
const profileMenu = document.getElementById('profile-menu');
const profileMenuButton = document.getElementById('profile-menu-btn');
const profileEditButton = document.getElementById('profile-edit-btn');
const profileEditor = document.getElementById('profile-editor');
const profileNameInput = document.getElementById('profile-name-input');
const profileAvatarInput = document.getElementById('profile-avatar-input');
const profileAvatarPreview = document.getElementById('profile-avatar-preview');
const profileSaveButton = document.getElementById('profile-edit-save');
let profileDraft = null;

function showProfileEditorError(message = ''){
  const note = document.getElementById('profile-editor-error');
  note.textContent = message;
  note.classList.toggle('hidden',!message);
}

function showProfileAvatarPreview(avatar){
  if(avatar) profileAvatarPreview.src = avatar;
  else profileAvatarPreview.removeAttribute('src');
  profileAvatarPreview.classList.toggle('hidden',!avatar);
}

function closeProfileEditor(restoreFocus = false){
  profileDraft = null;
  profileEditor.classList.add('hidden');
  profileEditButton.closest('.profile-menu-header').classList.remove('hidden');
  profileAvatarInput.value = '';
  showProfileAvatarPreview(null);
  if(restoreFocus) profileEditButton.focus();
}

function setProfileMenu(open){
  closeProfileEditor();
  profileMenu.classList.toggle('hidden',!open);
  profileMenuButton.setAttribute('aria-expanded',String(open));
}

profileMenuButton.addEventListener('click', () => setProfileMenu(profileMenu.classList.contains('hidden')));
profileMenu.addEventListener('click', event => {
  if(event.target.closest('.profile-menu-item')) setProfileMenu(false);
});
document.addEventListener('click', event => {
  if(!profileMenu.classList.contains('hidden') && !event.target.closest('.profile-menu-wrap')) setProfileMenu(false);
});
document.addEventListener('keydown', event => {
  if(event.key !== 'Escape' || profileMenu.classList.contains('hidden')) return;
  if(profileDraft) closeProfileEditor(true);
  else {
    setProfileMenu(false);
    profileMenuButton.focus();
  }
});

profileEditButton.addEventListener('click', () => {
  profileDraft = {avatar:PROFILE_AVATAR,generation:window.JTDAccountGeneration,file:null};
  profileNameInput.value = PROFILE_NAME;
  showProfileAvatarPreview(PROFILE_AVATAR);
  showProfileEditorError();
  profileSaveButton.disabled = false;
  profileEditButton.closest('.profile-menu-header').classList.add('hidden');
  profileEditor.classList.remove('hidden');
  profileNameInput.focus();
});
document.getElementById('profile-edit-cancel').addEventListener('click', () => closeProfileEditor(true));
document.getElementById('profile-avatar-edit-btn').addEventListener('click', () => profileAvatarInput.click());
profileAvatarInput.addEventListener('change', async () => {
  const draft = profileDraft;
  const file = profileAvatarInput.files[0];
  profileAvatarInput.value = '';
  if(!draft || !file) return;
  draft.file = file;
  profileSaveButton.disabled = true;
  showProfileEditorError();
  const isCurrent = () => profileDraft === draft && draft.file === file && draft.generation === window.JTDAccountGeneration;
  try {
    const avatar = await resizeImageToDataUrl(file,160);
    if(isCurrent()){
      draft.avatar = avatar;
      showProfileAvatarPreview(avatar);
    }
  } catch {
    if(isCurrent()) showProfileEditorError('Impossible de lire cette image.');
  } finally {
    if(isCurrent()) profileSaveButton.disabled = false;
  }
});
profileEditor.addEventListener('submit', event => {
  event.preventDefault();
  if(!profileDraft || profileSaveButton.disabled) return;
  if(profileDraft.generation !== window.JTDAccountGeneration){ setProfileMenu(false); return; }
  const previous = [PROFILE_NAME,PROFILE_AVATAR];
  PROFILE_NAME = profileNameInput.value.trim();
  PROFILE_AVATAR = profileDraft.avatar;
  if(!saveProfile()){
    [PROFILE_NAME,PROFILE_AVATAR] = previous;
    return;
  }
  renderProfileAvatar();
  closeProfileEditor(true);
});

const globalAdd = document.getElementById('global-add');
const globalAddToggle = document.getElementById('global-add-toggle');
const journalChoice=document.getElementById('add-journal');
const contextChoice=document.getElementById('add-context');
const addBack=document.getElementById('add-back');
const addRedesign=!!window.RGL_GALLERY_ENABLED;
let addContextId=null;
let addView='root';
document.body.append(globalAdd);
if(addRedesign){
  globalAddToggle.setAttribute('aria-label','Ajouter');
  globalAddToggle.querySelector('span').textContent='Ajouter';
}
for(const button of globalAdd.querySelectorAll('[data-icon]')){
  const icon=document.querySelector(button.dataset.icon)?.cloneNode(true);
  if(icon){icon.setAttribute('aria-hidden','true');button.prepend(icon);}
}
if(addRedesign){
  const entries=[
    ['add-btn','Collection','Jeu, édition, DLC ou mise à niveau'],
    ['add-journal','Journal','Jeu à faire, en cours ou terminé'],
    ['add-wishlist-btn','Catalogue des sorties','Ajouter une sortie et ses intentions','calendar'],
    ['add-arrival-btn','Arrivages','Jeu commandé ou en attente','package'],
    ['add-pokedex-btn','Pokédex','Créer un suivi'],
    ['add-context','Ajouter à ce jeu','Édition ou contenu additionnel','physical'],
    ['add-context-edition','Édition','Ajouter un exemplaire','physical'],
    ['add-context-dlc','DLC','Ajouter ou rattacher un DLC','dlc'],
    ['add-context-upgrade','Mise à niveau','Ajouter ou rattacher une mise à niveau','upgrade']
  ];
  for(const [id,title,sub,kind] of entries){
    const button=document.getElementById(id);
    const icon=document.createElement('span');icon.className='add-row-icon';icon.setAttribute('aria-hidden','true');
    const original=button.querySelector('svg');
    if(kind==='calendar'||kind==='package'){
      const path=kind==='calendar'?'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>':'<path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4m-9 4v10m-4-16 9 4"/>';
      icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
    }else if(kind==='physical')icon.innerHTML=MEDIA_ICONS.physical;
    else if(original)icon.append(original);else if(kind)icon.innerHTML=sheetActionIcon(kind);
    const label=document.createElement('span');label.className='add-row-label';
    const name=document.createElement('strong');name.textContent=title;
    const hint=document.createElement('small');hint.textContent=sub;
    label.append(name,hint);
    const arrow=document.createElement('span');arrow.className='add-row-arrow';arrow.setAttribute('aria-hidden','true');
    arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
    button.replaceChildren(icon,label,arrow);button.setAttribute('aria-label',title);
  }
}
function currentAddContext(){
  const overlay=document.getElementById('modal-overlay');
  if(!addRedesign || navigationPage!=='collection' || overlay.classList.contains('hidden') || !overlay.classList.contains('collection-detail-docked') || !overlay.classList.contains('game-sheet-viewing')) return null;
  const game=GAMES.find(item=>item.id===editingId);
  return game&&!JTDData.isAddon(game)?game:null;
}
function showAddChoices(view='root'){
  addView=view;
  globalAdd.dataset.view=view;
  globalAdd.querySelector('.topnav-add-options').hidden=view!=='root';
  document.getElementById('add-journal-options').hidden=view!=='journal';
  document.getElementById('add-context-options').hidden=view!=='context';
  document.getElementById('add-heading').textContent=view==='journal'?'Journal':view==='context'?'Ajouter à ce jeu':addRedesign?'Ajouter':'Ajouter un jeu';
  addBack.hidden=view==='root';
}
function openGlobalAdd(){
  const game=currentAddContext();
  addContextId=game?.id||null;
  const title=document.getElementById('add-context-title');
  title.textContent=game?.nom||'';
  title.hidden=contextChoice.hidden=!game;
  document.getElementById('add-context-upgrade').hidden=!game||!isSwitchUpgradeParent(game);
  showAddChoices();
  if(addRedesign)globalAdd.style.setProperty('--add-menu-top',Math.max(0,globalAddToggle.getBoundingClientRect().bottom+8)+'px');
  globalAddToggle.setAttribute('aria-expanded','true');
  globalAdd.showModal();
  if(addRedesign)document.getElementById('add-btn').focus({preventScroll:true});
}
globalAddToggle.onclick=()=>{if(globalAdd.open)globalAdd.close();else openGlobalAdd();};
globalAdd.addEventListener('close',()=>globalAddToggle.setAttribute('aria-expanded','false'));
journalChoice.onclick=()=>{showAddChoices('journal');globalAdd.querySelector('[data-journal-add]').focus();};
contextChoice.onclick=()=>{showAddChoices('context');document.getElementById('add-context-edition').focus();};
addBack.onclick=()=>{const previous=addView;showAddChoices();(previous==='context'?contextChoice:journalChoice).focus();};
globalAdd.addEventListener('click',event=>{
  if(event.target===globalAdd || event.target.closest('#add-close,.topnav-add-options button:not(#add-journal):not(#add-context),[data-journal-add],#add-context-options button')) globalAdd.close();
},true);
for(const [id,kind] of [['add-context-edition','edition'],['add-context-dlc','dlc'],['add-context-upgrade','upgrade']]){
  document.getElementById(id).onclick=()=>{
    const game=currentAddContext();
    if(!game || game.id!==addContextId)return;
    if(kind==='edition')window.RGLGallery.addEdition(game);
    else if(kind!=='upgrade'||isSwitchUpgradeParent(game))openCollectionContent(game,kind);
  };
}

document.getElementById('add-btn').addEventListener('click', () => openModal(null));
document.getElementById('collection-filter-close').addEventListener('click', closeMobileDrawers);
document.getElementById('cancel-btn').addEventListener('click', () => withBoardEditorChanges('modal-overlay', 'f', dismissCollectionEditor));
document.getElementById('save-btn').addEventListener('click', saveModal);
document.getElementById('delete-btn').addEventListener('click', deleteGame);
document.getElementById('f-image').addEventListener('input', updateImagePreview);
document.getElementById('f-date').addEventListener('change', event => {
  if(event.target.value) setPurchaseDate(event.target.value);
});
document.querySelector('#f-partial-date-note button').addEventListener('click', () => {
  setPurchaseDate();
  document.getElementById('f-date').focus();
});
/* Un clic en dehors de la fenêtre d'édition d'un jeu ne la ferme plus (évite les pertes accidentelles) */

document.getElementById('search-input').addEventListener('input', (e) => {
  state.search = e.target.value;
  render();
});

document.getElementById('sort-select').addEventListener('change', (e) => {
  state.sort = e.target.value;
  render();
});

document.getElementById('reset-btn').addEventListener('click', () => {
  state = { media:state.media || 'physical', contentType:null, nature:null, attachedDlc:false, attachedUpgrade:false, platform:null, collector:false, japanese:false, status:null, search:"", sort:"name-asc" };
  document.getElementById('search-input').value = "";
  document.getElementById('sort-select').value = "name-asc";
  buildPlatformList();
  buildFormatToggles();
  buildStatusToggles();
  render();
});

const NAVIGATION_KEY = 'navigation-v1';
let navigationReady = false;
let restoringNavigation = false;
let navigationPage = 'home';
let navigationBoard = 'arrivals';
let homeBoardView = null;
let firstNavigation = true;

function navigationSnapshot(){
  return {page:navigationPage, board:navigationBoard, ...(homeBoardView ? {boardView:homeBoardView} : {}), ...state};
}
function navigationHash(view){
  const params = new URLSearchParams();
  for(const key of ['platform','status','search','contentType','nature']) if(view[key]) params.set(key, view[key]);
  if(view.media && view.media !== (window.RGL_GALLERY_ENABLED ? 'all' : 'physical')) params.set('media',view.media);
  for(const key of ['collector','japanese','attachedDlc','attachedUpgrade']) if(view[key]) params.set(key, '1');
  if(view.sort && view.sort !== 'name-asc') params.set('sort', view.sort);
  if(['arrivals','wishlist'].includes(view.board)) params.set('board', view.board);
  if(view.page==='home' && view.boardView) params.set('boardView',view.boardView);
  return '#' + view.page + (params.size ? '?' + params.toString() : '');
}
function availablePage(page){
  if(page === 'journal') return JOURNAL_ENABLED ? page : 'collection';
  return ['collection','cemetery','pokedex'].includes(page) ? page : 'home';
}
function navigationFromHash(){
  const match = location.hash.match(/^#(home|collection|cemetery|journal|pokedex)(?:\?(.*))?$/);
  if(!match) return null;
  const params = new URLSearchParams(match[2]);
  return {page:match[1], ...Object.fromEntries(params), collector:params.get('collector') === '1', japanese:params.get('japanese') === '1', attachedDlc:params.get('attachedDlc') === '1', attachedUpgrade:params.get('attachedUpgrade') === '1'};
}
function saveNavigationView(view){
  try {
    if(IS_PREVIEW_MODE) sessionStorage.setItem('jtd:sandbox-navigation', JSON.stringify(view));
    else accountStorage.setItem(NAVIGATION_KEY, JSON.stringify(view));
  } catch { /* La navigation reste utilisable sans stockage. */ }
}
function persistNavigation(push = false){
  if(!navigationReady || restoringNavigation) return;
  const view = navigationSnapshot();
  const hash = navigationHash(view);
  const entry = {jtdNavigation:true, generation:window.JTDAccountGeneration || 0};
  if(location.hash !== hash) history[push ? 'pushState' : 'replaceState'](entry, '', location.pathname + location.search + hash);
  else history.replaceState(entry, '', location.href);
  saveNavigationView(view);
}
function setHomeBoard(board){
  navigationBoard = board === 'wishlist' ? 'wishlist' : 'arrivals';
  document.querySelectorAll('.home-boards-switch-btn').forEach(button => {
    const active = button.dataset.target === navigationBoard;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const boards = document.getElementById('home-boards');
  boards.classList.remove('show-wishlist', 'show-arrivals');
  boards.classList.add('show-' + navigationBoard);
}
function applyNavigation(view = {}){
  restoringNavigation = true;
  navigationPage = availablePage(view.page);
  state = {
    media:['all','physical','digital'].includes(view.media) ? view.media : (window.RGL_GALLERY_ENABLED ? 'all' : 'physical'),
    contentType:(window.RGL_GALLERY_ENABLED || ['all','digital'].includes(view.media)) && selectedContentTypes(view.contentType || null).length ? selectedContentTypes(view.contentType || null).join(',') : null,
    nature:window.RGL_GALLERY_ENABLED ? selectedCollectionKinds(view.nature || null).join(',') || null : null,
    attachedDlc:!!window.RGL_GALLERY_ENABLED && view.attachedDlc === true,
    attachedUpgrade:!!window.RGL_GALLERY_ENABLED && view.attachedUpgrade === true,
    platform:allPlatformNames().includes(view.platform) ? view.platform : null,
    collector:(window.RGL_GALLERY_ENABLED || view.media !== 'digital') && view.collector === true,
    japanese:(window.RGL_GALLERY_ENABLED || view.media !== 'digital') && view.japanese === true,
    status:STATUS_OPTIONS.some(s => s.key === view.status) || view.status === '__none__' ? view.status : null,
    search:typeof view.search === 'string' ? view.search.slice(0,200) : '',
    sort:['name-asc','name-desc','price-desc','price-asc','date-desc','date-asc'].includes(view.sort) ? view.sort : 'name-asc'
  };
  document.getElementById('search-input').value = state.search;
  document.getElementById('sort-select').value = state.sort;
  homeBoardView=view.page==='home' && ['arrivals','wishlist'].includes(view.boardView) ? view.boardView : null;
  setHomeBoard(homeBoardView || view.board);
  goToPage(navigationPage, false);
  restoringNavigation = false;
  persistNavigation();
}
function initializeNavigation(){
  let saved = null;
  try { saved = JSON.parse(IS_PREVIEW_MODE ? sessionStorage.getItem('jtd:sandbox-navigation') : accountStorage.getItem(NAVIGATION_KEY)); } catch {}
  const view = (firstNavigation && navigationFromHash()) || saved || {};
  firstNavigation = false;
  navigationReady = true;
  applyNavigation(view && typeof view === 'object' ? view : {});
}
function resetNavigationSession(){
  if(navigationReady) {
    navigationReady = false;
    history.replaceState(null, '', location.pathname + location.search);
  }
}
const journalMobileControls = matchMedia('(max-width:820px)');
function placeJournalControls(){
  const page = document.getElementById('page-journal');
  const toolbar = document.getElementById('journal-toolbar');
  const views = document.getElementById('journal-view-controls');
  if(window.RGL_GALLERY_ENABLED) document.getElementById('journal-history-heading').after(toolbar);
  else if(journalMobileControls.matches) views.after(toolbar);
  else page.querySelector('.journal-heading').after(toolbar);
  if(navigationPage === 'journal'){
    const target=window.RGL_GALLERY_ENABLED ? toolbar : document.getElementById('journal-heading-actions');
    target.prepend(mobileFilterToggle);
    if(window.RGL_GALLERY_ENABLED) mobileFilterToggle.querySelector('span').textContent='Stats';
  }
}
journalMobileControls.addEventListener('change',placeJournalControls);

function goToPage(page, push = true){
  if(page!=='collection' && document.getElementById('modal-overlay').classList.contains('collection-detail-docked')){
    withBoardEditorChanges('modal-overlay','f',()=>{closeModal();goToPage(page,push);});
    return;
  }
  const wasRestoring = restoringNavigation;
  // Save the old entry before creating the next one, including current filters.
  persistNavigation();
  navigationPage = availablePage(page);
  const statsControl = navigationPage === 'home' || navigationPage === 'cemetery' || navigationPage === 'journal';
  mobileFilterToggle.classList.toggle('page-stats-toggle', statsControl);
  mobileFilterToggle.innerHTML = statsControl
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10m8 10V4m8 16v-7"/></svg><span>Statistiques</span>'
    : window.RGL_GALLERY_ENABLED && navigationPage==='collection' ? '<span>Filtres</span>' : filterToggleIcon;
  document.querySelectorAll('.nav-tab').forEach(b => {
    const active = b.dataset.page === navigationPage;
    b.classList.toggle('active', active);
    if(active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.title = {home:'Accueil',collection:'Collection',cemetery:'Ventes',pokedex:'Pokédex',journal:'Journal'}[navigationPage];
  document.getElementById('page-cemetery').classList.toggle('hidden', navigationPage !== 'cemetery');
  if(navigationPage === 'cemetery') window.renderCemetery?.();
  if(navigationPage === 'cemetery') document.getElementById('cemetery-heading-actions').append(mobileFilterToggle);
  if(navigationPage === 'home') document.getElementById('home-heading-actions').append(mobileFilterToggle);
  if(navigationPage === 'journal') placeJournalControls();
  mobileFilterToggle.setAttribute('aria-label', navigationPage === 'collection' ? 'Afficher les filtres' : 'Afficher les statistiques');
  document.getElementById('page-home').classList.toggle('hidden', navigationPage !== 'home');
  document.getElementById('page-collection').classList.toggle('hidden', navigationPage !== 'collection');
  document.getElementById('page-journal').classList.toggle('hidden', navigationPage !== 'journal');
  document.getElementById('page-pokedex').classList.toggle('hidden',navigationPage !== 'pokedex');
  if(navigationPage === 'journal') window.renderJournal?.();
  restoringNavigation = true;
  if(navigationPage === 'collection'){
    buildFormatToggles();
    buildStatusToggles();
    render();
  }
  // applyNavigation owns its own final persistence.
  restoringNavigation = wasRestoring;
  closeMobileDrawers();
  requestCollectionContextUpdate();
  window.RGLHome?.syncNavigation();
  if(push) persistNavigation(true);
}
window.addEventListener('popstate', event => {
  if(!navigationReady) return;
  if(event.state?.generation !== undefined && event.state.generation !== (window.JTDAccountGeneration || 0)) applyNavigation({});
  else applyNavigation(navigationFromHash() || {});
});
window.addEventListener('hashchange', () => {
  if(navigationReady) applyNavigation(navigationFromHash() || {});
});

document.querySelectorAll('.nav-tab, #profile-sales-btn').forEach(button => {
  button.addEventListener('click', () => {
    goToPage(button.dataset.page);
    window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
  });
});

/* ---------- Navigation mobile ---------- */
function closeMobileDrawers(){
  const drawers = [...document.querySelectorAll('.sidebar.mobile-open')];
  document.querySelector('.collection-context-filters')?.setAttribute('aria-expanded','false');
  mobileFilterToggle.setAttribute('aria-expanded', 'false');
  document.getElementById('journal-side-toggle').setAttribute('aria-expanded','false');
  drawers.forEach(el => el.classList.remove('mobile-open'));
  document.getElementById('mobile-backdrop').classList.remove('visible');
  document.body.classList.remove('mobile-drawer-open');
  drawers.forEach(el=>{
    window.JTDDialogs.close(el.id);
    el.removeAttribute('role');
    el.removeAttribute('aria-modal');
  });
}
function openMobileDrawer(el){
  if(!el) return;
  const trigger = document.activeElement;
  closeMobileDrawers();
  el.classList.add('mobile-open');
  document.querySelector('.collection-context-filters')?.setAttribute('aria-expanded','true');
  const journalSide=el.id==='journal-side';
  const toggle=journalSide ? document.getElementById('journal-side-toggle') : mobileFilterToggle;
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-controls', el.id);
  document.getElementById('mobile-backdrop').classList.add('visible');
  document.body.classList.add('mobile-drawer-open');
  el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');
  el.setAttribute('aria-label',el.id==='collection-sidebar' ? 'Filtres de collection' : el.id==='cemetery-sidebar' ? 'Filtres des ventes' : journalSide ? 'Backlog et sorties' : 'Statistiques');
  window.JTDDialogs.open(el.id,{
    trigger,
    manageVisibility:false,
    isOpen:()=>el.classList.contains('mobile-open'),
    excludeInert:[document.getElementById('mobile-backdrop')],
    fallbackFocus:()=>toggle,
    onDismiss:closeMobileDrawers
  });
}
function toggleMobileDrawer(el){
  if(!el) return;
  if(el.classList.contains('mobile-open')) closeMobileDrawers();
  else openMobileDrawer(el);
}
document.getElementById('mobile-backdrop').addEventListener('click', closeMobileDrawers);
document.getElementById('journal-side-toggle').addEventListener('click', () => toggleMobileDrawer(document.getElementById('journal-side')));
document.getElementById('journal-side-close').addEventListener('click', closeMobileDrawers);

const PAGE_SIDEBAR_IDS = { home:'home-sidebar', collection: 'collection-sidebar', cemetery: 'cemetery-sidebar', journal:'journal-sidebar' };
document.getElementById('global-filter-toggle')?.addEventListener('click', () => {
  const activePage = navigationPage;
  toggleMobileDrawer(document.getElementById(PAGE_SIDEBAR_IDS[activePage]));
});

function updateTopnavHeightVar(){
  const h = document.querySelector('.topnav')?.offsetHeight || 50;
  document.documentElement.style.setProperty('--topnav-h', h + 'px');
  requestCollectionContextUpdate();
}
updateTopnavHeightVar();
const topnavEl = document.querySelector('.topnav');
if(topnavEl && window.ResizeObserver){
  // Recalcule à chaque changement réel de hauteur du nav (chargement de police,
  // passage 1/2 lignes, rotation d'écran...) plutôt que de deviner le bon moment.
  new ResizeObserver(updateTopnavHeightVar).observe(topnavEl);
} else {
  window.addEventListener('load', updateTopnavHeightVar);
}
window.addEventListener('resize', () => {
  const drawer=document.querySelector('.sidebar.mobile-open');
  if(drawer && getComputedStyle(drawer).position!=='fixed') closeMobileDrawers();
});
document.addEventListener('keydown', (e) => {
  if(e.key === 'Escape') closeMobileDrawers();
});

/* ---------- Sélecteur mobile Wishlist / Arrivages ---------- */
document.querySelectorAll('.home-boards-switch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    setHomeBoard(btn.dataset.target);
    persistNavigation(true);
  });
});

async function initApp(isCurrent = () => true){
  loadProfile();
  renderProfileAvatar();
  loadPlatformMeta();
  loadPlatformOrder();
  await loadGames();
  if(!isCurrent()) return;
  await loadArrivals();
  if(!isCurrent()) return;
  await loadWishlist();
  CEMETERY = IS_PREVIEW_MODE ? loadPreviewData().cemetery : JSON.parse(accountStorage.getItem(CEMETERY_KEY) || '[]');
  LEGACY_JOURNAL = IS_PREVIEW_MODE ? loadPreviewData().journal : JSON.parse(accountStorage.getItem(LEGACY_JOURNAL_KEY) || '[]');
  POKEDEX_TRACKERS = IS_PREVIEW_MODE ? loadPreviewData().pokedex : JTDData.normalizePokedex(JSON.parse(accountStorage.getItem(POKEDEX_KEY) || '[]'));
  DIGITAL_ACCOUNTS = IS_PREVIEW_MODE ? loadPreviewData().digitalAccounts : JSON.parse(accountStorage.getItem(DIGITAL_ACCOUNTS_KEY) || '[]');
  window.renderCemetery?.();
  if(!isCurrent()) return;
  normalizeCollectionEditions();
  try { const mode = accountStorage.getItem(PLATFORM_SORT_MODE_KEY); platformSortMode = mode === 'custom' ? 'custom' : 'count'; }catch(e){}
  seedPcPlatformOnce();
  iconSelectify('f-plateforme', getPlatformOptionIconHtml);
  iconSelectify('a-plateforme', getPlatformOptionIconHtml);
  iconSelectify('w-plateforme', getPlatformOptionIconHtml);
  buildPlatformList();
  buildFormatToggles();
  buildStatusToggles();
  render();
  renderArrivals();
  renderWishlist();
  updateBackupNote();
  window.refreshPokedex?.();
}

/* ---------- Bootstrap totalement isolé de la preview ---------- */
if(IS_PREVIEW_MODE){
  window.JTDShare = {
    async createOrCopy(){
      const label = document.getElementById('share-label');
      const note = document.getElementById('share-note');
      const disableBtn = document.getElementById('share-disable-btn');
      if(label) label.textContent = 'Copier le lien de partage';
      if(note) note.textContent = 'Simulation sandbox • aucune donnée réelle publiée';
      if(disableBtn) disableBtn.classList.remove('hidden');
      try{ await navigator.clipboard.writeText('https://jtd-sandbox-rhypp11.web.app/?share-preview=sandbox'); }catch(e){}
      showToast('Lien de partage test simulé. Aucune donnée réelle n’est publiée.');
    },
    disable(){
      const label = document.getElementById('share-label');
      const note = document.getElementById('share-note');
      const disableBtn = document.getElementById('share-disable-btn');
      if(label) label.textContent = 'Partager ma collection';
      if(note) note.textContent = 'Lien de partage existant';
      if(disableBtn) disableBtn.classList.add('hidden');
      showToast('Partage test désactivé.');
    }
  };

  initApp()
    .then(() => {
      migrateImportedPlatformAliases();
      initializeNavigation();
      const loading = document.getElementById('auth-loading');
      const login = document.getElementById('login-gate');
      const shell = document.getElementById('app-shell');
      const logout = document.getElementById('logout-btn');
      const divider = document.getElementById('profile-menu-divider');
      const sync = document.getElementById('cloud-sync-status');
      if(loading) loading.classList.add('hidden');
      if(login) login.classList.add('hidden');
      if(shell) shell.classList.remove('hidden');
      if(logout) logout.classList.add('hidden');
      if(divider) divider.classList.add('hidden');
      if(sync && !window.RGL_GALLERY_ENABLED) sync.classList.add('hidden');
    })
    .catch(err => {
      console.error('Erreur de démarrage sandbox', err);
      const loading = document.getElementById('auth-loading');
      if(loading){
        loading.classList.remove('auth-loading');
        loading.textContent = 'Erreur de démarrage sandbox : ' + (err && err.stack ? err.stack : String(err));
        loading.style.cssText += ';white-space:pre-wrap;padding:24px;overflow:auto;font:12px/1.5 monospace;';
      }
    });
}


// Image errors never evaluate code assembled from user data.
document.addEventListener('load', event => {
  const image = event.target;
  if(!(image instanceof HTMLImageElement) || !image.matches('.identity-thumb > .game-art-image') ||
      !image.naturalHeight) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  image.parentElement.style.setProperty('--sheet-banner-ratio', String(Math.max(16 / 9, ratio)));
}, true);

document.addEventListener('error', event => {
  const image = event.target;
  if(!(image instanceof HTMLImageElement)) return;
  const parent = image.parentElement;
  if(!parent) return;
  if(image.hasAttribute('data-avatar-img')){
    image.classList.add('hidden');
    const initials = profileInitials();
    parent.querySelector('[data-avatar-initials]')?.classList.toggle('hidden',!initials);
    parent.querySelector('[data-avatar-fallback]')?.classList.toggle('hidden',!!initials);
    return;
  }
  if(image.classList.contains('game-art-backdrop')){ image.remove(); return; }
  if(image.classList.contains('game-art-image')){
    parent.querySelector('.game-art-backdrop')?.remove();
    if(image.dataset.artFallback){
      const fallback = image.dataset.artFallback;
      delete image.dataset.artFallback;
      parent.classList.remove('image-fit-cover');
      parent.classList.add('image-fit-contain','artwork-format-fallback');
      const backdrop=document.createElement('img');
      backdrop.className='game-art-backdrop';
      backdrop.alt='';
      backdrop.setAttribute('aria-hidden','true');
      backdrop.src=fallback;
      image.before(backdrop);
      image.src = fallback;
      return;
    }
  }
  if(image.hasAttribute('data-board-art')){
    image.remove();
    parent.querySelector('.board-image-fallback')?.classList.remove('hidden');
  }else if(parent.classList.contains('card-banner')){
    image.remove();
    parent.classList.add('placeholder');
    parent.querySelector('.card-fallback')?.classList.remove('hidden');
  }else if(parent.classList.contains('identity-thumb') || parent.classList.contains('swatch-preview')){
    image.remove();
    parent.textContent = '—';
  }else if(!parent.classList.contains('image-preview')){
    const dot = document.createElement('span');
    dot.className = image.classList.contains('icon-select-icon') ? 'icon-select-dot' : 'dot';
    image.replaceWith(dot);
  }
}, true);






