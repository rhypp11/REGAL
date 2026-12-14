const storeCatalogue = (() => {
  const index = 'https://raw.githubusercontent.com/Ephellon/game-store-catalog/main/';
  const folders = {playstation:'psn', steam:'steam'};
  const shards = new Map();
  const key = value => JTDData.foldImport(String(value ?? '').replace(/[™®©]/g,''));
  const sonyArt = {
    'astro bot':{
      squareImage:'https://image.api.playstation.com/vulcan/ap/rnd/202406/0500/8f15268257b878597757fcc5f2c9545840867bc71fc863b1.png',
      image:'https://image.api.playstation.com/vulcan/ap/rnd/202406/0500/ae5bd5dc2ab0e6a4f8c1d2510cc50bb642f20980fd53f676.png'
    },
    'bloodborne':{
      squareImage:'https://image.api.playstation.com/vulcan/img/rnd/202011/0713/WSZqsrnejjt85wYmUqeBQvMQ.png',
      image:'https://image.api.playstation.com/vulcan/ap/rnd/202010/2615/Jz1AzNTMqWsNEA2dWQyNVNRK.png'
    },
    'digimon story time stranger':{
      squareImage:'https://image.api.playstation.com/vulcan/ap/rnd/202505/1512/928f10cc65c88890b25e32bea0833820862a5c6652df339d.png',
      image:'https://image.api.playstation.com/vulcan/ap/rnd/202508/2602/e2c9d180216279ea56826bac360504b33b77f5b74db4ef28.jpg'
    }
  };

  function load(folder, shard){
    const url = index+folder+'/'+shard+'.json';
    if (!shards.has(url)) {
      const data = fetch(url,{credentials:'omit',signal:AbortSignal.timeout(10000)}).then(response => {
        if (response.status === 404) return [];
        if (!response.ok) throw Error('Catalogue indisponible');
        return response.json();
      }).then(rows => {
        if (!Array.isArray(rows)) throw Error('Catalogue invalide');
        return rows.filter(row => row?.type === 'game' && typeof row.name === 'string');
      }).catch(error => {
        shards.delete(url);
        throw error;
      });
      // Keep recently used title groups without holding the entire Steam catalogue in memory.
      if (shards.size >= 8) shards.delete(shards.keys().next().value);
      shards.set(url,data);
    }
    return shards.get(url);
  }

  function storeArtwork(value, store){
    try {
      const url = new URL(value);
      const allowed = store === 'playstation' ? url.hostname === 'image.api.playstation.com' :
        /(^|\.)steamstatic\.com$/.test(url.hostname);
      return url.protocol === 'https:' && allowed ? url.href : '';
    } catch { return ''; }
  }

  async function search(title, platform){
    const query = key(title);
    if (!query) return {rows:[],partial:false};
    const first = title.trim()[0]?.toLowerCase();
    const shard = /^[a-z]$/.test(first) ? first : '_';
    const sources = await Promise.allSettled([load(folders.playstation,shard),load(folders.steam,shard)]);
    if (sources.every(source => source.status === 'rejected')) throw Error('Catalogues indisponibles');
    const ranked = rows => (rows || []).filter(row => key(row.name).includes(query)).sort((a,b) => {
      const rank = row => key(row.name) === query ? 0 : key(row.name).startsWith(query) ? 1 : 2;
      return rank(a)-rank(b);
    });
    const [sony,steam] = sources.map(source => ranked(source.value));
    const sonyPlatform = /(?:playstation|ps)\s*([45])/i.exec(platform)?.[1];
    // Prefer a standard game and the requested Sony console when duplicate editions share a title.
    const sonyRank = row => (sonyPlatform && row.platforms?.includes('PS'+sonyPlatform) ? 0 : 2) +
      (row.rating === 'Full Game' ? 0 : 1);
    const matches = new Map();
    for (const row of sony) {
      const id = key(row.name);
      const existing = matches.get(id);
      if (!existing || sonyRank(row) < sonyRank(existing.sony)) matches.set(id,{sony:row});
    }
    for (const row of steam) {
      const id = key(row.name);
      const existing = matches.get(id);
      if (!existing) matches.set(id,{steam:row});
      else if (!existing.steam) existing.steam = row;
    }
    const rows = [...matches].map(([id,{sony,steam}]) => {
      const preferred = sonyArt[id];
      const sonyImage = storeArtwork(sony?.image,'playstation');
      const steamImage = storeArtwork(steam?.image,'steam');
      return {
        nom:(sony || steam).name, plateforme:platform, provider:sony ? 'PlayStation Store' : 'Steam',
        squareImage:preferred?.squareImage || sonyImage,
        image:preferred?.image || steamImage,
        steamId:/^\d+$/.test(steam?.uuid) ? String(steam.uuid) : '',
        squareImageFit:'cover'
      };
    }).sort((a,b) => {
      const rank = row => key(row.nom) === query ? 0 : key(row.nom).startsWith(query) ? 1 : 2;
      return rank(a)-rank(b);
    }).slice(0,8);
    return {rows,partial:sources.some(source => source.status === 'rejected')};
  }

  function verifiedImage(url){
    return new Promise(resolve => {
      const image = new Image();
      const finish = result => {
        clearTimeout(timeout);
        image.onload = image.onerror = null;
        resolve(result);
      };
      const timeout = setTimeout(()=>finish(''),2500);
      image.onload = ()=>finish(image.naturalWidth >= 120 ? url : '');
      image.onerror = ()=>finish('');
      image.src = url;
    });
  }

  async function resolveArtwork(row,{squareOnly=false}={}){
    if(squareOnly){
      const squareImage=row.squareImage || (row.steamId?await verifiedImage('https://cdn.cloudflare.steamstatic.com/steam/apps/'+row.steamId+'/library_600x900.jpg'):'');
      return {...row,squareImage};
    }
    if (!row.steamId || (row.squareImage && row.image)) return row;
    const base = 'https://cdn.cloudflare.steamstatic.com/steam/apps/'+row.steamId+'/';
    const [squareImage,image] = await Promise.all([
      row.squareImage || verifiedImage(base+'library_600x900.jpg'),
      row.image || verifiedImage(base+'library_hero.jpg')
    ]);
    return {...row,squareImage:squareImage || image,image};
  }

  async function searchArtwork(query,platform){
    const nintendo=switchArtworkMarket.platformOf(platform);
    if(!nintendo) return /nintendo/i.test(platform)?{rows:[],partial:false}:search(query,platform);
    const rows=await switchArtworkMarket.load();
    return {partial:false,rows:switchArtworkMarket.search(rows,query,nintendo).map(row=>({
      nom:row.name,plateforme:platform,provider:'Nintendo',squareImage:row.square,image:row.banner,nintendoTitleId:row.id
    }))};
  }
  return {search,resolveArtwork,searchArtwork};
})();
