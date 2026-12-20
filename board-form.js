/* Essentiel: adapters preserve the original controls and event handlers. */
const EssentielBoards = (()=>{
  const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const icons={game:svg('<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 10v4m-2-2h4m7-1h.01m3 2h.01"/>'),dlc:svg('<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'),collection:svg('<path d="M4 4h16v16H4zm5 0v16m5-12h3"/>'),play:svg('<path d="m8 5 12 7-12 7Z"/>')};
  const title=text=>{const h=document.createElement('h3');h.className='essentiel-board-title';h.textContent=text;return h;};
  const card=(...nodes)=>{const el=document.createElement('div');el.className='essentiel-board-card';el.append(...nodes.filter(Boolean));return el;};
  const field=(root,id)=>root.querySelector('#'+id)?.closest('.field');
  const section=(root,label,...nodes)=>root.append(title(label),card(...nodes));
  const close=(header,id)=>{if(header.querySelector('.essentiel-board-close'))return;const b=document.createElement('button');b.type='button';b.className='essentiel-board-close';b.setAttribute('aria-label','Fermer');b.innerHTML=svg('<path d="m6 6 12 12M6 18 18 6"/>');b.onclick=()=>document.getElementById(id).click();header.append(b);};
  function board(overlay,prefix){
    const root=document.getElementById(overlay);if(!root||root.classList.contains('essentiel-board-form'))return;
    const identity=root.querySelector('#'+prefix+'-identity-editor'),context=root.querySelector('#'+prefix+'-context-editor');if(!identity||!context)return;
    root.classList.add('essentiel-board-form');
    const row=identity.querySelector('.identity-core-row'),edition=row.querySelector('.edition-options');
    section(identity,'Identité',field(identity,prefix+'-plateforme'),field(identity,prefix+'-nom'));section(identity,'Édition',edition);if(!row.children.length)row.remove();
    if(prefix==='a'){
      const date=field(context,'a-date'),price=field(context,'a-prix'),source=field(context,'a-source'),art=context.querySelector('#a-image-options'),oldRow=date.parentElement;
      context.closest('.form-section').querySelector('.sheet-section-title').classList.add('essentiel-context-title');
      section(context,'Achat',price,source);section(context,'Livraison',date);section(context,'Illustrations',art);if(!oldRow.children.length)oldRow.remove();
      close(root.querySelector('.sheet-dialog-heading'),'a-cancel-btn');
    }else{
      const type=context.querySelector('.wishlist-dlc-field'),tag=context.querySelector('.wishlist-tag-fields'),date=field(context,'w-date'),link=field(context,'w-lien'),art=context.querySelector('#w-image-options'),origin=context.querySelector('#w-origin-picker');
      context.closest('.form-section').querySelector('.sheet-section-title').classList.add('essentiel-context-title');
      section(context,'Sortie',type,date,link);section(context,'Intentions',tag);section(context,'Illustrations',art);context.append(origin);
      close(root.querySelector('.sheet-dialog-heading'),'w-cancel-btn');
    }
  }
  function release(form){
    form.classList.add('essentiel-board-release');
    const [identity,details]=form.querySelectorAll('.journal-sheet-panel');
    const kind=field(identity,'release-kind'),platform=field(identity,'release-platform'),name=field(identity,'release-name'),art=field(identity,'release-square'),preview=identity.querySelector('.journal-release-preview'),search=identity.querySelector('.journal-art-search');
    const select=kind.querySelector('select'),group=document.createElement('div');group.className='essentiel-board-choices';group.setAttribute('role','group');group.setAttribute('aria-label','Type de contenu');
    function sync(){for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.value===select.value));}
    for(const option of select.options){const b=document.createElement('button');b.type='button';b.dataset.value=option.value;b.innerHTML=MEDIA_ICONS[option.value]||icons[option.value];b.append(document.createTextNode(option.textContent));b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));};group.append(b);}
    select.classList.add('essentiel-native-choice');select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.addEventListener('change',sync);kind.querySelector('label')?.classList.add('essentiel-native-choice');kind.append(group);sync();
    identity.querySelector('h3').remove();section(identity,'Type de contenu',kind);section(identity,'Identité',platform,name);section(identity,'Illustrations',art,preview,search);
    const intents=details.querySelector('.wishlist-tag-fields'),date=details.querySelector('.flexible-date-field')||details.querySelector('[data-date-mode]')?.closest('.field'),link=field(details,'release-link');
    details.querySelector('h3').remove();section(details,'Sortie',date,link);section(details,'Intentions',intents);
    for(const label of intents.querySelectorAll('label')){const i=document.createElement('span');i.innerHTML=icons[label.querySelector('input').value];label.prepend(i);}
  }
  function dex(){
    const root=document.getElementById('dex-editor-overlay');if(root.classList.contains('essentiel-dex-form'))return;root.classList.add('essentiel-dex-form');
    const form=root.querySelector('form'),name=field(form,'dex-name'),picker=form.querySelector('#dex-picker');form.prepend(title('Nom du suivi'),card(name));picker.prepend(title('Catalogue'));const search=picker.querySelector('.field'),choices=picker.querySelector('#dex-choices');picker.append(card(search,choices));close(root.querySelector('header'),'dex-create-cancel');
  }
  return {board,release,dex};
})();
