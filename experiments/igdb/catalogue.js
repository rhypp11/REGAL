(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory();
  else root.IGDBPrototype=factory();
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';
  const fold=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const names=r=>[r.name,...(r.alternative_names??[]).map(x=>x.name),...(r.game_localizations??[]).map(x=>x.name)].filter(Boolean);
  function image(id,size){
    return typeof id==='string' && /^[a-zA-Z0-9_]+$/.test(id)?'https://images.igdb.com/igdb/image/upload/t_'+size+'/'+id+'.jpg':null;
  }
  function release(r,platform,region){
    const matches=(r.release_dates??[]).filter(d=>d.platform?.id===platform);
    const chosen=matches.filter(d=>fold(d.release_region?.region)===fold(region));
    const worldwide=matches.filter(d=>fold(d.release_region?.region)==='worldwide');
    const dates=chosen.length?chosen:worldwide;
    if(!dates.length)return null;
    const precision=d=>{const f=fold(d.date_format?.format).replace(/ /g,'');return ({yyyymmmmdd:0,yyyymmdd:0,yyyymmmm:1,yyyymm:1,yyyy:2})[f]??d.category;};
    const valid=dates.filter(d=>Number.isFinite(d.date)&&Number.isFinite(new Date(d.date*1000).getTime())&&[0,1,2].includes(precision(d)));
    valid.sort((a,b)=>a.date-b.date);
    const first=valid[0];
    if(!first)return null;
    return {date:new Date(first.date*1000).toISOString().slice(0,[10,7,4][precision(first)]),region:first.release_region?.region};
  }
  function rankArtwork(choices,variant){
    const target=variant==='square'?1:16/9;
    const min=variant==='square'?.85:1.4,max=variant==='square'?1.18:2.2;
    const rank=choice=>{
      const ratio=choice.width>0&&choice.height>0?choice.width/choice.height:0;
      const compatible=ratio>=min&&ratio<=max;
      return {...choice,compatible,score:ratio?Math.abs(Math.log(ratio/target)):Infinity};
    };
    const priority={artwork:0,cover:1,screenshot:2};
    return (choices||[]).map(rank).sort((a,b)=>Number(b.compatible)-Number(a.compatible)||a.score-b.score||(priority[a.kind]??3)-(priority[b.kind]??3));
  }
  function normalize(r){
    const artworkChoices=[];
    const seen=new Set();
    function add(source,kind,size){
      const url=image(source?.image_id,size);
      if(!url||seen.has(source.image_id))return;
      seen.add(source.image_id);
      artworkChoices.push({url,kind,width:Number.isFinite(source.width)?source.width:null,height:Number.isFinite(source.height)?source.height:null});
    }
    add(r.cover,'cover','cover_big');
    for(const entry of r.artworks??[])add(entry,'artwork','1080p');
    for(const entry of r.screenshots??[])add(entry,'screenshot','1080p');
    const best=variant=>rankArtwork(artworkChoices,variant).find(choice=>choice.compatible)?.url??null;

    return {id:r.id,name:r.name,aliases:names(r).slice(1),kind:r.game_type?.type??'Unknown',
      parent:r.parent_game?.id??null,versionParent:r.version_parent?.id??null,
      platforms:(r.platforms??[]).map(p=>({id:p.id,name:p.name})),
      cover:image(r.cover?.image_id,'cover_big'),squareCover:best('square'),
      banner:best('banner'),screenshot:image(r.screenshots?.[0]?.image_id,'screenshot_big'),artworkChoices,
      releases:r.release_dates??[],companies:(r.involved_companies??[]).filter(c=>c.developer||c.publisher).map(c=>({name:c.company?.name,developer:!!c.developer,publisher:!!c.publisher}))};
  }
  function search(rows,query,platform,kind){
    const q=fold(query);if(!q)return [];
    return rows.filter(r=>(!platform||r.platforms.some(p=>p.id===Number(platform)))&&(!kind||fold(r.kind)===fold(kind)))
      .map(r=>({r,score:Math.min(...[r.name,...r.aliases].map(n=>{const v=fold(n);return v===q?0:v.startsWith(q)?1:v.includes(q)?2:99;}))}))
      .filter(x=>x.score<99).sort((a,b)=>a.score-b.score||a.r.name.localeCompare(b.r.name)).map(x=>x.r);
  }
  function patch(existing,selected,platform,region){
    if(!selected.platforms.some(p=>p.id===Number(platform)))return {};
    const date=release({release_dates:selected.releases},Number(platform),region);
    const candidates={igdbId:selected.id,releaseDate:date?.date,releaseRegion:(!existing.releaseDate || existing.releaseDate===date?.date)?date?.region:undefined};
    if(!existing.image)candidates.image=selected.banner;
    if(!existing.squareImage && selected.squareCover){candidates.squareImage=selected.squareCover;candidates.squareImageFit='contain';}
    return Object.fromEntries(Object.entries(candidates).filter(([k,v])=>v!=null&&(existing[k]===undefined||existing[k]===null||existing[k]==='')));
  }
  return {normalize,search,release,patch,fold,rankArtwork};
});
