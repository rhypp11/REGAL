(() => {
  if (!IS_PREVIEW_MODE) return;

  const examples = [
    {id:'solaria', name:'La Traversée de Solaria', art:'garden', versions:[
      {id:'switch-physical', platform:'Nintendo Switch 2', format:'Physique', date:'2027-02-12', collection:true, play:true}
    ]},
    {id:'aster', name:'Les Jardins d’Aster', art:'mountains', versions:[
      {id:'pc-digital', platform:'PC', format:'Numérique', date:'2027-03-05', collection:false, play:true},
      {id:'switch-physical', platform:'Nintendo Switch 2', format:'Physique', date:'2027-04', collection:true, play:false}
    ]},
    {id:'echos', name:'Échos de cristal', art:'lighthouse', versions:[
      {id:'pc-digital', platform:'PC', format:'Numérique', date:'', collection:false, play:true}
    ]}
  ];
  const filters = {all:'Toutes', collection:'Collection', play:'Pour jouer'};
  const storageKey = 'jtd:sandbox:release-tracking-v1';
  const page = document.getElementById('page-releases');
  const content = document.getElementById('releases-content');
  const back = document.getElementById('releases-back');
  const home = document.getElementById('home-releases');
  const wishlistRows = document.getElementById('wishlist-rows');
  const homeLayout = matchMedia('(max-width:820px)');
  const journal = document.getElementById('journal-releases');
  const showJournal = window.RGL_RELEASES_JOURNAL && JOURNAL_ENABLED;
  const entryFilters = {home:'collection',wishlist:'collection',journal:'play'};
  const dayFormat = new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'UTC'});
  const precisions = {unknown:'À préciser', date:'Date', month:'Mois', year:'Année'};
  let route;

  function readSaved(){
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch { return {}; }
  }

  function validDate(value){
    const match = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(value);
    if (!match || Number(match[1]) < 1900) return false;
    if (!match[3]) return true;
    const date = new Date(value+'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
  }

  function readReleases(){
    const saved = readSaved();
    return examples.map(game => ({
      ...game,
      versions:game.versions.map(version => {
        const update = saved[game.id]?.[version.id];
        if (!update || typeof update.date !== 'string' || (update.date && !validDate(update.date))) return version;
        return {...version,date:update.date,collection:update.collection === true,play:update.play === true};
      })
    }));
  }

  function readRoute(view){
    return {
      release:examples.some(game => game.id === view.release) ? view.release : '',
      releaseFilter:Object.hasOwn(filters,view.releaseFilter) ? view.releaseFilter : 'all',
      releaseFrom:view.releaseFrom === 'journal' && showJournal ? 'journal' : view.releaseFrom === 'wishlist' ? 'wishlist' : 'home'
    };
  }

  function navigate(changes, focus){
    const next = {...navigationSnapshot(),page:'releases',boardView:null,...changes};
    const hash = navigationHash(next);
    if (hash !== location.hash) history.pushState(null,'',hash);
    applyNavigation(next);
    window.scrollTo(0,0);
    (focus?.() || content.querySelector('h1'))?.focus({preventScroll:true});
  }

  function open(source, release = ''){
    navigate({release,releaseFilter:entryFilters[source],releaseFrom:source});
  }

  function dateLabel(date){
    if (!date) return 'Date à préciser';
    if (date.length === 10) return dayFormat.format(new Date(date+'T00:00:00Z'));
    return parseWishlistDate(date).label;
  }

  function sortedReleases(filter, upcoming = false){
    const compare = (a,b) => (a.date || '9999-99').localeCompare(b.date || '9999-99');
    const today = new Date();
    const localDate = [today.getFullYear(),today.getMonth()+1,today.getDate()].map(part => String(part).padStart(2,'0')).join('-');
    const matches = version => filter === 'all' ? version.collection || version.play : version[filter];
    return readReleases().map(game => ({
      ...game,
      versions:game.versions.filter(version => matches(version) &&
        (!upcoming || (version.date && version.date >= localDate.slice(0,version.date.length)))).sort(compare)
    })).filter(game => game.versions.length).sort((a,b) => compare(a.versions[0],b.versions[0]));
  }

  function row(game){
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'releases-row';
    button.dataset.release = game.id;
    button.innerHTML = '<img src="preview-assets/'+game.art+'.svg" alt="" width="44" height="44">'+
      '<span><strong>'+escapeHTML(game.name)+'</strong>'+game.versions.map(version =>
        '<small>'+escapeHTML(version.platform)+' · '+escapeHTML(dateLabel(version.date))+'</small>'
      ).join('')+'</span><span class="releases-chevron" aria-hidden="true">›</span>';
    return button;
  }

  function renderReminder(panel,filter,limit){
    const games = sortedReleases(filter,true).slice(0,limit);
    const list = panel.querySelector('.releases-rows');
    list.replaceChildren(...games.map(row));
    if (!games.length) list.innerHTML = '<p class="releases-muted">Aucune sortie à venir.</p>';
  }

  function renderReminders(){
    renderReminder(home,'collection',3);
    if (showJournal) renderReminder(journal,'play',2);
  }

  function placeWishlistReminder(){
    const mobileWishlist = document.querySelector('.rgl-preview-wishlist');
    if (homeLayout.matches && !homeBoardView && mobileWishlist){
      if (home.parentElement !== mobileWishlist) mobileWishlist.append(home);
    } else if (home.nextElementSibling !== wishlistRows){
      wishlistRows.before(home);
    }
  }

  function bindReminder(panel,getSource){
    panel.addEventListener('click',event => {
      const row = event.target.closest('[data-release]');
      if (row || event.target.closest('header button')) open(getSource(),row?.dataset.release);
    });
    panel.classList.remove('hidden');
  }

  function renderList(){
    const {releaseFilter} = route;
    content.innerHTML = '<h1 tabindex="-1">Sorties</h1><div class="releases-filters" role="group" aria-label="Filtrer les sorties">'+
      Object.entries(filters).map(([id,label]) => '<button type="button" class="btn btn-ghost" data-release-filter="'+id+'" aria-pressed="'+(id === releaseFilter)+'">'+label+'</button>').join('')+
      '</div><div class="releases-calendar"></div>';
    const calendar = content.querySelector('.releases-calendar');
    const groups = new Map();
    for (const game of sortedReleases(releaseFilter)){
      const key = game.versions[0].date.slice(0,7);
      if (!groups.has(key)){
        const title = dateLabel(key);
        const section = document.createElement('section');
        section.className = 'releases-group';
        section.innerHTML = '<h2>'+escapeHTML(title[0].toUpperCase()+title.slice(1))+'</h2><div class="releases-rows"></div>';
        groups.set(key,section.lastElementChild);
        calendar.append(section);
      }
      groups.get(key).append(row(game));
    }
    if (!groups.size) calendar.innerHTML = '<p class="releases-muted">Aucune sortie suivie.</p>';
  }

  function versionLabel(version){
    return escapeHTML(version.platform+' · '+version.format);
  }

  function renderDetail(game){
    content.innerHTML = '<img class="releases-banner" src="preview-assets/'+game.art+'.svg" alt="">'+
      '<h1 tabindex="-1">'+escapeHTML(game.name)+'</h1><div class="releases-versions">'+game.versions.map(version =>
        '<section class="releases-card"><h2>'+versionLabel(version)+'</h2><p class="releases-muted">'+escapeHTML(dateLabel(version.date))+'</p>'+
        '<div class="releases-tags">'+(version.collection ? '<span>Collection</span>' : '')+(version.play ? '<span>Pour jouer</span>' : '')+
        (!version.collection && !version.play ? '<small class="releases-muted">Suivi désactivé</small>' : '')+'</div></section>'
      ).join('')+'</div><button type="button" class="btn btn-primary" id="releases-edit">Modifier le suivi</button>';
    content.querySelector('#releases-edit').onclick = () => renderEditor(game);
  }

  function configureDate(field,date){
    const precision = field.querySelector('select');
    const input = field.querySelector('[name="date"]');
    const label = input.closest('label');
    precision.value = {10:'date',7:'month',4:'year'}[date.length] || 'unknown';
    function updateType(){
      const mode = precision.value;
      input.type = mode === 'year' ? 'number' : mode === 'unknown' ? 'text' : mode;
      input.min = mode === 'year' ? '1900' : mode === 'month' ? '1900-01' : '1900-01-01';
      input.max = mode === 'year' ? '9999' : mode === 'month' ? '9999-12' : '9999-12-31';
      input.placeholder = mode === 'month' ? 'AAAA-MM' : '';
      label.hidden = input.disabled = mode === 'unknown';
      input.required = !input.disabled;
      input.setCustomValidity('');
    }
    updateType();
    input.value = date;
    precision.onchange = () => {
      const previous = input.value;
      updateType();
      const length = {date:10,month:7,year:4}[precision.value];
      input.value = previous.length >= length ? previous.slice(0,length) : '';
    };
    input.oninput = () => input.setCustomValidity('');
  }

  function renderEditor(game){
    content.innerHTML = '<h1 tabindex="-1">Modifier le suivi</h1><p class="releases-muted">'+escapeHTML(game.name)+'</p>'+
      '<form><div class="releases-versions">'+game.versions.map(version =>
        '<fieldset class="releases-card"><legend>'+versionLabel(version)+'</legend><div class="releases-date-fields">'+
        '<label>Précision<select name="precision">'+Object.entries(precisions).map(([key,label]) =>
          '<option value="'+key+'">'+label+'</option>').join('')+'</select></label>'+
        '<label>Date de sortie<input name="date"></label></div>'+
        [['collection','Collection'],['play','Pour jouer']].map(([key,label]) =>
          '<label class="releases-check"><input type="checkbox" name="'+key+'"'+(version[key] ? ' checked' : '')+'>'+label+'</label>'
        ).join('')+'</fieldset>'
      ).join('')+'</div><div class="releases-actions"><button type="button" class="btn btn-ghost" id="releases-cancel">Annuler</button>'+
      '<button class="btn btn-primary">Enregistrer</button></div><p role="alert" class="releases-error"></p></form>';
    const form = content.querySelector('form');
    const fields = [...form.querySelectorAll('fieldset')];
    fields.forEach((field,index) => configureDate(field,game.versions[index].date));
    form.querySelector('#releases-cancel').onclick = () => {
      renderDetail(game);
      content.querySelector('#releases-edit').focus();
    };
    content.querySelector('h1').focus();
    form.onsubmit = event => {
      event.preventDefault();
      const saved = readSaved();
      const updates = {...saved[game.id]};
      for (const [index,field] of fields.entries()){
        const input = field.querySelector('[name="date"]');
        const date = input.disabled ? '' : input.value;
        const length = {date:10,month:7,year:4}[field.querySelector('select').value];
        if (!input.disabled && (date.length !== length || !validDate(date))){
          input.setCustomValidity('Indique une date valide avec la précision choisie.');
          input.reportValidity();
          return;
        }
        const previous = game.versions[index];
        const change = {date,collection:field.querySelector('[name="collection"]').checked,play:field.querySelector('[name="play"]').checked};
        if (Object.keys(change).some(key => change[key] !== previous[key])) updates[previous.id] = change;
      }
      try {
        localStorage.setItem(storageKey,JSON.stringify({...saved,[game.id]:updates}));
      } catch {
        form.querySelector('[role="alert"]').textContent = 'Le suivi n’a pas pu être enregistré sur cet appareil.';
        return;
      }
      renderReminders();
      renderDetail(readReleases().find(item => item.id === game.id));
      content.querySelector('#releases-edit').focus();
      showToast('Suivi enregistré');
    };
  }

  function render(view){
    route = readRoute(view || {});
    const game = readReleases().find(item => item.id === route.release);
    page.classList.toggle('releases-detail',!!game);
    const originLabel = {home:'Accueil',wishlist:'Wishlist',journal:'Journal'}[route.releaseFrom];
    back.textContent = game ? '← Sorties' : '← '+originLabel;
    if (game){
      document.title = game.name;
      renderDetail(game);
    } else {
      renderList();
    }
  }

  back.onclick = () => {
    if (content.querySelector('#releases-cancel')){
      content.querySelector('#releases-cancel').click();
    } else if (route.release){
      const id = route.release;
      navigate({release:''},() => content.querySelector('[data-release="'+id+'"]'));
    } else {
      const source = route.releaseFrom;
      navigate({page:source === 'journal' ? 'journal' : 'home',boardView:source === 'wishlist' ? 'wishlist' : null},() =>
        document.getElementById(source === 'journal' ? 'journal-releases-open' : 'home-releases-open'));
    }
  };
  content.addEventListener('click',event => {
    const row = event.target.closest('[data-release]');
    if (row) navigate({release:row.dataset.release});
    const filter = event.target.closest('[data-release-filter]');
    if (filter) navigate({releaseFilter:filter.dataset.releaseFilter},() =>
      content.querySelector('[aria-pressed="true"]'));
  });
  bindReminder(home,() => homeBoardView === 'wishlist' ? 'wishlist' : 'home');
  if (showJournal){
    bindReminder(journal,() => 'journal');
    document.querySelector('[data-journal-tab="release"]').classList.add('hidden');
    document.querySelector('[data-journal-panel="release"]').classList.add('hidden');
  }
  homeLayout.addEventListener('change',placeWishlistReminder);
  placeWishlistReminder();
  renderReminders();
  window.RGLReleases = {readRoute,render,placeWishlistReminder};
})();
