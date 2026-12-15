/* Cardápio: além de abrir o WhatsApp, registra o pedido no painel admin (Edge Function pnp-loja).
   O WhatsApp NUNCA é bloqueado por falha do servidor: o registro vai em paralelo (keepalive). */
(function () {
  'use strict';
  var API = /^(127.0.0.1|localhost)$/.test(location.hostname) ? 'http://127.0.0.1:8787/loja' : 'https://epdqlnksktdjruwalfce.supabase.co/functions/v1/pnp-loja', KC = 'pnp_cliente', KA = 'pnp_aparelho';
  function ler(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function aparelho() {
    var a = ler(KA, '');
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(a)) { var b = new Uint8Array(18); crypto.getRandomValues(b); a = btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); gravar(KA, a); }
    return a;
  }
  var dias = null;
  fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'cardapio' }) })
    .then(function (r) { return r.json(); }).then(function (m) { dias = m.dias || null; if (window.aplicarCatalogo) window.aplicarCatalogo(m); }).catch(function () { });

  // campo de WhatsApp (o painel precisa para falar com o cliente)
  var c = ler(KC, {});
  $('nome').closest('label').insertAdjacentHTML('afterend', '<label><span class="lbl">Seu WhatsApp</span><input class="in" id="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(75) 9 0000-0000"></label>');
  if (c.nome && !$('nome').value) $('nome').value = c.nome;
  if (c.tel) $('tel').value = c.tel;
  if (c.end && !$('end').value) $('end').value = c.end;
  var msg = document.createElement('p'); msg.className = 'where'; msg.style.color = '#ffb4aa'; msg.hidden = true; $('sum').before(msg);

  // "Sexta, 04/12, 11h30" ou "Hoje (sexta), 11h30" -> {dia:'2026-12-04', hora:'11:30'}
  function quando() {
    var t = $('when').value, h = t.match(/(\d{1,2})h(\d{2})\s*$/), dm = t.match(/(\d{2})\/(\d{2})/);
    if (!h) return null;
    var hora = h[1].padStart(2, '0') + ':' + h[2], dia;
    var hoje = new Date(Date.now() - 3 * 3600e3);
    if (dm) { var y = hoje.getUTCFullYear(); if (+dm[2] < hoje.getUTCMonth() + 1) y++; dia = y + '-' + dm[2] + '-' + dm[1]; }
    else dia = hoje.toISOString().slice(0, 10);
    if (dias && !dias.some(function (d) { return d.data === dia && d.horarios.indexOf(hora) >= 0; })) {
      var d0 = dias.find(function (d) { return d.data === dia; }) || dias[0]; if (d0) { dia = d0.data; if (d0.horarios.indexOf(hora) < 0) hora = d0.horarios[0]; }
    }
    return { dia: dia, hora: hora };
  }

  $('wa').addEventListener('click', function (ev) {
    var nome = $('nome').value.trim(), tel = $('tel').value.trim(), dig = tel.replace(/\D/g, ''), end = $('end').value.trim();
    var erro = nome.length < 2 ? 'Informe seu nome.' : (dig.length < 10 || dig.length > 13) ? 'Informe seu WhatsApp com DDD.' : (mode === 'entrega' && end.length < 6) ? 'Informe o endereço de entrega.' : '';
    if (erro) { ev.preventDefault(); ev.stopPropagation(); msg.textContent = erro; msg.hidden = false; msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    msg.hidden = true;
    gravar(KC, { nome: nome, tel: tel, end: end });
    var q = quando(); if (!q) return;
    var itens = Object.keys(cart).map(function (k) { var p = k.split('|'); return { id: p[0], p: +p[1], q: cart[k] }; });
    try {
      fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: 'pedir', aparelho: aparelho(), pedido: { nome: nome, telefone: tel, modo: mode, endereco: end, dia: q.dia, hora: q.hora, pagamento: 'dinheiro', obs: $('obs').value.trim(), itens: itens } }) }).catch(function () { });
    } catch (e) { }
  }, true);
})();
