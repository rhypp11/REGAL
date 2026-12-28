/* Sandbox only: synthetic fixtures or a small encrypted IGDB sample. No OAuth in browser. */
(() => {
  'use strict';
  if(!window.JTD_PREVIEW_MODE || !window.RGL_GALLERY_ENABLED || !window.IGDBPrototype || !window.IGDBFixtures) return;
  const $=id=>document.getElementById(id);
  const name=$('f-nom'), platform=$('f-plateforme'), kind=$('f-content-type');
  const banner=$('f-image'), square=$('f-square-image');
  const engine=window.IGDBPrototype;
  const fixtures=window.IGDBFixtures.map(engine.normalize);
  let rows=fixtures,real=false;
  const sourceLabel=()=>real?'IGDB':'IGDB (démo)';
  const alias=value=>engine.fold(value).replace(/^nintendo (?=switch|ds)/,'').replace(/^pc microsoft windows$|^microsoft windows$/,'pc').replace(/^super nintendo entertainment system$/,'super nintendo').replace(/^nintendo entertainment system$/,'nes');
  const sameTitle=(left,right)=>engine.fold(left)===engine.fold(right);
  const platformId=()=>rows.flatMap(row=>row.platforms).find(p=>alias(p.name)===alias(platform.value))?.id;
  const matchesKind=row=>kind.value==='dlc' ? /dlc|expansion/i.test(row.kind) :
    kind.value==='upgrade' ? /expanded game|upgrade/i.test(row.kind) : !/dlc|expansion/i.test(row.kind);
  const allowed=()=>!editingId && !convertingArrivalId && editingCollection==='games';
  const picture=(row,variant)=>real?(variant==='square'?row.squareCover:row.banner||row.screenshot):row.id===900006?null:new URL('preview-assets/'+
    (variant==='square'?'garden':row.id<=900003?'lighthouse':'mountains')+'.svg',location.href).href;
  const section=document.createElement('div');section.className='igdb-demo-picker';
  const button=document.createElement('button');button.type='button';button.className='btn btn-ghost';
  button.textContent='Rechercher dans IGDB (démo)';button.setAttribute('aria-controls','igdb-demo-results');
  const unlock=document.createElement('button');unlock.type='button';unlock.className='btn btn-ghost';unlock.textContent='Déverrouiller le catalogue IGDB réel';
  const unlockPanel=document.createElement('div');unlockPanel.className='igdb-unlock';unlockPanel.hidden=true;
  const label=document.createElement('label');label.htmlFor='igdb-preview-passphrase';label.textContent='Phrase secrète de la preview';
  const password=document.createElement('input');password.id=label.htmlFor;password.type='password';password.autocomplete='off';
  const confirm=document.createElement('button');confirm.type='button';confirm.className='btn btn-ghost';confirm.textContent='Déverrouiller';
  unlockPanel.append(label,password,confirm);
  const status=document.createElement('p');status.className='igdb-demo-status';status.setAttribute('role','status');
  const results=document.createElement('div');results.id='igdb-demo-results';results.className='igdb-demo-results';
  const card=document.createElement('section');card.className='igdb-selected-card';card.hidden=true;card.setAttribute('aria-label','Jeu rattaché à IGDB');
  const date=document.createElement('input');date.type='hidden';date.id='f-igdb-demo-release-date';
  section.append(unlock,unlockPanel,button,status,results,card,date);
  name.closest('.collection-identity-fields').after(section);
  let selected=null, automatic=new Map(), searchContext='';
  function setField(input,value){
    input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function invalidate(clearArt=true){
    const previous=[...automatic];
    selected=null;automatic.clear();date.value='';searchContext='';results.replaceChildren();button.removeAttribute('aria-expanded');
    card.replaceChildren();card.hidden=true;button.hidden=false;unlock.hidden=false;status.classList.remove('is-announcement');
    if(clearArt) for(const [input,value] of previous) if(input.value===value)setField(input,'');
  }
  function reset(){
    invalidate(false);unlockPanel.hidden=true;password.value='';status.textContent=real?'Catalogue IGDB réel : échantillon de '+rows.length+' notices.':'Catalogue fictif : « Chroniques du rivage » ou « Les Jardins de verre ».';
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
    invalidate();status.textContent=(real?'Catalogue IGDB':'Catalogue fictif')+' — recherche à relancer.';
  }
  const labels={'Main Game':'Jeu','Remake':'Remake','Expanded Game':'Édition étendue','DLC Add-on':'DLC'};
  function renderSelected(row,release){
    const header=document.createElement('div');header.className='igdb-selected-header';
    const linked=document.createElement('strong');linked.textContent='✓ Jeu rattaché · '+sourceLabel();
    const detach=document.createElement('button');detach.type='button';detach.textContent='Dissocier';
    detach.setAttribute('aria-label','Dissocier le jeu IGDB');
    detach.onclick=()=>{resetSelection();status.textContent='Jeu dissocié. Tu peux rechercher à nouveau ou saisir manuellement.';name.focus({preventScroll:true});};
    header.append(linked,detach);
    const main=document.createElement('div');main.className='igdb-selected-main';
    const art=picture(row,'square');
    const visual=document.createElement(art?'img':'span');visual.className='igdb-selected-art';
    if(art){visual.src=art;visual.alt='';}else visual.textContent='Sans visuel';
    const copy=document.createElement('div');copy.className='igdb-selected-copy';
    const title=document.createElement('h4');title.textContent=row.name;copy.append(title);
    const line=value=>{const p=document.createElement('p');p.textContent=value;copy.append(p);};
    line([platform.value,labels[row.kind]||row.kind].join(' · '));
    line(release?.date?'Sortie : '+dateFR(release.date)+' · '+(release.region==='Worldwide'?'Monde':release.region):'Date de sortie indisponible');
    const companies=[...new Set((row.companies||[]).map(company=>company.name).filter(Boolean))];
    if(companies.length)line(companies.join(' · '));
    const parent=rows.find(candidate=>candidate.id===row.parent||candidate.id===row.versionParent);
    if(parent)line('Jeu de référence : '+parent.name);
    main.append(visual,copy);card.replaceChildren(header,main);
    card.hidden=false;button.hidden=true;unlock.hidden=true;unlockPanel.hidden=true;password.value='';status.classList.add('is-announcement');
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
    status.textContent='Jeu rattaché à '+sourceLabel()+' · '+source;
    renderSelected(row,release);
    name.focus({preventScroll:true});
  }
  function search(){
    if(!allowed())return;
    if(selected&&!valid())invalidate();
    results.replaceChildren();
    const id=platformId();
    if(!id){status.textContent=real?'Plateforme absente de cet échantillon IGDB. Saisie manuelle possible.':'Choisis une plateforme de démo : Switch, Switch 2, DS, PC ou PlayStation 5.';return;}
    const query=name.value.trim();searchContext=context();
    const hits=(query?engine.search(rows,query,id):rows.filter(row=>row.platforms.some(p=>p.id===id))).filter(matchesKind);
    button.setAttribute('aria-expanded',String(!!hits.length));
    status.textContent=hits.length?(real?'Résultats IGDB :':'Résultats fictifs IGDB :'):'Aucun résultat dans cet échantillon. Saisie manuelle toujours possible.';
    for(const row of hits){
      const choice=document.createElement('button');choice.type='button';choice.className='igdb-demo-result';
      const art=picture(row,'square');
      if(art){const img=document.createElement('img');img.src=art;img.alt='';choice.append(img);}
      const copy=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('small');
      title.textContent=row.name;
      const release=engine.release({release_dates:row.releases},id,'Europe');
      detail.textContent=[platform.value,labels[row.kind]||row.kind,release?.date&&dateFR(release.date)].filter(Boolean).join(' · ');
      copy.append(title,detail);choice.append(copy);choice.onclick=()=>select(row,id);results.append(choice);
    }
  }
  function switchMode(next){
    invalidate();real=!!next;rows=next||fixtures;unlockPanel.hidden=true;password.value='';
    unlock.textContent=real?'Revenir au catalogue fictif':'Déverrouiller le catalogue IGDB réel';
    button.textContent='Rechercher dans '+sourceLabel();
    status.textContent=real?'Catalogue IGDB réel : échantillon de '+rows.length+' notices.':'Catalogue fictif — recherche à relancer.';
  }
  unlock.onclick=()=>{if(real){switchMode(null);return;}unlockPanel.hidden=!unlockPanel.hidden;if(!unlockPanel.hidden)password.focus();else password.value='';};
  confirm.onclick=async()=>{
    if(!password.value||confirm.disabled)return;
    const passphrase=password.value;password.value='';confirm.disabled=true;
    try{
      const response=await fetch('igdb-preview.enc.json',{cache:'no-store',credentials:'omit'});
      if(!response.ok)throw Error('missing');
      const data=await window.IGDBSecurePreview.open(await response.json(),passphrase);
      if(!allowed()||unlockPanel.hidden)return;
      switchMode(data);
    }catch(error){status.textContent=error.message==='missing'?'Catalogue réel non disponible dans ce build.':error.message==='expired'?'Catalogue expiré. Relancer la preview.':'Déverrouillage impossible. Vérifie la phrase secrète.';}
    finally{confirm.disabled=false;}
  };
  password.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();confirm.click();}});
  button.addEventListener('click',search);
  name.addEventListener('input',()=>{if(!valid())resetSelection();});
  platform.addEventListener('change',()=>{if(!valid())resetSelection();});
  window.RGLIgdbDemo={reset,sync,read:()=>allowed()&&valid()&&date.value?{releaseDate:date.value}:{}};
  reset();
})();
