/* Peixe na Porta · app de PEDIDOS (TESTE em /app-teste/)
   Usa o cardápio da página (D, cart, item, total, render, open, close, mode, $) e acrescenta:
   - preços/esgotado/dias vindos do servidor (pnp-loja); se o servidor falhar, o pedido pelo WhatsApp continua funcionando
   - "Fazer pedido" de verdade (dinheiro), com nome/WhatsApp/endereço guardados no celular
   - Meus pedidos + acompanhamento ao vivo (atualiza a cada 10 s) + avisos (push) a cada etapa
   - Perfil (dados salvos, avisos, instalar) e barra de abas quando o app está instalado */
(function () {
  'use strict';
  var NATIVO = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var API = !NATIVO && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? 'http://127.0.0.1:8787/loja' : 'https://epdqlnksktdjruwalfce.supabase.co/functions/v1/pnp-loja';
  var KP = 'pnp_pedidos', KC = 'pnp_cliente', KA = 'pnp_aparelho', WA_NUM = '5575983210868';
  var qs = new URLSearchParams(location.search);
  var standalone = NATIVO || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || qs.get('origem') === 'app';
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var LOJA = null, VAPID = '', pedidos = [], abertaTela = '', detalheNum = 0, timer = 0;
  var reais = function (c) { return 'R$ ' + (c / 100).toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function ler(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function aparelho() {
    var a = ler(KA, '');
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(a)) { var b = new Uint8Array(18); crypto.getRandomValues(b); a = btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); gravar(KA, a); }
    return a;
  }
  function chamar(corpo) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Falha ao falar com a loja.'); e.status = r.status; throw e; } return j; }); });
  }
  var ddmm = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); };
  var horaTxt = function (h) { return h.replace(':', 'h'); };
  var quando = function (p) { return 'Sexta, ' + ddmm(p.dia) + ' · ' + horaTxt(p.hora); };
  var tempo = function (t) { var d = new Date(t); return String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0'); };

  // ---------- ícones ----------
  var IC = {
    ajuda: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.2A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.6 1.3c0 1.7-2.1 2.2-2.1 3.2"/><path d="M12 17h.01"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M12 3c-1 1.5 1 2.5 0 4M8 4c-1 1.5 1 2.5 0 4M16 4c-1 1.5 1 2.5 0 4"/></svg>',
    pedidos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
    perfil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    voltar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg>'
  };
  var ST = {
    novo: { e: '🧾', t: 'Pedido enviado', d: 'Aguardando a cozinha aceitar. Costuma ser rapidinho.', c: 'amb' },
    preparando: { e: '👩‍🍳', t: 'Preparando', d: 'A cozinha aceitou e já está preparando a sua comida.', c: 'azul' },
    pronto: { e: '✅', t: 'Pronto pra retirar', d: '', c: 'verde' },
    a_caminho: { e: '🛵', t: 'A caminho', d: 'Seu pedido saiu para entrega.', c: 'verde' },
    entregue: { e: '🐟', t: 'Entregue', d: 'Bom apetite! Obrigado pela preferência.', c: 'fim' },
    cancelado: { e: '✖️', t: 'Cancelado', d: '', c: 'verm' }
  };
  var ATIVO = { novo: 1, preparando: 1, pronto: 1, a_caminho: 1 };
  // aceito antes do dia (ex.: terça para sexta) = "Confirmado"; no dia = "Preparando"
  var hojeBahia = function () { return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); };
  function stVis(p) {
    if (p.status === 'preparando' && p.dia > hojeBahia()) return { e: '✅', t: 'Confirmado', d: 'Seu pedido está confirmado para ' + quando(p) + '. Avisamos quando estiver pronto.', c: 'azul' };
    return ST[p.status] || ST.novo;
  }

  // ---------- 1. cardápio do servidor (preços, esgotado, dias) ----------
  function aplicarLoja(m) {
    LOJA = m; VAPID = m.vapid || '';
    m.catalogo.forEach(function (c) {
      var d = (typeof D !== 'undefined') && D.find(function (x) { return x.id === c.id; }); if (!d) return;
      d.p = c.porcoes.map(function (x) { return x.preco / 100; });
      var card = document.querySelector('.card[data-id="' + c.id + '"]'); if (!card) return;
      card.querySelectorAll('button.sz span').forEach(function (s, i) { if (d.p[i] != null) s.textContent = brl(d.p[i]); });
      var one = card.querySelector('.sizes.one .sz span:last-child'); if (one && d.p.length === 1) one.textContent = brl(d.p[0]);
      var ap = card.querySelector('.ap'); if (ap) ap.textContent = brl(d.p[sel[c.id]] != null ? d.p[sel[c.id]] : d.p[0]);
      var add = card.querySelector('.add'); card.classList.toggle('pnp-esg', !!c.esgotado);
      if (add) { add.disabled = !!c.esgotado; add.firstElementChild.textContent = c.esgotado ? 'Esgotado nesta sexta' : 'Adicionar'; }
      if (c.esgotado) Object.keys(cart).forEach(function (k) { if (k.split('|')[0] === c.id) delete cart[k]; });
    });
    var w = $('when');
    if (w && m.dias && m.dias.length) {
      w.innerHTML = m.dias.map(function (d) { return d.horarios.map(function (h) { return '<option data-dia="' + d.data + '" data-hora="' + h + '">' + d.rotulo + ', ' + horaTxt(h) + '</option>'; }).join(''); }).join('');
    }
    var where = $('where'); if (where) where.textContent = 'Retirada: ' + m.retirada + '.';
    pill(); montarCheckout();
    if (!m.aberto) avisoFechado(m.avisoFechado || 'Os pedidos estão pausados no momento.');
  }
  function avisoFechado(t) {
    var b = document.getElementById('pnpFechado');
    if (!b) { b = document.createElement('p'); b.id = 'pnpFechado'; b.className = 'pnpFechado glass'; var lead = document.querySelector('.lead'); if (lead) lead.appendChild(b); }
    b.textContent = '⏸️ ' + t;
  }

  // ---------- 2. "Fazer pedido" (checkout de verdade) ----------
  var montado = false;
  function montarCheckout() {
    if (montado || !$('sheet')) return; montado = true;
    document.documentElement.classList.add('pnp-loja');
    var nomeLbl = $('nome').closest('label');
    nomeLbl.insertAdjacentHTML('afterend', '<label><span class="lbl">WhatsApp</span><input class="in" id="pnpTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(75) 9 0000-0000"></label>');
    $('obs').closest('label').insertAdjacentHTML('afterend',
      '<div id="pnpPag"><span class="lbl">Pagamento</span><div class="pnpPagBox"><b>💵 Dinheiro</b><small>na retirada ou na entrega</small></div>' +
      '<label class="pnpTroco"><span class="lbl">Precisa de troco? <i>(opcional)</i></span><input class="in" id="pnpTroco" inputmode="decimal" placeholder="Troco para quanto? Ex.: 100"></label>' +
      '<p class="pnpEmBreve">Pix e cartão pelo app: em breve.</p></div>' +
      '<p class="pnpErro" id="pnpErro" role="alert" hidden></p>' +
      '<a class="pnpWaAlt" id="pnpWaAlt" target="_blank" rel="noopener">Prefere pedir pelo WhatsApp?</a>');
    var c = ler(KC, {});
    if (c.nome && !$('nome').value) $('nome').value = c.nome;
    if (c.tel) $('pnpTel').value = c.tel;
    if (c.end && !$('end').value) $('end').value = c.end;
    var span = $('wa').querySelector('span'); if (span) span.textContent = 'Fazer pedido';
    $('wa').addEventListener('click', enviar, true);
    $('pnpWaAlt').addEventListener('click', function () { $('pnpWaAlt').href = $('wa').href; });
  }
  function erro(t) { var e = $('pnpErro'); if (!e) return alert(t); e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  var enviando = false;
  function enviar(ev) {
    if (!LOJA) return; // sem servidor: segue o link do WhatsApp (plano B)
    ev.preventDefault(); ev.stopPropagation();
    if (enviando) return;
    erro('');
    if (!LOJA.aberto) return erro(LOJA.avisoFechado || 'Os pedidos estão pausados no momento.');
    var nome = $('nome').value.trim(), tel = $('pnpTel').value.trim(), end = $('end').value.trim(), op = $('when').selectedOptions[0];
    var dig = tel.replace(/\D/g, '');
    if (!count()) return erro('Seu pedido está vazio.');
    if (nome.length < 2) { $('nome').focus(); return erro('Informe seu nome.'); }
    if (dig.length < 10 || dig.length > 13) { $('pnpTel').focus(); return erro('Informe seu WhatsApp com DDD.'); }
    if (mode === 'entrega' && end.length < 6) { $('end').focus(); return erro('Informe o endereço de entrega (rua, número e bairro).'); }
    if (!op || !op.dataset.dia) return erro('Escolha o dia e o horário.');
    var trocoTxt = $('pnpTroco').value.replace(/[^\d,.]/g, '').replace(',', '.'), troco = trocoTxt ? Math.round(parseFloat(trocoTxt) * 100) : null;
    if (troco && troco < Math.round(total() * 100)) { $('pnpTroco').focus(); return erro('O troco precisa ser para um valor maior que o total.'); }
    var itens = Object.keys(cart).map(function (k) { var p = k.split('|'); return { id: p[0], p: +p[1], q: cart[k] }; });
    gravar(KC, { nome: nome, tel: tel, end: end || ler(KC, {}).end || '' });
    enviando = true; var b = $('wa'); b.classList.add('pnpEnviando'); var s = b.querySelector('span'); s.textContent = 'Enviando…';
    chamar({ acao: 'pedir', aparelho: aparelho(), pedido: { nome: nome, telefone: tel, modo: mode, endereco: end, dia: op.dataset.dia, hora: op.dataset.hora, pagamento: 'dinheiro', troco: troco, obs: $('obs').value.trim(), itens: itens } })
      .then(function (r) {
        var lista = ler(KP, []); lista.unshift({ t: r.token, n: r.pedido.numero, c: r.pedido.criado }); gravar(KP, lista.slice(0, 30));
        pedidos.unshift(Object.assign({ token: r.token }, r.pedido));
        Object.keys(cart).forEach(function (k) { delete cart[k]; }); $('obs').value = ''; $('pnpTroco').value = '';
        pill(); close(); abrirDetalhe(r.pedido.numero, true); atualizarChip();
        try { window.dispatchEvent(new CustomEvent('pnp:pedido', { detail: { numero: r.pedido.numero } })); } catch (er) {}
      })
      .catch(function (e) {
        if (!e.status) erro('Sem conexão com a loja agora. Toque em "Prefere pedir pelo WhatsApp?" logo abaixo para enviar o mesmo pedido.');
        else { erro(e.message); if (/vazio|mudou|disponível|esgotou/.test(e.message)) carregarLoja(); }
      })
      .then(function () { enviando = false; b.classList.remove('pnpEnviando'); s.textContent = 'Fazer pedido'; });
  }

  // ---------- 3. telas: Pedidos, Detalhe, Perfil ----------
  var tela;
  function garantirTela() {
    if (tela) return tela;
    tela = document.createElement('section'); tela.className = 'pnpS'; tela.setAttribute('aria-hidden', 'true');
    tela.innerHTML = '<header class="pnpS-h glass"><button class="pnpS-v" type="button" aria-label="Voltar">' + IC.voltar + '</button><h2></h2><span class="pnpS-x"></span></header><div class="pnpS-b"></div>';
    tela.querySelector('.pnpS-v').onclick = voltar;
    tela.querySelector('.pnpS-b').addEventListener('click', cliqueTela);
    document.body.appendChild(tela);
    return tela;
  }
  function mostrar(nome, titulo, html) {
    garantirTela(); abertaTela = nome;
    tela.querySelector('h2').textContent = titulo; tela.querySelector('.pnpS-b').innerHTML = html;
    if (!tela.classList.contains('on')) { tela.classList.add('on'); tela.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('pnpS-aberta'); tela.querySelector('.pnpS-b').scrollTop = 0; }
    marcarAba(nome === 'detalhe' ? 'pedidos' : nome);
  }
  function fecharTela() {
    if (!tela) return; abertaTela = ''; detalheNum = 0;
    tela.classList.remove('on'); tela.setAttribute('aria-hidden', 'true'); document.documentElement.classList.remove('pnpS-aberta'); marcarAba('cardapio');
    if (qs.get('pedido')) { qs.delete('pedido'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '')); }
  }
  function voltar() { if (abertaTela === 'detalhe' && pedidos.length > 1) return abrirLista(); fecharTela(); }

  function cartaoPedido(p) {
    var s = stVis(p), n = p.itens.reduce(function (a, i) { return a + i.q; }, 0);
    return '<button class="pnpP glass" data-num="' + p.numero + '"><span class="pnpP-t"><b>Pedido #' + p.numero + '</b><i class="pnpChip ' + s.c + '">' + s.t + '</i></span>' +
      '<span class="pnpP-d">' + esc(quando(p)) + ' · ' + (p.modo === 'entrega' ? 'Entrega' : 'Retirada') + '</span>' +
      '<span class="pnpP-i">' + esc(p.itens.map(function (i) { return i.q + '× ' + i.nome; }).join(', ')) + '</span>' +
      '<span class="pnpP-v">' + n + (n > 1 ? ' itens' : ' item') + ' · <b>' + reais(p.total) + '</b></span></button>';
  }
  function abrirLista() {
    detalheNum = 0;
    var html;
    if (!pedidos.length) html = '<div class="pnpVazio"><span>🍲</span><h3>Nenhum pedido ainda</h3><p>Quando você fizer um pedido, ele aparece aqui com o andamento ao vivo.</p><button class="pnpBtn" data-acao="cardapio">Ver o cardápio</button></div>';
    else {
      var at = pedidos.filter(function (p) { return ATIVO[p.status]; }), ant = pedidos.filter(function (p) { return !ATIVO[p.status]; });
      html = (at.length ? '<h3 class="pnpSec">Em andamento</h3>' + at.map(cartaoPedido).join('') : '') + (ant.length ? '<h3 class="pnpSec">Anteriores</h3>' + ant.map(cartaoPedido).join('') : '');
    }
    mostrar('pedidos', 'Meus pedidos', html); ligarAtualizacao();
  }
  function passos(p) {
    var ult = p.modo === 'entrega' ? ['a_caminho', 'A caminho'] : ['pronto', 'Pronto pra retirar'];
    var lista = [['novo', 'Enviado'], ['preparando', 'Aceito · preparando'], ult, ['entregue', p.modo === 'entrega' ? 'Entregue' : 'Retirado']];
    var feitos = {}; (p.historico || []).forEach(function (h) { feitos[h.s] = h.t; });
    var idx = lista.findIndex(function (x) { return x[0] === p.status; });
    return '<ol class="pnpPassos">' + lista.map(function (x, i) { var ok = i <= idx; return '<li class="' + (ok ? 'ok' : '') + (i === idx ? ' agora' : '') + '"><i></i><span>' + x[1] + '</span><small>' + (feitos[x[0]] ? tempo(feitos[x[0]]) : '') + '</small></li>'; }).join('') + '</ol>';
  }
  function abrirDetalhe(num, recemFeito) {
    var p = pedidos.find(function (x) { return x.numero === num; });
    if (!p) return abrirLista();
    detalheNum = num;
    var s = stVis(p), desc = s.d;
    if (p.status === 'pronto') desc = 'Pode vir buscar: ' + esc(p.retirada || 'Casa da Viviane e do Ademir') + '.';
    if (p.status === 'cancelado') desc = esc(p.motivo || 'Este pedido foi cancelado.');
    var avisos = avisosHtml(recemFeito);
    var html = (recemFeito ? '<p class="pnpOk">🎉 Pedido enviado! Guardamos seus dados para a próxima vez.</p>' : '') +
      '<div class="pnpHero ' + s.c + (ATIVO[p.status] ? ' vivo' : '') + '"><span class="pnpHero-e">' + s.e + '</span><h3>' + s.t + '</h3><p>' + desc + '</p></div>' +
      (p.status !== 'cancelado' ? passos(p) : '') + avisos +
      '<div class="pnpBloco glass"><div class="pnpLinha"><span>Pedido</span><b>#' + p.numero + '</b></div><div class="pnpLinha"><span>Quando</span><b>' + esc(quando(p)) + '</b></div>' +
      '<div class="pnpLinha"><span>' + (p.modo === 'entrega' ? 'Entrega em' : 'Retirada') + '</span><b>' + esc(p.modo === 'entrega' ? p.endereco : (p.retirada || 'Casa da Viviane e do Ademir')) + '</b></div>' +
      '<hr>' + p.itens.map(function (i) { return '<div class="pnpLinha"><span>' + i.q + '× ' + esc(i.nome) + ' <small>' + esc(i.porcao) + '</small></span><b>' + reais(i.preco * i.q) + '</b></div>'; }).join('') +
      (p.modo === 'entrega' ? '<div class="pnpLinha"><span>Entrega</span><b>' + (p.taxa == null ? 'a combinar' : reais(p.taxa)) + '</b></div>' : '') +
      '<div class="pnpLinha pnpTot"><span>Total</span><b>' + reais(p.total) + '</b></div>' +
      '<div class="pnpLinha"><span>Pagamento</span><b>Dinheiro' + (p.troco ? ' · troco para ' + reais(p.troco) : '') + '</b></div>' +
      (p.obs ? '<div class="pnpObs">📝 ' + esc(p.obs) + '</div>' : '') + '</div>' +
      (window.pnpAjuda && standalone ? '<button class="pnpBtn2 chat" data-acao="ajuda">' + IC.ajuda + ' Falar com a gente aqui no app</button>' : '') +
      '<a class="pnpBtn2 wa" href="https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent('Olá, Peixe na Porta! Sobre o pedido #' + p.numero + '.') + '" target="_blank" rel="noopener">' + IC.wa + ' Falar no WhatsApp</a>' +
      (p.status === 'novo' ? '<button class="pnpBtn2 sair" data-acao="cancelar">Cancelar pedido</button>' : '');
    mostrar('detalhe', 'Pedido #' + p.numero, html); ligarAtualizacao();
  }
  function avisosHtml(forte) {
    var est = estadoAvisos();
    if (est === 'ok' || est === 'nao') return '';
    if (est === 'bloq') return '<div class="pnpAv glass"><b>🔕 Avisos bloqueados</b><p>Para saber na hora quando ficar pronto, libere as notificações da Peixe na Porta nos ajustes do celular.</p></div>';
    if (est === 'instalar') return '<div class="pnpAv glass' + (forte ? ' forte' : '') + '"><b>🔔 Quer ser avisado quando ficar pronto?</b><p>No iPhone, os avisos chegam pelo app instalado. Leva 1 minuto.</p><button class="pnpBtn" data-acao="guia">Instalar o app</button></div>';
    return '<div class="pnpAv glass' + (forte ? ' forte' : '') + '"><b>🔔 Quer ser avisado quando ficar pronto?</b><p>Mandamos um aviso no seu celular a cada etapa do pedido.</p><button class="pnpBtn" data-acao="avisos">Me avise</button></div>';
  }
  function abrirPerfil() {
    var c = ler(KC, {}), est = estadoAvisos();
    var av = est === 'ok' ? '<p class="pnpOkTxt">🔔 Avisos ligados neste celular.</p>' : est === 'bloq' ? '<p>🔕 Avisos bloqueados. Libere nos ajustes do celular.</p>' : est === 'nao' ? '<p>Este navegador não recebe avisos.</p>' :
      '<button class="pnpBtn" data-acao="' + (est === 'instalar' ? 'guia' : 'avisos') + '">' + (est === 'instalar' ? '📲 Instalar o app e ligar avisos' : '🔔 Ligar avisos') + '</button>';
    mostrar('perfil', 'Perfil',
      '<div class="pnpBloco glass"><h3 class="pnpSec" style="margin-top:0">Seus dados</h3><p class="pnpMut">Ficam guardados só neste celular e preenchem o pedido sozinhos.</p>' +
      '<label><span class="lbl">Nome</span><input class="in" id="pfNome" autocomplete="given-name" value="' + esc(c.nome || '') + '"></label>' +
      '<label><span class="lbl">WhatsApp</span><input class="in" id="pfTel" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(c.tel || '') + '"></label>' +
      '<label><span class="lbl">Endereço para entrega</span><input class="in" id="pfEnd" autocomplete="street-address" placeholder="Rua, número e bairro" value="' + esc(c.end || '') + '"></label>' +
      '<button class="pnpBtn" data-acao="salvarPerfil">Salvar</button></div>' +
      '<div class="pnpBloco glass"><h3 class="pnpSec" style="margin-top:0">Avisos</h3>' + av + '</div>' +
      (!standalone ? '<div class="pnpBloco glass"><h3 class="pnpSec" style="margin-top:0">App no celular</h3><button class="pnpBtn2" data-acao="guia">📲 Instalar o app</button></div>' : '') +
      '<a class="pnpBtn2 wa" href="https://wa.me/' + WA_NUM + '" target="_blank" rel="noopener">' + IC.wa + ' Falar com a Peixe na Porta</a>' +
      '<button class="pnpBtn2 sair" data-acao="apagar">Apagar meus dados deste celular</button>');
  }
  function cliqueTela(e) {
    var b = e.target.closest('[data-num],[data-acao]'); if (!b) return;
    if (b.dataset.num) return abrirDetalhe(+b.dataset.num);
    var a = b.dataset.acao;
    if (a === 'cardapio') return fecharTela();
    if (a === 'guia') return window.pnpGuia ? window.pnpGuia.abrir() : 0;
    if (a === 'ajuda') return window.pnpAjuda ? window.pnpAjuda.abrir() : 0;
    if (a === 'avisos') return ligarAvisos(b);
    if (a === 'cancelar') {
      if (!confirm('Cancelar o pedido #' + detalheNum + '?')) return;
      var p = pedidos.find(function (x) { return x.numero === detalheNum; });
      b.disabled = true;
      return chamar({ acao: 'cancelar', token: p.token }).then(function (r) { Object.assign(p, r.pedido); abrirDetalhe(p.numero); atualizarChip(); }).catch(function (er) { alert(er.message); b.disabled = false; });
    }
    if (a === 'salvarPerfil') { gravar(KC, { nome: $('pfNome').value.trim(), tel: $('pfTel').value.trim(), end: $('pfEnd').value.trim() }); if ($('pnpTel')) { $('nome').value = $('pfNome').value.trim(); $('pnpTel').value = $('pfTel').value.trim(); $('end').value = $('pfEnd').value.trim(); } b.textContent = 'Salvo ✓'; setTimeout(function () { b.textContent = 'Salvar'; }, 1500); return; }
    if (a === 'apagar') { if (!confirm('Apagar nome, WhatsApp, endereço e a lista de pedidos deste celular?')) return; try { localStorage.removeItem(KC); localStorage.removeItem(KP); } catch (er) { } pedidos = []; atualizarChip(); abrirPerfil(); }
  }

  // ---------- 4. acompanhamento ao vivo ----------
  function atualizar() {
    var lista = ler(KP, []); if (!lista.length) { pedidos = []; atualizarChip(); return Promise.resolve(); }
    return chamar({ acao: 'acompanhar', tokens: lista.map(function (x) { return x.t; }) }).then(function (r) {
      var antes = {}; pedidos.forEach(function (p) { antes[p.numero] = p.status; });
      pedidos = r.pedidos || [];
      atualizarChip();
      if (abertaTela === 'detalhe' && detalheNum) { var p = pedidos.find(function (x) { return x.numero === detalheNum; }); if (p && antes[p.numero] !== p.status) { abrirDetalhe(detalheNum); if (navigator.vibrate) navigator.vibrate(120); } }
      else if (abertaTela === 'pedidos') abrirLista();
    }).catch(function () { });
  }
  function ligarAtualizacao() {
    clearInterval(timer);
    timer = setInterval(function () { if (document.visibilityState === 'visible' && (abertaTela === 'detalhe' || abertaTela === 'pedidos' || pedidos.some(function (p) { return ATIVO[p.status]; }))) atualizar(); }, 10000);
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') atualizar(); });

  // chip "pedido em andamento" logo abaixo do cabeçalho + número na aba
  function atualizarChip() {
    var at = pedidos.filter(function (p) { return ATIVO[p.status]; });
    var chip = document.getElementById('pnpAtivo');
    if (!chip) { chip = document.createElement('button'); chip.id = 'pnpAtivo'; chip.className = 'pnpAtivo glass'; chip.type = 'button'; var top = document.querySelector('.top'); if (top) top.appendChild(chip); chip.onclick = function () { at = pedidos.filter(function (p) { return ATIVO[p.status]; }); at.length === 1 ? abrirDetalhe(at[0].numero) : abrirLista(); }; }
    if (!at.length) { chip.hidden = true; } else { var p = at[0], s = stVis(p); chip.hidden = false; chip.innerHTML = '<span>' + s.e + '</span><b>Pedido #' + p.numero + '</b><i class="pnpChip ' + s.c + '">' + s.t + '</i>' + (at.length > 1 ? '<small>+' + (at.length - 1) + '</small>' : '') + '<em>›</em>'; }
    var badge = document.querySelector('.pnpT [data-aba="pedidos"] .n'); if (badge) { badge.textContent = at.length; badge.hidden = !at.length; }
    if (at.length) ligarAtualizacao();
  }

  // ---------- 5. avisos (push) ----------
  function estadoAvisos() {
    if (window.PNP_NATIVO) return window.PNP_NATIVO.estado();
    if (!('serviceWorker' in navigator)) return 'nao';
    if (ios && !standalone) return 'instalar';
    if (!('Notification' in window) || !('PushManager' in window)) return 'nao';
    return Notification.permission === 'granted' ? 'ok' : Notification.permission === 'denied' ? 'bloq' : 'pedir';
  }
  function u8(b64) { var s = b64.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var r = atob(s), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function inscrever() {
    if (window.PNP_NATIVO) return window.PNP_NATIVO.inscrever(aparelho());
    if (!VAPID || !('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        var chave = sub && sub.options && sub.options.applicationServerKey;
        if (sub && chave && btoa(String.fromCharCode.apply(null, new Uint8Array(chave))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== VAPID) return sub.unsubscribe().then(function () { return null; });
        return sub;
      }).then(function (sub) { return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(VAPID) }); });
    }).then(function (sub) { return chamar({ acao: 'avisos', aparelho: aparelho(), inscricao: sub.toJSON() }); })
      .then(function () { gravar('pnp_avisos_em', Date.now()); return true; }).catch(function () { return false; });
  }
  window.pnpInscrever = function () { if (VAPID) inscrever(); else carregarLoja().then(inscrever); };
  function ligarAvisos(b) {
    b.disabled = true;
    var fim = function (p) { if (p === 'granted') inscrever().then(function () { if (abertaTela === 'detalhe') abrirDetalhe(detalheNum); else if (abertaTela === 'perfil') abrirPerfil(); }); else { b.disabled = false; if (abertaTela === 'detalhe') abrirDetalhe(detalheNum); else if (abertaTela === 'perfil') abrirPerfil(); } };
    if (window.PNP_NATIVO) { window.PNP_NATIVO.pedir().then(fim); return; }
    try { var r = Notification.requestPermission(); if (r && r.then) r.then(fim); } catch (e) { b.disabled = false; }
  }

  window.pnpLoja = { mostrar: function (n, t, h) { mostrar(n, t, h); }, chamar: function (b) { return chamar(b); }, aparelho: function () { return aparelho(); }, aberta: function () { return abertaTela; }, tela: function () { return tela; } };

  // ---------- 6. barra de abas (app instalado) e entradas ----------
  function marcarAba(a) { document.querySelectorAll('.pnpT [data-aba]').forEach(function (x) { x.setAttribute('aria-current', x.dataset.aba === a ? 'page' : 'false'); }); }
  if (standalone) {
    document.documentElement.classList.add('pnp-app');
    var t = document.createElement('nav'); t.className = 'pnpT glass'; t.setAttribute('aria-label', 'Seções do app');
    t.innerHTML = '<button data-aba="cardapio" aria-current="page">' + IC.menu + '<span>Cardápio</span></button><button data-aba="pedidos">' + IC.pedidos + '<span>Pedidos</span><i class="n" hidden>0</i></button><button data-aba="ajuda">' + IC.ajuda + '<span>Ajuda</span><i class="n" hidden>0</i></button><button data-aba="perfil">' + IC.perfil + '<span>Perfil</span></button>';
    t.onclick = function (e) { var b = e.target.closest('[data-aba]'); if (!b) return; var a = b.dataset.aba; if (a === 'cardapio') fecharTela(); else if (a === 'pedidos') abrirLista(); else if (a === 'ajuda') { if (window.pnpAjuda) window.pnpAjuda.abrir(); } else abrirPerfil(); };
    document.body.appendChild(t);
    // no app: barra "Seu pedido" no TOPO (junto do cabeçalho fixo) para não cobrir o "Adicionar" dos pratos
    var topo = document.querySelector('.top'); if (topo && $('pill')) topo.appendChild($('pill'));
    if ($('pill')) { var obs = function () { document.documentElement.classList.toggle('pnp-carrinho', $('pill').classList.contains('on')); }; new MutationObserver(obs).observe($('pill'), { attributes: true, attributeFilter: ['class'] }); obs(); }
    // durante o fechamento do pedido, as abas saem de cena (como no iFood)
    if ($('sheet')) new MutationObserver(function () { document.documentElement.classList.toggle('pnp-sheet', $('sheet').classList.contains('on')); }).observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
  } else {
    // no navegador: atalhos no fim do cardápio (nada fixo no pé da tela por causa da barra do Safari)
    var info = document.querySelector('.info');
    if (info) info.insertAdjacentHTML('beforebegin', '<div class="pnpAtalhos"><button type="button" class="glass" data-ir="pedidos">' + IC.pedidos + ' Meus pedidos</button><button type="button" class="glass" data-ir="perfil">' + IC.perfil + ' Perfil</button></div>');
    document.addEventListener('click', function (e) { var b = e.target.closest('.pnpAtalhos [data-ir]'); if (!b) return; b.dataset.ir === 'pedidos' ? abrirLista() : abrirPerfil(); });
  }
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && abertaTela) voltar(); });

  // ---------- início ----------
  function carregarLoja() { return chamar({ acao: 'cardapio' }).then(aplicarLoja).catch(function () { LOJA = null; }); }
  carregarLoja().then(function () {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && Date.now() - ler('pnp_avisos_em', 0) > 864e5) inscrever();
  });
  atualizar().then(function () { var n = +qs.get('pedido'); if (n) abrirDetalhe(n); });
})();
