/* Показывает понятную ошибку вместо пустого фона, если старт приложения сломался. */
(function () {
  'use strict';
  let shown = false;
  function show(message) {
    if (shown) return;
    shown = true;
    const paint = () => {
      const app = document.getElementById('app');
      if (!app || app.children.length) return;
      const box = document.createElement('section');
      box.style.cssText = 'max-width:680px;margin:12vh auto;padding:24px;border:1px solid #8b6331;border-radius:16px;background:#17130d;color:#f2e7d2;font:15px/1.6 system-ui,sans-serif;';
      const title = document.createElement('h2');
      title.textContent = 'Не удалось запустить Скрипторий';
      title.style.cssText = 'margin:0 0 12px;font-size:22px;';
      const detail = document.createElement('pre');
      detail.textContent = String(message || 'Неизвестная ошибка').slice(0, 1600);
      detail.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;color:#d9bd8b;font-size:12px;';
      const hint = document.createElement('p');
      hint.textContent = 'Обновите приложение. Если ошибка повторяется, отправьте разработчику этот текст.';
      box.append(title, detail, hint);
      app.replaceChildren(box);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint, { once: true });
    else paint();
  }
  window.addEventListener('error', e => show((e.message || 'Ошибка JavaScript') + (e.filename ? '\n' + e.filename + ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', e => show('Необработанная ошибка: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));
  window.setTimeout(() => {
    const app = document.getElementById('app');
    if (app && !app.children.length) show('Скрипты приложения не отрисовали интерфейс. Проверьте, что js/app.js включён в сборку.');
  }, 2500);
})();
