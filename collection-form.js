/* Essentiel Collection form: presentation only; existing controls own state and persistence. */
(() => {
  if(!window.RGL_GALLERY_ENABLED) return;
  const $=id=>document.getElementById(id);
  const overlay=$('modal-overlay'), body=overlay.querySelector('.collection-sheet-body');
  const identity=$('f-identity-editor'), identitySection=identity.parentElement;
  const purchase=$('f-quick-hide-fields'), contextEditor=$('f-context-editor');
  overlay.classList.add('essentiel-collection-form');
  const heading=(title,id)=>{
    const h=document.createElement('h3');h.textContent=title;h.id=id;h.className='essentiel-form-heading';return h;
  };
  const makeSection=(id,title,before)=>{
    const section=document.createElement('section');section.id=id;section.className='essentiel-form-section';
    const titleId=id+'-title';section.setAttribute('aria-labelledby',titleId);section.append(heading(title,titleId));
    body.insertBefore(section,before);return section;
  };
  const makeCard=(section,...children)=>{
    const card=document.createElement('div');card.className='essentiel-form-card';card.append(...children);section.append(card);return card;
  };
  function choiceGroup(name,label,options){
    const wrapper=document.createElement('div');wrapper.className='essentiel-choices';
    wrapper.setAttribute('role','radiogroup');wrapper.setAttribute('aria-label',label);
    for(const [value,title,icon] of options){
      const choice=document.createElement('label');choice.className='essentiel-choice';choice.dataset.value=value;
      const input=document.createElement('input');input.type='radio';input.name=name;input.value=value;
      const symbol=document.createElement('span');symbol.className='essentiel-choice-icon';symbol.setAttribute('aria-hidden','true');
      symbol.innerHTML=icon;const text=document.createElement('span');text.textContent=title;
      choice.append(input,symbol,text);wrapper.append(choice);
    }
    return wrapper;
  }
  const glyph=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  const type=choiceGroup('essentiel-kind','Type de contenu',[
    ['game','Jeu',MEDIA_ICONS.game],['dlc','DLC',MEDIA_ICONS.dlc],['upgrade','Mise à niveau',MEDIA_ICONS.upgrade]
  ]);
  const typeSection=makeSection('essentiel-type-section','Type de contenu',identitySection);
  makeCard(typeSection,type);
  identitySection.classList.add('essentiel-identity-section');
  identity.before(heading('Identité','essentiel-identity-title'));
  // Preserve actual DOM order as well as visual/tab order.
  const row=identity.querySelector('.collection-identity-fields');
  row.prepend($('f-plateforme').closest('.field'));
  identity.classList.add('essentiel-form-card');
  const associated=makeSection('essentiel-associated-section','Jeu associé',purchase);
  makeCard(associated,$('f-digital-fields'));
  const edition=makeSection('essentiel-edition-section','Édition',purchase);
  const format=$('f-media-section').querySelector('.purchase-format-heading');
  const support=choiceGroup('essentiel-support','Support',[
    ['physical','Physique',MEDIA_ICONS.physical],['digital','Numérique',MEDIA_ICONS.digital]
  ]);
  $('f-media-field').append(support);
  makeCard(edition,format,$('f-edition-options'));
  const pictures=makeSection('essentiel-pictures-section','Illustrations',purchase);
  purchase.after(pictures);
  const imageOptions=$('f-image-options'),imageSummary=imageOptions.querySelector('summary');
  pictures.querySelector('h3').remove();
  imageSummary.id='essentiel-pictures-section-title';imageSummary.textContent='Illustrations';
  const imageStatus=document.createElement('span');imageStatus.className='essentiel-disclosure-status';imageSummary.append(imageStatus);
  makeCard(pictures,imageOptions);
  // Common identity column: the original controls stay in the same form.
  const identityColumn=document.createElement('div');identityColumn.className='rgl-editor-identity';
  const contextColumn=document.createElement('div');contextColumn.className='rgl-editor-context';
  typeSection.after(identityColumn);
  identityColumn.append(identitySection,associated);
  body.insertBefore(contextColumn,edition);
  contextColumn.append(edition,purchase,pictures);
  // Only new catalogue entries get the two-step journey; edits, editions and receipts stay direct.
  const progress=document.createElement('p');progress.className='rgl-add-progress';progress.hidden=true;
  progress.setAttribute('aria-live','polite');body.prepend(progress);
  const recap=document.createElement('p');recap.className='rgl-add-recap';recap.hidden=true;contextColumn.before(recap);
  const previous=document.createElement('button');previous.type='button';previous.id='collection-step-back';
  previous.className='btn btn-ghost';previous.textContent='Retour';previous.hidden=true;
  $('save-btn').before(previous);
  let step=0;
  function showStep(value,focus=false){
    step=value;
    if(value)overlay.dataset.collectionStep=String(value);else delete overlay.dataset.collectionStep;
    progress.hidden=!value;recap.hidden=value!==2;previous.hidden=value!==2;
    if(value){
      progress.textContent=value===1?'1 / 2 · Jeu':'2 / 2 · Acquisition';
      recap.textContent=$('f-nom').value.trim()+' · '+$('f-plateforme').value;
      $('save-btn').textContent=value===1?'Continuer':'Ajouter';
      associated.before(pictures);
    }else contextColumn.append(pictures);
    if(focus){body.scrollTop=0;progress.tabIndex=-1;progress.focus({preventScroll:true});}
  }
  function begin(active){
    showStep(active?1:0);
    if(active)imageOptions.open=true;
  }
  function advance(){
    if(step!==1)return false;
    window.JTDDialogs.clearErrors(overlay);
    if(!$('f-nom').value.trim()){window.JTDDialogs.error('f-nom','Indique le nom du jeu.');return true;}
    if(!$('f-plateforme').value){window.JTDDialogs.error('f-plateforme','Choisis une plateforme.');return true;}
    try {readDigitalFields();}catch(error){window.JTDDialogs.error(error.field||'f-parent',error.message);return true;}
    showStep(2,true);return true;
  }
  previous.onclick=()=>showStep(1,true);
  function revealError(field){if(step===2&&identityColumn.contains($(field)))showStep(1);}
  function nextBundle(){if(step)showStep(1,true);}
  purchase.classList.add('essentiel-purchase-section');
  contextEditor.classList.add('essentiel-form-card');
  // A single optional switch drives the original purchase mode select.
  const modeField=$('f-purchase-mode-field'), modeSelect=$('f-purchase-mode');
  modeField.querySelector('label').hidden=true;
  const mode=document.createElement('label');
  mode.className='essentiel-bundle-toggle';
  const bundleToggle=document.createElement('input');bundleToggle.type='checkbox';bundleToggle.id='essentiel-bundle-toggle';bundleToggle.setAttribute('aria-controls','f-bundle-fields');
  mode.append(bundleToggle,document.createTextNode('Achat en bundle'));
  modeField.append(mode);
  contextEditor.insertBefore($('f-individual-fields'),modeField);
  contextEditor.insertBefore($('f-source-field'),modeField);
   const close=document.createElement('button');close.type='button';close.className='essentiel-form-close';close.id='essentiel-form-close';close.setAttribute('aria-label','Fermer');close.innerHTML=glyph('<path d="m6 6 12 12M18 6 6 18"/>');close.onclick=()=>$('cancel-btn').click();
  overlay.querySelector('.gallery-sheet-header').append(close);
  let gameSupport='physical';
  function selectMedia(value){
    const input=overlay.querySelector('[name="f-media-choice"][value="'+value+'"]');
    input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  type.addEventListener('change',event=>{
    if(event.target.checked)selectMedia(event.target.value==='game'?gameSupport:event.target.value);
  });
  support.addEventListener('change',event=>{
    if(event.target.checked && $('f-content-type').value==='game')selectMedia(event.target.value);
  });
  bundleToggle.addEventListener('change',()=>{
    modeSelect.value=bundleToggle.checked?'bundle':'individual';
    modeSelect.dispatchEvent(new Event('change',{bubbles:true}));
  });
  const mark=(group,value)=>group.querySelectorAll('input').forEach(input=>{input.checked=input.value===value;});
  function sync(){
    const kind=$('f-content-type').value,media=$('f-media').value;
    if(kind==='game')gameSupport=media;
    mark(type,kind);mark(support,media);bundleToggle.checked=modeSelect.value==='bundle';
    bundleToggle.disabled=modeField.classList.contains('hidden');
    imageStatus.textContent=[$('f-image'),$('f-square-image')].some(field=>field?.value.trim())?'Renseignées':'Facultatif';
    support.querySelectorAll('input').forEach(input=>{input.disabled=kind!=='game';});
    // Legacy Japanese digital purchases represent a supported region/account case.
    // Do not change their persisted semantics in a visual migration.
    $('f-collector').disabled=media==='digital';
    $('f-japanese').disabled=kind!=='game';
    window.RGLIgdbDemo?.sync();
  }
  function reset(){gameSupport=$('f-media').value;sync();window.RGLIgdbDemo?.reset();}
  imageOptions.addEventListener('input',sync,true);imageOptions.addEventListener('change',sync,true);
  window.RGLCollectionForm={sync,reset,begin,advance,revealError,nextBundle};sync();
})();