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
  function normalize(r){
    return {id:r.id,name:r.name,aliases:names(r).slice(1),kind:r.game_type?.type??'Unknown',
      parent:r.parent_game?.id??null,versionParent:r.version_parent?.id??null,
      platforms:(r.platforms??[]).map(p=>({id:p.id,name:p.name})),
      cover:image(r.cover?.image_id,'cover_big'),squareCover:image(r.cover?.image_id,'cover_big'),
      banner:image(r.artworks?.[0]?.image_id,'1080p'),screenshot:image(r.screenshots?.[0]?.image_id,'screenshot_big'),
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
  return {normalize,search,release,patch,fold};
});
