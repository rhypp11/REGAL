/* Essentiel Journal: layout adapters around the existing editor fields. */
function applyEssentielJournalForm(form, glyphs){
  const editor=form.querySelector('#journal-game-editor');
  const manual=form.querySelector('#journal-manual-fields');
  if(!editor||!manual)return;
  form.classList.add('essentiel-journal-form');
  const heading=(label)=>{const h=document.createElement('h3');h.className='essentiel-journal-heading';h.textContent=label;return h;};
  const card=(className,...nodes)=>{const el=document.createElement('div');el.className='essentiel-journal-card '+className;el.append(...nodes.filter(Boolean));return el;};
  const field=name=>form.elements[name]?.closest('.field');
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
  if(art){const h=art.querySelector('h3');if(h)h.textContent='Illustrations';const contents=[...art.children].filter(el=>el!==h);art.append(card('',...contents));}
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
    const parent=dates.parentElement;const block=card('essentiel-journal-progress',result,dates);parent.prepend(block);
    const title=parent.querySelector('.form-section-title');if(title)block.before(title);
  }
  const play=form.querySelector('.journal-play-options');
  if(play){const title=play.querySelector('h3');if(title)title.textContent='Informations complémentaires';play.querySelector('.journal-optional-fields')?.classList.add('essentiel-journal-card');}
  const ratings=form.querySelector('.journal-direct-ratings');
  if(ratings){const children=[...ratings.children];ratings.append(heading('Évaluation'),card('',...children));if(play)play.before(ratings);}
  const comment=field('comment');if(comment){const section=comment.parentElement;section.prepend(heading('Commentaire'));comment.classList.add('essentiel-journal-card');}
}