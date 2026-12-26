(() => {
  if (!window.RGL_GALLERY_ENABLED) return;
  const nav = document.getElementById('rgl-mobile-nav');
  const overview = document.getElementById('rgl-home-overview');
  const home = document.getElementById('page-home');
  const track = overview.querySelector('.rgl-stat-track');
  const pagination = overview.querySelector('.rgl-stat-pagination');
  const previews = overview.querySelector('.rgl-home-previews');
  const mainTabs = document.querySelectorAll('.topnav-nav .nav-tab:not(.hidden)');
  const listBack = document.getElementById('rgl-home-list-back');
  const homeTitle = home.querySelector('.home-title-row h1');
  const boardTitles = {arrivals:'Arrivages', wishlist:'Catalogue des sorties'};
  const releaseHeading=home.querySelector('#home-boards .board.wishlist .board-head h2');
  if(releaseHeading) releaseHeading.lastChild.textContent=boardTitles.wishlist;
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  const calendar = icon('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>');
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
    homeTitle.textContent = boardTitles[homeBoardView] || 'Accueil';
    if(homeBoardView && navigationPage==='home') document.title=homeTitle.textContent;
  }

  const labels=['Collection','Achats',window.REGAL_JOURNAL_ENABLED?'Journal':'Statuts'];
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

  function stat(label,symbol,value,detail,action=''){
    return '<article class="rgl-stat-card"><header><h2>'+symbol+label+'</h2>'+action+'</header>'+value+detail+'</article>';
  }
  function spending(purchases){
    return '<span>'+escapeHTML(purchaseMoney({prix:JTDData.purchaseTotal(purchases)}))+'</span>';
  }
  function breakdown(entries){
    const segments=entries.filter(entry=>entry.count>0).map(entry=>
      '<span style="flex:'+entry.count+';background:'+entry.color+'"></span>').join('');
    const legend=entries.map(entry=>'<div><dt><i style="background:'+entry.color+'" aria-hidden="true"></i>'+entry.label+'</dt><dd>'+entry.count+'</dd></div>').join('');
    return '<div class="rgl-stat-bar" aria-hidden="true">'+segments+'</div><dl class="rgl-stat-legend">'+legend+'</dl>';
  }
  const boards=document.getElementById('home-boards');
  const arrivalsBoard=document.getElementById('arrivals-board');
  const center=document.createElement('div');center.className='rgl-dashboard-main';
  boards.insertBefore(center,arrivalsBoard);center.append(arrivalsBoard);
  const desktopPlaying=document.createElement('section');desktopPlaying.className='rgl-dashboard-activity';
  const desktopRecent=document.createElement('section');desktopRecent.className='rgl-dashboard-activity';
  center.prepend(desktopPlaying);center.append(desktopRecent);
  function activity(section,title,items,action){
    section.replaceChildren();
    section.classList.toggle('rgl-dashboard-gallery',title==='Derniers achats');
    section.classList.toggle('rgl-dashboard-playing',title==='En cours');
    const header=document.createElement('header'),heading=document.createElement('h2'),link=document.createElement('button');
    heading.textContent=title;link.type='button';link.className='rgl-report';link.textContent='Tout voir';link.onclick=action;header.append(heading,link);section.append(header);
    const list=document.createElement('div');list.className='rgl-dashboard-tiles';
    for(const item of items){
      const button=document.createElement('button');button.type='button';button.className='rgl-dashboard-tile';
      const copy=document.createElement('span');copy.innerHTML='<strong>'+escapeHTML(item.name||'')+'</strong>'+(item.platform?'<small class="rgl-activity-platform">'+getPlatformOptionIconHtml(item.platform)+'<span>'+escapeHTML(item.platform)+'</span></small>':'');
      button.innerHTML=item.art;button.append(copy);button.onclick=item.open;list.append(button);
    }
    if(!items.length){const empty=document.createElement('p');empty.className='rgl-preview-empty';empty.textContent='Aucun jeu à afficher.';list.append(empty);}
    section.append(list);return section;
  }
  function refresh(){
    const games=GAMES.filter(game=>!JTDData.isAddon(game));
    const digital=games.filter(JTDData.isDigital).length;
    const pricedPurchases=games=>JTDData.uniquePurchases(games).filter(purchase=>purchase.prix!=null);
    const priced=pricedPurchases(GAMES);
    const spendingBySupport=[[false,'Physique'],[true,'Numérique']].map(([digital,label])=>{
      const purchases=pricedPurchases(GAMES.filter(game=>JTDData.isDigital(game)===digital));
      const kind=digital ? 'digital' : 'physical';
      return '<div><dt>'+MEDIA_ICONS[kind]+label+' <small>'+purchases.length+' avec prix</small></dt><dd>'+spending(purchases)+'</dd></div>';
    }).join('');
    const counts=new Map();
    const completed=games.filter(game=>{
      const status=getEffectiveStatus(game);
      const key=status || '';
      counts.set(key,(counts.get(key) || 0)+1);
      return status==='termine' || status==='termine_ailleurs';
    });
    const completedDigital=completed.filter(JTDData.isDigital).length;
    const formats=(count,digitalCount)=>[
      {label:'Physique',count:count-digitalCount,color:'var(--teal)'},
      {label:'Numérique',count:digitalCount,color:'var(--status-multi)'}
    ];
    const contentTypes=[
      {label:'DLC',count:GAMES.filter(JTDData.isDLC).length,color:'var(--arrival)'},
      {label:'Mises à niveau',count:GAMES.filter(game=>game.contentType==='upgrade').length,color:'var(--wishlist)'}
    ];
    const statuses=[...STATUS_OPTIONS,{label:'Sans statut',key:'',color:'var(--ui-text-muted)'}]
      .map(status=>({...status,count:counts.get(status.key) || 0})).filter(status=>status.count);
    const journalSummary=window.RGLHomeSummary?.();
    const stats=stat('Collection',icon('<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>'),
      '<strong class="rgl-stat-total">'+games.length+'</strong><span class="rgl-stat-caption">Jeux possédés</span>',breakdown(formats(games.length,digital))+
        '<h3>Contenus additionnels</h3>'+breakdown(contentTypes))+
      stat('Achats',icon('<path d="M4 8h16l1 13H3L4 8Zm4 0V6a4 4 0 0 1 8 0v2"/>'),
        '<strong class="rgl-spending-total">'+spending(priced)+'</strong>',
        '<dl class="rgl-spending-support">'+spendingBySupport+'</dl>','<button type="button" class="rgl-report">Bilan annuel</button>')+
      stat(journalSummary?'Journal · '+journalSummary.year:'Statuts',icon('<path d="M4 4v16h16M8 15v-3m5 3V8m5 7V5"/>'),
        '<strong class="rgl-stat-total">'+(journalSummary?journalSummary.completed:completed.length)+'</strong><span class="rgl-stat-caption">Jeux terminés</span>',
        journalSummary?'<dl class="rgl-stat-legend rgl-journal-home-counts"><div><dt>En cours</dt><dd>'+journalSummary.playing+'</dd></div><div><dt>À faire</dt><dd>'+journalSummary.backlog+'</dd></div></dl>':(statuses.length ? breakdown(statuses) : '<p>Aucun statut à afficher</p>'),journalSummary?'<button type="button" class="rgl-report rgl-stat-journal-link">Journal</button>':'');
    if(track.dataset.content!==stats){
      track.innerHTML=stats;
      track.dataset.content=stats;
      track.querySelector('.rgl-report').onclick=()=>document.getElementById('purchase-report-open')?.click();
      const journalLink=track.querySelector('.rgl-stat-journal-link');if(journalLink)journalLink.onclick=()=>navigate('journal');
      if(track.children[activeSlide]) track.scrollLeft=track.children[activeSlide].offsetLeft;
    }
    const playing=window.RGLHomePlaying?.() || [];
    const recent=[...games].filter(game=>JTDData.purchaseInfo(game).date).sort((a,b)=>String(JTDData.purchaseInfo(b).date).localeCompare(String(JTDData.purchaseInfo(a).date))).slice(0,4).map(game=>({name:game.nom,platform:game.plateforme,art:boardThumb(game,true),open:()=>openModal(game.id)}));
    activity(desktopPlaying,'En cours',playing,()=>navigate('journal'));
    activity(desktopRecent,'Derniers achats',recent,()=>navigate('collection'));
    const mobilePlaying=document.createElement('section');mobilePlaying.className='rgl-dashboard-activity';
    const mobileRecent=document.createElement('section');mobileRecent.className='rgl-dashboard-activity';
    previews.replaceChildren(
      activity(mobilePlaying,'En cours',playing,()=>navigate('journal')),
      renderPreview('Arrivages','arrivals',ARRIVALS,openArrivalModal),
      activity(mobileRecent,'Derniers achats',recent,()=>navigate('collection')),
      renderPreview(boardTitles.wishlist,'wishlist',wishlistForHome(),id=>window.openJournalRelease?.(id)||openWishlistModal(id))
    );
  }
  function renderPreview(title,key,items,open){
    const section=document.createElement('section');
    section.className='rgl-preview-'+key;
    const heading=document.createElement('h2');
    const link=document.createElement('button');
    link.type='button';
    link.className='rgl-preview-heading';
    const symbol=document.querySelector('#home-boards .'+key+' .board-head-icon').cloneNode(true);
    const label=document.createElement('span');
    label.textContent=title;
    link.append(symbol,label);
    link.setAttribute('aria-label','Voir tous les '+(key==='arrivals'?'arrivages':'jeux de la wishlist'));
    link.onclick=()=>navigate(key);
    heading.append(link);
    section.append(heading);
    const isArrivals = key === 'arrivals';
    const dateKey = item => parseWishlistDate(item.date).key;
    const today = new Intl.DateTimeFormat('sv-SE').format(new Date());
    const dateOrder = item => {
      const parsed = parseWishlistDate(item.date);
      if(parsed.priority > 0) return 2;
      return parsed.key >= today ? 0 : 1;
    };
    const sorted = [...items].sort((a,b) => isArrivals
      ? dateOrder(a)-dateOrder(b) || (dateOrder(a) === 1 ? dateKey(b).localeCompare(dateKey(a)) : dateKey(a).localeCompare(dateKey(b)))
      : (a.date && a.date !== 'TBD' ? a.date : '9999').localeCompare(b.date && b.date !== 'TBD' ? b.date : '9999'));
    for(const item of sorted.slice(0,isArrivals ? 2 : 3)){
      const row=document.createElement('button');
      row.type='button';
      row.className='rgl-preview-row';
      const date=item.date && item.date!=='TBD' ? dateFR(item.date) : '';
      if(isArrivals){
        row.innerHTML=arrivalCardContentHtml(item,items.some(other=>other.id!==item.id && other.nom===item.nom && other.plateforme===item.plateforme));
      } else {
        row.innerHTML=boardThumb(item,true)+'<span class="rgl-preview-copy"><strong>'+escapeHTML(item.nom)+'</strong><small class="rgl-preview-platform">'+getPlatformOptionIconHtml(item.plateforme)+escapeHTML(item.plateforme)+'</small>'+
          (date?'<small>'+calendar+escapeHTML(date)+'</small>':'')+wishlistTagsHtml(item)+'</span>';
      }
      row.onclick=()=>open(item.id);
      section.append(row);
    }
    if(!sorted.length){
      const empty=document.createElement('p');
      empty.className='rgl-preview-empty';
      empty.textContent=key==='arrivals' ? 'Aucun arrivage prévu' : 'Aucune sortie dans le catalogue';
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
