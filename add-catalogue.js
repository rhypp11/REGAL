(() => {
  if (!window.JTD_PREVIEW_MODE || new URLSearchParams(location.search).get('catalogue') !== '1') return;

  const types = {physical:'Physique', digital:'Numérique', dlc:'DLC', upgrade:'Mise à niveau'};
  const destinations = {
    'add-btn':'Collection', 'add-wishlist-btn':'Wishlist', 'add-arrival-btn':'Arrivages',
    completed:'Complétion', playing:'En cours', backlog:'À faire', release:'Sortie'
  };
  const examples = [{
    nom:'Digimon Story Time Stranger – Additional Digimon & Episode Pack 2: GAKU−RAN',
    plateforme:'PC', provider:'Steam', kind:'dlc', parentTitle:'Digimon Story Time Stranger',
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3524270/c851619352446d7bef34900671801cf39dc69558/header.jpg'
  }];
  const add = document.createElement('div');
  add.id = 'catalogue-add-overlay';
  add.className = 'modal-overlay hidden';
  add.setAttribute('role','dialog');
  add.setAttribute('aria-modal','true');
  add.setAttribute('aria-labelledby','catalogue-add-title');
  add.innerHTML = `
    <form class="modal catalogue-add">
      <header class="catalogue-add-heading">
        <h2 id="catalogue-add-title"></h2>
      </header>
      <div class="field">
        <label for="catalogue-platform">Plateforme</label>
        <select id="catalogue-platform" required></select>
      </div>
      <fieldset class="catalogue-kinds">
        <legend id="catalogue-kind-label">Support</legend>
        <div class="purchase-format-options">
          ${Object.entries(types).map(([key,label])=>`
            <label><input type="radio" name="catalogue-kind" value="${key}">
              <span class="purchase-format-icon" aria-hidden="true">${MEDIA_ICONS[key]}</span><span>${label}</span></label>`).join('')}
        </div>
      </fieldset>
      <div class="field">
        <div class="catalogue-name-heading">
          <label for="catalogue-name">Nom du jeu</label>
          <button type="button" class="catalogue-mode">Saisir manuellement</button>
        </div>
        <input id="catalogue-name" autocomplete="off" maxlength="500" required aria-controls="catalogue-suggestions">
        <div id="catalogue-suggestions" class="catalogue-suggestions" aria-label="Suggestions"></div>
        <small class="catalogue-status" role="status"></small>
      </div>
      <footer>
        <button type="button" class="btn btn-ghost catalogue-cancel">Annuler</button>
        <button type="submit" class="btn btn-primary" disabled>Continuer</button>
      </footer>
    </form>`;
  document.body.append(add);

  const form = add.querySelector('form');
  const platform = add.querySelector('#catalogue-platform');
  const name = add.querySelector('#catalogue-name');
  const mode = add.querySelector('.catalogue-mode');
  const results = add.querySelector('.catalogue-suggestions');
  const status = add.querySelector('.catalogue-status');
  const submit = add.querySelector('[type=submit]');
  const choices = [...form.elements['catalogue-kind']];
  const kind = () => form.elements['catalogue-kind'].value;
  const kinds = add.querySelector('.catalogue-kinds');
  const kindLabel = kinds.querySelector('legend');
  const isOpen = () => !add.classList.contains('hidden');
  function close(){
    revision++;
    clearTimeout(timer);
    JTDDialogs.close(add.id);
  }
  const platformKey = value => JTDData.searchKey(JTDData.importPlatform(value));
  let destination, editorFields, manual, selected, revision = 0, timer;

  function setStatus(message = ''){
    status.textContent = message;
  }

  function renderChoices(rows){
    for (const row of rows) {
      const button = document.createElement('button');
      button.type = 'button';
      const text = document.createElement('span');
      const title = document.createElement('strong');
      const details = document.createElement('small');
      title.textContent = row.nom;
      details.textContent = row.plateforme+' · '+row.provider;
      text.append(title,details);
      if (row.squareImage || row.image) {
        const thumbnail = new Image();
        thumbnail.alt = '';
        thumbnail.src = row.squareImage || row.image;
        button.append(thumbnail);
      }
      button.append(text);
      button.addEventListener('click',async () => {
        const current = ++revision;
        name.value = row.nom;
        results.replaceChildren();
        setStatus('Récupération des visuels…');
        const resolved = await storeCatalogue.resolveArtwork(row);
        if (!isOpen() || current !== revision) return;
        selected = resolved;
        setStatus(row.provider+' · '+(resolved.image && resolved.squareImage && resolved.image !== resolved.squareImage ? 'Deux visuels prêts à importer' :
          resolved.image || resolved.squareImage ? 'Un visuel prêt à importer' : 'Titre sélectionné'));
        submit.disabled = false;
        name.focus({preventScroll:true});
      });
      results.append(button);
    }
  }

  function search(){
    clearTimeout(timer);
    const current = ++revision;
    selected = null;
    results.replaceChildren();
    setStatus();
    const query = name.value.trim();
    name.disabled = !platform.value;
    submit.disabled = !(manual && platform.value && query);
    name.placeholder = !platform.value ? 'Choisis d’abord une plateforme' : manual ? 'Nom du jeu' : 'Rechercher dans le catalogue';
    if (manual || !platform.value || query.length < 2) return;

    timer = setTimeout(async () => {
      const key = platformKey(platform.value);
      const content = kind();
      const fold = JTDData.searchKey;
      const unspecifiedMedia = destination === 'add-wishlist-btn' || destination === 'release';
      const local = editorFields ? [] : GAMES.filter(item => {
        const itemKind = JTDData.isAddon(item) ? item.contentType : JTDData.isDigital(item) ? 'digital' : 'physical';
        const sameKind = unspecifiedMedia && (content === 'physical' || content === 'digital')
          ? !JTDData.isAddon(item) : itemKind === content;
        return platformKey(item.plateforme) === key && sameKind && fold(item.nom).includes(fold(query));
      }).map(item => ({...item,provider:'Collection'}));
      const remote = examples.filter(item => platformKey(item.plateforme) === key &&
        item.kind === content && fold(item.nom).includes(fold(query)));
      const nintendo = switchArtworkMarket.platformOf(platform.value);
      if (nintendo && (content === 'physical' || content === 'digital')) {
        try {
          const rows = await switchArtworkMarket.load();
          remote.push(...switchArtworkMarket.search(rows,query,nintendo).map(row => ({
            nom:row.name, plateforme:platform.value, provider:'Nintendo',
            squareImage:row.square, image:row.banner, nintendoTitleId:row.id
          })));
        } catch {
          if (current === revision) setStatus('Catalogue Nintendo indisponible.');
        }
      }
      if (!nintendo && !/nintendo/i.test(key) && (content === 'physical' || content === 'digital')) {
        try {
          const stores = await storeCatalogue.search(query,platform.value);
          remote.push(...stores.rows);
          if (current === revision && stores.partial) setStatus('Un catalogue est temporairement indisponible.');
        } catch {
          if (current === revision) setStatus('Catalogues indisponibles. Tu peux saisir le titre manuellement.');
        }
      }
      if (!isOpen() || current !== revision) return;
      const names = new Set();
      const rows = [...local,...remote].filter(row => {
        const title = fold(row.nom);
        if (names.has(title)) return false;
        names.add(title);
        return true;
      }).slice(0,8);
      renderChoices(rows);
      if (!rows.length && !status.textContent) setStatus('Aucun résultat. Tu peux saisir le titre manuellement.');
    },160);
  }

  function open(target, editedFields=null){
    editorFields = editedFields;
    destination = target;
    manual = false;
    name.value = editedFields?.name.value || '';
    mode.textContent = 'Saisir manuellement';
    add.querySelector('h2').textContent = editorFields ? 'Récupérer le titre et les visuels' : 'Ajouter · '+destinations[target];
    platform.replaceChildren(new Option('Choisir une plateforme…',''));
    const platforms = new Map();
    for (const value of [...allPlatformNames(),'PC','PlayStation 5','Switch','Switch 2']) {
      if (!platforms.has(platformKey(value))) platforms.set(platformKey(value),value);
    }
    for (const value of [...platforms.values()].sort((a,b)=>a.localeCompare(b,'fr'))) platform.add(new Option(value==='PC'?'PC (Steam)':value,value));
    if(editorFields){
      platform.add(new Option(editorFields.platform.value,editorFields.platform.value));
      platform.value = editorFields.platform.value;
    }
    platform.disabled = !!editorFields;
    const wishlist = target === 'add-wishlist-btn';
    const arrivals = target === 'add-arrival-btn';
    const unknownSupport = target === 'release';
    kinds.hidden = !!editorFields || arrivals || unknownSupport;
    kindLabel.textContent = wishlist ? 'Contenu' : 'Support';
    choices[0].closest('label').lastElementChild.textContent = wishlist ? 'Jeu' : 'Physique';
    for (const choice of choices) {
      choice.closest('label').hidden = wishlist && choice.value !== 'physical' && choice.value !== 'dlc';
      choice.disabled = choice.closest('label').hidden;
    }
    choices.find(choice=>choice.value===(editorFields?.kind ||
      (target==='add-btn'||wishlist||arrivals?'physical':'digital'))).checked = true;
    search();
    JTDDialogs.open(add.id,{onDismiss:close,initialFocus:editorFields ? '#catalogue-name' : '#catalogue-platform'});
  }

  platform.addEventListener('change',search);
  choices.forEach(choice=>choice.addEventListener('change',search));
  name.addEventListener('input',search);
  name.addEventListener('keydown',event=>{
    if (event.key === 'ArrowDown' && results.firstElementChild) {
      event.preventDefault();
      results.firstElementChild.focus();
    }
  });
  mode.addEventListener('click',() => {
    manual = !manual;
    mode.textContent = manual ? 'Rechercher dans le catalogue' : 'Saisir manuellement';
    search();
    if (!name.disabled) name.focus();
  });
  add.querySelector('.catalogue-cancel').addEventListener('click',close);

  function applyIdentity(prefix,item){
    const select = document.getElementById(prefix+'-plateforme');
    if (![...select.options].some(option=>option.value===item.plateforme)) select.add(new Option(item.plateforme,item.plateforme));
    setSelectValueAndSync(select.id,item.plateforme);
    document.getElementById(prefix+'-nom').value = item.nom;
    const image = document.getElementById(prefix+'-image');
    image.value = item.image || '';
    image.dispatchEvent(new Event('input',{bubbles:true}));
    fillArtworkFields(prefix,item);
  }

  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (submit.disabled) return;
    const item = {...selected,nom:name.value.trim(),plateforme:platform.value};
    const content = kind();
    close();
    if (editorFields) {
      const fields = editorFields;
      fields.name.value = item.nom;
      if (item.image) {
        fields.image.value = item.image;
        fields.image.dispatchEvent(new Event('input',{bubbles:true}));
      }
      if (item.squareImage || item.nintendoTitleId) {
        fillArtworkFields(fields.prefix,{
          squareImage:item.squareImage || document.getElementById(fields.prefix+'-square-image').value,
          squareImageFit:item.squareImageFit || document.getElementById(fields.prefix+'-square-image-fit').value,
          nintendoTitleId:item.nintendoTitleId || document.getElementById(fields.prefix+'-nintendo-id').value
        });
      }
      if(fields.prefix==='j' && (item.image || item.squareImage)) fields.name.form.dataset.artworkOverride = 'true';
      fields.image.closest('details').open = true;
      return;
    }
    if (destination === 'add-btn') {
      const parent = item.parentTitle && GAMES.find(game => !JTDData.isAddon(game) &&
        platformKey(game.plateforme) === platformKey(item.plateforme) &&
        JTDData.searchKey(game.nom) === JTDData.searchKey(item.parentTitle));
      const addon = content === 'dlc' || content === 'upgrade';
      openModal(null,'games',addon ? {kind:content,platform:item.plateforme,parentId:parent?.id} : null);
      applyIdentity('f',item);
      if (addon) return;
      const choice = document.querySelector('[name="f-media-choice"][value="'+content+'"]');
      choice.checked = true;
      choice.dispatchEvent(new Event('change',{bubbles:true}));
    } else if (destination === 'add-wishlist-btn') {
      document.getElementById(destination).click();
      applyIdentity('w',item);
      document.getElementById('w-dlc').checked = content === 'dlc';
    } else if (destination === 'add-arrival-btn') {
      document.getElementById(destination).click();
      applyIdentity('a',item);
    } else {
      window.openJournalCatalogueEntry(destination,item,content);
    }
  });

  function mount(editor,fields){
    const button=document.createElement('button');
    button.type='button';
    button.className='btn btn-ghost catalogue-lookup';
    button.textContent='Rechercher le titre et les visuels';
    fields.name.closest('.field').append(button);
    button.addEventListener('click',()=>{
      if (!fields.platform.value || fields.platform.value.startsWith('__')) {
        showToast('Choisis d’abord une plateforme du catalogue.');
        return;
      }
      const format=fields.prefix==='f'
        ? document.querySelector('[name="f-media-choice"]:checked')?.value
        : fields.prefix==='j' ? fields.name.form.elements.format?.value
          : fields.prefix==='w' && document.getElementById('w-dlc').checked ? 'dlc' : 'physical';
      open(null,{...fields,kind:format==='extension'?'dlc':format || 'digital'});
    });
  }
  window.RGLCatalogue = {mount};
  for (const prefix of ['f','a','w']) {
    const field = suffix => document.getElementById(prefix+'-'+suffix);
    mount(field('identity-editor'),{prefix,name:field('nom'),platform:field('plateforme'),image:field('image')});
  }

  document.getElementById('global-add').addEventListener('click',event=>{
    const button = event.target.closest('button');
    const target = button?.dataset.journalAdd || button?.id;
    if (!Object.hasOwn(destinations,target) || !event.isTrusted) return;
    event.preventDefault();
    event.stopPropagation();
    open(target);
  },true);
})();
