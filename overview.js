/* Search and purchase history use the data already loaded for the current session. */
(() => {
  const byId = id => document.getElementById(id);
  const searchDialog = 'global-search-overlay';
  const searchInput = byId('global-search-input');
  const results = byId('global-search-results');
  const searchStatus = byId('global-search-status');
  const searchKey = JTDData.searchKey;
  const closeSearch = () => JTDDialogs.close(searchDialog);

  function search(){
    const query = searchKey(searchInput.value.trim());
    results.replaceChildren();
    searchStatus.classList.remove('essentiel-empty-state');
    if(!query){ searchStatus.textContent = ''; return; }
    const releases=wishlistForHome();
    const sources = [
      [GAMES, () => 'Collection', openModal],
      [ARRIVALS, () => 'Arrivages', openArrivalModal],
      [releases, () => window.RGL_GALLERY_ENABLED?'Catalogue des sorties':'Wishlist', id=>window.openJournalRelease?.(id)||openWishlistModal(id)],
      [CEMETERY, item => item.saleStatus === 'sold' ? 'Ventes · Vendu' : 'Ventes · À vendre', openSaleModal]
    ];
    if(JOURNAL_ENABLED) sources.push([window.getJournalSearchEntries(), item => 'Journal · '+item.location, window.openJournalEntry]);
    const matches = [];
    for(const [items, location, open] of sources){
      for(const item of items){
        const title = searchKey(item.nom);
        const position = title.indexOf(query);
        if(position !== -1) matches.push({item, location, open, release:items===releases && window.RGL_GALLERY_ENABLED, rank:title === query ? 0 : position === 0 ? 1 : 2});
      }
    }
    matches.sort((a,b) => a.rank-b.rank || a.item.nom.localeCompare(b.item.nom,'fr'));
    const limit = 30;
    searchStatus.textContent = matches.length === 0 ? 'Aucun jeu trouvé.'
      : matches.length > limit ? `${limit} résultats affichés sur ${matches.length}`
      : `${matches.length} résultat${matches.length > 1 ? 's' : ''}`;
    searchStatus.classList.toggle('essentiel-empty-state',matches.length===0);
    for(const {item, location, open, release} of matches.slice(0,limit)){
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'overview-search-result';
      const support = item.searchSupport ?? (release ? (item.wishlistDlc?'DLC':'') : JTDData.isDigital(item) ? 'Numérique' : 'Physique');
      const type = JTDData.isAddon(item) ? ' · '+contentKind(item) : '';
      const art=purchaseArtwork(item,true);
      const image=art.image?`<span class="overview-search-art${gameImageClass(art)}">${gameImageHtml(art,'',false,'lazy')}</span>`:`<span class="overview-search-art overview-search-placeholder">${MEDIA_ICONS.game}</span>`;
      button.innerHTML = `${image}<span class="overview-search-copy"><small class="overview-search-platform">${escapeHTML(item.plateforme||'')}</small><strong>${escapeHTML(item.nom)}</strong><small class="overview-search-location">${[support+type,location(item)].filter(Boolean).map(escapeHTML).join(' · ')}</small></span><span class="overview-search-chevron" aria-hidden="true"></span>`;
      button.addEventListener('click',()=>open(item.id));
      row.append(button);
      results.append(row);
    }
  }

  byId('global-search-open').addEventListener('click',()=>{
    searchInput.value = '';
    search();
    JTDDialogs.open(searchDialog,{onDismiss:closeSearch,initialFocus:'#global-search-input'});
  });
  byId('global-search-close').addEventListener('click',closeSearch);
  byId('global-search-header-close').addEventListener('click',closeSearch);
  searchInput.addEventListener('input',search);
  searchInput.addEventListener('keydown',event=>{
    if(event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    const choices = results.querySelectorAll('button');
    if(choices.length === 1) choices[0].click();
    else choices[0]?.focus();
  });


  window.closeListSearch = closeSearch;

  const reportDialog = 'purchase-report-overlay';
  const year = byId('purchase-report-year');
  const report = byId('purchase-report-results');
  const closeReport = () => JTDDialogs.close(reportDialog);
  const purchases = () => JTDData.uniquePurchases([...GAMES,...CEMETERY]);
  const purchaseYear = item => /^(\d{4})(?:-\d{2}(?:-\d{2})?)?$/.exec(item.date || '')?.[1];
  const totals = items => escapeHTML(purchaseMoney({prix:JTDData.purchaseTotal(items)}));
  const quantity = count => `${count} achat${count > 1 ? 's' : ''}`;
  function renderReport(){
    const all = purchases();
    const undated = all.filter(item=>!purchaseYear(item)).length;
    const excluded = undated ? '<p class="overview-note">'+quantity(undated)+' sans date, hors bilan annuel.</p>' : '';
    const items = all.filter(item => purchaseYear(item) === year.value);
    if(!items.length){ report.innerHTML = '<p class="overview-note essentiel-empty-state">Aucun achat daté pour cette année.</p>'+excluded; return; }
    const platforms = new Map();
    for(const item of items){
      const platform = [...item.platforms].sort((a,b)=>a.localeCompare(b,'fr')).join(' · ');
      if(!platforms.has(platform)) platforms.set(platform,[]);
      platforms.get(platform).push(item);
    }
    const missing = items.filter(item=>item.prix == null).length;
    report.innerHTML = `<div class="purchase-report-total"><span><small>Total des achats</small><span>${quantity(items.length)}</span></span><strong>${totals(items)}</strong></div><h3 class="essentiel-board-title">Par plateforme</h3>
      <ul class="overview-list">${[...platforms].sort(([a],[b])=>a.localeCompare(b,'fr')).map(([platform,games])=>
        `<li class="purchase-report-platform"><span><strong>${escapeHTML(platform)}</strong><small>${quantity(games.length)}</small></span><span>${totals(games)}</span></li>`
      ).join('')}</ul>${missing ? `<p class="overview-note">${quantity(missing)} sans prix renseigné.</p>` : ''}${excluded}`;
  }
  byId('home-summary-meta').addEventListener('click',event=>{
    if(!event.target.closest('#purchase-report-open')) return;
    const currentYear = String(new Date().getFullYear());
    const years = [...new Set([currentYear,...purchases().map(purchaseYear).filter(Boolean)])].sort().reverse();
    year.replaceChildren(...years.map(value=>new Option(value,value)));
    year.value = currentYear;
    renderReport();
    JTDDialogs.open(reportDialog,{onDismiss:closeReport,initialFocus:'#purchase-report-year'});
  });
  year.addEventListener('change',renderReport);
  byId('purchase-report-close').addEventListener('click',closeReport);
  byId('purchase-report-header-close').addEventListener('click',closeReport);
})();
