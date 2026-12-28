/* Sandbox-only catalogue experience. Fixtures are synthetic, no OAuth or production access. */
(() => {
  'use strict';
  if(!window.JTD_PREVIEW_MODE || !window.RGL_GALLERY_ENABLED || !window.IGDBPrototype || !window.IGDBFixtures) return;
  const $=id=>document.getElementById(id);
  const name=$('f-nom'), platform=$('f-plateforme'), kind=$('f-content-type');
  const banner=$('f-image'), square=$('f-square-image');
  const engine=window.IGDBPrototype;
  const rows=window.IGDBFixtures.map(engine.normalize);
  const alias=value=>engine.fold(value).replace(/^nintendo (?=switch|ds)/,'').replace(/^pc microsoft windows$/,'pc');
  const sameTitle=(left,right)=>engine.fold(left)===engine.fold(right);
  const platformId=()=>rows.flatMap(row=>row.platforms).find(p=>alias(p.name)===alias(platform.value))?.id;
  const matchesKind=row=>kind.value==='dlc' ? /dlc|expansion/i.test(row.kind) :
    kind.value==='upgrade' ? /expanded game|upgrade/i.test(row.kind) : !/dlc|expansion/i.test(row.kind);
  const allowed=()=>!editingId && !convertingArrivalId && editingCollection==='games';
  const picture=(row,variant)=>row.id===900006?null:new URL('preview-assets/'+
    (variant==='square'?'garden':row.id<=900003?'lighthouse':'mountains')+'.svg',location.href).href;
  const section=document.createElement('div');section.className='igdb-demo-picker';
  const button=document.createElement('button');button.type='button';button.className='btn btn-ghost';
  button.textContent='Rechercher dans IGDB (démo)';button.setAttribute('aria-controls','igdb-demo-results');
  const status=document.createElement('p');status.className='igdb-demo-status';status.setAttribute('role','status');
  const results=document.createElement('div');results.id='igdb-demo-results';results.className='igdb-demo-results';
  const date=document.createElement('input');date.type='hidden';date.id='f-igdb-demo-release-date';
  section.append(button,status,results,date);
  name.closest('.collection-identity-fields').after(section);
  let selected=null, automatic=new Map(), searchContext='';
  function setField(input,value){
    input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function invalidate(clearArt=true){
    if(clearArt) for(const [input,value] of automatic) if(input.value===value)setField(input,'');
    selected=null;automatic.clear();date.value='';searchContext='';results.replaceChildren();button.removeAttribute('aria-expanded');
  }
  function reset(){
    invalidate(false);status.textContent='Catalogue fictif : « Chroniques du rivage » ou « Les Jardins de verre ».';
    section.classList.toggle('hidden',!allowed());
  }
  function valid(){
    return selected && selected.platform===platform.value && selected.kind===kind.value && sameTitle(name.value,selected.row.name);
  }
  const context=()=>[name.value,platform.value,kind.value].join('\u0000');
  function sync(){
    section.classList.toggle('hidden',!allowed());
    if((selected && !valid()) || (searchContext && searchContext!==context()))resetSelection();
  }
  function resetSelection(){
    invalidate();status.textContent='Catalogue fictif — recherche à relancer.';
  }
  function select(row,id){
    if(!allowed() || id!==platformId() || !matchesKind(row) || searchContext!==context())return;
    invalidate();
    name.value=row.name;
    selected={row,platform:platform.value,kind:kind.value};
    const release=engine.release({release_dates:row.releases},id,'Europe');
    date.value=release?.date||'';
    for(const [input,variant,fit] of [[banner,'banner',$('f-image-fit')],[square,'square',$('f-square-image-fit')]]){
      const value=picture(row,variant);
      if(input && !input.value.trim() && value){
        if(fit) fit.value='contain';
        automatic.set(input,value);setField(input,value);
      }
    }
    const source=release?.date?'Sortie : '+dateFR(release.date)+' · '+(release.region==='Worldwide'?'Monde':release.region):'Date de sortie indisponible';
    status.textContent='Sélection fictive · '+source;
    name.focus({preventScroll:true});
  }
  function search(){
    if(!allowed())return;
    if(selected&&!valid())invalidate();
    results.replaceChildren();
    const id=platformId();
    if(!id){status.textContent='Choisis une plateforme de démo : Switch, Switch 2, DS, PC ou PlayStation 5.';return;}
    const query=name.value.trim();searchContext=context();
    const hits=(query?engine.search(rows,query,id):rows.filter(row=>row.platforms.some(p=>p.id===id))).filter(matchesKind);
    button.setAttribute('aria-expanded',String(!!hits.length));
    status.textContent=hits.length?'Résultats fictifs IGDB :':'Aucun résultat dans cette démo. Saisie manuelle toujours possible.';
    for(const row of hits){
      const choice=document.createElement('button');choice.type='button';choice.className='igdb-demo-result';
      const art=picture(row,'square');
      if(art){const img=document.createElement('img');img.src=art;img.alt='';choice.append(img);}
      const copy=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('small');
      title.textContent=row.name;
      const release=engine.release({release_dates:row.releases},id,'Europe');
      const labels={'Main Game':'Jeu','Remake':'Remake','Expanded Game':'Édition étendue','DLC Add-on':'DLC'};
      detail.textContent=[platform.value,labels[row.kind]||row.kind,release?.date&&dateFR(release.date)].filter(Boolean).join(' · ');
      copy.append(title,detail);choice.append(copy);choice.onclick=()=>select(row,id);results.append(choice);
    }
  }
  button.addEventListener('click',search);
  name.addEventListener('input',()=>{if(!valid())resetSelection();});
  platform.addEventListener('change',()=>{if(!valid())resetSelection();});
  window.RGLIgdbDemo={reset,sync,read:()=>allowed()&&valid()&&date.value?{releaseDate:date.value}:{}};
  reset();
})();
