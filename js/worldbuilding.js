/* Скрипторий: база мира и сюжета. Данные хранятся локально отдельно от текста книг. */
(function () {
  'use strict';
  const KEY = 'skriptorium_world_v1';
  const TYPES = {
    characters: { label: 'Персонажи', icon: '👤', fields: [['name','Имя'],['role','Роль в истории'],['age','Возраст'],['appearance','Внешность'],['personality','Характер'],['goal','Цель и мотивация'],['arc','Арка персонажа'],['notes','Дополнительно']] },
    places: { label: 'Локации', icon: '🏛️', fields: [['name','Название'],['kind','Тип места'],['description','Описание'],['atmosphere','Атмосфера'],['details','Важные детали']] },
    factions: { label: 'Фракции', icon: '⚑', fields: [['name','Название'],['leader','Лидер'],['goal','Цели'],['members','Участники'],['resources','Ресурсы и влияние'],['notes','Дополнительно']] },
    plotlines: { label: 'Сюжетные линии', icon: '🧵', fields: [['name','Название линии'],['conflict','Главный конфликт'],['stakes','Ставки'],['start','Начало'],['resolution','Планируемое завершение'],['status','Статус']] },
    events: { label: 'События', icon: '⌛', fields: [['name','Событие'],['date','Дата / период'],['place','Место'],['participants','Участники'],['result','Последствия']] },
    scenes: { label: 'Карточки сцен', icon: '🎬', fields: [['name','Название сцены'],['chapter','Глава'],['pov','Точка зрения'],['goal','Задача сцены'],['beats','Ключевые моменты'],['outcome','Итог / поворот']] },
    relations: { label: 'Отношения', icon: '🔗', fields: [['name','Связь (например: Анна → Марк)'],['type','Тип отношений'],['description','История и динамика'],['change','Как отношения меняются']] }
  };
  let all = load(), bookId = null, active = 'characters', editing = null, query = '';
  function load(){ try { const x=JSON.parse(localStorage.getItem(KEY)||'{}'); return x&&typeof x==='object'?x:{}; } catch(_){ return {}; } }
  function persist(){ try { localStorage.setItem(KEY, JSON.stringify(all)); if(window.ScriptoriumBackup)window.ScriptoriumBackup.schedule(); } catch(e){ alert('Не удалось сохранить базу мира: хранилище браузера переполнено. Сделайте резервную копию.'); } }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function bookData(){ if(!bookId)return {}; if(!all[bookId])all[bookId]={}; return all[bookId]; }
  function entries(){ const d=bookData(); return Array.isArray(d[active])?d[active]:[]; }
  function fieldHTML(key,label,value){ const multi=['description','details','notes','personality','goal','arc','atmosphere','resources','conflict','stakes','resolution','members','participants','result','beats','outcome','change'].includes(key); return `<label class="wb-field">${esc(label)}${multi?`<textarea data-wb-field="${key}" rows="${key==='description'||key==='notes'||key==='beats'?3:2}" placeholder="${esc(label)}">${esc(value||'')}</textarea>`:`<input data-wb-field="${key}" value="${esc(value||'')}" placeholder="${esc(label)}">`}</label>`; }
  function render(){
    const cfg=TYPES[active], list=entries().filter(x=>!query||JSON.stringify(x).toLowerCase().includes(query.toLowerCase()));
    const formFields=cfg.fields.map(([k,l])=>fieldHTML(k,l,editing?editing[k]:'' )).join('');
    const cards=list.map(item=>`<article class="wb-entry"><div class="wb-entry-copy"><h4>${esc(item.name||'Без названия')}</h4><p>${esc((item.description||item.goal||item.conflict||item.type||item.role||item.beats||'').slice(0,240))}</p></div><div class="wb-entry-actions"><button type="button" data-wb-act="edit" data-id="${esc(item.id)}" aria-label="Изменить">✎</button><button type="button" data-wb-act="delete" data-id="${esc(item.id)}" aria-label="Удалить">×</button></div></article>`).join('');
    document.querySelector('#wbPanel').innerHTML=`<div class="wb-head"><div><small>СКРИПТОРИЙ · КНИЖНАЯ БИБЛИЯ</small><h2>Мир и сюжет</h2><p>${esc((window.ScriptoriumApp&&window.ScriptoriumApp.bookTitle)||'Текущая книга')}</p></div><button class="wb-close" data-wb-act="close" aria-label="Закрыть">×</button></div><nav class="wb-tabs">${Object.entries(TYPES).map(([k,v])=>`<button data-wb-act="tab" data-tab="${k}" class="${k===active?'active':''}">${v.icon} ${v.label}</button>`).join('')}</nav><div class="wb-tools"><input id="wbSearch" value="${esc(query)}" placeholder="Поиск по разделу…"><button data-wb-act="copy">Копировать контекст для ИИ</button><button data-wb-act="export">Экспорт базы</button></div><div class="wb-layout"><section class="wb-form"><h3>${editing?'Изменить запись':'Новая запись'} · ${cfg.label.toLowerCase()}</h3><form id="wbEntryForm">${formFields}<div class="wb-form-actions"><button type="submit" class="wb-primary">${editing?'Сохранить изменения':'Добавить'}</button>${editing?'<button type="button" data-wb-act="cancel">Отмена</button>':''}</div></form></section><section class="wb-list"><h3>${cfg.label} <span>${list.length}</span></h3>${cards||'<div class="wb-empty">Пока ничего нет. Добавьте первую запись.</div>'}</section></div>`;
    const search=document.querySelector('#wbSearch'); if(search){search.addEventListener('input',()=>{query=search.value; const pos=search.selectionStart; render(); const n=document.querySelector('#wbSearch'); n.focus(); n.setSelectionRange(pos,pos);});}
    document.querySelector('#wbEntryForm').addEventListener('submit',saveEntry);
  }
  function saveEntry(e){ e.preventDefault(); const item={}; document.querySelectorAll('[data-wb-field]').forEach(el=>item[el.dataset.wbField]=el.value.trim()); if(!item.name){alert('Заполните название или имя.');return;} const arr=entries(); if(editing){Object.assign(editing,item);editing=null;} else arr.unshift(Object.assign({id:'wb_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),createdAt:Date.now()},item)); bookData()[active]=arr; persist(); render(); }
  function open(id){ if(!id)return; bookId=id; active='characters';editing=null;query=''; document.querySelector('#wbOverlay').classList.add('open'); document.body.classList.add('wb-lock'); render(); }
  function close(){document.querySelector('#wbOverlay').classList.remove('open');document.body.classList.remove('wb-lock');}
  function context(id){ const d=all[id]||{}; const chunks=[]; Object.entries(TYPES).forEach(([key,cfg])=>{const arr=d[key]||[];if(!arr.length)return;chunks.push('### '+cfg.label);arr.forEach(x=>{chunks.push('- '+(x.name||'Без названия'));cfg.fields.forEach(([k,l])=>{if(k!=='name'&&x[k])chunks.push('  '+l+': '+x[k]);});});}); return chunks.length?'\n\nБИБЛИЯ МИРА И СЮЖЕТА (считай эти сведения каноном; не противоречь им без прямой просьбы автора):\n'+chunks.join('\n'):' '; }
  function exportData(){return JSON.parse(JSON.stringify(all));}
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-wb-act]'); if(!t)return; const act=t.dataset.wbAct;
    if(act==='close'){close();return;} if(act==='tab'){active=t.dataset.tab;editing=null;render();return;} if(act==='cancel'){editing=null;render();return;}
    if(act==='edit'){editing=entries().find(x=>x.id===t.dataset.id)||null;render();return;}
    if(act==='delete'){const item=entries().find(x=>x.id===t.dataset.id);if(item&&confirm('Удалить запись «'+(item.name||'Без названия')+'»?')){bookData()[active]=entries().filter(x=>x.id!==item.id);persist();render();}return;}
    if(act==='copy'){const text=context(bookId).trim(); if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>alert('Контекст мира скопирован.')).catch(()=>alert(text));else alert(text);return;}
    if(act==='export'){const blob=new Blob([JSON.stringify({bookId,data:bookData()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='scriptorium-world-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(url);return;}
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('#wbOverlay.open'))close();});
  window.ScriptoriumWorldbuilding={open,close,getAIContext:context,exportData,importData(data){if(data&&typeof data==='object'){all=data;persist();}},getForBook(id){return all[id]||{};}};
  function init(){const host=document.createElement('div');host.id='wbOverlay';host.className='wb-overlay';host.innerHTML='<div class="wb-panel" id="wbPanel"></div>';document.body.appendChild(host);host.addEventListener('click',e=>{if(e.target===host)close();});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
