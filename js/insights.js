/* Скрипторий · аналитика и статистика */
(() => {
  'use strict';
  const wordCount=s=>(String(s||'').trim().match(/\S+/g)||[]).length;
  function showInsights(){
    const books=state.books||[];
    const total=books.reduce((n,b)=>n+bookWords(b),0);
    const chapters=books.reduce((n,b)=>n+(b.chapters||[]).length,0);
    const avg=chapters?Math.round(total/chapters):0;
    const largest=[...books].sort((a,b)=>bookWords(b)-bookWords(a))[0];
    const rows=books.map(b=>{
      const count=bookWords(b),goal=Number(b.wordGoal)||0,pct=goal?Math.min(100,Math.round(count/goal*100)):0;
      return `<div class="insight-book"><div><b>${esc(b.title)}</b><small>${count.toLocaleString('ru-RU')} слов · ${(b.chapters||[]).length} глав</small></div><div class="progress-track"><i style="width:${pct}%"></i></div><small>${goal?pct+'% цели':'цель не задана'}</small></div>`;
    }).join('')||'<p class="hint">Создайте книгу, чтобы увидеть статистику.</p>';
    openModal(`<div class="modal-head"><h3>Мастерская в цифрах</h3><button class="ib" data-act="close-modal">✕</button></div><div class="modal-body">
      <div class="insight-grid"><div><strong>${books.length}</strong><span>книг</span></div><div><strong>${chapters}</strong><span>глав</span></div><div><strong>${total.toLocaleString('ru-RU')}</strong><span>слов всего</span></div><div><strong>${avg.toLocaleString('ru-RU')}</strong><span>слов на главу</span></div></div>
      <h4 class="insight-heading">Прогресс проектов</h4>${rows}
      ${largest?`<p class="hint">Самый объёмный проект: <b>${esc(largest.title)}</b> — ${bookWords(largest).toLocaleString('ru-RU')} слов.</p>`:''}
      <p class="hint">Статистика рассчитывается локально по сохранённым книгам и главам.</p>
    </div>`);
  }
  function inject(){
    const head=document.querySelector('.lib-head');
    if(head&&!document.getElementById('insightsBtn')){
      const actions=head.querySelector('.lib-actions');
      if(actions){const btn=document.createElement('button');btn.id='insightsBtn';btn.className='btn btn-ghost';btn.type='button';btn.textContent='▥ Статистика';btn.addEventListener('click',showInsights);actions.insertBefore(btn,actions.firstChild);}
    }
  }
  const obs=new MutationObserver(inject);obs.observe(document.getElementById('app'),{childList:true,subtree:true});inject();
})();
