/* Скрипторий · инструменты библиотеки */
(() => {
  'use strict';
  let query = '', sort = 'recent', onlyFav = false;
  const norm = s => String(s || '').toLocaleLowerCase('ru').trim();
  function addLibraryTools() {
    const head = document.querySelector('.lib-head');
    if (!head || document.getElementById('libraryTools')) return;
    const bar = document.createElement('section');
    bar.id = 'libraryTools';
    bar.className = 'library-tools';
    bar.innerHTML = `
      <div class="library-search"><span>⌕</span><input id="bookSearch" type="search" placeholder="Найти книгу, автора или текст главы…" aria-label="Поиск по библиотеке"><kbd> / </kbd></div>
      <div class="library-filters">
        <button class="extra-btn ${onlyFav?'is-on':''}" id="favFilter" type="button">★ Избранное</button>
        <label class="sort-label">Сортировка
          <select id="bookSort"><option value="recent">Недавно изменённые</option><option value="created">Сначала новые</option><option value="title">По названию</option><option value="words">По объёму</option></select>
        </label>
        <span class="library-count" id="libraryCount"></span>
      </div>`;
    head.insertAdjacentElement('afterend', bar);
    const input=bar.querySelector('#bookSearch'); input.value=query;
    bar.querySelector('#bookSort').value=sort;
    input.addEventListener('input',()=>{query=input.value; apply();});
    bar.querySelector('#bookSort').addEventListener('change',e=>{sort=e.target.value;apply();});
    bar.querySelector('#favFilter').addEventListener('click',()=>{onlyFav=!onlyFav;bar.querySelector('#favFilter').classList.toggle('is-on',onlyFav);apply();});
    apply();
  }
  function apply() {
    const shelf=document.querySelector('.shelf'); if(!shelf)return;
    const cards=[...shelf.querySelectorAll('.book-card')];
    const books=cards.map(card=>({card,book:state.books.find(b=>b.id===card.dataset.id)})).filter(x=>x.book);
    books.forEach(({card,book})=>{
      const cover=card.querySelector('.cover');
      if(cover&&!cover.querySelector('.favorite-toggle')){
        const btn=document.createElement('button');btn.className='favorite-toggle';btn.type='button';btn.dataset.favorite=book.id;btn.dataset.act='favorite';
        btn.title=book.favorite?'Убрать из избранного':'В избранное';btn.textContent=book.favorite?'★':'☆';cover.appendChild(btn);
      } else if(cover){const btn=cover.querySelector('.favorite-toggle');btn.textContent=book.favorite?'★':'☆';}
    });
    books.sort((a,b)=>{
      if(sort==='title')return norm(a.book.title).localeCompare(norm(b.book.title),'ru');
      if(sort==='created')return (b.book.createdAt||0)-(a.book.createdAt||0);
      if(sort==='words')return bookWords(b.book)-bookWords(a.book);
      return (b.book.updatedAt||0)-(a.book.updatedAt||0);
    });
    let shown=0;
    const desired=books.map(x=>x.card);
    const current=[...shelf.querySelectorAll('.book-card')];
    if(desired.some((node,i)=>node!==current[i]))desired.forEach(node=>shelf.appendChild(node));
    books.forEach(({card,book})=>{
      const q=norm(query);
      const hay=norm([book.title,book.author,...(book.chapters||[]).flatMap(c=>[c.title,c.content])].join(' '));
      const ok=(!q||hay.includes(q))&&(!onlyFav||book.favorite);
      card.hidden=!ok; if(ok)shown++;
      const meta=card.querySelector('.book-meta p');
      const mark=meta?.querySelector('.favorite-mark');
      if(book.favorite&&!mark)meta?.insertAdjacentHTML('beforeend',' <span class="favorite-mark">★</span>');
      if(!book.favorite)mark?.remove();
    });
    const count=document.getElementById('libraryCount');
    if(count)count.textContent=`Показано ${shown} из ${books.length}`;
  }
  function toggleFavorite(id) {
    const book=state.books.find(b=>b.id===id); if(!book)return;
    book.favorite=!book.favorite; book.updatedAt=Date.now(); saveState();
    const card=document.querySelector(`.book-card[data-id="${CSS.escape(id)}"]`);
    if(card){
      const old=card.querySelector('.favorite-toggle'); if(old)old.remove();
      const btn=document.createElement('button');btn.className='favorite-toggle';btn.type='button';btn.dataset.favorite=id;btn.dataset.act='favorite';
      btn.title=book.favorite?'Убрать из избранного':'В избранное';btn.textContent=book.favorite?'★':'☆';
      card.querySelector('.cover').appendChild(btn);
    }
    apply();
  }
  document.addEventListener('click',e=>{
    const f=e.target.closest('[data-favorite]');if(f){e.preventDefault();e.stopPropagation();toggleFavorite(f.dataset.favorite);}
  });
  const observer=new MutationObserver(()=>{if(document.querySelector('.library'))addLibraryTools();});
  observer.observe(document.getElementById('app'),{childList:true,subtree:true});
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.querySelector('.library')){
      e.preventDefault();document.getElementById('bookSearch')?.focus();
    }
  });
  window.SkriptoriumLibrary={refresh:apply};
  addLibraryTools();
})();
