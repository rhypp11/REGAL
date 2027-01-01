/* Essentiel Journal: layout adapters around the existing editor fields. */
function applyEssentielJournalForm(form, glyphs,{commentOnly=false}={}){
  const editor=form.querySelector('#journal-game-editor');
  const manual=form.querySelector('#journal-manual-fields');
  if(!editor||!manual)return;
  form.classList.add('essentiel-journal-form');
  const heading=(label)=>{const h=document.createElement('h3');h.className='essentiel-journal-heading';h.textContent=label;return h;};
  const card=(className,...nodes)=>{const el=document.createElement('div');el.className='essentiel-journal-card '+className;el.append(...nodes.filter(Boolean));return el;};
  const field=name=>form.elements[name]?.closest('.field');
  // Native disclosures leave the original controls in FormData and keep drafts intact.
  function disclosure(type,label,nodes,status,open=false){
    const details=document.createElement('details');details.className='essentiel-journal-disclosure';details.dataset.disclosure=type;details.open=open;
    const summary=document.createElement('summary'),title=document.createElement('span'),hint=document.createElement('span');
    title.textContent=label;hint.className='essentiel-journal-disclosure-status';summary.append(title,hint);details.append(summary,card('essentiel-disclosure-body',...nodes));
    const sync=()=>{hint.textContent=status();};
    form.addEventListener('input',sync,true);form.addEventListener('change',sync,true);details.addEventListener('toggle',sync);queueMicrotask(sync);
    return details;
  }
  const value=name=>form.elements[name]?.value||'';
  const ratingCount=()=>[...form.querySelectorAll('input[name^="note"]:checked')].filter(input=>input.value).length;
  const infoStatus=()=>['precision','recommendedBy','service'].some(name=>value(name).trim())||['multiplayer','replayed'].some(name=>form.elements[name]?.checked)||['subscription','family','loan','emulation'].includes(value('access'))?'Renseignées':'Facultatif';
  form.addEventListener('invalid',event=>{const details=event.target.closest('.essentiel-journal-disclosure');if(details)details.open=true;},true);

  const type=manual.querySelector('fieldset:has([name="kind"])');
  const platform=field('platform'),name=field('name'),custom=form.querySelector('#journal-custom-platform'),support=field('format');
  const art=manual.querySelector('.journal-artwork-panel');
  const oldRow=manual.querySelector('.identity-core-row');
  if(type){
    type.classList.add('essentiel-journal-visual');type.dataset.visual='kind';
    type.querySelector('legend').textContent='Type de contenu';
    for(const label of type.querySelectorAll('label')){
      const icon=document.createElement('span');icon.className='essentiel-journal-icon';icon.setAttribute('aria-hidden','true');
      icon.innerHTML=label.querySelector('input').value==='dlc'?glyphs.dlc:glyphs.game;
      label.insertBefore(icon,label.querySelector('span'));
    }
  }
  if(platform&&name){
    const identity=card('essentiel-journal-identity',platform,custom,name);
    if(type)type.after(heading('Identité'),identity);else manual.prepend(heading('Identité'),identity);
    if(support){const supportCard=card('',support);identity.after(heading('Support'),supportCard);supportCard.classList.add('essentiel-support-card');}
    if(oldRow&&!oldRow.children.length)oldRow.remove();
  }
  if(art){const h=art.querySelector('h3');const contents=[...art.children].filter(el=>el!==h);h?.remove();art.append(disclosure('artwork','Illustrations',contents,()=>value('image').trim()||form.querySelector('#j-square-image')?.value.trim()?'Renseignées':'Facultatif'));}
  const source=form.querySelector('.journal-origin-tiles');if(source)source.classList.add('essentiel-journal-origin');
  function visualSelect(select,icons){
    if(!select||select.tagName!=='SELECT')return;
    const container=select.closest('.field');if(!container)return;
    const group=document.createElement('div');group.className='essentiel-journal-options';group.setAttribute('role','group');group.setAttribute('aria-label',container.querySelector('label')?.textContent||'Choix');
    const sync=()=>{for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.value===select.value));};
    for(const option of select.options){
      if(option.value==='extension')continue;
      const button=document.createElement('button');button.type='button';button.className='essentiel-journal-option';button.dataset.value=option.value;
      const symbol=icons[option.value];
      if(symbol){const icon=document.createElement('span');icon.className='essentiel-journal-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=symbol;button.append(icon);}
      const text=document.createElement('span');text.textContent=option.textContent;button.append(text);
      button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync();};
      group.append(button);
    }
    select.classList.add('essentiel-journal-select');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
    select.after(group);form.addEventListener('change',sync);form.addEventListener('click',sync);sync();
  }
  visualSelect(form.elements.format,{physical:glyphs.physical,digital:glyphs.digital});
  visualSelect(form.elements.group,{backlog:glyphs.backlog,playing:glyphs.playing});
  const context=form.querySelector('.journal-context-fields');
  if(context){context.before(heading('Progression'));context.classList.add('essentiel-journal-card');}
  const result=form.querySelector('fieldset:has([name="completion"])');
  const dates=form.querySelector('.journal-date-fields');
  if(result&&dates){
    result.classList.add('essentiel-journal-visual');result.dataset.visual='completion';
    for(const label of result.querySelectorAll('label')){
      const icon=document.createElement('span');icon.className='essentiel-journal-icon';icon.setAttribute('aria-hidden','true');
      icon.innerHTML=glyphs[label.querySelector('input').value]||'';
      label.insertBefore(icon,label.querySelector('span'));
    }
    const parent=dates.parentElement,feeling=form.querySelector('fieldset:has([name=feeling])');
    const block=card('essentiel-journal-progress',result,dates,feeling);parent.prepend(block);
    const title=parent.querySelector('.form-section-title');if(title)block.before(title);
  }
  const play=form.querySelector('.journal-play-options');
  const ratings=form.querySelector('.journal-direct-ratings');
  if(ratings&&ratings.children.length){
    const children=[...ratings.children];
    ratings.replaceWith(disclosure('ratings','Évaluation détaillée',children,()=>{
      const count=ratingCount();return count?count+' / 5 critères renseignés':'Non renseignée';
    }));
  }
  if(play){
    const fields=play.querySelector('.journal-optional-fields');
    if(fields){
      const evaluation=form.querySelector('[data-disclosure="ratings"]');
      const details=disclosure('information','Informations complémentaires',[fields,evaluation],()=>ratingCount()? 'Renseignées':infoStatus());
      play.replaceWith(details);

    }
  }
  const comment=field('comment');
  if(comment){
    comment.classList.add('essentiel-journal-card','rgl-visible-comment');
    const optional=form.querySelector('[data-disclosure="information"]'),section=comment.closest('.form-section');
    if(optional&&section&&!section.classList.contains('hidden')&&!commentOnly){optional.before(comment);if(!section.children.length)section.remove();}
  }
  // The status stays directly visible when creating a backlog entry; its optional metadata is collapsed.
  if(context&&!result&&form.elements.group){
    const optional=[field('precision'),field('recommendedBy'),field('access'),form.querySelector('#journal-service')].filter(Boolean);
    if(optional.length)context.after(disclosure('information','Informations complémentaires',optional,infoStatus));
  }

}