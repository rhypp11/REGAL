/* Shared data boundary: no DOM or Firebase dependency. */
(function(root){
  'use strict';
  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const text = (value, field, nullable = true) => {
    if(value == null && nullable) return null;
    if(typeof value !== 'string') throw new Error('Champ invalide : ' + field);
    return value;
  };
  function escapeHTML(value){
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function safeURL(value, image = false){
    if(typeof value !== 'string' || !value.trim()) return '';
    if(image && /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(value)) return value;
    try{
      const url = new URL(value);
      return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    }catch(e){ return ''; }
  }
  function normalizePokedex(value = []){
    if(!Array.isArray(value)) throw new Error('Pokédex invalides');
    const ids = new Set();
    return value.map(tracker => {
      if(!isRecord(tracker)) throw new Error('Pokédex invalide');
      const id = text(tracker.id,'identifiant du Pokédex',false).trim();
      const name = text(tracker.name,'nom du Pokédex',false).trim();
      const catalogId = text(tracker.catalogId,'catalogue du Pokédex',false).trim();
      if(!/^[a-zA-Z0-9_-]+$/.test(id) || id.length>200 || ids.has(id) || !name || name.length>100 || !catalogId || catalogId.length>120 || !isRecord(tracker.states)) throw new Error('Pokédex invalide ou dupliqué');
      ids.add(id);
      const states = Object.create(null);
      for(const [key,state] of Object.entries(tracker.states)){
        if(!/^[1-9]\d*$/.test(key) || !Number.isSafeInteger(Number(key)) || ![0,1,2].includes(state)) throw new Error('Progression de Pokédex invalide');
        if(state) states[key]=state;
      }
      const result = {id,name,catalogId,states};
      if(tracker.choice !== undefined){
        result.choice = text(tracker.choice,'version du Pokédex',false);
        if(result.choice.length>160) throw new Error('Version du Pokédex invalide');
      }
      return result;
    });
  }
  function purchaseInfo(item){
    return item?.purchaseBundle || item;
  }
  function uniquePurchases(items){
    const purchases = new Map();
    for(const item of items){
      const purchase = purchaseInfo(item);
      const key = purchase === item ? 'item:'+item.id : 'bundle:'+purchase.id;
      if(purchases.has(key)) purchases.get(key).platforms.add(item.plateforme);
      else purchases.set(key,{prix:purchase.prix,date:purchase.date,platforms:new Set([item.plateforme])});
    }
    return [...purchases.values()];
  }
  function purchaseTotal(purchases){
    let cents = 0;
    let priced = false;
    for(const {prix} of purchases){
      if(prix == null) continue;
      priced = true;
      cents += Math.round(prix*100);
    }
    return priced ? cents/100 : null;
  }
  function normalizePurchaseBundle(value){
    if(!isRecord(value)) throw new Error('Bundle invalide');
    const id = text(value.id,'identifiant du bundle',false).trim();
    const name = text(value.name,'nom du bundle',false).trim();
    const date = text(value.date,'date du bundle');
    const prix = value.prix ?? null;
    if(!id || !name || (date && !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(date)) ||
      (prix !== null && (typeof prix !== 'number' || !Number.isFinite(prix) || prix < 0))) throw new Error('Bundle invalide');
    const source = value.source == null ? '' : text(value.source,'source du bundle').trim();
    return {id,name,prix,date,...(source ? {source} : {})};
  }
  function wishlistTags(item){
    const value = item?.wishlistTags;
    const valid = Array.isArray(value) ? ['collection','play'].filter(tag => value.includes(tag)) : [];
    return Array.isArray(value) ? valid : ['collection'];
  }

  function normalizeData(data, defaults = {}){
    if(!isRecord(data) || !Array.isArray(data.games)) throw new Error('Collection invalide');
    const used = new Set();
    let sequence = 0;
    const bundles = new Map();
    const list = (key) => {
      if(data[key] === undefined && key !== 'games') return [];
      if(!Array.isArray(data[key])) throw new Error('Liste invalide : ' + key);
      return data[key].map(value => {
        if(!isRecord(value)) throw new Error('Entrée invalide');
        const nom = text(value.nom, 'nom', false).trim();
        const plateforme = text(value.plateforme, 'plateforme', false).trim();
        if(!nom || !plateforme) throw new Error('Nom ou plateforme vide');
        let id = value.id;
        if(id != null && typeof id !== 'string' && typeof id !== 'number') throw new Error('Identifiant invalide');
        if(typeof id === 'number' && !Number.isFinite(id)) throw new Error('Identifiant invalide');
        id = id == null ? '' : String(id);
        if(!id || used.has(id)){
          do { id = 'restored-' + key + '-' + (++sequence); } while(used.has(id));
        }
        used.add(id);
        const item = {id, nom, plateforme};
        if((key === 'wishlist' || key === 'arrivals') && value.wishlistTags !== undefined){
          item.wishlistTags = wishlistTags(value);
        }
        if(key === 'arrivals' && typeof value.originWishlistId==='string') item.originWishlistId=value.originWishlistId;
        if((key === 'wishlist' || key === 'arrivals') && value.wishlistDlc === true) item.wishlistDlc = true;
        for(const field of ['date','releaseDate','edition','source','image','lien','format','type','status','saleStatus','saleVenue','saleChannel','saleId','journalPreviousStatus','gameGroup','contentType','parentId','accountId','currency','dekuNote','dekuAddedAt']){
          if(value[field] !== undefined) item[field] = text(value[field], field);
        }
        for(const field of ['collector','japanese','japaneseAccount','bundle']){
          if(value[field] != null && typeof value[field] !== 'boolean') throw new Error('Édition invalide');
          if(field === 'collector' || field === 'japanese' || value[field] != null) item[field] = value[field] === true;
        }
        if(value.prix != null && (typeof value.prix !== 'number' || !Number.isFinite(value.prix))) throw new Error('Prix invalide');
        if(value.prix !== undefined) item.prix = value.prix;
        for(const field of ['estimatedPrice','salePrice','saleOrder']){
          if(value[field] != null && (typeof value[field] !== 'number' || !Number.isFinite(value[field]) || value[field] < 0)) throw new Error('Vente invalide');
          if(value[field] !== undefined) item[field] = value[field];
        }
        if(key === 'cemetery'){
          item.saleStatus = item.saleStatus || 'pending';
          if(!['pending','sold'].includes(item.saleStatus)) throw new Error('État de vente invalide');
          if(item.saleChannel && !['online','store'].includes(item.saleChannel)) throw new Error('Canal de vente invalide');
          if(item.saleStatus === 'sold' && item.salePrice == null) throw new Error('Prix de vente manquant');
        }
        // Missing mode in older backups keeps the whole image. Unknown modes cannot become CSS.
        if(value.imageFit !== undefined) item.imageFit = value.imageFit === 'cover' ? 'cover' : 'contain';
        if(value.squareImageFit !== undefined) item.squareImageFit = value.squareImageFit === 'cover' ? 'cover' : 'contain';
        if(value.squareImage !== undefined) item.squareImage = safeURL(text(value.squareImage,'icône carrée'),true) || null;
        if(value.nintendoTitleId != null && /^(01|04)[0-9a-f]{14}$/i.test(value.nintendoTitleId)) item.nintendoTitleId = value.nintendoTitleId.toUpperCase();
        if(item.image) item.image = safeURL(item.image, true) || null;
        if(item.lien) item.lien = safeURL(item.lien) || null;
        if(key === 'games'){
          if(item.format === 'Collector'){ item.format = 'Physique'; item.collector = true; }
          if(!item.format) item.format = 'Physique';
          if(item.contentType && !['game','dlc','upgrade'].includes(item.contentType)) throw new Error('Type de contenu invalide');
          if(item.currency && !['EUR','JPY','USD','GBP'].includes(item.currency)) throw new Error('Devise invalide');
          if(['dlc','upgrade'].includes(item.contentType) && !isDigital(item)) throw new Error('Un contenu additionnel doit être numérique');
          if(value.purchaseBundle != null){
            const bundle = normalizePurchaseBundle(value.purchaseBundle);
            if(bundles.has(bundle.id) && JSON.stringify(bundles.get(bundle.id)) !== JSON.stringify(bundle)){
              throw new Error('Informations incohérentes pour le bundle '+bundle.name);
            }
            bundles.set(bundle.id,bundle);
            item.purchaseBundle = bundle;
          }
          if(item.parentId === item.id) throw new Error('Un contenu ne peut pas se rattacher à lui-même');
        }
        return item;
      });
    };
    const games = list('games'), arrivals = list('arrivals'), wishlist = list('wishlist'), cemetery = list('cemetery');
    // Opaque archive only: never validate or replay retired journal semantics.
    const journal = Array.isArray(data.journal) ? detachJournalPurchases(JSON.parse(JSON.stringify(data.journal)),games) : [];
    if(data.platformMeta !== undefined && !isRecord(data.platformMeta)) throw new Error('Métadonnées invalides');
    const platformMeta = Object.create(null);
    for(const [name, meta] of Object.entries(data.platformMeta || {})){
      if(!name.trim() || !isRecord(meta)) throw new Error('Plateforme invalide');
      const color = text(meta.color, 'couleur');
      if(color && !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(color)) throw new Error('Couleur invalide');
      platformMeta[name] = {color, logo: safeURL(text(meta.logo, 'logo'), true) || null};
    }
    if(data.platformOrder !== undefined && (!Array.isArray(data.platformOrder) || !data.platformOrder.every(p => typeof p === 'string' && p.trim()))) throw new Error('Ordre des plateformes invalide');
    if(data.profile !== undefined && !isRecord(data.profile)) throw new Error('Profil invalide');
    const profile = data.profile || {};
    const profileName = text(profile.name ?? data.profileName ?? defaults.profileName ?? '', 'profil', false);
    const avatar = text(profile.avatar !== undefined ? profile.avatar : (data.profileAvatar !== undefined ? data.profileAvatar : defaults.profileAvatar), 'avatar');
    if(data.digitalAccounts !== undefined && !Array.isArray(data.digitalAccounts)) throw new Error('Comptes numériques invalides');
    const accountIds = new Set();
    const digitalAccounts = (data.digitalAccounts || []).map(account => {
      if(!isRecord(account)) throw new Error('Compte numérique invalide');
      const id = text(account.id,'compte',false).trim(), name = text(account.name,'nom du compte',false).trim();
      const ecosystem = text(account.ecosystem,'écosystème',false).trim();
      if(!id || !name || !ecosystem || accountIds.has(id)) throw new Error('Compte numérique invalide ou dupliqué');
      accountIds.add(id);
      const result = {id,name,ecosystem,region:text(account.region ?? '', 'région',false).trim(),preferred:account.preferred === true};
      if(account.nickname !== undefined) result.nickname = text(account.nickname,'pseudo',false).trim();
      if(account.avatar !== undefined) result.avatar = safeURL(text(account.avatar,'avatar du compte'),true) || null;
      return result;
    });
    const japaneseAccounts = new Set(digitalAccounts.filter(account => /^(?:japon|japan|jp|jpn|日本)$/i.test(account.region)).map(account => account.id));
    for(const game of games){
      if(isDigital(game) && game.japaneseAccount === undefined && japaneseAccounts.has(game.accountId)) game.japaneseAccount = true;
    }
    return {games, arrivals, wishlist, cemetery, journal, pokedex:normalizePokedex(data.pokedex), digitalAccounts, platformMeta, platformOrder:[...new Set(data.platformOrder || [])], profileName, profileAvatar:safeURL(avatar, true) || null};
  }
  function parseBackup(parsed, defaults){
    if(isRecord(parsed) && parsed.purpose) throw new Error('Ce fichier est un export de consultation. Choisis une sauvegarde complète pour restaurer REGAL.');
    let data;
    if(Array.isArray(parsed)) data = {games:parsed};
    else if(isRecord(parsed) && parsed.app === 'Jeux Tout Doux'){
      if(!Number.isInteger(parsed.version) || parsed.version < 1 || parsed.version > 5) throw new Error('Version de sauvegarde incompatible');
      data = parsed.data;
    }else data = parsed;
    return normalizeData(data, defaults);
  }
  function journalPurchaseIdentity(entry, game){
    if(!game || game.contentType==='upgrade') return entry;
    const image = safeURL(game.image,true);
    const squareImage = safeURL(game.squareImage,true);
    const artwork = image || squareImage ? {image,squareImage,imageFit:game.imageFit || 'contain',...(game.squareImageFit ? {squareImageFit:game.squareImageFit} : {})} : {};
    return {
      ...entry,
      name:game.nom,
      ...(entry.group==='completed' ? {} : {
        platform:game.plateforme,
        format:isAddon(game)?'extension':isDigital(game)?'digital':'physical'
      }),
      ...(!entry.artworkOverride && {...artwork,nintendoTitleId:game.nintendoTitleId || null})
    };
  }
  // A replay of the same title on the same platform/content type is one game.
  // Never fuzzy-match editions or conflate DLC and base games. Prefer known
  // dates over dates with unknown month/day within the same year.
  function distinctJournalGames(entries){
    const normalized=value=>String(value??'').trim().normalize('NFC').replace(/\s+/gu,' ').toLocaleLowerCase('fr');
    const key=entry=>JSON.stringify([normalized(entry.name),normalized(importPlatform(entry.platform)),
      entry.kind==='dlc'||entry.format==='extension'?'dlc':'game']);
    const dateKey=entry=>{
      const date=String(entry.date||'');
      return date.slice(0,4)+'-'+(entry.yearOnly?'00':date.slice(5,7)||'00')+'-'+
        (entry.yearOnly||entry.estimated?'00':date.slice(8,10)||'00');
    };
    const latest=new Map();
    for(const entry of entries){
      if(!entry||entry.group!=='completed') continue;
      const identity=key(entry), previous=latest.get(identity);
      if(!previous||dateKey(previous)<=dateKey(entry)) latest.set(identity,entry);
    }
    return [...latest.values()];
  }
  function detachJournalPurchases(journal, games, previousGames = []){
    const previous = new Map(previousGames.map(game=>[game.id,game]));
    const owned = new Set(games.filter(game => game.contentType !== 'upgrade').map(game => game.id));
    let changed = false;
    const next = journal.map(archive => {
      if(archive?.regalJournal !== 2 || !Array.isArray(archive.entries)) return archive;
      let detached = false;
      const entries = archive.entries.map(entry => {
        if(!entry || !Object.hasOwn(entry,'collectionId') || owned.has(entry.collectionId)) return entry;
        const {collectionId,...snapshot} = entry;
        detached = true;
        return journalPurchaseIdentity(snapshot,previous.get(collectionId));
      });
      if(!detached) return archive;
      changed = true;
      return {...archive,entries};
    });
    return changed ? next : journal;
  }
  function transferItem(source, target, id, draft){
    if(!source.some(item => item.id === id)) throw new Error('Élément introuvable');
    if(target.some(item => item.id === id)) throw new Error('Élément déjà transféré');
    return {source:source.filter(item => item.id !== id), target:[...target, {...draft, id}]};
  }
  function isDigital(game){ return ['Numérique','Dématérialisé','Digital'].includes(game?.format); }
  function isDLC(game){ return isDigital(game) && game.contentType === 'dlc'; }
  function isAddon(game){ return isDigital(game) && ['dlc','upgrade'].includes(game.contentType); }
  function canAttachContent(child, parent){
    if(!isAddon(child) || !parent || isAddon(parent) || parent.id === child.id) return false;
    const target = importPlatform(child.plateforme);
    const platform = importPlatform(parent.plateforme);
    if(child.contentType === 'upgrade'){
      return target === 'Nintendo Switch 2' && ['Nintendo Switch','Nintendo Switch 2'].includes(platform);
    }
    return !!target && searchKey(target) === searchKey(platform);
  }
  function contentParent(game, games){
    if(!isAddon(game) || !game.parentId) return null;
    return games.find(parent => parent.id === game.parentId && canAttachContent(game,parent)) || null;
  }
  function effectivePlatform(game, games){
    const base = isDLC(game) ? contentParent(game,games) : game;
    if(!base || importPlatform(base.plateforme) !== 'Nintendo Switch') return game.plateforme;
    const upgrade = games.find(child => child.contentType === 'upgrade' && child.parentId === base.id && canAttachContent(child,base));
    return upgrade ? upgrade.plateforme : game.plateforme;
  }
  function searchKey(value){
    return String(value ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr');
  }
  function collectionCards(games, mode = 'physical', accountId = null, search = '', groupAddons = true, platform = null){
    const query = searchKey(search.trim());
    return games.filter(game => {
      if(mode === 'physical' && isDigital(game)) return false;
      if(mode === 'digital' && !isDigital(game)) return false;
      if(accountId && game.accountId !== accountId) return false;
      const parent = contentParent(game,games);
      // Keep a child discoverable by its account or its own name when its parent is filtered out.
      if(groupAddons && isAddon(game) && parent && (!platform || parent.plateforme === platform) && (mode !== 'digital' || isDigital(parent)) && (!accountId || parent.accountId === accountId) &&
        (!query || searchKey(parent.nom).includes(query))) return false;
      return !query || searchKey(game.nom).includes(query);
    });
  }
  function createStorage(storage){
    let uid = null;
    const keyFor = key => {
      if(!uid) throw new Error('Compte non chargé');
      return 'jtd-account:' + encodeURIComponent(uid) + ':' + key;
    };
    return {
      setAccount(value){ uid = value || null; },
      getItem(key){ return storage.getItem(keyFor(key)); },
      setItem(key, value){ storage.setItem(keyFor(key), value); },
      // Old unscoped data stays untouched: it is never attributed to a new account.
      hasLegacy(key){ return storage.getItem(key) !== null; },
      consumeLegacyNotice(key){
        const marker = keyFor('legacy-notice-v1');
        try {
          if(storage.getItem(key) === null || storage.getItem(marker) === 'seen') return false;
          storage.setItem(marker, 'seen');
          return true;
        } catch { return false; }
      },
      atomicWrite(entries){
        const previous = entries.map(([key]) => [keyFor(key), storage.getItem(keyFor(key))]);
        try { for(const [key,value] of entries) storage.setItem(keyFor(key), value); }
        catch(error){
          let rollbackFailed = false;
          for(const [key,value] of previous){
            try { if(value === null) storage.removeItem(key); else storage.setItem(key,value); }
            catch(e){ rollbackFailed = true; }
          }
          throw new Error(rollbackFailed ? 'Stockage indisponible ; retour local incomplet. Les données en mémoire sont conservées.' : 'Stockage indisponible ; restauration annulée.');
        }
      }
    };
  }
  function createSession(){
    let generation = 0, uid = null;
    return {
      start(nextUid){ uid = nextUid || null; return {uid, generation:++generation}; },
      current(){ return {uid, generation}; },
      isCurrent(session){ return !!session.uid && session.uid === uid && session.generation === generation; }
    };
  }
  function createPublicSharePayload(data, publishedAt = Date.now()){
    const list = key => Array.isArray(data && data[key]) ? data[key] : [];
    const cleanGame = item => ({
      nom: String(item.nom || ''),
      plateforme: String(item.plateforme || ''),
      collector: item.collector === true,
      japanese: item.japanese === true,
      status: item.status || null
    });
    const cleanBoardItem = item => ({
      nom: String(item.nom || ''),
      plateforme: String(item.plateforme || ''),
      date: item.date || null,
      collector: item.collector === true,
      japanese: item.japanese === true
    });
    const cemetery = list('cemetery');
    const lotSizes = new Map();
    for(const item of cemetery){
      if(item && item.saleStatus === 'sold'){
        const key = item.saleId || item.id;
        if(key) lotSizes.set(key, (lotSizes.get(key) || 0) + 1);
      }
    }
    const cleanSaleItem = item => {
      const result = cleanGame(item);
      result.saleStatus = item.saleStatus === 'sold' ? 'sold' : 'pending';
      if(item.saleChannel === 'online' || item.saleChannel === 'store') result.saleChannel = item.saleChannel;
      if(typeof item.saleVenue === 'string' && item.saleVenue.trim()) result.saleVenue = item.saleVenue.trim();
      if(Number.isFinite(item.estimatedPrice) && item.estimatedPrice >= 0) result.estimatedPrice = item.estimatedPrice;
      if(result.saleStatus === 'sold' && Number.isFinite(item.salePrice) && item.salePrice >= 0) result.salePrice = item.salePrice;
      const key = item.saleId || item.id;
      const lotSize = key && lotSizes.get(key);
      if(result.saleStatus === 'sold' && lotSize > 1) result.lotSize = lotSize;
      return result;
    };
    return {
      version: 3,
      publishedAt,
      games: list('games').filter(item => item && item.nom && item.plateforme).map(item => ({
        ...cleanGame(item),
        id: item.id == null ? null : String(item.id),
        format: isDigital(item) ? 'Numérique' : 'Physique',
        contentType: isAddon(item) ? item.contentType : 'game',
        parentId: isAddon(item) && item.parentId != null ? String(item.parentId) : null
      })),
      wishlist: list('wishlist').filter(item => item && item.nom && item.plateforme).map(cleanBoardItem),
      arrivals: list('arrivals').filter(item => item && item.nom && item.plateforme).map(cleanBoardItem),
      cemetery: cemetery.filter(item => item && item.nom && item.plateforme).map(cleanSaleItem)
    };
  }

  function assertCloudSize(data){
    // Shared conservative ceiling, below Firestore's document limit.
    if(new TextEncoder().encode(JSON.stringify(data)).length > 900000)
      throw new Error('Données trop volumineuses pour la synchronisation. Aucune modification appliquée. Réduis les images ou les avis après avoir téléchargé une sauvegarde.');
    return data;
  }
  function parseDelimited(text, delimiter){
    const records = [];
    let row = [], field = '', quoted = false;
    for(let i=0;i<text.length;i++){
      const ch = text[i];
      if(quoted){
        if(ch === '"' && text[i+1] === '"'){field+='"';i++;}
        else if(ch === '"') quoted = false;
        else field += ch;
      } else if(ch === '"' && field === '') quoted = true;
      else if(ch === delimiter){row.push(field);field='';}
      else if(ch === '\n' || ch === '\r'){
        if(ch === '\r' && text[i+1] === '\n') i++;
        row.push(field); field=''; records.push(row); row=[];
      } else field += ch;
    }
    if(field || row.length){row.push(field);records.push(row);}
    return records.filter(record => record.some(value => String(value).trim()));
  }
  function foldImport(value){
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g,' ').trim();
  }
  const platformAliases = new Map([
    ['switch','Nintendo Switch'],['nintendo switch','Nintendo Switch'],['ns','Nintendo Switch'],['n switch','Nintendo Switch'],['nsw','Nintendo Switch'],['switch 1','Nintendo Switch'],['switch1','Nintendo Switch'],['nintendo switch 1','Nintendo Switch'],['nsw1','Nintendo Switch'],
    ['switch 2','Nintendo Switch 2'],['switch2','Nintendo Switch 2'],['nintendo switch 2','Nintendo Switch 2'],['ns2','Nintendo Switch 2'],['nsw2','Nintendo Switch 2'],['nsw 2','Nintendo Switch 2'],['nintendo switch2','Nintendo Switch 2'],
    ['3ds','Nintendo 3DS'],['nintendo 3ds','Nintendo 3DS'],['ds','Nintendo DS'],['nintendo ds','Nintendo DS'],
    ['wu','Nintendo Wii U'],['wii u','Nintendo Wii U'],['nintendo wii u','Nintendo Wii U'],['wii','Nintendo Wii'],['nintendo wii','Nintendo Wii'],
    ['gc','Nintendo Gamecube'],['gamecube','Nintendo Gamecube'],['game cube','Nintendo Gamecube'],['nintendo gamecube','Nintendo Gamecube'],
    ['gba','Nintendo Game Boy Advance'],['gb','Nintendo Game Boy'],['gbc','Nintendo Game Boy Color'],
    ['ps5','PlayStation 5'],['playstation 5','PlayStation 5'],['ps4','PlayStation 4'],['playstation 4','PlayStation 4'],
    ['ps3','PlayStation 3'],['playstation 3','PlayStation 3'],['ps2','PlayStation 2'],['playstation 2','PlayStation 2'],['ps1','PlayStation'],['ps','PlayStation'],
    ['ps vita','PlayStation Vita'],['psvita','PlayStation Vita'],['vita','PlayStation Vita'],['psv','PlayStation Vita'],['playstation vita','PlayStation Vita'],['psp','PlayStation Portable'],
    ['xbox one','Xbox One'],['xbox series x','Xbox Series X'],['pc','PC'],['steam','PC']
  ]);
  function importPlatform(value){const raw=String(value ?? '').trim();return platformAliases.get(foldImport(raw)) || raw;}
  function importKey(item){return foldImport(item.nom)+'|'+foldImport(importPlatform(item.plateforme));}
  function importCandidates(item, games, cemetery){
    const title=foldImport(item.nom), platform=foldImport(importPlatform(item.plateforme));
    const tokens=new Set(title.split(' ').filter(t=>t.length>2));
    return [...games.map(game=>({...game,location:'collection'})),...cemetery.map(game=>({...game,location:game.saleStatus==='sold'?'sold':'pending'}))].map(game=>{
      const other=foldImport(game.nom), exactTitle=title===other, samePlatform=platform===foldImport(importPlatform(game.plateforme));
      const otherTokens=new Set(other.split(' ').filter(t=>t.length>2));
      const overlap=[...tokens].filter(t=>otherTokens.has(t)).length;
      const similarity=2*overlap/(tokens.size+otherTokens.size || 1);
      const score=exactTitle?(samePlatform?100:90):(similarity>=0.6?Math.round(similarity*70)+(samePlatform?10:0):0);
      return {...game,score,exact:exactTitle&&samePlatform};
    }).sort((a,b)=>b.score-a.score||a.nom.localeCompare(b.nom,'fr'));
  }
  function createCollectionPayload(data, exportedAt=new Date().toISOString()){
    const normalized=normalizeData(data), shared=createPublicSharePayload(normalized);
    for(const key of ['games','arrivals','wishlist','cemetery']) shared[key]=shared[key].map((item,i)=>({...item,id:normalized[key][i].id}));
    shared.cemetery=shared.cemetery.map((item,i)=>normalized.cemetery[i].saleId?{...item,saleId:normalized.cemetery[i].saleId}:item);
    return {app:'REGAL',purpose:'Consultation de la collection',exportedAt,definitions:{
      games:'Jeux physiques et numériques, DLC et mises à niveau actuellement dans la collection ; parentId rattache un contenu à son jeu de base.',
      cemetery:'Exemplaires physiques à vendre (pending) ou vendus (sold).',
      salePrice:'Prix encaissé par vente ; un même saleId désigne un lot dont le prix ne doit être compté qu’une fois.'
    },data:{...shared,games:shared.games.map((game,i)=>({...game,format:normalized.games[i].format,contentType:normalized.games[i].contentType || 'game',parentId:normalized.games[i].parentId || null}))}};
  }

  function createJournalPayload(entries, exportedAt=new Date().toISOString()){
    if(!Array.isArray(entries)) throw new Error('Le journal enregistré est illisible.');
    const fields=['id','group','name','platform','date','estimated','yearOnly','format','mode','access','service','replayed','completion','notes','feeling','comment','precision','collectionId'];
    const journal=entries.filter(isRecord).map(entry=>Object.fromEntries(fields.filter(key=>Object.hasOwn(entry,key)).map(key=>[key,JSON.parse(JSON.stringify(entry[key]))])));
    return {app:'REGAL',purpose:'Consultation du journal',exportedAt,definitions:{
      group:{completed:'Complétions',playing:'En cours',backlog:'À faire',release:'Sorties'},
      notes:['Histoire','Gameplay','Visuel','Durée de vie','Musique'],
      completion:{finished:'Fini',hundred:'100 % en jeu',achievements:'Tous les succès'},
      feeling:{bad:'💩',neutral:'😐',okay:'👍',love:'❤️',gem:'💎'}
    },data:{journal}};
  }

  function createChatGPTPayload(data, entries, exportedAt=new Date().toISOString()){
    const collection=createCollectionPayload(data,exportedAt);
    const journal=createJournalPayload(entries,exportedAt);
    // Keep the existing private consultation whitelist; no images, credentials,
    // profile, purchases' prices/sources or archived legacy journal.
    const normalized=normalizeData(data);
    const withDate=(item,source)=>({...item,purchaseDate:purchaseInfo(source).date||null});
    return {app:'REGAL',purpose:'Consultation ReGaL pour ChatGPT',exportedAt,
      definitions:{...collection.definitions,...journal.definitions,
        purchaseDate:'Date d’acquisition, complète ou partielle si connue.',
        journal:'Historique actif, y compris les jeux hors collection ; une entrée par expérience, replays compris.',
        collectionId:'Identifiant d’un exemplaire encore associé ; un jeu du Journal peut être indépendant.',
        saleOrder:'Ordre d’enregistrement des ventes, pas une date.'},
      data:{...collection.data,
        games:collection.data.games.map((item,i)=>withDate(item,normalized.games[i])),
        cemetery:collection.data.cemetery.map((item,i)=>{
          const {saleVenue,...safe}=item;
          return {...withDate(safe,normalized.cemetery[i]),...(Number.isFinite(normalized.cemetery[i].saleOrder)?{saleOrder:normalized.cemetery[i].saleOrder}:{})};
        }),
        journal:journal.data.journal}};
  }

  const api = {distinctJournalGames,wishlistTags,purchaseInfo,uniquePurchases,purchaseTotal,journalPurchaseIdentity,detachJournalPurchases,effectivePlatform,createJournalPayload,searchKey,isDigital,isDLC,isAddon,canAttachContent,contentParent,collectionCards,assertCloudSize, parseDelimited, foldImport, importPlatform, importKey, importCandidates, createChatGPTPayload, createCollectionPayload, escapeHTML, safeURL, normalizeData, normalizePokedex, parseBackup, transferItem, createStorage, createSession, createPublicSharePayload};
  root.JTDData = api;
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);





