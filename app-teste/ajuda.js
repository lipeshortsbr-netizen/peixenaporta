/* Peixe na Porta — aba "Ajuda" do app: conversa com a assistente (IA) e com a equipe.
   - abre pela aba, pelo aviso "💬 Peixe na Porta" (?ajuda=1) ou pelo botão "Falar com a gente" do pedido
   - enquanto aberta, busca respostas a cada 4 s; fechada, confere a cada 30 s e mostra o contador na aba */
(function () {
  'use strict';
  var L = window.pnpLoja; if (!L) return;
  var KV = 'pnp_ajuda_visto', msgs = [], ultimo = 0, timer = 0, enviando = false;
  function lerV() { try { return Number(localStorage.getItem(KV)) || 0; } catch (e) { return 0; } }
  function gravV(v) { try { localStorage.setItem(KV, String(v)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/\n/g, '<br>'); }
  function hora(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  var SUG = ['Cadê meu pedido?', 'O que tem na sexta?', 'Vocês entregam no meu bairro?', 'Quero mudar meu pedido'];

  function badge(n) { var b = document.querySelector('.pnpT [data-aba="ajuda"] .n'); if (b) { b.textContent = n; b.hidden = !n; } }
  function aberta() { return L.aberta() === 'ajuda'; }

  function render(rolar) {
    var corpo = L.tela() && L.tela().querySelector('.pnpS-b'); if (!corpo || !aberta()) return;
    var lista = corpo.querySelector('.pnpC-l');
    var html = msgs.length ? msgs.map(function (m) {
      var quem = m.autor === 'cliente' ? 'eu' : m.autor === 'equipe' ? 'eq' : 'ia';
      return '<div class="pnpC-m ' + quem + '">' + (quem === 'eq' ? '<small>Equipe Peixe na Porta</small>' : '') + '<p>' + esc(m.texto) + '</p><time>' + hora(m.criado) + '</time></div>';
    }).join('') : '<div class="pnpC-vazio"><div>💬</div><b>Oi! Como a gente pode ajudar?</b><span>Pergunte sobre o cardápio, horários, entrega ou o seu pedido. Se precisar, a equipe responde aqui mesmo.</span></div>';
    if (enviando) html += '<div class="pnpC-m ia dig"><p><i></i><i></i><i></i></p></div>';
    lista.innerHTML = html;
    var sug = corpo.querySelector('.pnpC-s'); if (sug) sug.hidden = msgs.length > 2;
    if (rolar !== false) requestAnimationFrame(function () { corpo.scrollTop = corpo.scrollHeight; });
  }
  function aplicar(r, rolar) {
    var novas = (r && r.mensagens) || [];
    var ids = {}; msgs.forEach(function (m) { ids[m.id] = 1; });
    novas.forEach(function (m) { if (!ids[m.id]) msgs.push(m); });
    msgs.sort(function (a, b) { return a.id - b.id; });
    if (msgs.length) ultimo = msgs[msgs.length - 1].id;
    if (aberta()) { gravV(ultimo); badge(0); render(rolar); }
    else { var v = lerV(); badge(msgs.filter(function (m) { return m.id > v && m.autor !== 'cliente'; }).length); }
  }
  function buscar(rolar) { return L.chamar({ acao: 'suporteLer', aparelho: L.aparelho(), desde: ultimo }).then(function (r) { aplicar(r, rolar); }).catch(function () {}); }

  function enviar(texto) {
    texto = String(texto || '').trim(); if (!texto || enviando) return;
    enviando = true;
    msgs.push({ id: 1e15, autor: 'cliente', texto: texto, criado: Date.now() }); render();
    L.chamar({ acao: 'suporte', aparelho: L.aparelho(), texto: texto })
      .then(function (r) { msgs = msgs.filter(function (m) { return m.id !== 1e15; }); enviando = false; aplicar(r); })
      .catch(function (e) {
        msgs = msgs.filter(function (m) { return m.id !== 1e15; }); enviando = false; render();
        var c = L.tela().querySelector('.pnpC-erro'); if (c) { c.textContent = (e && e.message) || 'Sem conexão agora. Tente de novo.'; c.hidden = false; }
        var i = L.tela().querySelector('.pnpC-i textarea'); if (i && !i.value) i.value = texto;
      });
  }

  function abrir() {
    L.mostrar('ajuda', 'Ajuda',
      '<div class="pnpC"><div class="pnpC-l" aria-live="polite"></div>' +
      '<div class="pnpC-s">' + SUG.map(function (s) { return '<button type="button">' + s + '</button>'; }).join('') + '</div>' +
      '<p class="pnpC-erro" hidden></p>' +
      '<form class="pnpC-i"><textarea rows="1" maxlength="800" placeholder="Escreva sua mensagem…" aria-label="Mensagem"></textarea><button type="submit" aria-label="Enviar">➤</button></form>' +
      '<a class="pnpC-wa" href="https://wa.me/5575983210868" target="_blank" rel="noopener">Prefere o WhatsApp? Toque aqui</a></div>');
    var t = L.tela(), f = t.querySelector('.pnpC-i'), ta = f.querySelector('textarea');
    f.onsubmit = function (e) { e.preventDefault(); var v = ta.value; ta.value = ''; ta.style.height = ''; t.querySelector('.pnpC-erro').hidden = true; enviar(v); };
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !/Android|iPhone/.test(navigator.userAgent)) { e.preventDefault(); f.requestSubmit(); } });
    t.querySelector('.pnpC-s').onclick = function (e) { var b = e.target.closest('button'); if (b) enviar(b.textContent); };
    render(); buscar();
    clearInterval(timer); timer = setInterval(function () { if (!aberta()) { clearInterval(timer); return; } if (document.visibilityState === 'visible') buscar(); }, 4000);
  }
  window.pnpAjuda = { abrir: abrir, enviar: function (t) { abrir(); enviar(t); } };

  // contador de respostas novas com a aba fechada
  setTimeout(function () { buscar(false); }, 2500);
  setInterval(function () { if (!aberta() && document.visibilityState === 'visible') buscar(false); }, 30000);
  // tocou no aviso da equipe → abre direto
  if (/[?&]ajuda=1/.test(location.search)) setTimeout(abrir, 600);
})();
