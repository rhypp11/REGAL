(() => {
  if (!window.RGL_GALLERY_ENABLED) return;
  const nav = document.getElementById('rgl-mobile-nav');
  const overview = document.getElementById('rgl-home-overview');
  const home = document.getElementById('page-home');
  const track = overview.querySelector('.rgl-stat-track');
  const pagination = overview.querySelector('.rgl-stat-pagination');
  const previews = overview.querySelector('.rgl-home-previews');
  const mainTabs = document.querySelectorAll('.topnav-nav .nav-tab:not([data-page="journal"])');
  const listBack = document.getElementById('rgl-home-list-back');
  document.documentElement.classList.add('rgl-redesign');
  nav.classList.remove('hidden');
  overview.classList.remove('hidden');

  function navigate(target){
    const view = navigationSnapshot();
    const board = ['arrivals','wishlist'].includes(target) ? target : null;
    const next = {...view,page:board ? 'home' : target,boardView:board};
    const hash = navigationHash(next);
    if (hash !== location.hash) history.pushState(null,'',hash);
    applyNavigation(next);
    window.scrollTo(0,0);
  }
  const buttons = new Map([...mainTabs].map(source=>{
    const key=source.dataset.page;
    const button=document.createElement('button');
    button.type='button';
    button.append(source.querySelector('svg').cloneNode(true),document.createTextNode(key==='collection' ? 'Collection' : source.textContent.trim()));
    button.onclick=()=>navigate(key);
    nav.append(button);
    return [key,button];
  }));
  listBack.onclick=()=>navigate('home');
  // A desktop return to Accueil also clears a mobile list opened through its direct link.
  mainTabs[0].addEventListener('click',()=>{ if(homeBoardView) navigate('home'); });

  function syncNavigation(){
    const active=navigationPage;
    for(const [key,button] of buttons){
      if (key===active) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
    home.dataset.boardView=homeBoardView || '';
    home.classList.toggle('rgl-home-list',!!homeBoardView);
    listBack.classList.toggle('hidden',!homeBoardView);
    if(homeBoardView && navigationPage==='home') document.title=homeBoardView==='arrivals' ? 'Arrivages' : 'Wishlist';
  }

  const labels=['Collection','Achats','Statuts'];
  let activeSlide=0;
  function updatePagination(){
    const left=track.getBoundingClientRect().left;
    const offsets=[...track.children].map(card=>Math.abs(card.getBoundingClientRect().left-left));
    if(!offsets.length || !track.clientWidth) return;
    activeSlide=offsets.indexOf(Math.min(...offsets));
    [...pagination.children].forEach((button,index)=>button.setAttribute('aria-pressed',String(index===activeSlide)));
  }
  labels.forEach((label,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(index===0));
    button.onclick=()=>track.scrollTo({left:track.children[index].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    pagination.append(button);
  });
  track.addEventListener('scroll',updatePagination,{passive:true});

  function stat(label,value,detail){
    return '<article class="rgl-stat-card"><h2>'+label+'</h2><strong>'+value+'</strong><p>'+detail+'</p></article>';
  }
  function refresh(){
    const games=GAMES.filter(game=>!JTDData.isAddon(game));
    const digital=games.filter(JTDData.isDigital).length;
    const priced=GAMES.filter(game=>game.prix!=null);
    const amounts=new Map();
    for(const game of priced){
      const currency=game.currency || 'EUR';
      amounts.set(currency,(amounts.get(currency) || 0)+game.prix);
    }
    const total=[...amounts].map(([currency,prix])=>escapeHTML(purchaseMoney({currency,prix}))).join(' · ');
    const finished=games.filter(game=>['termine','termine_ailleurs'].includes(getEffectiveStatus(game))).length;
    const stats=stat('Collection',games.length+' jeux',(games.length-digital)+' physiques · '+digital+' numériques')+
      stat('Achats',total || '—',priced.length+' achats avec prix renseigné').replace('</article>','<button type="button" class="rgl-report">Bilan annuel</button></article>')+
      stat('Statuts',finished+' terminés',games.filter(game=>getEffectiveStatus(game)==='a_jouer').length+' à jouer');
    if(track.dataset.content!==stats){
      track.innerHTML=stats;
      track.dataset.content=stats;
      track.querySelector('.rgl-report').onclick=()=>document.getElementById('purchase-report-open')?.click();
      if(track.children[activeSlide]) track.scrollLeft=track.children[activeSlide].offsetLeft;
    }
    previews.replaceChildren(
      renderPreview('Arrivages','arrivals',ARRIVALS,openArrivalModal),
      renderPreview('Wishlist','wishlist',WISHLIST,openWishlistModal)
    );
  }
  function renderPreview(title,key,items,open){
    const section=document.createElement('section');
    const heading=document.createElement('h2');
    const link=document.createElement('button');
    link.type='button';
    link.className='rgl-preview-heading';
    link.textContent=title;
    link.setAttribute('aria-label','Voir tous les '+(key==='arrivals'?'arrivages':'jeux de la wishlist'));
    link.onclick=()=>navigate(key);
    heading.append(link);
    section.append(heading);
    const sorted=[...items].sort((a,b)=>(a.date && a.date!=='TBD'?a.date:'9999').localeCompare(b.date && b.date!=='TBD'?b.date:'9999'));
    for(const item of sorted.slice(0,3)){
      const row=document.createElement('button');
      row.type='button';
      row.className='rgl-preview-row';
      const price=key==='arrivals' && item.prix!=null ? purchaseMoney(item) : '';
      const date=item.date && item.date!=='TBD' ? dateFR(item.date) : '';
      row.innerHTML=boardThumb(item)+'<span class="rgl-preview-copy"><strong>'+escapeHTML(item.nom)+'</strong><span>'+escapeHTML([item.plateforme,price].filter(Boolean).join(' · '))+'</span>'+
        (date?'<small>'+escapeHTML(date)+'</small>':'')+'</span>';
      row.onclick=()=>open(item.id);
      section.append(row);
    }
    if(!sorted.length){
      const empty=document.createElement('p');
      empty.className='rgl-preview-empty';
      empty.textContent=key==='arrivals' ? 'Aucun arrivage prévu' : 'La wishlist est vide';
      section.append(empty);
    }
    return section;
  }
  window.RGLHome={refresh,syncNavigation};
  if(IS_PREVIEW_MODE){
    const sync=document.getElementById('cloud-sync-status');
    sync.textContent='Sync locale';
    sync.title='Sandbox : sauvegarde locale sur cet appareil';
    sync.classList.remove('hidden');
    refresh();
    syncNavigation();
  }
})();
