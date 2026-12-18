/* Cardápio: além de abrir o WhatsApp, registra o pedido no painel admin (Edge Function pnp-loja).
   O WhatsApp NUNCA é bloqueado por falha do servidor: o registro vai em paralelo (keepalive). */
(function () {
  'use strict';
  var API = !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) && /^(127.0.0.1|localhost)$/.test(location.hostname) ? 'http://127.0.0.1:8787/loja' : 'https://epdqlnksktdjruwalfce.supabase.co/functions/v1/pnp-loja', KC = 'pnp_cliente', KA = 'pnp_aparelho';
  function ler(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function aparelho() {
    var a = ler(KA, '');
    if (!/^[a-zA-Z0-9_-]{16,64}$/.test(a)) { var b = new Uint8Array(18); crypto.getRandomValues(b); a = btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); gravar(KA, a); }
    return a;
  }
  var dias = null;
  // cardápio do painel: mostra na hora a última cópia salva e atualiza com a do servidor (tenta de novo se a rede falhar)
  var KCAT = 'pnp_catalogo', ultimo = '';
  function aplicar(m) { var t = JSON.stringify([m.catalogo, m.secoes]); if (t === ultimo) return; ultimo = t; if (window.aplicarCatalogo) window.aplicarCatalogo(m); }
  var salvo = ler(KCAT, null); if (salvo && salvo.catalogo) aplicar(salvo);
  function buscar(tentativa) {
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'cardapio' }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (m) { clearTimeout(tm); dias = m.dias || null; gravar(KCAT, { catalogo: m.catalogo, secoes: m.secoes }); aplicar(m); })
      .catch(function () { clearTimeout(tm); if (tentativa < 4) setTimeout(function () { buscar(tentativa + 1); }, [1000, 2500, 5000, 9000][tentativa]); });
  }
  buscar(0);

  // no APP (app-teste) quem faz o pedido é o loja.js (com acompanhamento e notificações)
  if (window.PNP_APP) return;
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

  var enviando = false;
  function avisar(t) { msg.textContent = t; msg.hidden = false; msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function rotulo(t) { var sp = $('wa').querySelector('span'); if (sp) sp.textContent = t; }
  rotulo('Fazer pedido');
  function confirmar(num, tel) {
    var d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    d.style.cssText = 'position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:20px;background:rgba(2,11,31,.88);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)';
    d.innerHTML = '<div class="glass" style="max-width:380px;width:100%;border-radius:28px;padding:26px 22px;text-align:center;background:rgba(7,28,70,.85)">' +
      '<div style="font-size:54px;line-height:1">✅</div><h2 style="font-family:var(--display);font-size:26px;margin:12px 0 8px">Pedido #' + num + ' recebido!</h2>' +
      '<p style="color:var(--mute);margin:0 0 18px;line-height:1.5">A cozinha já recebeu. Em instantes confirmamos pelo seu WhatsApp <b style="color:#fff">' + tel.replace(/</g, '') + '</b>.</p>' +
      '<button style="width:100%;min-height:50px;border-radius:999px;font-weight:700;font-size:16px;color:#022a17;background:linear-gradient(180deg,#4ef0a5,#12a465)">Voltar ao cardápio</button></div>';
    d.querySelector('button').onclick = function () { d.remove(); };
    document.body.appendChild(d);
  }
  $('wa').addEventListener('click', function (ev) {
    ev.preventDefault(); ev.stopPropagation();
    if (enviando) return;
    var nome = $('nome').value.trim(), tel = $('tel').value.trim(), dig = tel.replace(/\D/g, ''), end = $('end').value.trim();
    var erro = nome.length < 2 ? 'Informe seu nome.' : (dig.length < 10 || dig.length > 13) ? 'Informe seu WhatsApp com DDD.' : (mode === 'entrega' && end.length < 6) ? 'Informe o endereço de entrega.' : '';
    if (erro) return avisar(erro);
    msg.hidden = true;
    gravar(KC, { nome: nome, tel: tel, end: end });
    var q = quando(); if (!q) return avisar('Escolha o dia e o horário.');
    var itens = Object.keys(cart).map(function (k) { var p = k.split('|'); return { id: p[0], p: +p[1], q: cart[k] }; });
    if (!itens.length) return avisar('Seu pedido está vazio.');
    var zap = $('wa').href; enviando = true; rotulo('Enviando…');
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'pedir', aparelho: aparelho(), pedido: { nome: nome, telefone: tel, modo: mode, endereco: end, dia: q.dia, hora: q.hora, pagamento: 'dinheiro', obs: $('obs').value.trim(), itens: itens } }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Não foi possível enviar.'); e.srv = 1; throw e; } return j; }); })
      .then(function (r) {
        Object.keys(cart).forEach(function (k) { delete cart[k]; }); $('obs').value = ''; pill(); close();
        confirmar(r.pedido.numero, tel);
      })
      .catch(function (e) {
        if (e.srv) return avisar(e.message);
        // sem conexão com o painel: plano B pelo WhatsApp
        msg.innerHTML = 'Não conseguimos registrar agora. <a href="' + zap + '" target="_blank" rel="noopener" style="color:#4ef0a5;text-decoration:underline">Toque aqui para enviar pelo WhatsApp</a>.'; msg.hidden = false; msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
      })
      .then(function () { enviando = false; rotulo('Fazer pedido'); });
  }, true);
})();
