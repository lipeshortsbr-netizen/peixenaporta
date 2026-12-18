/* Peixe na Porta — fileira única de categorias do APP.
   Junta as abas (Pratos / Mesa completa / Acompanhar) e a troca de seção (Peixe fresco) numa linha só.
   Não reescreve o cardápio: só aperta os botões originais (escondidos) e espelha o estado deles. */
(function () {
  'use strict';
  var nativo = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var R = document.documentElement;
  function ehApp() { return nativo || R.classList.contains('pnp-app'); }
  var top = document.querySelector('.top'), secsw = document.getElementById('secsw'), tabs = document.querySelector('.tabs');
  if (!top || !tabs) return;

  var bar = document.createElement('div');
  bar.className = 'pnpX'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Categorias');
  top.appendChild(bar);

  function emoji(cat) { return { main: '🍲', mesa: '🥘', side: '🥗' }[cat] || '🍽️'; }
  function montar() {
    var itens = [];
    var temPeixe = secsw && !secsw.hidden && secsw.querySelector('[data-s="peixes"]');
    var secAtual = secsw && !secsw.hidden ? (secsw.querySelector('[aria-pressed="true"]') || {}).dataset : null;
    var emPeixe = secAtual && secAtual.s === 'peixes';
    tabs.querySelectorAll('.tab').forEach(function (t) {
      itens.push({ k: 'cat:' + t.dataset.cat, txt: emoji(t.dataset.cat) + ' ' + t.textContent.trim(), on: !emPeixe && t.getAttribute('aria-pressed') === 'true' });
    });
    if (temPeixe) {
      var nome = (secsw.querySelector('[data-s="peixes"] span') || {}).textContent || 'Peixe fresco';
      itens.push({ k: 'sec:peixes', txt: '🐟 ' + nome, on: !!emPeixe, peixe: true });
    }
    var html = itens.map(function (i) {
      return '<button type="button" role="tab" data-k="' + i.k + '" aria-pressed="' + i.on + '"' + (i.peixe ? ' class="peixe"' : '') + '>' + i.txt + '</button>';
    }).join('');
    if (bar.innerHTML !== html) bar.innerHTML = html;
    var on = bar.querySelector('[aria-pressed="true"]');
    if (on && on.scrollIntoView) { var r = on.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (r.left < b.left || r.right > b.right) bar.scrollTo({ left: on.offsetLeft - 14, behavior: 'smooth' }); }
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.dataset.k;
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (er) {}
    if (k === 'sec:peixes') { var p = secsw.querySelector('[data-s="peixes"]'); if (p) p.click(); return; }
    var cat = k.slice(4);
    var pr = secsw && secsw.querySelector('[data-s="pratos"]');
    if (pr && pr.getAttribute('aria-pressed') !== 'true') pr.click();
    setTimeout(function () { var t = tabs.querySelector('.tab[data-cat="' + cat + '"]'); if (t) t.click(); }, pr ? 30 : 0);
  });
  // espelha qualquer mudança feita pelo cardápio (deslizar troca a aba, painel renomeia seção etc.)
  var mo = new MutationObserver(function () { if (ehApp()) requestAnimationFrame(montar); });
  mo.observe(tabs, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  if (secsw) mo.observe(secsw, { subtree: true, attributes: true, childList: true, characterData: true, attributeFilter: ['aria-pressed', 'hidden'] });
  montar();
})();
