/* Скрипторий · инструменты автора */
(() => {
  'use strict';
  let focus=false;
  const words=s=>(String(s||'').trim().match(/\S+/g)||[]).length;
  const chapter=()=>currentChapter(currentBook());
  const book=()=>currentBook();
  function addWorkspaceTools(){
    const actions=document.querySelector('.ws-actions');
    if(!actions||document.getElementById('writerTools'))return;
    const wrap=document.createElement('div');wrap.id='writerTools';wrap.className='writer-tools';
    wrap.innerHTML=`
      <button class="extra-icon" data-writer="find" title="Найти и заменить (Ctrl+H)">⌕</button>
      <button class="extra-icon" data-writer="snapshot" title="Сохранить версию">◷</button>
      <button class="extra-icon" data-writer="outline" title="Структура книги">☷</button>
      <button class="extra-icon" data-writer="focus" title="Режим концентрации">◉</button>
      <button class="extra-icon" data-writer="export-md" title="Экспорт в Markdown">↓ MD</button>`;
    actions.insertBefore(wrap,actions.firstChild);
    addGoal();
  }
  function addGoal(){
    const host=document.querySelector('.ws-id');if(!host||document.getElementById('writingGoal'))return;
    const panel=document.createElement('div');panel.id='writingGoal';panel.className='writing-goal';
    panel.innerHTML=`<span>Цель книги</span><input id="goalInput" type="number" min="0" step="500" placeholder="Например, 50000" aria-label="Цель по словам"><span id="goalProgress"></span>`;
    const sub=host.querySelector('.ws-sub');if(sub)sub.insertAdjacentElement('afterend',panel);else host.appendChild(panel);
    const b=book();panel.querySelector('input').value=b?.wordGoal||'';
    panel.querySelector('input').addEventListener('change',e=>{if(!b)return;b.wordGoal=Math.max(0,Number(e.target.value)||0);saveState();updateGoal();});
    updateGoal();
  }
  function updateGoal(){
    const b=book(),out=document.getElementById('goalProgress');if(!b||!out)return;
    const goal=Number(b.wordGoal)||0,total=bookWords(b);
    out.textContent=goal?`${total.toLocaleString('ru-RU')} / ${goal.toLocaleString('ru-RU')} · ${Math.min(100,Math.round(total/goal*100))}%`:`${total.toLocaleString('ru-RU')} слов`;
  }
  function modal(title,body,foot=''){
    openModal(`<div class="modal-head"><h3>${esc(title)}</h3><button class="ib" data-act="close-modal">✕</button></div><div class="modal-body">${body}</div>${foot?`<div class="modal-foot">${foot}</div>`:''}`);
  }
  function snapshot(){
    const b=book();if(!b)return;
    const snap={id:uid(),at:Date.now(),chapters:b.chapters.map(c=>({id:c.id,title:c.title,content:c.content}))};
    b.snapshots=Array.isArray(b.snapshots)?b.snapshots:[];b.snapshots.unshift(snap);b.snapshots=b.snapshots.slice(0,30);
    saveState();toast('Версия книги сохранена','ok');
  }
  function versions(){
    const b=book();if(!b)return;
    const snaps=b.snapshots||[];
    const rows=snaps.length?snaps.map((s,i)=>`<div class="version-row"><div><b>${new Date(s.at).toLocaleString('ru-RU')}</b><small>${s.chapters.length} глав · ${s.chapters.reduce((n,c)=>n+words(c.content),0).toLocaleString('ru-RU')} слов</small></div><button class="btn btn-ghost sm" data-restore="${s.id}">Восстановить</button></div>`).join(''):'<p class="hint">Пока нет сохранённых версий. Создайте снимок, чтобы иметь возможность откатиться.</p>';
    modal('История версий',rows);
  }
  function restore(id){
    const b=book(),s=b?.snapshots?.find(x=>x.id===id);if(!b||!s)return;
    confirmDialog('Восстановить версию?','Текущая версия книги будет заменена. Перед восстановлением автоматически сохранится снимок текущего состояния.','Восстановить').then(ok=>{
      if(!ok)return;
      snapshot();
      b.chapters=s.chapters.map(c=>({...c,updatedAt:Date.now()}));
      ui.chapterId=b.chapters[0]?.id||null;saveState();closeModal();renderWorkspace();toast('Версия восстановлена','ok');
    });
  }
  function findReplace(){
    const ch=chapter();if(!ch)return;
    modal('Найти и заменить',`<label>Что найти<input id="findText" type="text" placeholder="Фрагмент текста"></label><label>Заменить на<input id="replaceText" type="text" placeholder="Новый текст"></label><p class="hint" id="findCount">Поиск выполняется в текущей главе.</p>`,
      `<button class="btn btn-ghost" data-act="close-modal">Отмена</button><button class="btn btn-primary" id="replaceAll">Заменить всё</button>`);
    const find=document.getElementById('findText'),count=document.getElementById('findCount');
    find.addEventListener('input',()=>{const q=find.value;count.textContent=q?`Найдено: ${ch.content.split(q).length-1}`:'Поиск выполняется в текущей главе.';});
    document.getElementById('replaceAll').addEventListener('click',()=>{
      const q=find.value;if(!q)return;const next=ch.content.split(q).join(document.getElementById('replaceText').value);
      const n=(ch.content.split(q).length-1);ch.content=next;ch.updatedAt=Date.now();book().updatedAt=Date.now();saveState();closeModal();reloadEditor();updateGoal();toast(`Заменено вхождений: ${n}`,'ok');
    });
  }
  function outline(){
    const b=book();if(!b)return;
    const rows=b.chapters.map((c,i)=>`<button class="outline-row" data-chapter="${c.id}"><span>${String(i+1).padStart(2,'0')}</span><b>${esc(c.title||'Без названия')}</b><small>${words(c.content)} слов</small></button>`).join('');
    modal('Структура книги',rows||'<p class="hint">Добавьте первую главу.</p>');
  }
  function exportMarkdown(){
    const b=book();if(!b)return;
    const out=`# ${b.title}\n\n${b.author?`*${b.author}*\n\n`:''}`+b.chapters.map((c,i)=>`## ${c.title||`Глава ${i+1}`}\n\n${c.content||''}\n`).join('\n');
    const blob=new Blob(['\ufeff'+out],{type:'text/markdown;charset=utf-8'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=(b.title||'book').replace(/[\\/:*?"<>|]/g,'_')+'.md';a.click();URL.revokeObjectURL(a.href);toast('Markdown-файл подготовлен','ok');
  }
  function toggleFocus(){
    focus=!focus;document.body.classList.toggle('focus-mode',focus);
    const btn=document.querySelector('[data-writer="focus"]');if(btn)btn.classList.toggle('is-on',focus);
    toast(focus?'Режим концентрации включён':'Обычный режим восстановлен','ok');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-writer]');if(b){
      const act=b.dataset.writer;
      if(act==='snapshot')snapshot();if(act==='find')findReplace();if(act==='outline')outline();if(act==='focus')toggleFocus();if(act==='export-md')exportMarkdown();
    }
    const restoreBtn=e.target.closest('[data-restore]');if(restoreBtn)restore(restoreBtn.dataset.restore);
    const chBtn=e.target.closest('[data-chapter]');if(chBtn){ui.chapterId=chBtn.dataset.chapter;closeModal();renderWorkspace();}
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='h'&&document.querySelector('.workspace')){e.preventDefault();findReplace();}
    if(e.key==='Escape'&&focus)toggleFocus();
  });
  const observer=new MutationObserver(()=>{if(document.querySelector('.workspace'))addWorkspaceTools();});
  observer.observe(document.getElementById('app'),{childList:true,subtree:true});
  const oldUpdate=window.updatePaperCounts;
  document.addEventListener('input',e=>{if(e.target?.id==='chapBody')updateGoal();});
  addWorkspaceTools();
})();
