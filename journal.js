/* The active journal is a versioned entry in the private backup archive. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = escapeHTML;
  const marker = entry => entry?.regalJournal === 2;
  const formats = {physical:'Physique', digital:'Numérique', extension:'Extension'};
  const modes = {solo:'Solo', local:'Coop locale', online:'Coop en ligne'};
  const access = {owned:'Possédé', subscription:'Abonnement', loan:'Prêt', family:'Partage familial', emulation:'Émulation'};
  const completions = {finished:'Fini', hundred:'100 % en jeu', achievements:'Tous les succès'};
  const feelings = {bad:'💩', neutral:'😐', okay:'👍', love:'❤️', gem:'💎'};
  const ratings = ['','D','C','B','A','S','S+'];
  const criteria = ['Histoire','Gameplay','Visuel','Durée de vie','Musique'];
  const today = () => new Intl.DateTimeFormat('sv-SE').format(new Date());
  const previewEntries = [
    {id:'journal-demo-1',group:'completed',name:'Les Jardins d’Aster',platform:'Switch 2',date:'2026-03-21',format:'physical',mode:'solo',completion:'finished',notes:['A','S','S','A','S+'],feeling:'gem',comment:'La musique du dernier chapitre.'},
    {id:'journal-demo-2',group:'completed',name:'Chroniques du phare',platform:'PC',date:'2022-08-15',estimated:true,format:'digital',mode:'online',completion:'hundred',notes:['','A','S','B','A'],feeling:'love'},
    {id:'journal-demo-3',group:'playing',name:'Échos de cristal',platform:'PC',format:'digital'},
    {id:'journal-demo-4',group:'backlog',name:'Les Montagnes d’Ambre',platform:'Switch 2',precision:'Suggéré par Camille',format:'physical'},
    {id:'journal-demo-5',group:'release',name:'La Traversée de Solaria',platform:'PC',date:'2027-02-12',format:'digital'}
  ].map((entry,index)=>({...entry,image:new URL('preview-assets/'+['garden','lighthouse','mountains'][index%3]+'.svg',location.href).href}));

  if(window.RGL_GALLERY_ENABLED){
    const year=today().slice(0,4);
    const art=name=>new URL('preview-assets/'+name+'.svg',location.href).href;
    previewEntries[0].date=year+'-10-28';
    previewEntries.push(
      {id:'journal-demo-orbital',group:'completed',name:'Les Échos du rivage',platform:'PC',date:year+'-10-12',squareImage:art('lighthouse'),format:'digital',access:'family',completion:'hundred',feeling:'love',replayed:true},
      {id:'journal-demo-arch',group:'completed',name:'L’Observatoire du bout du monde',platform:'PlayStation 5',date:year+'-08-19',squareImage:art('mountains'),format:'physical',access:'owned',completion:'achievements',feeling:'okay'},
      {id:'journal-demo-loose',group:'completed',name:'La Forêt oubliée',platform:'Switch 2',date:year+'-01-01',yearOnly:true,squareImage:art('garden'),format:'digital',completion:'finished',feeling:'gem'},
      {id:'journal-demo-cairn',group:'backlog',name:'La Traversée des cairns',platform:'PlayStation 5',squareImage:art('mountains'),precision:'Proposé par Alexis'}
    );
  }
  function records(){
    const active = LEGACY_JOURNAL.find(marker);
    if(active && !Array.isArray(active.entries)) return [];
    return active?.entries ?? (IS_PREVIEW_MODE ? previewEntries : []);
  }
  const linkedPurchase = entry => entry.collectionId && GAMES.find(game => game.id === entry.collectionId && game.contentType !== 'upgrade');
  const withPurchaseIdentity = entry => entry && JTDData.journalPurchaseIdentity(entry,linkedPurchase(entry));
  window.getJournalExportEntries=()=>records().map(withPurchaseIdentity);
  if(!JOURNAL_ENABLED) return;
  const redesign = window.RGL_GALLERY_ENABLED;
  if(redesign){
    $('journal-side').classList.add('sidebar');
    const legacyCalendar=document.querySelector('[data-journal-panel="release"]');
    legacyCalendar.classList.add('hidden');

    const catalogue=$('journal-catalogue');
    catalogue.classList.remove('hidden');
    catalogue.dataset.journalPanel='release';
    document.querySelector('[data-journal-tab=backlog]').lastChild.textContent='À jouer';
  }

  let indexedArchive, completionsByPurchase;
  window.getLinkedJournalCompletion = id => {
    if(!completionsByPurchase || indexedArchive !== LEGACY_JOURNAL){
      indexedArchive = LEGACY_JOURNAL;
      completionsByPurchase = new Map();
      for(const entry of records()){
        if(entry?.group !== 'completed' || !entry.collectionId || !validDay(entry.date)) continue;
        const earlier = completionsByPurchase.get(entry.collectionId);
        if(!earlier || earlier.date <= entry.date) completionsByPurchase.set(entry.collectionId,entry);
      }
    }
    const entry = completionsByPurchase.get(id);
    return entry && {id:entry.id,date:dateLabel(entry),result:completions[entry.completion] || completions.finished};
  };
  window.hasHistoricalJournalRelease=item=>{
    const archive=LEGACY_JOURNAL.find(marker);
    if(!Array.isArray(archive?.entries)) return false;
    const key=JTDData.importKey(item);
    if(WISHLIST.filter(candidate=>JTDData.importKey(candidate)===key).length!==1) return false;
    return archive.entries.some(entry=>entry?.group==='release' && entry.name && entry.platform &&
      JTDData.importKey({nom:entry.name,plateforme:entry.platform})===key);
  };
  window.getJournalReleases=()=>records().filter(entry=>entry?.group==='release').map(entry=>({id:entry.id,nom:entry.name,plateforme:entry.platform,image:entry.image,squareImage:entry.squareImage,nintendoTitleId:entry.nintendoTitleId,imageFit:entry.imageFit,date:entry.date}));
  const searchLocations={completed:'Terminé',playing:'En cours',backlog:'À faire',release:'Sorties'};
  window.getJournalSearchEntries=()=>records().filter(entry=>entry && Object.hasOwn(searchLocations,entry.group)).map(withPurchaseIdentity).map(entry=>({
    id:entry.id,nom:entry.name,plateforme:entry.platform,searchSupport:formats[entry.format]||'',location:searchLocations[entry.group]
  }));
  window.openJournalEntry=id=>{
    const entry=records().find(item=>item?.id===id && Object.hasOwn(searchLocations,item.group));
    if(entry && redesign && entry.group==='release'){
      const legacy=archivedRelease(entry);
      const item=WISHLIST.find(current=>JTDData.importKey(current)===JTDData.importKey(legacy));
      openReleaseSheet(item||legacy);
    }else if(entry) detail(entry);
  };
  function commit(next){
    const active = LEGACY_JOURNAL.find(marker);
    if(active && !Array.isArray(active.entries)) throw Error('Le journal enregistré est illisible.');
    const entries=JSON.parse(JSON.stringify(next));
    const journal = [...LEGACY_JOURNAL.filter(entry=>!marker(entry)),{regalJournal:2,entries}];
    JTDData.assertCloudSize({...buildBackupPayload().data,journal,shareToken:SHARE_TOKEN,updatedAt:Date.now()});
    if(IS_PREVIEW_MODE) savePreviewData({journal});
    else accountStorage.atomicWrite([[LEGACY_JOURNAL_KEY,JSON.stringify(journal)]]);
    LEGACY_JOURNAL = journal;
    if(navigationPage === 'collection') window.render();
    window.JTDDataChanged?.();
  }
  function dateLabel(entry,short=false){
    if(typeof entry.date !== 'string' || !entry.date) return 'À annoncer';
    if(entry.date==='TBD') return 'TBD';
    if(entry.yearOnly) return '≈ '+entry.date.slice(0,4);
    if(entry.date.length===4) return entry.date;
    const [year,month,day] = entry.date.split('-');
    if(entry.estimated) return '≈ '+MONTH_NAMES_FULL[Number(month)-1]+(short?'':' '+year);
    if(!day || short) return MONTH_NAMES_FULL[Number(month)-1]+(short?'':' '+year);
    return Number(day)+' '+MONTH_NAMES_FULL[Number(month)-1]+' '+year;
  }
  function score(value,criterion){
    return '<span class="journal-grade" data-grade="'+esc(value||'')+'" title="'+esc(criterion+': '+(value||'Sans note'))+'">'+esc(value||'–')+'</span>';
  }
  const bubble='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
  const isMultiplayer=entry=>entry.multiplayer ?? ['local','online'].includes(entry.mode);
  const accessLabel=entry=>entry.access&&entry.access!=='owned'
    ? [access[entry.access],entry.access==='subscription'?entry.service:''].filter(Boolean).join(' · ') : '';
  const completionIcons={
    finished:'<path d="m5 12 4 4L19 6"/>',
    hundred:'<path d="M6 18 18 6"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>',
    achievements:'<path d="M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H5v2a3 3 0 0 0 3 3m8-5h3v2a3 3 0 0 1-3 3m-4 3v5m-4 0h8"/>'
  };
  function completionBadge(value, compact=false){
    const key=Object.hasOwn(completions,value)?value:'finished';
    const label=compact ? ({hundred:'100%',achievements:'Succès'})[key] || completions[key] : completions[key];
    return '<span class="journal-completion-badge" title="'+completions[key]+'" data-completion="'+key+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+completionIcons[key]+'</svg>'+label+'</span>';
  }
  function gameThumb(entry,preferSquare=false){
    return boardThumb({nom:entry.name,plateforme:entry.platform,image:entry.image,squareImage:entry.squareImage,squareImageFit:entry.squareImageFit,nintendoTitleId:entry.nintendoTitleId,imageFit:entry.imageFit},preferSquare);
  }
  function day(entry){
    if(entry.estimated) return '<span class="calendar-day calendar-day-loose" title="Date approximative" aria-label="Date approximative"><strong>≈</strong></span>';
    return calendarDayHtml(entry.date).replace('<div ', '<div aria-label="'+esc(dateLabel(entry))+'" ');
  }
  function rowTags(entry){
    const tags=[];
    if(linkedPurchase(entry)) tags.push(['Collection','']);
    if(formats[entry.format]) tags.push([formats[entry.format],'']);
    if(modes[entry.mode]) tags.push([modes[entry.mode],'']);
    if(accessLabel(entry)) tags.push([accessLabel(entry),accessIcons[entry.access]]);
    if(entry.replayed) tags.push(['Rejoué',replayIcon]);
    const dateTitle=entry.estimated||entry.yearOnly?'Date de complétion approximative':'Date de complétion';
    return '<span class="journal-tags">'+tags.map(([label,icon])=>
      '<span class="journal-tag">'+(icon||'')+esc(label)+'</span>').join('')+
      '<span class="journal-tag journal-completion-date" title="'+dateTitle+'">'+esc(dateLabel(entry))+'</span></span>';
  }
  const collectionIcon=document.querySelector('.nav-tab[data-page=collection] svg').outerHTML;
  const collectionMark='<span class="journal-collection-mark" title="Collection" aria-label="Collection">'+collectionIcon+'</span>';
  function experienceRow(entry,platform){
    const support=MEDIA_ICONS[entry.format==='extension'?'dlc':entry.format];
    const accessType=entry.access==='owned'?'':entry.access;
    const icon=(label,markup)=>markup?'<span title="'+esc(label)+'" aria-label="'+esc(label)+'">'+markup+'</span>':'';
    const meta=icon(formats[entry.format],support)+(linkedPurchase(entry)?collectionMark:'')+icon(accessLabel(entry),accessIcons[accessType])+
      (entry.replayed?icon('Replay',replayIcon):'')+
      (isMultiplayer(entry)?icon('Multijoueur',multiplayerIcon):'');
    const exact=/^\d{4}-\d{2}-\d{2}$/.test(entry.date) && !entry.estimated && !entry.yearOnly;
    const date=exact?String(Number(entry.date.slice(8,10))):'';
    const month=exact?MONTH_NAMES_FULL[Number(entry.date.slice(5,7))-1]?.slice(0,3):'';
    const feeling=feelings[entry.feeling] || '';
    return '<button type="button" class="journal-row journal-completion-row" data-journal-entry="'+esc(entry.id)+'">'+
      '<span class="journal-experience-date" title="'+esc(dateLabel(entry))+'"><strong aria-hidden="true">'+date+'</strong>'+(month?'<small aria-hidden="true">'+esc(month)+'.</small>':'')+'<span class="sr-only">'+esc(dateLabel(entry))+'</span></span>'+
      gameThumb(entry,true)+'<span class="journal-title"><strong>'+esc(entry.name)+'</strong>'+platform+
      '<span class="journal-experience-icons">'+meta+'</span></span>'+
      '<span class="journal-row-status">'+
      (entry.comment?'<span class="journal-comment-mark" title="Avec commentaire" aria-label="Avec commentaire">'+bubble+'</span>':'<span></span>')+
      '<span class="journal-feeling">'+feeling+'</span>'+completionBadge(entry.completion,true)+'</span></button>';
  }
  function row(entry){
    const done = entry.group === 'completed';
    const tracked = entry.group === 'release';
    const scheduled = tracked && !entry.estimated && !entry.yearOnly && validDay(entry.date);
    const platform='<small class="journal-row-platform">'+
      (entry.platform?getPlatformOptionIconHtml(entry.platform)+'<span class="journal-platform-name">'+esc(entry.platform)+'</span>':'')+
      (entry.recommendedBy || entry.precision?'<span class="journal-row-precision">'+esc(entry.recommendedBy?'Recommandé par '+entry.recommendedBy:entry.precision)+'</span>':'')+'</small>';
    if(done && redesign) return experienceRow(entry,platform);
    const status=done?'<span class="journal-row-status">'+completionBadge(entry.completion,redesign)+(entry.feeling?'<span class="journal-feeling">'+esc(feelings[entry.feeling]||'')+'</span>':'')+
      (entry.comment?'<span class="journal-comment-mark" title="Avec commentaire" aria-label="Avec commentaire">'+bubble+'</span>':'')+'</span>':'';
    return '<button type="button" class="journal-row'+(done?' journal-completion-row':tracked?' journal-release-row':'')+'" data-journal-entry="'+esc(entry.id)+'"'+(['playing','backlog'].includes(entry.group)?' draggable="true" title="Glisser pour déplacer le jeu"':'')+'>'+
      (scheduled?day(entry):'')+
      gameThumb(entry,redesign)+'<span class="journal-title"><strong>'+esc(entry.name)+'</strong>'+(!done?platform:'')+
      (!done&&linkedPurchase(entry)?(redesign?collectionMark:'<small class="journal-tag">Collection</small>'):'')+
      (tracked&&!scheduled?'<small class="journal-release-date">'+esc(dateLabel(entry))+'</small>':'')+'</span>'+
      (done?'<span class="journal-row-meta">'+platform+status+'</span>'+rowTags(entry):'')+'</button>';
  }
  function calendar(entries,groupBy){
    const groups = new Map();
    for(const entry of entries){
      const group=groupBy(entry);
      if(!groups.has(group.key)) groups.set(group.key,{...group,items:[]});
      groups.get(group.key).items.push(entry);
    }
    if(!groups.size) return '';
    return '<div class="journal-calendar-table">'+[...groups.values()].map(group=>'<section class="journal-calendar"'+(group.color?' style="--calendar-accent:'+group.color+'"':'')+'>'+
      calendarGroupHtml(group.label,group.year||'',group.color,!group.color)+group.items.map(row).join('')+'</section>').join('')+'</div>';
  }
  function completedGroup(entry){
    if(entry.yearOnly || /^\d{4}$/.test(entry.date)) return {key:'year',label:'Mois inconnu'};
    const month=Number(entry.date.slice(5,7))-1;
    return {key:entry.date.slice(0,7),label:MONTH_NAMES_FULL[month]||'Date inconnue',year:entry.date.slice(0,4),color:MONTH_COLORS[month]};
  }
  function releaseSortKey(entry){
    const date = String(entry.date || '');
    if(/^\d{4}$/.test(date)) return date + '-99';
    return /^\d{4}-(?:0[1-9]|1[0-2])(?:-\d{2})?$/.test(date) ? date : '\uffff';
  }
  function releaseGroup(entry){
    const value=String(entry.date||'');
    const month=/^\d{4}-(?:0[1-9]|1[0-2])(?:-\d{2})?$/.test(value)?Number(value.slice(5,7))-1:-1;
    if(month>=0) return {key:value.slice(0,7),label:MONTH_NAMES_FULL[month],year:value.slice(0,4),color:MONTH_COLORS[month]};
    const label=/^\d{4}$/.test(value)?value:'TBD';
    return {key:label,label};
  }
  const statIcon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  const modeIcons={
    solo:statIcon('<circle cx="12" cy="8" r="3"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/>'),
    local:statIcon('<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M9 21h6m-3-4v4"/>'),
    online:statIcon('<path d="M4 9a12 12 0 0 1 16 0M7 12a8 8 0 0 1 10 0m-7 3a4 4 0 0 1 4 0m-2 3h.01"/>')
  };
  const replayIcon=statIcon('<path d="M5 10a7 7 0 1 1 1 7M5 5v5h5"/>');
  const multiplayerIcon=statIcon('<path d="M4 9a12 12 0 0 1 16 0M7 12a8 8 0 0 1 10 0m-7 3a4 4 0 0 1 4 0m-2 3h.01"/>');
  const accessIcons={
    owned:statIcon('<path d="M4 8h16v12H4zM3 4h18v4H3zm7 8h4"/>'),
    subscription:statIcon('<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M4 10h16m-6 5h3"/>'),
    loan:statIcon('<path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/>'),
    family:statIcon('<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>'),
    emulation:statIcon('<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M9 21h6m-3-4v4"/>')
  };
  function completionHero(entries,mode='desktop'){
    const counts={finished:0,hundred:0,achievements:0};
    for(const entry of entries) counts[Object.hasOwn(counts,entry.completion)?entry.completion:'finished']++;
    return '<div class="journal-stats-total'+(mode==='mobile'?' journal-stats-current':'')+'">'+
      '<div class="journal-stats-number"><strong>'+entries.length+'</strong><span>Terminés</span></div><div class="journal-stats-breakdown">'+
      ['Fini','100 %','Succès'].map((label,index)=>'<div><b style="color:'+['var(--status-done)','var(--amber)','var(--status-multi)'][index]+'">'+counts[Object.keys(counts)[index]]+'</b><small>'+label+'</small></div>').join('')+'</div></div>';
  }
  const ratingIcons=[
    statIcon('<path d="M4 5h16v11H9l-5 4z"/>'),
    statIcon('<path d="M6 8h12a4 4 0 0 1 3 6l-1 2a2 2 0 0 1-3 1l-3-2h-4l-3 2a2 2 0 0 1-3-1l-1-2a4 4 0 0 1 3-6zM7 10v4m-2-2h4m7 0h.01m2-2h.01"/>'),
    accessIcons.emulation,
    statIcon('<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 10h16"/>'),
    statIcon('<path d="M9 18V5l11-2v13M9 6l11-2"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>')
  ];
  function ratingOptions(name,label,options,selected,icon=''){
    return '<fieldset class="journal-rating-options"><legend>'+icon+esc(label)+'</legend>'+
      '<div class="journal-rating-buttons" style="--options:'+options.length+'">'+options.map(([value,text])=>
        '<label><input type="radio" name="'+name+'" value="'+esc(value)+'"'+(selected===value?' checked':'')+
        (value?'':' aria-label="Non renseigné"')+'><span>'+esc(text)+'</span></label>'
      ).join('')+'</div></fieldset>';
  }
  function stats(entries){
    const countBy=(key,items=entries)=>{
      const counts=new Map();
      for(const entry of items){
        const value=entry[key]??(key==='access'?'owned':'');
        if(value) counts.set(value,(counts.get(value)||0)+1);
      }
      return counts;
    };
    const stat=(label,count,graphic='')=>'<div class="journal-stat"><span>'+graphic+esc(label)+'</span><b>'+count+'</b></div>';
    const section=(label,html)=>'<section class="journal-stat-section"><h3>'+label+'</h3>'+html+'</section>';
    const counts=countBy('completion'), total=entries.length;
    const colors=['var(--status-done)','var(--amber)','var(--status-multi)'];
    let start=0;
    const gradient=Object.keys(completions).map((key,index)=>{
      const end=start+(total?(counts.get(key)||0)/total*100:0);
      const part=colors[index]+' '+start+'% '+end+'%';
      start=end;
      return part;
    });
    const ring='<div class="home-completion-ring journal-stat-ring" style="background:'+
      (total?'conic-gradient('+gradient.join(',')+',var(--ui-border) '+start+'% 100%)':'var(--ui-border)')+
      '"><span><strong>'+total+'</strong><small>Total</small></span></div>';
    const platforms=[...countBy('platform')].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')).map(([name,count])=>{
      const logo=safeURL(getPlatformLogo(name),true);
      const graphic=logo?'<img src="'+esc(logo)+'" alt="">':'<i style="background:'+esc(getPlatformColor(name))+'"></i>';
      const label=stat(name,count,graphic);
      return redesign ? '<div class="journal-platform-stat">'+label+
        '<span class="journal-stat-bar" aria-hidden="true"><i style="width:'+(count/total*100)+'%;background:'+esc(getPlatformColor(name))+'"></i></span></div>' : label;
    }).join('');
    const formatCount=countBy('format'), accessCount=countBy('access'), feelingCount=countBy('feeling');
    const breakdown=Object.entries(completions).map(([key,label],index)=>stat(label,counts.get(key)||0,'<i style="background:'+colors[index]+'"></i>')).join('');
    const hero=redesign?completionHero(entries):ring+breakdown;
    return section('Complétions',hero)+
      section('Plateformes',platforms||'<p class="journal-empty">Aucune plateforme.</p>')+
      section('Supports',Object.entries(formats).map(([key,label])=>stat(label,formatCount.get(key)||0,MEDIA_ICONS[key==='extension'?'dlc':key])).join(''))+
      section('Accès',Object.entries(access).map(([key,label])=>stat(label,accessCount.get(key)||0,accessIcons[key])).join(''))+
      (redesign ? section('Expériences',stat('Replays',entries.filter(e=>e.replayed).length,replayIcon)+
        stat('Multijoueur',entries.filter(isMultiplayer).length,multiplayerIcon))+
        section('Abonnements',[...countBy('service',entries.filter(e=>e.access==='subscription'))].map(([label,count])=>stat(label,count,accessIcons.subscription)).join('') || '<p class="journal-empty">Aucun abonnement.</p>')+
        section('Ressentis',Object.entries(feelings).map(([key,emoji])=>stat(emoji,feelingCount.get(key)||0)).join('')) : '');
  }
  function completedExperiences(entries){
    return entries.filter(entry=>entry?.group==='completed' && /^\d{4}(?:-\d{2}){0,2}$/.test(entry.date));
  }
  function reportYears(entries){
    return [...new Set([today().slice(0,4),...entries.map(entry=>entry.date.slice(0,4))])].sort().reverse();
  }
  function reportChart(entries,period,years){
    const periods=period==='all'
      ? [...years].reverse().map(year=>[year,year])
      : MONTH_NAMES_FULL.map((month,index)=>[period+'-'+String(index+1).padStart(2,'0'),month]);
    const counts=new Map(periods.map(([key])=>[key,0]));
    for(const entry of entries){
      if(period!=='all' && entry.yearOnly) continue;
      const key=entry.date.slice(0,period==='all'?4:7);
      if(counts.has(key)) counts.set(key,counts.get(key)+1);
    }
    const max=Math.max(1,...counts.values());
    return '<ol class="journal-report-chart">'+periods.map(([key,label],index)=>{
      const count=counts.get(key);
      const color=period==='all'?'var(--ui-accent)':MONTH_COLORS[index];
      return '<li><span>'+label+'</span><span class="journal-report-track" aria-hidden="true"><i style="--bar:'+color+';width:'+count/max*100+'%"></i></span><b>'+count+'</b></li>';
    }).join('')+'</ol>';
  }
  function openReport(){
    const entries=completedExperiences(records().map(withPurchaseIdentity));
    const years=reportYears(entries);
    show('Bilan détaillé','<div class="journal-report"><label for="journal-report-period">Période</label>'+
      '<select id="journal-report-period"></select><section aria-labelledby="journal-report-chart-heading">'+
      '<h3 id="journal-report-chart-heading"></h3><div id="journal-report-chart"></div></section>'+
      '<div class="journal-report-stats" id="journal-report-stats"></div><section><h3>Rétrospective</h3>'+
      '<div id="journal-report-retrospective"></div></section></div>',{viewing:true,report:true});
    const control=$('journal-report-period');
    control.replaceChildren(...years.map(year=>new Option(year,year)),new Option('Toutes les années','all'));
    control.value=today().slice(0,4);
    const update=()=>{
      const annual=control.value!=='all';
      const selected=annual?entries.filter(entry=>entry.date.startsWith(control.value)):entries;
      $('journal-report-chart-heading').textContent=annual?'Expériences par mois':'Expériences par année';
      $('journal-report-chart').innerHTML=reportChart(selected,control.value,years);
      $('journal-report-stats').innerHTML=stats(selected);
      const ordered=[...selected].sort((a,b)=>b.date.localeCompare(a.date));
      const favourites=ordered.filter(entry=>['love','gem'].includes(entry.feeling));
      const list=items=>'<ul class="journal-report-highlights">'+items.slice(0,6).map(entry=>
        '<li>'+gameThumb(entry,true)+'<span><strong>'+esc(entry.name)+'</strong><small>'+
        esc(dateLabel(entry))+'</small></span>'+completionBadge(entry.completion,true)+'</li>'
      ).join('')+'</ul>';
      $('journal-report-retrospective').innerHTML='<h4>Coups de cœur</h4>'+
        (favourites.length?list(favourites):'' || '<p class="journal-empty">Aucun coup de cœur sur cette période.</p>')+
        '<h4>Dernières expériences</h4>'+(ordered.length?list(ordered):'' || '<p class="journal-empty">Aucune expérience sur cette période.</p>');
    };
    control.addEventListener('change',update);
    update();
  }
  function moveBacklog(id,offset,generation){
    if(generation!==window.JTDAccountGeneration) return;
    const entries=[...records()];
    const backlog=entries.filter(entry=>entry?.group==='backlog');
    const index=backlog.findIndex(entry=>entry.id===id);
    const target=backlog[index+offset];
    if(index<0 || !target) return;
    const a=entries.indexOf(backlog[index]), b=entries.indexOf(target);
    [entries[a],entries[b]]=[entries[b],entries[a]];
    try{
      commit(entries);
      render();
      const row=[...$('journal-backlog').querySelectorAll('[data-journal-entry]')].find(item=>item.dataset.journalEntry===id);
      row?.parentElement.querySelector('summary')?.focus({preventScroll:true});
    }catch(error){showToast(error.message);}
  }
  const sortByYear=new Map();
  function render(){
    const entries = records().map(withPurchaseIdentity);
    const completed = completedExperiences(entries);
    const year = $('journal-year');
    const value = year.value || today().slice(0,4);
    const years = reportYears(completed);
    year.replaceChildren(...years.map(number=>new Option(number,number)));
    year.value = years.includes(value)?value:years[0];
    const sort=$('journal-sort');
    sort.value=sortByYear.get(year.value)||(year.value<today().slice(0,4)?'asc':'desc');
    const direction=sort.value==='asc'?1:-1;
    const selected = completed.filter(entry=>entry.date.startsWith(year.value)).sort((a,b)=>direction*a.date.localeCompare(b.date));
    let history=selected;
    $('journal-stats').innerHTML = stats(selected);
    if(redesign){
      const desktopYear=$('journal-stats-year');
      desktopYear.replaceChildren(...years.map(number=>new Option(number,number)));
      desktopYear.value=year.value;
      $('journal-history-year').textContent=year.value;
      const platform=$('journal-history-platform');
      const previousPlatform=platform.value;
      const platforms=[...new Set(completed.map(entry=>entry.platform).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
      platform.replaceChildren(new Option('Toutes',''),...platforms.map(name=>new Option(name,name)));
      if(platforms.includes(previousPlatform)) platform.value=previousPlatform;
      const normalize=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr');
      const query=normalize($('journal-history-search').value.trim());
      history=selected.filter(entry=>(!platform.value || entry.platform===platform.value) && normalize(entry.name||'').includes(query));
      const summary=(name,content,view,label,extra='')=>'<section><header><h3>'+name+'</h3><button type="button" class="btn btn-ghost" data-journal-summary-view="'+view+'" '+extra+'>'+label+'</button></header>'+
        (content || '<p class="journal-empty">Aucun jeu.</p>')+'</section>';
      const recent=list=>list.slice(0,3).map(row).join('');
      const releases=WISHLIST.filter(item=>wishlistIntentions(item).includes('play') && !wishlistIsReleased(item.date)).sort(comparePendingWishlistItems).slice(0,3).map(item=>
        '<button class="journal-row" type="button" data-journal-summary-release="'+esc(item.id)+'">'+boardThumb(item,true)+
        '<span class="journal-title"><strong>'+esc(item.nom)+'</strong><small class="journal-row-platform">'+
        getPlatformOptionIconHtml(item.plateforme)+esc(item.plateforme)+' · '+esc(parseWishlistDate(item.date).label)+'</small></span></button>'
      ).join('') || '<p class="journal-empty">Aucune sortie à jouer.</p>';
      const playing=entries.filter(entry=>entry?.group==='playing').slice(0,3).map(entry=>
        '<button type="button" class="journal-summary-playing" data-journal-entry="'+esc(entry.id)+'">'+
        gameThumb(entry,true)+'<strong>'+esc(entry.name)+'</strong></button>'
      ).join('');
      const current=completed.filter(entry=>entry.date.startsWith(today().slice(0,4)));
      $('journal-mobile-counts').innerHTML=completionHero(current,'mobile');
      renderReleaseCards($('journal-wishlist-rows'),releaseFilter);
      const unresolved=WISHLIST.filter(item=>item.wishlistTags===undefined && !window.hasHistoricalJournalRelease(item));
      $('journal-intentions-to-confirm').hidden=!unresolved.length;
      $('journal-lifetime-total').textContent=completed.length;
      $('journal-summary-lists').innerHTML=
        summary('En cours',playing?'<div class="journal-summary-playing-grid">'+playing+'</div>':'','queue','Tous les jeux')+
        summary('Derniers terminés',recent([...completed].sort((a,b)=>b.date.localeCompare(a.date))),'history','Historique')+
        summary('À faire',entries.filter(e=>e?.group==='backlog').slice(0,2).map(row).join(''),'queue','Voir le backlog')+
        summary('Prochaines sorties',releases,'queue','Voir les sorties','data-journal-summary-side="release"');
    }
    $('journal-completed').innerHTML = calendar(history,completedGroup) || '<p class="journal-empty">Aucune complétion cette année.</p>';
    for(const group of redesign ? ['playing','backlog'] : ['playing','backlog','release']){
      const list = entries.filter(entry=>entry?.group===group);
      if(group==='release') list.sort((a,b)=>releaseSortKey(a).localeCompare(releaseSortKey(b)));
      $('journal-'+group).innerHTML = (group==='release'?calendar(list,releaseGroup):list.map(row).join('')) || '<p class="journal-empty">Aucun jeu.</p>';
      if(group!=='release'){
        const byId=new Map(list.map(entry=>[entry.id,entry]));
        const generation=window.JTDAccountGeneration;
        const buttons=[...$('journal-'+group).querySelectorAll('.journal-row')];
        for(const [index,button] of buttons.entries()){
          const entry=byId.get(button.dataset.journalEntry);
          const wrapper=document.createElement('div');
          wrapper.className='journal-queue-row';
          button.before(wrapper);
          const menu=sheetActions([
            ['Modifier la fiche', () => afterJournalDraft(()=>edit(entry,false,'full')), null, 'edit'],
            ...(redesign && group==='backlog' && index>0?[['Monter',()=>moveBacklog(entry.id,-1,generation),null,'transfer']]:[]),
            ...(redesign && group==='backlog' && index<buttons.length-1?[['Descendre',()=>moveBacklog(entry.id,1,generation),null,'transfer']]:[]),
            ['Ajouter une complétion', () => edit({...entry,group:'completed'},true), null, 'transfer'],
            ['Supprimer', () => {detail(entry);$('journal-delete').click();}, null, 'delete']
          ]);
          menu.querySelector('summary').setAttribute('aria-label','Actions pour '+entry.name);
          wrapper.append(button,menu);
        }
      }
    }
  }
  window.renderJournal = render;
  const select = (name,options,value) => '<select id="journal-field-'+name+'" name="'+name+'">'+Object.entries(options).map(([key,label])=>
    '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
  const field = (label,content) => {
    const control=content.match(/<(?:input|select|textarea)\b[^>]*>/);
    const id=control?.[0].match(/\bid="([^"]+)"/)?.[1]||
      'journal-field-'+control?.[0].match(/\bname="([^"]+)"/)?.[1];
    if(control&&!control[0].includes(' id="')){
      content=content.replace(control[0],control[0].replace('>',' id="'+id+'">'));
    }
    return '<div class="field"><label for="'+id+'">'+label+'</label>'+content+'</div>';
  };
  const input = (name,value='',attrs='') => '<input name="'+name+'" value="'+esc(value??'')+'" '+attrs+'>';
  let editorEvents, hasDraftChanges;
  const close=()=>{editorEvents?.abort();hasDraftChanges=null;JTDDialogs.close('journal-overlay');};
  function afterJournalDraft(action){
    if(hasDraftChanges?.()){
      confirmAction('Les modifications du Journal seront perdues.',action,{title:'Abandonner la saisie ?',confirmLabel:'Abandonner'});
    }else action();
  }
  const dismiss = () => {
    afterJournalDraft(close);
  };
  window.refreshJournal = () => { if(!$('journal-overlay').classList.contains('hidden')) close(); render(); };
  function identityCard(entry,editable=false,preferSquare=true){
    return '<div class="game-identity-summary sheet-identity-card'+(editable?'':' journal-identity-read')+'">'+
      identitySummaryHtml({nom:entry.name,plateforme:entry.platform,image:safeURL(entry.image,true),squareImage:entry.squareImage,imageFit:entry.imageFit},
        entry.group==='release'?'':formats[entry.format]||'',preferSquare)+'</div>';
  }
  function show(title,html,{editing=false,viewing=false,canComplete=false,canDelete=false,report=false}={}){
    editorEvents?.abort();
    hasDraftChanges = null;
    editorEvents = new AbortController();
    const overlay=$('journal-overlay');
    const sheetViewing=redesign && viewing;
    overlay.classList.toggle('board-sheet-viewing',sheetViewing);
    overlay.classList.toggle('journal-report-viewing',report);
    $('journal-back').classList.toggle('hidden',!sheetViewing);
    $('journal-actions').classList.toggle('hidden',sheetViewing && !canComplete);
    $('journal-dialog-title').textContent = title;
    $('journal-dialog-actions').replaceChildren();
    $('journal-dialog-body').innerHTML = html;
    $('journal-dialog-body').scrollTop = 0;
    $('journal-save').classList.toggle('hidden',!editing);
    $('journal-save').textContent='Enregistrer';
    $('journal-save').disabled=false;
    $('journal-close').textContent=editing?'Annuler':'Fermer';
    $('journal-delete').classList.toggle('hidden',!canDelete);
    $('journal-complete').textContent='Ajouter la complétion';
    $('journal-complete').classList.toggle('hidden',!canComplete);
    JTDDialogs.open('journal-overlay',{onDismiss:dismiss,initialFocus:'#journal-dialog-title'});
    const target = redesign ? $('journal-dialog-title') :
      [...$('journal-dialog-body').querySelectorAll('input:not([type="hidden"]),button')].find(element=>element.getClientRects().length);
    target?.focus({preventScroll:true});
  }
  function validDay(value){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value+'T12:00:00Z');
    return Number.isFinite(+date) && date.toISOString().slice(0,10)===value;
  }
  function bindDelete(entry,generation){
    $('journal-delete').onclick=()=>confirmAction('Supprimer cette entrée du journal ?',()=>{
      if(generation!==window.JTDAccountGeneration) return;
      try { commit(records().filter(record=>record?.id!==entry.id)); close(); render(); }
      catch(error){ showToast(error.message); }
    });
  }
  function edit(entry,fromBacklog=false,section='all',linkOnly=false){
    entry=withPurchaseIdentity(entry);
    const group=entry.group, done=group==='completed', release=group==='release';
    const date=entry.date ?? (done?today():'');
    const existing=records().some(record=>record?.id===entry.id);
    const generation=window.JTDAccountGeneration;
    const sources=release?WISHLIST:GAMES.filter(game=>game.contentType!=='upgrade');
    let collectionId=linkedPurchase(entry)?.id;
    const fullEdit=section==='full';
    const identityOnly=section==='identity', commentOnly=section==='comment', completionOnly=section==='completion'||section==='release';
    const chooseSource=redesign?(!existing&&!entry.name)||linkOnly:!existing||identityOnly||fullEdit;
    const lockedIdentity=redesign && !linkOnly && (fromBacklog || (existing && Boolean(collectionId)) || (!existing && Boolean(collectionId)));
    const platforms=[...new Set([...allPlatformNames(),'PC',entry.platform].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
    const customPlatform='__journal_custom_platform__';
    const canComplete=existing&&!done&&!release;
    const precisionField=field('Précision',input('precision',entry.precision,'maxlength="250"'));
    const recommendation=redesign?field('Recommandé par',input('recommendedBy',entry.recommendedBy,'maxlength="120"')):'';
    const accessFields=field('Accès',select('access',{'':'Non renseigné',...access},entry.access??(done?'owned':'')))+
      '<div id="journal-service">'+field('Nom de l’abonnement',input('service',entry.service,'maxlength="120"'))+'</div>';
    const modeField=redesign
      ? '<label class="journal-checkbox"><input type="checkbox" name="multiplayer"'+(isMultiplayer(entry)?' checked':'')+'> Multijoueur</label>'
      : field('Mode de jeu',select('mode',modes,entry.mode||'solo'));
    show(linkOnly?'Relier à la collection':identityOnly?'Modifier le jeu':commentOnly?'Modifier le commentaire':section==='release'?'Modifier la sortie':completionOnly?'Modifier la complétion':existing&&!fromBacklog?'Modifier l’entrée':done?'Ajouter une complétion':release?'Ajouter une sortie':'Ajouter un jeu',
      '<form id="journal-form">'+
      '<section class="form-section journal-game-section">'+(chooseSource?'':'<h3 class="form-section-title">Jeu</h3>')+
      '<div id="journal-game-summary"'+(!lockedIdentity&&(!existing||identityOnly||fullEdit)?' class="hidden"':'')+'>'+(redesign?journalSheetIdentity(entry):identityCard(entry,!fromBacklog&&!completionOnly&&!commentOnly))+'</div>'+
      '<div id="journal-game-editor"'+(lockedIdentity || (existing&&!identityOnly&&!fullEdit)?' class="hidden"':'')+'>'+
      (chooseSource?(redesign?'<fieldset class="journal-origin-tiles"'+(linkOnly?' hidden':'')+'><legend>Origine du jeu</legend><label><input type="radio" name="origin" value="collection">'+collectionIcon+'<strong>Depuis ma '+(release?'wishlist':'collection')+'</strong></label><label><input type="radio" name="origin" value="manual" checked><span aria-hidden="true">＋</span><strong>Nouveau jeu</strong></label></fieldset>':'<fieldset class="journal-source-choice"><legend>Choisir le jeu</legend>'+
        '<label><input type="radio" name="origin" value="manual" checked> Saisie manuelle</label>'+
        '<label><input type="radio" name="origin" value="collection"> Depuis la '+(release?'wishlist':'collection')+'</label></fieldset>')+
        '<div id="journal-source-picker" class="hidden">'+field('Rechercher un jeu',input('lookup','','type="search" placeholder="Titre ou plateforme" autocomplete="off"'))+
        '<div id="journal-source-results" class="journal-source-results" aria-label="Jeux de la '+(release?'wishlist':'collection')+'"></div></div>':'')+
      '<div id="journal-manual-fields" class="game-identity-editor">'+(redesign&&!release?ratingOptions('kind','Type',[['game','Jeu'],['dlc','DLC']],entry.format==='extension'?'dlc':'game'):'')+field('Nom du jeu',input('name',entry.name,'required maxlength="500"'))+
      '<div class="field-row identity-core-row">'+field('Plateforme','<select id="journal-platform" name="platform">'+
        '<option value="">Choisir une plateforme…</option>'+platforms.map(name=>'<option value="'+esc(name)+'"'+(name===entry.platform?' selected':'')+'>'+esc(name)+'</option>').join('')+
        '<option value="'+customPlatform+'">Autre plateforme…</option></select>')+
      (release?'<input type="hidden" name="format" value="">':field('Support',select('format',{'':'Non renseigné',...formats},entry.format??(done?'':'digital'))))+'</div>'+
      '<div id="journal-custom-platform" class="hidden">'+field('Nom de la plateforme',input('platformCustom','','maxlength="120"'))+'</div>'+
      '<details class="purchase-options"><summary>Visuels du jeu</summary><div class="image-url-row">'+field('Image du jeu',input('image',entry.image,'id="j-image" maxlength="200000" placeholder="https://…"'))+
      '<div id="j-image-preview" class="image-preview image-preview-compact"><span>Aperçu de l’image</span></div></div>'+
      '<div class="image-fit-field">'+field('Affichage de l’image',select('imageFit',{contain:'Image entière',cover:'Remplir le cadre'},entry.imageFit==='cover'?'cover':'contain'))+'</div></details>'+
      '</div></div></section>'+
      '<section class="form-section'+(identityOnly||commentOnly?' hidden':'')+'">'+
      (done?'<div class="form-section-title">Complétion</div>'+
        '<div class="journal-form-grid journal-date-fields">'+
        (redesign?ratingOptions('precisionMode','Précision de la date',[['0','Jour'],['1','Mois'],['year','Année']],entry.yearOnly?'year':entry.estimated?'1':'0'):'')+
        (redesign?'<div hidden>':'')+field('Précision de la date',select('estimated',{'0':'Jour précis','1':'Mois et année','year':'Année seule'},entry.yearOnly?'year':entry.estimated?'1':'0'))+(redesign?'</div>':'')+
        '<div>'+field('Date de complétion',input('date',date,'type="date" required'))+
        field('Mois de complétion',input('completionMonth',date.slice(0,7),'type="month" required'))+
        field('Année de complétion',input('completionYear',date.slice(0,4),'type="number" min="1" max="9999" step="1" required'))+'</div></div>'+
        (redesign?ratingOptions('completion','Résultat',[['finished','Fini'],['hundred','100 %'],['achievements','Succès']],entry.completion||'finished'):field('Résultat',select('completion',completions,entry.completion||'finished')))+
        
        (redesign?'<div class="journal-play-options"><h3>Détails de la partie</h3>':'<details class="journal-optional"><summary>Détails de la partie</summary>')+'<div class="journal-optional-fields">'+
        modeField+
        precisionField+recommendation+
        accessFields+
        '<label class="journal-checkbox"><input type="checkbox" name="replayed"'+(entry.replayed?' checked':'')+'> Rejoué</label>'+
        (redesign?'':'<div class="journal-form-ratings">'+criteria.map((label,index)=>field(label,select('note'+index,Object.fromEntries(ratings.map(value=>[value,value||'–'])),entry.notes?.[index]||''))).join('')+
          field('Ressenti',select('feeling',{'':'–',...feelings},entry.feeling||''))+'</div>')+'</div>'+(redesign?'</div>':'</details>')+
        (redesign?'<div class="journal-direct-ratings">'+criteria.map((label,index)=>ratingOptions('note'+index,label,ratings.map(value=>[value,value||'–']),entry.notes?.[index]||'',ratingIcons[index])).join('')+
          ratingOptions('feeling','Ressenti',Object.entries({'':'–',...feelings}),entry.feeling||'')+'</div>':''):
      release?'<div class="journal-context-fields"><div class="field flexible-date-field"><span>Date de sortie</span><div class="date-mode" data-date-mode="journal-release" role="group" aria-label="Précision de la date de sortie">'+
        ['date','month','year','tbd'].map((mode,index)=>'<button type="button" class="date-mode-btn" data-mode="'+mode+'">'+['Date','Mois','Année','À préciser'][index]+'</button>').join('')+
        '</div><input type="date" id="journal-release-date" aria-label="Date de sortie"><input type="month" id="journal-release-month" min="1970-01" max="2100-12" aria-label="Mois de sortie"><input type="number" id="journal-release-year" min="1970" max="2100" step="1" placeholder="2027" aria-label="Année de sortie"></div>'+
        precisionField+'</div>':
      '<div class="journal-context-fields">'+field('Statut',select('group',{backlog:'À faire',playing:'En cours'},group))+precisionField+recommendation+(redesign?accessFields:'')+'</div>')+
      '</section>'+
      (done?'<section class="form-section'+(identityOnly||completionOnly?' hidden':'')+'">'+
        (commentOnly||redesign?'':'<details class="journal-optional"><summary>Commentaire</summary>')+
        field('Commentaire','<textarea name="comment" maxlength="10000" rows="4">'+esc(entry.comment||'')+'</textarea>')+
        (commentOnly||redesign?'':'</details>')+'</section>':'')+
      '<p id="journal-error" role="alert" class="journal-error"></p></form>',{editing:true,canComplete,canDelete:existing&&!fromBacklog});
    const form=$('journal-form'), elements=form.elements;
    form.dataset.artworkOverride = entry.artworkOverride ? 'true' : 'false';
    const summary=$('journal-game-summary'), editor=$('journal-game-editor');
    mountSwitchArtwork(editor,{prefix:'j',name:elements.name,platform:$('journal-platform'),image:$('j-image')});
    const visuals=editor.querySelector('.purchase-options');
    if(redesign){
      const art=document.createElement('section');
      art.className='journal-artwork-panel';
      art.innerHTML='<h3>Illustration carrée</h3>';
      const search=document.createElement('div');search.className='journal-art-search';art.append(search);
      mountSquareSearch(search,{title:()=>elements.name.value.trim(),platform:()=>platformValue(),apply:square=>{
        const field=$('j-square-image');field.value=square;field.dispatchEvent(new Event('input',{bubbles:true}));
      }});
      art.append(...[...visuals.children].filter(child=>child.tagName!=='SUMMARY'));
      visuals.replaceWith(art);
      if(elements.kind){
        const updateKind=()=>{
          const dlc=elements.kind.value==='dlc';
          if(dlc) elements.format.value='extension';
          else if(elements.format.value==='extension') elements.format.value='digital';
          elements.format.closest('.field').hidden=dlc;
        };
        for(const choice of form.querySelectorAll('[name=kind]')) choice.addEventListener('change',updateKind);
        updateKind();
      }
    }
    fillArtworkFields('j',entry);
    const platformValue=()=>elements.platform.value===customPlatform?elements.platformCustom.value.trim():elements.platform.value;
    const updatePlatform=()=> $('journal-custom-platform').classList.toggle('hidden',elements.platform.value!==customPlatform);
    iconSelectify('journal-platform',name=>name&&name!==customPlatform?getPlatformOptionIconHtml(name):'',editorEvents.signal);
    if(done&&!identityOnly&&!commentOnly){
      const selectIcons={
        mode:modeIcons,
        completion:Object.fromEntries(Object.entries(completionIcons).map(([key,path])=>[key,statIcon(path)])),
        access:accessIcons
      };
      for(const [name,icons] of Object.entries(selectIcons)){
        iconSelectify('journal-field-'+name,value=>icons[value]||'',editorEvents.signal);
      }
    }
    elements.platform.addEventListener('change',updatePlatform);
    const compactIdentity=()=>{
      if(!elements.name.value.trim() || !platformValue()){
        $('journal-error').textContent='Renseigne le titre et la plateforme.';
        if(!elements.name.value.trim()) elements.name.focus();
        else if(elements.platform.value===customPlatform) elements.platformCustom.focus();
        else editor.querySelector('.icon-select-trigger')?.focus();
        return;
      }
      $('journal-error').textContent='';
      const identity={group,name:elements.name.value,platform:platformValue(),image:elements.image.value,...readArtworkFields('j'),format:elements.format.value,imageFit:elements.imageFit.value,access:elements.access?.value};
      summary.innerHTML=redesign?journalSheetIdentity(identity):identityCard(identity,true);
      summary.classList.remove('hidden');
      editor.classList.add('hidden');
      if(!mobileJournal.matches) (identityOnly?$('journal-save'):elements.estimated||elements.group||$('journal-save')).focus({preventScroll:true});
    };
    summary.addEventListener('click',event=>{
      if(!event.target.closest('.identity-edit-btn') || fromBacklog || completionOnly || commentOnly) return;
      editor.classList.remove('hidden');
      summary.classList.add('hidden');
      elements.name.focus();
    });
    form.addEventListener('invalid',event=>{
      if(!fromBacklog && (editor.contains(event.target) || visuals.contains(event.target))){
        editor.classList.remove('hidden');
        const details=event.target.closest('details');
        if(details) details.open=true;
        summary.classList.add('hidden');
      }
    },true);
    elements.imageFit.id='j-image-fit';
    const updatePreview=()=>updateImagePreviewFor('j-image','j-image-preview');
    elements.image.addEventListener('input',updatePreview);
    elements.imageFit.addEventListener('change',updatePreview);
    updatePreview();
    if(elements.lookup){
      const picker=$('journal-source-picker'), manual=$('journal-manual-fields'), results=$('journal-source-results');
      let sourcePending=false;
      const fold=JTDData.searchKey;
      const fill=()=>{
        const query=fold(elements.lookup.value.trim());
        const choices=query?sources.filter(item=>fold(item.nom+' '+item.plateforme).includes(query)).slice(0,12):[];
        results.innerHTML=choices.map(item=>'<button type="button" data-journal-source="'+esc(item.id)+'"><strong>'+esc(item.nom)+'</strong><small>'+esc([item.plateforme,...(release?[]:[JTDData.isAddon(item)?'Extension':'',JTDData.isDigital(item)?'Numérique':'Physique'])].filter(Boolean).join(' · '))+'</small></button>').join('')+
          (query&&!choices.length?'<p class="journal-empty">Aucun jeu trouvé.</p>':'');
      };
      const mode=()=>{
        if(elements.origin.value==='manual') collectionId=undefined;
        sourcePending=elements.origin.value==='collection';
        picker.classList.toggle('hidden',!sourcePending);
        manual.classList.toggle('hidden',sourcePending);
        elements.name.required=!sourcePending;
        if(sourcePending){fill();elements.lookup.focus();}
      };
      for(const radio of form.querySelectorAll('[name="origin"]')) radio.addEventListener('change',mode);
      summary.addEventListener('click',event=>{if(event.target.closest('.identity-edit-btn')&&elements.origin.value==='collection') elements.lookup.focus();});
      elements.lookup.addEventListener('input',fill);
      elements.lookup.addEventListener('keydown',event=>{
        if(event.key==='Enter'&&!event.isComposing){event.preventDefault();results.querySelector('button')?.click();}
      });
      results.addEventListener('click',event=>{
        const choice=event.target.closest('[data-journal-source]');
        const item=choice&&sources.find(game=>game.id===choice.dataset.journalSource);
        if(!item) return;
        sourcePending=false;
        if(!release) collectionId=item.id;
        form.dataset.artworkOverride = 'false';
        const identity=release ? {name:item.nom,platform:item.plateforme,image:item.image,squareImage:item.squareImage,nintendoTitleId:item.nintendoTitleId,imageFit:item.imageFit,format:''}
          : JTDData.journalPurchaseIdentity(done || linkOnly ? {...entry,artworkOverride:false} : {},item);
        elements.name.value=identity.name;
        if(!done || (redesign && !existing)){
          if(![...elements.platform.options].some(option=>option.value===item.plateforme)) elements.platform.add(new Option(item.plateforme,item.plateforme));
          setSelectValueAndSync('journal-platform',item.plateforme);
          elements.format.value=redesign && !release && !existing
            ? (JTDData.isDLC(item)?'extension':JTDData.isDigital(item)?'digital':'physical') : identity.format;
        }
        updatePlatform();
        elements.image.value=identity.image||'';
        fillArtworkFields('j',identity);
        elements.imageFit.value=identity.imageFit==='cover'?'cover':'contain';
        if(release){setFlexibleDate('journal-release',item.date||'TBD');setReleaseDateInputs();releaseDateChanged=true;}
        updatePreview();
        if(done && !redesign){
          picker.classList.add('hidden');
          manual.classList.remove('hidden');
        }
        if(redesign || !done || (linkOnly && platformValue())){
          if(redesign && elements.access && !existing && !release){
            elements.access.value='owned';
            elements.access.closest('.field').hidden=true;
            elements.access.dispatchEvent(new Event('change'));
          }
          compactIdentity();
        }
        if(release && !identityOnly) form.querySelector('[data-date-mode="journal-release"] .active')?.focus();
      });
      if(linkOnly){
        elements.origin.value='collection';
        elements.lookup.value=entry.name;
        mode();
      }
      form.addEventListener('submit',event=>{
        if(!sourcePending) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        $('journal-error').textContent='Choisis un jeu dans les résultats ou passe en saisie manuelle.';
        elements.lookup.focus();
      });
    }
    let releaseDateChanged=false;
    let setReleaseDateInputs=()=>{};
    if(release){
      const wrap=form.querySelector('[data-date-mode="journal-release"]');
      const setDateInputs=()=>{for(const mode of ['date','month','year']) $('journal-release-'+mode).disabled=wrap.dataset.currentMode!==mode;};
      setReleaseDateInputs=setDateInputs;
      setFlexibleDate('journal-release',date);
      setDateInputs();
      wrap.addEventListener('click',event=>{
        const button=event.target.closest('[data-mode]');
        if(button){ if(button.dataset.mode!==wrap.dataset.currentMode) markFlexibleDateChanged('journal-release'); flexibleDateMode('journal-release',button.dataset.mode); setDateInputs(); releaseDateChanged=true; }
      });
      form.querySelector('.flexible-date-field').addEventListener('input',()=>{releaseDateChanged=true;});
    }
    if(elements.access){
      const toggle = () => $('journal-service').classList.toggle('hidden',elements.access.value!=='subscription');
      elements.access.addEventListener('change',toggle);
      toggle();
    }
    if(done){
      const updateDateFields=()=>{
        const precision=elements.estimated.value;
        const active=!(identityOnly || commentOnly);
        for(const [control,mode] of [[elements.date,'0'],[elements.completionMonth,'1'],[elements.completionYear,'year']]){
          const visible=precision===mode || (!redesign && precision==='1' && mode==='0');
          const show=visible && (redesign || mode!=='1');
          control.closest('.field').classList.toggle('hidden',!show);
          control.disabled=!show;
          control.required=show && active;
        }
      };
      if(redesign) for(const choice of form.querySelectorAll('[name=precisionMode]')) choice.addEventListener('change',()=>{
        elements.estimated.value=choice.value;
        elements.estimated.dispatchEvent(new Event('change'));
      });
      elements.date.addEventListener('input',()=>{
        if(!elements.date.value) return;
        elements.completionYear.value=elements.date.value.slice(0,4);
        elements.completionMonth.value=elements.date.value.slice(0,7);
      });
      elements.estimated.addEventListener('change',()=>{
        const reference=elements.date.value || date;
        if(!elements.completionYear.value) elements.completionYear.value=reference.slice(0,4);
        if(!elements.completionMonth.value) elements.completionMonth.value=reference.slice(0,7);
        updateDateFields();
      });
      updateDateFields();
    }
    const snapshot=()=>JSON.stringify([...new FormData(form)].filter(([name])=>!['lookup','origin'].includes(name))
      .concat([['artworkOverride',form.dataset.artworkOverride]],
        release ? [['releaseDate',getFlexibleDate('journal-release')]] : [['collectionId',collectionId ?? null]]));
    const initial=snapshot();
    hasDraftChanges=()=>snapshot()!==initial;
    const value=name=>elements[name]?.value.trim()||'';
    const readGame=()=>{
      const allowUnknownPlatform=done && existing && !entry.platform;
      if(!value('name')||(!platformValue() && !allowUnknownPlatform)) throw Error('Renseigne le titre et la plateforme.');
      const art=safeURL(value('image'),true);
      if(value('image')&&!art) throw Error('L’adresse de l’image est invalide.');
      return {name:value('name'),platform:platformValue(),precision:value('precision'),image:art,...readArtworkFields('j'),imageFit:value('imageFit'),format:value('format'),
        ...(form.dataset.artworkOverride==='true' ? {artworkOverride:true} : {})};
    };
    if(existing&&!fromBacklog) bindDelete(entry,generation);
    if(canComplete) $('journal-complete').onclick=()=>{
      if(generation!==window.JTDAccountGeneration){close();return;}
      try { edit({...entry,...readGame(),group:'completed'},true); }
      catch(error){ $('journal-error').textContent=error.message; }
    };
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(generation!==window.JTDAccountGeneration){close();return;}
      try{
        const yearOnly=done && value('estimated')==='year';
        const year=value('completionYear');
        const month=value('completionMonth');
        const completionDate=yearOnly
          ? (date.slice(0,4)===year && validDay(date) ? date : year+'-01-01')
          : redesign && value('estimated')==='1' ? (date.slice(0,7)===month && validDay(date) ? date : month+'-01') : value('date');
        if(done&&!validDay(completionDate)) throw Error(yearOnly?'Renseigne une année de complétion valide.':'Renseigne une date de complétion valide.');
        const releaseDate=release?(getFlexibleDate('journal-release')||(!releaseDateChanged?date:'')||'TBD'):'';
        if(release&&releaseDate!=='TBD'&&!/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(releaseDate)&&!validDay(releaseDate)) throw Error('Indique une année ou une date valide.');
        const next={...entry,...readGame(),id:entry.id||crypto.randomUUID(),group:value('group')||group};
        delete next.collectionId;
        if(form.dataset.artworkOverride!=='true') delete next.artworkOverride;
        if(elements.recommendedBy) next.recommendedBy=value('recommendedBy');
        if(elements.access) Object.assign(next,{access:value('access'),service:value('access')==='subscription'?value('service'):''});
        if(elements.multiplayer) next.multiplayer=elements.multiplayer.checked;
        const purchase=collectionId && linkedPurchase({collectionId});
        if(purchase) Object.assign(next,JTDData.journalPurchaseIdentity(next,purchase),{collectionId});
        if(entry.importKey) next.importKey=entry.importKey;
        if(done) next.date=completionDate;
        if(release) next.date=releaseDate;
        if(done) Object.assign(next,{estimated:value('estimated')!=='0',yearOnly:value('estimated')==='year',replayed:elements.replayed.checked,mode:elements.multiplayer?(entry.mode||''):value('mode'),completion:value('completion'),notes:criteria.map((_,index)=>value('note'+index)),feeling:value('feeling'),comment:value('comment')});
        const current=records();
        if(existing&&!current.some(record=>record?.id===entry.id)) throw Error('Cette entrée n’existe plus.');
        commit(existing?current.map(record=>record?.id===next.id?next:record):[...current,next]);
        if(done){
          render();
          $('journal-year').value=next.date.slice(0,4);
          if(fromBacklog){ $('journal-layout').dataset.tab='completed'; syncTabs(); }
        }
        if(section==='all') close(); else detail(next);
        render();
      }catch(error){$('journal-error').textContent=error.message;}
    });
  }
  const calendarIcon=statIcon('<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 10h16"/>');
  const contextField=(label,value,className='')=>'<div><dt>'+label+'</dt><dd class="'+className+'">'+value+'</dd></div>';
  let releaseFilter='play';
  function mountSquareSearch(root,fields){
    const button=document.createElement('button');
    button.type='button';button.className='btn btn-ghost';button.textContent='Rechercher un carré';
    const status=document.createElement('p');status.className='journal-empty';status.setAttribute('role','status');
    const results=document.createElement('div');results.className='journal-art-results';
    root.append(button,status,results);
    let revision=0;
    button.onclick=async()=>{
      const title=fields.title(),platform=fields.platform(),request=++revision;
      results.replaceChildren();
      if(!title || !platform){status.textContent='Renseigne le titre et la plateforme.';return;}
      status.textContent='Recherche en cours…';
      const current=()=>request===revision && root.isConnected && fields.title()===title && fields.platform()===platform;
      try{
        const {rows}=await storeCatalogue.searchArtwork(title,platform);
        if(!current()) return;
        status.textContent=rows.length?'Choisis un résultat.':'Aucun résultat. Tu peux saisir une adresse d’image.';
        for(const row of rows.slice(0,8)){
          const option=document.createElement('button');
          option.type='button';option.className='btn btn-ghost';option.textContent=row.nom+' · '+row.provider;
          option.onclick=async()=>{
            const selection=++revision;
            try{
              const art=await storeCatalogue.resolveArtwork(row,{squareOnly:true});
              if(!root.isConnected || selection!==revision || fields.title()!==title || fields.platform()!==platform) return;
              const square=safeURL(art.squareImage,true);
              if(!square){status.textContent='Aucun carré disponible pour ce résultat.';return;}
              fields.apply(square);
              status.textContent='Illustration sélectionnée · '+row.provider;
            }catch{status.textContent='Illustration indisponible. Tu peux saisir une adresse d’image.';}
          };
          results.append(option);
        }
      }catch{if(current()) status.textContent='Catalogue indisponible. Tu peux saisir une adresse d’image.';}
    };
  }
  function refreshOpenReleaseCatalogue(){
    const catalogue=$('journal-release-catalogue-view');
    if(!catalogue) return;
    const body=$('journal-dialog-body'),scroll=body.scrollTop;
    renderReleaseCards(catalogue,catalogue.dataset.mode);
    body.scrollTop=scroll;
  }
  function withSavedRelease(item,fields,callback){
    const existing=WISHLIST.find(entry=>entry.id===item.id && !item.legacyJournal);
    if(existing && !Object.keys(fields).length){callback(existing);return;}
    const {legacyJournal,...basis}=item;
    const next={...basis,...fields,id:existing?.id || crypto.randomUUID()};
    if(WISHLIST.some(entry=>entry.id!==existing?.id && JTDData.importKey(entry)===JTDData.importKey(next) &&
      Boolean(entry.wishlistDlc)===Boolean(next.wishlistDlc))){
      showToast('Cette sortie existe déjà dans le catalogue.');
      return;
    }
    const before=WISHLIST;
    WISHLIST=existing?before.map(entry=>entry===existing?next:entry):[...before,next];
    if(!saveWishlist()){WISHLIST=before;return;}
    renderWishlist();
    refreshOpenReleaseCatalogue();
    callback(next);
  }
  function openReleaseSheet(item={},editing=false){
    let overlay=$('journal-release-overlay');
    if(!overlay){
      overlay=document.createElement('div');overlay.id='journal-release-overlay';overlay.className='modal-overlay sheet-dialog hidden';
      overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','journal-release-title');
      overlay.innerHTML='<div class="modal journal-release-modal"><header class="sheet-dialog-heading"><button class="board-sheet-back" type="button" aria-label="Retour">←</button><h2 id="journal-release-title" tabindex="-1"></h2></header><div class="journal-release-body"></div></div>';
      document.body.append(overlay);
    }
    const body=overlay.querySelector('.journal-release-body');
    const title=$('journal-release-title');
    const selected=item.id || item.wishlistTags?wishlistIntentions(item):['play'];
    const close=()=>JTDDialogs.close(overlay.id);
    let dirty=()=>false;
    const dismiss=()=>dirty()?confirmAction('Les modifications de la sortie seront perdues.',close,{title:'Abandonner la saisie ?',confirmLabel:'Abandonner'}):close();
    overlay.querySelector('.board-sheet-back').onclick=editing&&item.id?()=>dirty()?confirmAction('Les modifications de la sortie seront perdues.',()=>openReleaseSheet(item),{title:'Abandonner la saisie ?',confirmLabel:'Abandonner'}):openReleaseSheet(item):dismiss;
    const heading=title.parentElement;
    heading.querySelectorAll('.journal-release-menu-toggle,.journal-release-menu').forEach(el=>el.remove());
    title.textContent=editing?(item.id?'Modifier la sortie':'Ajouter une sortie'):'Fiche de sortie';
    if(editing){
      const platforms=[...new Set([...allPlatformNames(),'PC',item.plateforme].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
      body.innerHTML='<form class="journal-release-form"><section class="journal-sheet-panel"><h3>Jeu</h3>'+
        '<label class="field">Nom<input name="name" required maxlength="500" value="'+esc(item.nom||'')+'"></label>'+
        '<label class="field">Plateforme<input name="platform" list="journal-release-platforms" required value="'+esc(item.plateforme||'')+'"></label>'+
        '<datalist id="journal-release-platforms">'+platforms.map(platform=>'<option value="'+esc(platform)+'"></option>').join('')+'</datalist>'+
        '<label class="field">Type<select name="kind"><option value="game">Jeu</option><option value="dlc">DLC</option></select></label>'+
        '<label class="field">Illustration carrée<input type="url" name="square" value="'+esc(item.squareImage||'')+'"></label><img class="journal-release-preview" alt="Aperçu du carré" hidden><div class="journal-art-search"></div></section>'+
        '<section class="journal-sheet-panel"><h3>Sortie et intentions</h3><label class="field">Date de sortie<input name="date" placeholder="AAAA-MM-JJ, AAAA-MM, AAAA ou TBD" value="'+esc(item.date||'')+'"></label>'+
        '<label class="field">Lien facultatif<input type="url" name="link" value="'+esc(item.lien||'')+'"></label>'+
        '<label><input type="checkbox" name="intent" value="collection"'+(selected.includes('collection')?' checked':'')+'> Collection</label> '+
        '<label><input type="checkbox" name="intent" value="play"'+(selected.includes('play')?' checked':'')+'> À jouer</label></section>'+
        '<p class="journal-error" role="alert"></p><footer><button type="button" class="btn btn-ghost" data-cancel>Annuler</button><button type="submit" class="btn btn-primary">Enregistrer</button></footer></form>';
      const form=body.querySelector('form'),fields=form.elements;
      form.querySelector('[data-cancel]').onclick=()=>heading.querySelector('.board-sheet-back').click();
      fields.kind.value=item.wishlistDlc?'dlc':'game';
      const signature=()=>JSON.stringify([...new FormData(form)]);
      const initial=signature();
      dirty=()=>signature()!==initial;
      const preview=body.querySelector('.journal-release-preview');
      const updatePreview=()=>{
        const url=safeURL(fields.square.value,true);
        preview.hidden=!url;
        if(url) preview.src=url;
        else preview.removeAttribute('src');
      };
      fields.square.addEventListener('change',updatePreview);
      updatePreview();
      mountSquareSearch(body.querySelector('.journal-art-search'),{title:()=>fields.name.value.trim(),platform:()=>fields.platform.value.trim(),apply:square=>{fields.square.value=square;updatePreview();}});
      form.onsubmit=event=>{
        event.preventDefault();
        if(!fields.name.value.trim() || !fields.platform.value.trim()){form.querySelector('[role=alert]').textContent='Renseigne le titre et la plateforme.';return;}
        const raw=fields.date.value.trim(),date=!raw||raw.toUpperCase()==='TBD'?'TBD':raw;
        if(!validDay(date) && date!=='TBD' && !/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(date)){
          form.querySelector('[role=alert]').textContent='Indique un jour, un mois, une année ou TBD.';return;
        }
        const squareImage=safeURL(fields.square.value,true);
        if(fields.square.value && !squareImage){form.querySelector('[role=alert]').textContent='Adresse d’illustration invalide.';return;}
        withSavedRelease(item,{nom:fields.name.value.trim(),plateforme:fields.platform.value.trim(),date,
          squareImage,lien:safeURL(fields.link.value),wishlistDlc:fields.kind.value==='dlc',
          wishlistTags:new FormData(form).getAll('intent')},saved=>openReleaseSheet(saved));
      };
    }else{
      const link=safeURL(item.lien);
      body.innerHTML='<div class="journal-sheet">'+journalSheetIdentity({name:item.nom,platform:item.plateforme,image:item.image,
        squareImage:item.squareImage,squareImageFit:item.squareImageFit,format:item.wishlistDlc?'extension':''})+
        '<section class="journal-sheet-panel"><h3>Date de sortie</h3>'+esc(parseWishlistDate(item.date).label)+
        (link?'<p><a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Voir le lien</a></p>':'')+'</section>'+
        '<section class="journal-sheet-panel"><h3>Intentions</h3>'+(selected.length?wishlistTagsHtml(item):'Aucune')+'</section><footer></footer></div>';
      const order=()=>{close();moveWishlistToArrivals(item.id);};
      const play=()=>withSavedRelease(item,{},saved=>{close();window.addJournalWishlistToBacklog(saved.id);});
      const actions=[['Modifier',()=>openReleaseSheet(item,true)]];
      if(!item.legacyJournal) actions.push(['Supprimer',()=>confirmAction('Supprimer cette sortie du catalogue commun ?',()=>{
        const before=WISHLIST;
        WISHLIST=before.filter(entry=>entry.id!==item.id);
        if(!saveWishlist()){WISHLIST=before;return;}
        close();renderWishlist();refreshOpenReleaseCatalogue();
      })]);
      const commands=[];
      if(selected.includes('collection')) commands.push(['Commander',order]);
      if(selected.includes('play')) commands.push(['Ajouter au backlog',play]);
      if(navigationPage==='journal') commands.reverse();
      if(commands.length){
        const [label,action]=commands.shift();
        const button=document.createElement('button');
        button.type='button';button.className='btn btn-primary';button.textContent=label;button.onclick=action;
        body.querySelector('footer').append(button);
      }
      releaseMenu(heading,item,actions.concat(commands));
    }
    body.scrollTop=0;
    JTDDialogs.open(overlay.id,{onDismiss:()=>overlay.querySelector('.board-sheet-back').click(),initialFocus:'#journal-release-title'});
    title.focus({preventScroll:true});
  }
  window.openJournalRelease=(id,editing=false,defaultTag='play')=>{
    if(!redesign) return false;
    const item=WISHLIST.find(entry=>entry.id===id);
    if(id&&!item) return false;
    openReleaseSheet(item||{wishlistTags:[defaultTag]},editing||!item);
    return true;
  };
  function archivedRelease(entry){
    return {id:entry.id,nom:entry.name,plateforme:entry.platform,date:entry.date,image:entry.image,
      squareImage:entry.squareImage,imageFit:entry.imageFit,squareImageFit:entry.squareImageFit,
      source:entry.source,lien:entry.lien||entry.link,nintendoTitleId:entry.nintendoTitleId,
      wishlistDlc:entry.format==='extension',wishlistTags:['play'],legacyJournal:entry};
  }
  window.openJournalReleaseDraft=(item,kind)=>{
    if(!redesign) return false;
    openReleaseSheet({...item,image:undefined,wishlistDlc:kind==='dlc',wishlistTags:[navigationPage==='journal'?'play':'collection']},true);
    return true;
  };
  let releaseMenuId=0;
  function releaseMenu(row,item,custom){
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='btn btn-ghost journal-release-menu-toggle';
    toggle.setAttribute('aria-label','Actions pour '+item.nom);
    toggle.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" width="18" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
    const menu=document.createElement('div');
    menu.id='journal-release-menu-'+(++releaseMenuId);
    menu.className='journal-release-menu';
    menu.setAttribute('popover','auto');
    toggle.setAttribute('popovertarget',menu.id);
    const actions=custom||[['Modifier',()=>openReleaseSheet(item,true)]];
    if(!custom && wishlistIntentions(item).includes('play')) actions.push(['Ajouter au backlog',()=>withSavedRelease(item,{},saved=>window.addJournalWishlistToBacklog(saved.id))]);
    for(const [label,action] of actions){
      const button=document.createElement('button');
      button.type='button';button.className='btn btn-ghost';button.textContent=label;
      button.onclick=()=>{menu.hidePopover();action();};
      menu.append(button);
    }
    const position=()=>{
      if(!menu.matches(':popover-open')) return;
      const rect=toggle.getBoundingClientRect();
      menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,rect.right-menu.offsetWidth))+'px';
      menu.style.top=Math.max(8,rect.bottom+menu.offsetHeight+6<innerHeight?rect.bottom+4:rect.top-menu.offsetHeight-4)+'px';
    };
    menu.addEventListener('toggle',()=>{
      const open=menu.matches(':popover-open');
      toggle.setAttribute('aria-expanded',String(open));
      if(open){position();menu.firstElementChild?.focus({preventScroll:true});}
    });
    menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();menu.hidePopover();toggle.focus({preventScroll:true});}});
    toggle.addEventListener('click',()=>requestAnimationFrame(position));
    row.append(toggle,menu);
  }
  function renderReleaseCards(container,mode){
    const groups=new Map();
    const items=WISHLIST.filter(item=>mode==='all' || (mode==='pending'
      ? item.wishlistTags===undefined && !window.hasHistoricalJournalRelease(item)
      : wishlistIntentions(item).includes(mode)));
    if(mode==='all'||mode==='play'){
      const represented=new Set(WISHLIST.filter(item=>item.wishlistTags!==undefined || window.hasHistoricalJournalRelease(item)).map(JTDData.importKey));
      for(const entry of records()){
        if(entry?.group!=='release') continue;
        const key=JTDData.importKey({nom:entry.name,plateforme:entry.platform});
        if(represented.has(key)) continue;
        represented.add(key);
        items.push(archivedRelease(entry));
      }
    }
    items.sort(comparePendingWishlistItems);
    for(const item of items){
      const info=wishlistGroupInfo(item.date);
      if(!groups.has(info.key)) groups.set(info.key,{...info,items:[]});
      groups.get(info.key).items.push(item);
    }
    container.replaceChildren();
    for(const group of groups.values()){
      const section=document.createElement('section');
      section.className='journal-release-group';
      if(group.color) section.style.setProperty('--release-month',group.color);
      section.innerHTML='<h3>'+esc(group.label)+'</h3>';
      for(const item of group.items){
        const row=document.createElement('article');
        row.dataset.id=item.id;
        row.className='journal-release-card';
        const selected=wishlistIntentions(item);
        const date=parseWishlistDate(item.date);
        row.innerHTML=(date.priority===0?calendarDayHtml(date.key):'')+
          boardThumb(item,true)+'<button type="button" class="journal-release-identity"><strong>'+esc(item.nom)+'</strong><span>'+
          getPlatformOptionIconHtml(item.plateforme)+esc(item.plateforme||'')+'</span>'+
          (date.priority===0?'':'<small>'+esc(arrivalDateLabel(item.date))+'</small>')+'</button>'+
          '<div class="wishlist-tags journal-release-intentions">'+(item.wishlistDlc?'<span class="wishlist-dlc-tag">DLC</span>':'')+
          ['collection','play'].map(key=>'<button type="button" aria-pressed="'+selected.includes(key)+'" data-release-intent="'+key+'"><span data-wishlist-tag="'+key+'">'+WISHLIST_TAG_LABELS[key]+'</span></button>').join('')+'</div>';
        row.querySelector('.journal-release-identity').onclick=()=>openReleaseSheet(item);
        releaseMenu(row,item);
        row.addEventListener('click',event=>{
          const intent=event.target.closest('[data-release-intent]');
          if(!intent) return;
          const key=intent.dataset.releaseIntent;
          const tags=new Set(selected);
          if(selected.includes(key)) tags.delete(key);
          else tags.add(key);
          const before=WISHLIST;
          if(item.legacyJournal){
            const key=JTDData.importKey(item);
            if(before.some(current=>JTDData.importKey(current)===key)){
              showToast('Confirme les intentions de la fiche existante.');
              return;
            }
            const {legacyJournal,...fields}=item;
            WISHLIST=[...before,{...fields,id:crypto.randomUUID(),wishlistTags:[...tags]}];
          }else WISHLIST=before.map(current=>current.id===item.id?{...current,wishlistTags:[...tags]}:current);
          if(!saveWishlist()){WISHLIST=before;return;}
          renderWishlist();
          if(container.id!=='journal-wishlist-rows') renderReleaseCards(container,mode);
          const replacement=[...container.querySelectorAll('[data-id]')].find(card=>card.dataset.id===item.id);
          (replacement?.querySelector('[data-release-intent="'+key+'"]')||$('journal-back'))?.focus({preventScroll:true});
        },true);
        section.append(row);
      }
      container.append(section);
    }
    if(!items.length) container.innerHTML='<p class="journal-empty">'+(mode==='pending'?'Toutes les intentions sont confirmées.':mode==='play'?'Aucune sortie à jouer.':'Aucune sortie enregistrée.')+'</p>';
  }
  window.renderJournalReleaseCards=container=>renderReleaseCards(container,releaseFilter);
  function openReleaseCatalogue(mode){
    show(mode==='pending'?'Intentions à confirmer':'Catalogue commun','<div class="journal-release-list" id="journal-release-catalogue-view" data-mode="'+mode+'"></div>',{viewing:true});
    renderReleaseCards($('journal-release-catalogue-view'),mode);
  }
  window.addJournalWishlistToBacklog=id=>{
    const item=WISHLIST.find(entry=>entry.id===id);
    if(!item || !wishlistIntentions(item).includes('play')) return;
    afterJournalDraft(()=>{
      const entries=records();
      const key=JTDData.importKey(item);
      const entry=entries.find(record=>record && ['backlog','playing'].includes(record.group) &&
        (record.originWishlistId===id || ((record.format==='extension')===Boolean(item.wishlistDlc) && JTDData.importKey({nom:record.name,plateforme:record.platform})===key)));
      if(entry){
        setMobileView('queue','backlog');
        detail(entry);
        return;
      }
      const next={
        id:crypto.randomUUID(),group:'backlog',originWishlistId:id,releaseDate:item.date,
        name:item.nom,platform:item.plateforme,image:item.image,squareImage:item.squareImage,
        imageFit:item.imageFit,squareImageFit:item.squareImageFit,format:item.wishlistDlc?'extension':''
      };
      try{
        commit([...entries,next]);
        setMobileView('queue','backlog');
        render();
        detail(next);
      }catch(error){showToast(error.message);}
    });
  };
  function transition(entry,group,generation){
    if(generation!==window.JTDAccountGeneration) return;
    const current=records();
    if(!current.some(item=>item?.id===entry.id && item.group===entry.group)) return;
    const next={...entry,group};
    try{
      commit(current.map(item=>item?.id===entry.id?next:item));
      render();
      detail(next);
    }catch(error){showToast(error.message);}
  }
  function journalSheetIdentity(entry){
    const platform=entry.platform?getPlatformOptionIconHtml(entry.platform)+esc(entry.platform):'';
    const support=MEDIA_ICONS[entry.format==='extension'?'dlc':entry.format]||'';
    return '<header class="journal-sheet-identity">'+gameThumb(entry,true)+'<div><h3>'+esc(entry.name)+'</h3>'+
      (platform?'<span class="journal-sheet-platform">'+platform+'</span>':'')+
      '<span class="journal-sheet-support">'+support+esc(formats[entry.format]||'')+
      (accessLabel(entry)?' · '+esc(accessLabel(entry)):'')+'</span></div></header>';
  }
  function redesignedDetail(entry,purchase){
    const done=entry.group==='completed';
    const playable=['backlog','playing','completed'].includes(entry.group);
    const status=entry.group==='playing'?'En cours':entry.group==='backlog'?'À faire':done?'Terminé':'Sortie';
    const statusIcon=done?statIcon(completionIcons[entry.completion]||completionIcons.finished):
      entry.group==='playing'?ICON_STATUS_TODO:calendarIcon;
    const association=purchase?'<section class="journal-sheet-panel"><h3>Jeu associé</h3><button type="button" class="journal-association" data-journal-association="view">'+
      collectionIcon+'<span><strong>'+esc(purchase.nom)+'</strong><small>Voir dans ma collection</small></span><span aria-hidden="true">›</span></button></section>':
      playable?'<section class="journal-sheet-panel"><h3>Jeu associé</h3><button type="button" class="journal-association" data-journal-association="link">'+
      collectionIcon+'<span>Associer à un jeu</span><span aria-hidden="true">›</span></button></section>':'';
    const notes=done && entry.notes?.some(Boolean)?'<section class="journal-sheet-panel"><h3>Mon évaluation</h3><ul class="journal-sheet-notes">'+criteria.map((label,index)=>
      '<li>'+ratingIcons[index]+'<span>'+label+'</span>'+score(entry.notes?.[index],label)+'</li>'
    ).join('')+'</ul></section>':'';
    return '<div class="journal-sheet">'+journalSheetIdentity(entry)+
      '<section class="journal-sheet-panel journal-sheet-progress"><span class="journal-progress-symbol">'+statusIcon+'</span><div><small>'+
      (playable?'Progression':'Sortie')+'</small><strong>'+esc(status)+'</strong>'+
      (entry.date && !playable?'<span aria-label="'+(entry.estimated?'Date approximative':'Date')+'">'+esc(dateLabel(entry))+'</span>':'')+
      (entry.precision?'<span>'+esc(entry.precision)+'</span>':'')+
      (entry.recommendedBy?'<span>Recommandé par '+esc(entry.recommendedBy)+'</span>':'')+
      (entry.replayed||isMultiplayer(entry)?'<span>'+[entry.replayed?'Rejoué':'',isMultiplayer(entry)?modes[entry.mode]||'Multijoueur':''].filter(Boolean).join(' · ')+'</span>':'')+
      '</div>'+(done?completionBadge(entry.completion,true):'')+'</section>'+
      (done && entry.date?'<section class="journal-sheet-panel journal-sheet-date"><h3>Date de complétion</h3><span aria-label="'+(entry.estimated?'Date approximative':'Date')+'">'+esc(dateLabel(entry))+'</span></section>':'')+
      association+notes+
      (done && feelings[entry.feeling]?'<section class="journal-sheet-panel journal-sheet-feeling"><h3>Ressenti</h3><span>'+feelings[entry.feeling]+'</span></section>':'')+
      (done && entry.comment?'<section class="journal-sheet-panel"><h3>Commentaire</h3><p class="journal-comment">'+esc(entry.comment)+'</p></section>':'')+'</div>';
  }
  function detail(entry){
    entry=withPurchaseIdentity(entry);
    const done=entry.group==='completed';
    const generation=window.JTDAccountGeneration;
    const queued=['playing','backlog'].includes(entry.group);
    const sectionTitle=done?'Complétion':queued?'Suivi':'Sortie';
    const purchase=linkedPurchase(entry);
    show('Journal',redesign?redesignedDetail(entry,purchase):
      '<section class="form-section journal-detail-identity">'+(redesign?'':'<h3 class="sheet-section-title">Jeu</h3>')+
      identityCard(entry,false,!redesign)+'</section>'+
      '<section class="form-section journal-detail-section"><div class="journal-section-heading"><h3 class="sheet-section-title">'+sectionTitle+'</h3>'+
      (done?completionBadge(entry.completion):'')+'</div>'+
      '<dl class="journal-context-fields sheet-summary-card'+(done?' journal-context-fields-completion':'')+'">'+
      (queued?contextField('Statut',entry.group==='playing'?'En cours':'À faire'):
        contextField(done?'Date de complétion':'Date de sortie','<span class="journal-context-date"'+(entry.estimated?' aria-label="Date approximative"':'')+'>'+calendarIcon+esc(dateLabel(entry))+'</span>'))+
      (done?contextField('Mode de jeu',esc(redesign && isMultiplayer(entry) && !['local','online'].includes(entry.mode)?'Multijoueur':modes[entry.mode]||'—')):'')+
      (redesign && entry.access?contextField('Accès',esc(accessLabel(entry)||access[entry.access]||'—')):'')+
      contextField('Précision',esc(entry.precision||'—'), 'journal-context-precision')+
      (entry.recommendedBy?contextField('Recommandé par',esc(entry.recommendedBy)):'')+'</dl>'+
      (done&&(entry.replayed || (!redesign && accessLabel(entry)))?'<div class="journal-context-flags">'+
      (entry.replayed?'<span>Rejoué</span>':'')+
      (!redesign && accessLabel(entry)?'<span class="journal-access">'+esc(accessLabel(entry))+'</span>':'')+'</div>':'')+
      (done?'<div class="journal-detail-ratings">'+criteria.map((label,index)=>'<div>'+(redesign?ratingIcons[index]:'')+esc(label)+score(entry.notes?.[index],label)+'</div>').join('')+
      '<div>Ressenti<span class="journal-rating-feeling">'+esc(feelings[entry.feeling]||'–')+'</span></div></div>':'')+
      '</section>'+
      (done && entry.comment?'<section class="form-section journal-detail-section journal-comment-section"><div class="journal-section-heading"><h3 class="form-section-title">Commentaire</h3>'+
        '</div><p class="journal-comment">'+esc(entry.comment)+'</p></section>':''),{viewing:true,canDelete:true,canComplete:redesign && queued});
    const actions = [['Modifier la fiche', () => edit(entry,false,'full'), 'journal-detail-edit', 'edit']];
    if(queued){
      const complete=()=>edit({...entry,group:'completed'},true);
      if(redesign){
        const primary=$('journal-complete');
        primary.textContent=entry.group==='playing'?'Terminer':'Commencer';
        primary.onclick=entry.group==='playing'?complete:()=>transition(entry,'playing',generation);
        if(entry.group==='playing') actions.push(['Remettre à faire',()=>transition(entry,'backlog',generation),null,'transfer']);
      }
      else actions.push(['Ajouter une complétion',complete,null,'transfer']);
    }
    if(redesign && done) actions.push(['Rejouer',()=>edit({name:entry.name,platform:entry.platform,format:entry.format,image:entry.image,squareImage:entry.squareImage,imageFit:entry.imageFit,squareImageFit:entry.squareImageFit,collectionId:entry.collectionId,group:'playing',replayed:true}),null,'transfer']);
    if(purchase){
      actions.push(['Délier de la collection', () => {
        if(generation!==window.JTDAccountGeneration) return;
        const current=records();
        const source=current.find(record=>record?.id===entry.id);
        if(!source || source.collectionId!==purchase.id) return;
        const {collectionId, ...unlinked}=JTDData.journalPurchaseIdentity(source,purchase);
        try{
          commit(current.map(record=>record===source?unlinked:record));
          render();
          detail(unlinked);
          $('journal-detail-actions').querySelector('summary').focus({preventScroll:true});
        }catch(error){showToast(error.message);}
      }, 'journal-unlink-collection', 'link']);
    }
    actions.push(['Supprimer', () => $('journal-delete').click(), null, 'delete']);
    $('journal-dialog-body').querySelector('.identity-edit-btn')?.remove();
    $('journal-dialog-actions').append(sheetActions(actions,'journal-detail-actions'));
    if(redesign){
      const association=$('journal-dialog-body').querySelector('[data-journal-association]');
      if(association) association.onclick=purchase?()=>{close();openModal(purchase.id);}:()=>edit(entry,false,'identity',true);
    }else if(purchase){
      const link=document.createElement('button');
      link.type='button';
      link.className='sheet-navigation-icon journal-collection-icon';
      link.title='Voir dans la collection';
      link.setAttribute('aria-label',link.title);
      link.innerHTML=statIcon('<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><path d="m18 4 3 15-4 1-3-15"/>');
      link.onclick=()=>{close();openModal(purchase.id);};
      $('journal-dialog-body').querySelector('.journal-detail-identity .identity-copy').after(link);
    }
    if(!redesign && (done || queued) && !purchase){
      const link=document.createElement('button');
      link.type='button';
      link.className='manage-link journal-collection-link';
      link.textContent='Relier à la collection';
      link.onclick=()=>edit(entry,false,'identity',true);
      $('journal-dialog-body').querySelector('.journal-detail-identity').after(link);
    }
    bindDelete(entry,generation);
  }
  function importPreview(items,generation){
    const existing=records();
    const known=new Map(existing.filter(entry=>entry?.importKey).map(entry=>[entry.importKey,entry]));
    const similar=new Set(existing.filter(entry=>entry?.group==='completed').map(JTDJournalImport.signature));
    const platforms=allPlatformNames();
    const groupPlatforms=games=>{
      const groups=new Map();
      for(const game of games){
        const platform=JTDData.importPlatform(game.plateforme);
        if(!groups.has(platform)) groups.set(platform,[]);
        groups.get(platform).push(game);
      }
      return groups;
    };
    const owned=groupPlatforms(GAMES), archived=groupPlatforms(CEMETERY);
    const matches=new Map();
    const rows=items.map(({entry,inferredYear,rawDate})=>{
      const platform=platforms.find(name=>JTDData.importPlatform(name)===entry.platform)||entry.platform;
      const key=JSON.stringify([JTDData.foldImport(entry.name),entry.platform]);
      if(!matches.has(key)){
        const candidates=JTDData.importCandidates({nom:entry.name,plateforme:platform},
          owned.get(entry.platform)||[],archived.get(entry.platform)||[]).filter(candidate=>candidate.score>0);
        const exact=candidates.filter(candidate=>candidate.exact);
        matches.set(key,{candidates:[...exact,...candidates.filter(candidate=>!candidate.exact).slice(0,5)],defaultMatch:exact.length===1?'0':''});
      }
      const match=matches.get(key);
      const matched=match.defaultMatch===''?null:match.candidates[Number(match.defaultMatch)];
      const imported=known.get(entry.importKey);
      return {entry:{...entry,platform},inferredYear,rawDate,imported,...match,
        possible:similar.has(JTDJournalImport.signature(entry))||
          (matched&&similar.has(JTDJournalImport.signature({...entry,name:matched.nom})))};
    });
    const location={collection:'Collection',sold:'Cimetière · vendu',pending:'Cimetière · à vendre'};
    const matchControl=item=>{
      if(!item.candidates.length) return '';
      const options={'':item.imported?'Garder le nom et l’image actuels':'Garder le titre du CSV'};
      for(const [index,game] of item.candidates.entries()){
        options[index]=[game.nom,location[game.location],safeURL(game.image,true)?'avec image':''].filter(Boolean).join(' · ');
      }
      return '<label class="journal-import-match">Jeu correspondant '+select('importMatch',options,item.defaultMatch)+'</label>';
    };
    const dateMode={'exact':'Exacte','approx':'Approximative','year':'Année seule'};
    const line=(item,index)=>{
      const entry=item.entry;
      const info=[entry.platform,completions[entry.completion],entry.replayed?'Rejoué':'',item.imported?(item.candidates.length?'Déjà importée · nom et image modifiables':'Déjà importée'):item.possible?'Doublon possible':item.defaultMatch!==''?'Correspondance proposée':item.candidates.length?'Correspondance à choisir':''].filter(Boolean).join(' · ');
      const flagged=item.inferredYear?'Année proposée : '+entry.date.slice(0,4):entry.yearOnly?'Année seule':entry.estimated?'Date signalée par !':'';
      return '<li class="journal-import-row" data-import-index="'+index+'">'+
        '<label class="journal-import-choice"><input type="checkbox" name="include"'+(item.imported?(item.candidates.length?'':' disabled'):item.possible?'':' checked')+'>'+
        '<span><strong>'+esc(entry.name)+'</strong><small>'+esc(info)+'</small></span></label>'+
        matchControl(item)+
        (item.imported?'':'<div class="journal-import-fields">'+
        '<label>Repère de tri <input type="date" name="importDate" value="'+esc(entry.date)+'" aria-label="Repère de tri"></label>'+
        '<label>Précision '+select('dateMode',dateMode,entry.yearOnly?'year':entry.estimated?'approx':'exact')+'</label>'+
        (!entry.format?'<label>Support '+select('importFormat',{'':'Non renseigné',...formats},'')+'</label>':'')+
        '</div>')+(flagged?'<small class="journal-import-flag">'+esc(flagged)+' · '+esc(item.rawDate)+'</small>':'')+'</li>';
    };
    show('Importer les complétions',
      '<form id="journal-form" class="journal-import-preview">'+
      '<p class="journal-empty">Une correspondance reprend le nom et l’image du jeu. Pour une entrée déjà importée, coche la ligne pour actualiser uniquement ces deux éléments.</p>'+
      '<ol class="journal-import-list">'+rows.map(line).join('')+'</ol>'+
      '<p id="journal-import-count" role="status"></p>'+
      '<p id="journal-error" role="alert" class="journal-error"></p></form>',{editing:true});
    const form=$('journal-form');
    const selected=()=>[...form.querySelectorAll('[name="include"]:checked')];
    const update=()=>{
      const count=selected().length;
      $('journal-import-count').textContent=count+' sélectionnée'+(count>1?'s':'')+' sur '+rows.length+' complétions';
      $('journal-save').textContent='Importer ('+count+')';
      $('journal-save').disabled=!count;
    };
    form.addEventListener('change',update);
    update();
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(generation!==window.JTDAccountGeneration){close();return;}
      try{
        const current=records(), present=new Map(current.filter(entry=>entry?.importKey).map(entry=>[entry.importKey,entry]));
        const added=[], updated=new Map();
        for(const checkbox of selected()){
          const line=checkbox.closest('[data-import-index]');
          const item=rows[Number(line.dataset.importIndex)];
          const match=line.querySelector('[name="importMatch"]')?.value;
          const game=match?item.candidates[Number(match)]:null;
          const currentEntry=present.get(item.entry.importKey);
          const identity=game?{name:game.nom}:null;
          const image=game&&safeURL(game.image,true);
          if(image) Object.assign(identity,{image,imageFit:game.imageFit==='cover'?'cover':'contain'});
          if(currentEntry){
            if(identity) updated.set(currentEntry.id,{...currentEntry,...identity});
            continue;
          }
          const date=line.querySelector('[name="importDate"]').value;
          if(!validDay(date)) throw Error('Date invalide pour « '+item.entry.name+' ».');
          const mode=line.querySelector('[name="dateMode"]').value;
          added.push({...item.entry,...identity,id:crypto.randomUUID(),date,estimated:mode!=='exact',yearOnly:mode==='year',format:line.querySelector('[name="importFormat"]')?.value??item.entry.format});
        }
        if(added.length||updated.size) commit([...current.map(entry=>updated.get(entry?.id)||entry),...added]);
        close();
        if(added.length||updated.size){
          $('journal-layout').dataset.tab='completed';
          syncTabs();
          if(navigationPage!=='journal') goToPage('journal');
          render();
          $('journal-year').value=[...added,...updated.values()].map(entry=>entry.date.slice(0,4)).sort().at(-1);
        }
        render();
        showToast([added.length?added.length+' importée(s)':'',updated.size?updated.size+' mise(s) à jour':''].filter(Boolean).join(' · ')||'Aucun changement.');
      }catch(error){$('journal-error').textContent=error.message;}
    });
  }
  $('journal-import-open')?.addEventListener('click',()=>$('journal-import-file').click());
  $('journal-import-file').addEventListener('change',async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    const generation=window.JTDAccountGeneration;
    try{
      if(file.size>1000000) throw Error('Le fichier dépasse 1 Mo.');
      const items=JTDJournalImport.parse(await file.text());
      if(generation!==window.JTDAccountGeneration) return;
      if(!items.length) throw Error('Le CSV ne contient aucune complétion.');
      importPreview(items,generation);
    }catch(error){showToast(error.message);}
  });
  const mobileJournal=matchMedia('(max-width:820px)');
  function syncTabs(){
    const layout=$('journal-layout');
    const selected=!redesign && mobileJournal.matches ? layout.dataset.tab : layout.dataset.side;
    document.querySelectorAll('[data-journal-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.journalTab===selected)));
    if(redesign){
      document.querySelector('[data-journal-tab=backlog]').lastChild.textContent=mobileJournal.matches?'Backlog':'À jouer';
      const report=$('journal-report-open');
      if(mobileJournal.matches) $('journal-mobile-synthesis').append(report);
      else $('journal-summary-lists').before(report);
    }
  }
  mobileJournal.addEventListener('change',syncTabs);
  syncTabs();
  $('journal-year').addEventListener('change',render);
  $('journal-stats-year').addEventListener('change',event=>{
    $('journal-year').value=event.target.value;
    render();
  });
  $('journal-history-search').addEventListener('input',render);
  $('journal-history-platform').addEventListener('change',render);
  function setMobileView(view,side){
    $('page-journal').dataset.journalView=view;
    document.querySelectorAll('[data-journal-view-button]').forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.journalViewButton===view)));
    if(side){
      $('journal-layout').dataset.side=side;
      syncTabs();
    }
  }
  document.querySelectorAll('[data-journal-view-button]').forEach(button=>button.addEventListener('click',()=>{
    setMobileView(button.dataset.journalViewButton);
  }));
  $('journal-sort').addEventListener('change',event=>{sortByYear.set($('journal-year').value,event.target.value);render();});
  const filters=document.querySelectorAll('[data-releases]');
  for(const button of filters) button.onclick=()=>{
    releaseFilter=button.dataset.releases;
    filters.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    renderReleaseCards($('journal-wishlist-rows'),releaseFilter);
  };
  $('journal-intentions-to-confirm').addEventListener('click',()=>openReleaseCatalogue('pending'));
  $('journal-release-add').addEventListener('click',()=>openReleaseSheet({},true));
  $('journal-report-open').addEventListener('click',()=>afterJournalDraft(openReport));
  $('journal-history-add').addEventListener('click',()=>edit({group:'completed'}));
  $('journal-close').addEventListener('click',dismiss);
  $('journal-back').addEventListener('click',dismiss);
  const journalDragType='application/x-regal-journal-entry';
  let journalDrag=null, suppressJournalClickUntil=0;
  const journalPage=$('page-journal');
  function clearJournalDrag(){
    journalDrag=null;
    journalPage.classList.remove('journal-drag-active');
    journalPage.querySelectorAll('.journal-dragging,.journal-drop-over').forEach(element=>element.classList.remove('journal-dragging','journal-drop-over'));
  }
  function journalDropTarget(event){
    const zone=event.target.closest?.('[data-journal-drop]');
    if(!journalDrag||!zone||navigationPage!=='journal'||journalDrag.generation!==window.JTDAccountGeneration) return null;
    if(!Array.from(event.dataTransfer?.types||[]).includes(journalDragType)) return null;
    const target=zone.dataset.journalDrop;
    const entry=records().find(item=>item?.id===journalDrag.id);
    if(!entry||entry.group!==journalDrag.group) return null;
    const allowed=target==='completed'?entry.group==='playing':['playing','backlog'].includes(target)&&target!==entry.group;
    return allowed?{zone,target,entry}:null;
  }
  journalPage.addEventListener('dragstart',event=>{
    const row=event.target.closest?.('[data-journal-entry][draggable="true"]');
    const entry=records().find(item=>item?.id===row?.dataset.journalEntry);
    if(!entry||!['playing','backlog'].includes(entry.group)||!event.dataTransfer) return;
    journalDrag={id:entry.id,group:entry.group,generation:window.JTDAccountGeneration};
    event.dataTransfer.setData(journalDragType,entry.id);
    event.dataTransfer.effectAllowed='move';
    row.classList.add('journal-dragging');journalPage.classList.add('journal-drag-active');
  });
  journalPage.addEventListener('dragover',event=>{
    const drop=journalDropTarget(event);
    journalPage.querySelectorAll('.journal-drop-over').forEach(element=>element.classList.remove('journal-drop-over'));
    if(!drop) return;
    event.preventDefault();event.dataTransfer.dropEffect='move';drop.zone.classList.add('journal-drop-over');
  });
  journalPage.addEventListener('dragleave',event=>{
    const zone=event.target.closest?.('[data-journal-drop]');
    if(zone&&(!(event.relatedTarget instanceof Node)||!zone.contains(event.relatedTarget))) zone.classList.remove('journal-drop-over');
  });
  journalPage.addEventListener('dragend',clearJournalDrag);
  journalPage.addEventListener('drop',event=>{
    const drop=journalDropTarget(event);
    const valid=drop&&event.dataTransfer.getData(journalDragType)===journalDrag.id;
    clearJournalDrag();
    if(!valid) return;
    event.preventDefault();suppressJournalClickUntil=performance.now()+250;
    try{
      if(drop.target==='completed') edit({...drop.entry,group:'completed'},true);
      else{
        commit(records().map(entry=>entry?.id===drop.entry.id?{...entry,group:drop.target}:entry));
        render();
        $('journal-'+drop.target).querySelector('[data-journal-entry="'+CSS.escape(drop.entry.id)+'"]')?.focus({preventScroll:true});
      }
    }catch(error){showToast(error.message);}
  });
  window.openJournalCatalogueEntry=(group,item,kind)=>{
    edit({
      group,name:item.nom,platform:item.plateforme,
      format:kind==='physical'?'physical':kind==='digital'?'digital':'extension',
      image:item.image,squareImage:item.squareImage,squareImageFit:item.squareImageFit,
      nintendoTitleId:item.nintendoTitleId
    });
  };
  $('global-add').addEventListener('click',event=>{
    const add=event.target.closest('[data-journal-add]');
    if(add){
      if(redesign && add.dataset.journalAdd==='release') openReleaseSheet({},true);
      else edit({group:add.dataset.journalAdd});
    }
  });
  $('page-journal').addEventListener('click',event=>{
    if(performance.now()<suppressJournalClickUntil){event.preventDefault();return;}
    const summaryLink=event.target.closest('[data-journal-summary-view]');
    if(summaryLink){
      setMobileView(summaryLink.dataset.journalSummaryView,summaryLink.dataset.journalSummarySide || 'backlog');
      document.querySelector('[data-journal-view-button="'+summaryLink.dataset.journalSummaryView+'"]').focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    const release=event.target.closest('[data-journal-summary-release]');
    if(release) window.openJournalRelease(release.dataset.journalSummaryRelease);
    const row=event.target.closest('[data-journal-entry]');
    if(row){
      const entry=records().find(item=>item?.id===row.dataset.journalEntry);
      if(entry) afterJournalDraft(()=>detail(entry));
    }
    const tab=event.target.closest('[data-journal-tab]');
    if(tab){
      const layout=$('journal-layout'), target=tab.dataset.journalTab;
      if(!redesign) layout.dataset.tab=target;
      if(target!=='completed') layout.dataset.side=target;
      syncTabs();
    }
  });
  if(navigationPage==='journal') render();
})();
