/* Peixe na Porta · app (TESTE em /app-teste/)
   Guia do 1º acesso: instalar o app na tela do celular e ativar os avisos.
   Descobre o aparelho (Android, iPhone, navegador de dentro do Instagram/Facebook/TikTok, computador)
   e mostra só o caminho daquele aparelho.
   ?guia=1 abre o guia na hora · ?simular=<aparelho> mostra o guia de outro aparelho (para conferir). */
(function () {
  'use strict';
  var BASE = '/app-teste/', ICON = BASE + 'icons/icon-192.png', BADGE = BASE + 'icons/badge-96.png', KEY = 'pnp_guia_v1';
  var qs = new URLSearchParams(location.search), ua = navigator.userAgent, SIM = (qs.get('simular') || '').toLowerCase();
  var LINK = location.origin + BASE + '?guia=1';
  // Nomes dos botões do SISTEMA na língua do celular (iPhone em inglês mostra "Share", não "Compartilhar")
  var EN = qs.get('lang') ? qs.get('lang') === 'en' : /^en/i.test(navigator.language || '');
  function T(pt, en) { return EN ? en : pt; }

  // ---------- aparelho ----------
  function ver(m) { return m ? (+m[1]) * 100 + (+(m[2] || 0)) : 0; }
  var touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  var ios = /iPad|iPhone|iPod/.test(ua) || touchMac, android = /Android/i.test(ua);
  var ig = /Instagram/i.test(ua), fb = /FBAN|FBAV|FB_IAB|FBIOS/.test(ua), tt = /musical_ly|Bytedance|TikTok/i.test(ua);
  var D = {
    os: ios ? 'ios' : android ? 'android' : 'pc',
    inapp: ig || fb || tt || /Snapchat|LinkedInApp|Pinterest|Line\//i.test(ua) || (android && /; wv\)/.test(ua)),
    inappName: ig ? 'Instagram' : fb ? 'Facebook' : tt ? 'TikTok' : '',
    // o Safari 26+ congela "OS 18_6" no texto do navegador; a versão real vem em "Version/26"
    iosVer: Math.max(ver(ua.match(/Version\/(\d+)(?:\.(\d+))?/)), ver(ua.match(/OS (\d+)_(\d+)/))),
    iosOther: ios && /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua),
    iosChrome: /CriOS/.test(ua),
    samsung: /SamsungBrowser/.test(ua),
    ipad: /iPad/.test(ua) || touchMac,
    standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || qs.get('origem') === 'app',
    simPrompt: false, sim: false
  };
  var SIMS = {
    'android': { os: 'android', simPrompt: true },
    'android-menu': { os: 'android' },
    'samsung': { os: 'android', samsung: true },
    'iphone': { os: 'ios', iosVer: 2600 },
    'iphone-17': { os: 'ios', iosVer: 1706 },
    'iphone-velho': { os: 'ios', iosVer: 1505 },
    'iphone-chrome': { os: 'ios', iosVer: 2600, iosOther: true, iosChrome: true },
    'instagram-android': { os: 'android', inapp: true, inappName: 'Instagram' },
    'instagram-iphone': { os: 'ios', iosVer: 2600, inapp: true, inappName: 'Instagram' },
    'app': { standalone: true },
    'pc': { os: 'pc' }
  };
  if (SIMS[SIM]) {
    var base = { inapp: false, inappName: '', iosOther: false, iosChrome: false, samsung: false, ipad: false, standalone: false, simPrompt: false };
    for (var a in base) D[a] = base[a];
    for (var b in SIMS[SIM]) D[b] = SIMS[SIM][b];
    D.sim = true;
  }

  function canNotify() { return 'Notification' in window && 'serviceWorker' in navigator; }
  function perm() { return canNotify() ? Notification.permission : 'unsupported'; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { var s = load(); for (var k in o) s[k] = o[k]; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE }).catch(function () { });

  // ---------- instalação (Android/computador) ----------
  var deferred = null, view = '', waited = false;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (view === 'install') show('install'); });
  addEventListener('appinstalled', function () { save({ installed: 1 }); if (view === 'install') show('notify', { justInstalled: 1 }); });

  // ---------- ícones ----------
  var I = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14.5V3"/><path d="M7.8 7.2 12 3l4.2 4.2"/><path d="M8.5 10H6.6A1.6 1.6 0 0 0 5 11.6v7.8A1.6 1.6 0 0 0 6.6 21h10.8a1.6 1.6 0 0 0 1.6-1.6v-7.8a1.6 1.6 0 0 0-1.6-1.6h-1.9"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>',
    add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="12" cy="19" r="2.1"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    toggle: '<svg class="tg" viewBox="0 0 34 20"><rect width="34" height="20" rx="10" fill="#34c759"/><circle cx="24" cy="10" r="8" fill="#fff"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5V20"/></svg>',
    tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="7.5" width="13" height="13" rx="2.5"/><path d="M7.5 4.5h10a3 3 0 0 1 3 3v10"/></svg>'
  };
  function k(svg) { return '<span class="k">' + svg + '</span>'; }
  function appIcon() { return '<div class="pnpG-app"><img src="' + ICON + '" alt=""><span>Peixe na Porta</span></div>'; }
  function btn(txt, attr) { return '<button type="button" class="pnpG-btn" ' + attr + '>' + txt + '</button>'; }
  function btn2(txt, attr, line) { return '<button type="button" class="pnpG-btn2' + (line ? ' line' : '') + '" ' + attr + '>' + txt + '</button>'; }

  // ---------- telas ----------
  var V = {
    welcome: function () {
      return appIcon() +
        '<h2>Tenha a Peixe na Porta no seu celular</h2>' +
        '<p class="sub">Instale o app em menos de 1 minuto, direto daqui. Não precisa de loja de aplicativos.</p>' +
        '<ul class="pnpG-list">' +
        '<li><span class="ic">🔔</span><span><b>Aviso na hora certa</b><br>quando o almoço de sexta abrir</span></li>' +
        '<li><span class="ic">🎟️</span><span><b>Cupons de desconto</b><br>que chegam só pelo app</span></li>' +
        '<li><span class="ic">⚡</span><span><b>Abre num toque</b><br>direto da tela do seu celular</span></li></ul>' +
        btn('Instalar o app grátis', 'data-go="install"') + btn2('Agora não, ver o cardápio', 'data-later');
    },
    install: function (o) {
      if (D.inapp) return D.os === 'ios' ? vInappIos() : vInappAndroid();
      if (D.os === 'ios') return D.iosOther ? vIosOther() : vIosSafari();
      if (deferred || D.simPrompt) return vPrompt();
      if (!waited) { setTimeout(function () { waited = true; if (view === 'install') show('install', o); }, 1200); return '<span class="pnpG-wait" aria-label="Carregando"></span>'; }
      return vMenu(o);
    },
    iosNext: function () {
      return appIcon() + '<h2>Agora abra o app pelo ícone</h2>' +
        '<p class="sub">Saia do navegador e toque no ícone da <b>Peixe na Porta</b> na sua tela. Lá dentro, com 1 toque, você ativa os avisos e os cupons.</p>' +
        btn('Entendi', 'data-ios-ok');
    },
    notify: function (o) {
      if (!canNotify()) {
        return '<h2>Avisos indisponíveis aqui</h2><p class="sub">' +
          (D.os === 'ios' ? 'No iPhone, os avisos funcionam no app instalado. Abra a <b>Peixe na Porta</b> pelo ícone da sua tela.' : 'Este navegador não recebe avisos. Abra pelo <b>Chrome</b> para ativar.') +
          '</p>' + btn('Ver o cardápio', 'data-close');
      }
      return (o.justInstalled ? '<p class="pnpG-ok">✅ App instalado! O ícone já está na sua tela.</p>' : '') +
        '<h2>Último passo: ative os avisos</h2>' +
        '<p class="sub">Só mandamos o que vale a pena: <b>cupons</b> e o <b>aviso do almoço de sexta</b>. Nada de mensagem toda hora.</p>' +
        '<span class="pnpG-ex">Exemplo de aviso</span>' +
        '<div class="pnpG-notif" aria-hidden="true"><img src="' + ICON + '" alt=""><div><small>Peixe na Porta · agora</small><b>🐟 O almoço de sexta abriu!</b><span>Garanta sua moqueca até as 13h.</span></div></div>' +
        btn('🔔 Ativar avisos', 'data-act="ask"') +
        '<p class="pnpG-note">O celular vai perguntar: toque em <b>' + T('Permitir', 'Allow') + '</b>.</p>' + btn2('Agora não', 'data-later');
    },
    done: function (o) {
      return '<div class="pnpG-check">✓</div>' +
        '<h2>' + (o.again ? 'Seus avisos estão ligados' : 'Tudo pronto!') + '</h2>' +
        '<p class="sub">' + (o.again ? 'Você recebe os cupons e o aviso do almoço de sexta por aqui.' : 'Acabamos de mandar um aviso de teste. A partir de agora, os cupons e o aviso do almoço de sexta chegam por aqui.') + '</p>' +
        btn('Ver o cardápio', 'data-close') + btn2('Mandar um aviso de teste', 'data-act="test"', true);
    },
    blocked: function () {
      var s;
      var NOT = T('Notificações', 'Notifications');
      if (D.os === 'ios') s = '<li>Abra os <b>' + T('Ajustes', 'Settings') + '</b> do iPhone</li><li>Toque em <b>' + NOT + '</b> e depois em <b>Peixe na Porta</b></li><li>Ligue <b>' + T('Permitir Notificações', 'Allow Notifications') + '</b></li>';
      else if (D.standalone) s = '<li>Segure o dedo no ícone da <b>Peixe na Porta</b> na sua tela</li><li>Toque em <b>' + T('Informações do app', 'App info') + '</b> (ⓘ)</li><li>Toque em <b>' + NOT + '</b> e ligue</li>';
      else s = '<li>Toque no ícone à esquerda do endereço do site</li><li>Toque em <b>' + T('Permissões', 'Permissions') + '</b> ou <b>' + NOT + '</b></li><li>Escolha <b>' + T('Permitir', 'Allow') + '</b></li>';
      return '<h2>Os avisos estão bloqueados</h2><p class="sub">Tudo bem, dá para ligar de novo em 3 passos:</p>' +
        '<ol class="pnpG-howto">' + s + '</ol>' + btn('Já liguei', 'data-act="recheck"') + btn2('Agora não', 'data-later');
    }
  };

  function vPrompt() {
    return appIcon() + '<h2>Instalar com 1 toque</h2>' +
      '<p class="sub">Toque no botão e confirme em <b>Instalar</b>. O ícone aparece na sua tela inicial.</p>' +
      btn('Instalar agora', 'data-act="prompt"') + btn2('Pular e só ativar os avisos', 'data-go="notify"');
  }
  function vMenu(o) {
    var s;
    var INST = T('Instalar', 'Install');
    if (D.samsung) s = '<li>Toque no ' + k(I.menu) + ' na barra de baixo</li><li>Toque em <b>' + T('Adicionar página a', 'Add page to') + '</b></li><li>Escolha <b>' + T('Tela inicial', 'Home screen') + '</b></li>';
    else if (D.os === 'pc') s = '<li>Na barra de endereço, clique no ícone de <b>' + INST + '</b> (um monitor com seta)</li><li>Confirme em <b>' + INST + '</b></li>';
    else s = '<li>Toque nos ' + k(I.dots) + ' no canto de cima, à direita</li><li>Toque em <b>' + T('Instalar app', 'Install app') + '</b> ou <b>' + T('Adicionar à tela inicial', 'Add to Home screen') + '</b></li><li>Confirme em <b>' + INST + '</b></li>';
    return '<h2>' + (o && o.dismissed ? 'Tudo bem! Quando quiser:' : 'Instale pelo menu do navegador') + '</h2>' +
      '<p class="sub">Leva 10 segundos:</p><ol class="pnpG-howto">' + s + '</ol>' +
      btn('Pronto, já instalei', 'data-go="notify"') + btn2('Pular e só ativar os avisos', 'data-go="notify"') +
      '<p class="pnpG-note">Já tem o app? Abra pelo ícone da Peixe na Porta na sua tela.</p>';
  }
  function vIosSafari() {
    var top = D.ipad, s, novo = D.iosVer >= 2600;
    var SHARE = T('Compartilhar', 'Share'), HOME = T('Adicionar à Tela de Início', 'Add to Home Screen'), ADD = T('Adicionar', 'Add');
    if (novo) {
      // testado no iPhone do dono (28/11): o caminho é pelos três tracinhos à ESQUERDA do endereço
      s = '<li><span>Toque nos ' + k(I.menu) + ' à esquerda do endereço' + (top ? ' (no alto)' : '') + ' <small style="display:block;opacity:.8">em alguns iPhones é o ' + k(I.more) + ', à direita</small></span></li>' +
        '<li><span>Toque em ' + k(I.share) + ' <b>' + SHARE + '</b></span></li>' +
        '<li><span>Role e toque em ' + k(I.add) + ' <b>' + HOME + '</b></span></li>' +
        '<li><span>Deixe ' + k(I.toggle) + ' <b>' + T('Abrir como App Web', 'Open as Web App') + '</b> ligado e toque em <b>' + ADD + '</b></span></li>';
    } else {
      s = '<li><span>Toque em ' + k(I.share) + ' <b>' + SHARE + '</b>' + (top ? ', no alto' : ', na barra de baixo') + '</span></li>' +
        '<li><span>Role e toque em ' + k(I.add) + ' <b>' + HOME + '</b></span></li>' +
        '<li><span>Toque em <b>' + ADD + '</b>, no canto de cima</span></li>';
    }
    // desenho da barra do Safari com o botão certo piscando
    var bar = top ? '' : '<span class="pnpG-ex">A barra do Safari, aqui embaixo:</span>' + (novo
      ? '<div class="pnpG-bar" aria-hidden="true"><span class="b">‹</span><span class="u"><span class="m">' + I.menu + '</span><span class="t">peixenaporta.com.br</span></span><span class="b">' + I.more + '</span></div>'
      : '<div class="pnpG-bar old" aria-hidden="true"><span class="b">‹</span><span class="b">›</span><span class="m">' + I.share + '</span><span class="b">' + I.book + '</span><span class="b">' + I.tabs + '</span></div>');
    var warn = D.iosVer && D.iosVer < 1604 ? '<p class="pnpG-warn">Seu iPhone instala o app, mas só recebe avisos a partir do iOS 16.4. Para atualizar: <b>' + T('Ajustes › Geral › Atualização de Software', 'Settings › General › Software Update') + '</b>.</p>' : '';
    return '<h2>Adicione à sua tela de início</h2>' +
      '<p class="sub">No iPhone, o app é instalado pelo Safari. São ' + (novo ? '4' : '3') + ' toques:</p>' +
      bar + '<ol class="pnpG-howto">' + s + '</ol>' + warn +
      btn('Já adicionei', 'data-go="iosNext"') + btn2('Agora não', 'data-later') +
      (novo ? '<p class="pnpG-note">Abriu a tela das abas (páginas em miniatura)? Toque na página para voltar e procure os ' + k(I.menu) + ' no endereço. Se o ' + k(I.share) + ' já aparecer na barra, comece por ele.</p>' : '');
  }
  function vIosOther() {
    return '<h2>Adicione à sua tela de início</h2>' +
      '<p class="sub">' + (D.iosChrome ? 'No Chrome do iPhone:' : 'Neste navegador:') + '</p>' +
      '<ol class="pnpG-howto"><li><span>Toque em ' + k(I.share) + ' <b>' + T('Compartilhar', 'Share') + '</b>, ao lado do endereço</span></li>' +
      '<li><span>Toque em ' + k(I.add) + ' <b>' + T('Adicionar à Tela de Início', 'Add to Home Screen') + '</b> (se não aparecer, toque em <b>' + T('Mais', 'More') + '</b>)</span></li>' +
      '<li><span>Toque em <b>' + T('Adicionar', 'Add') + '</b></span></li></ol>' +
      btn('Já adicionei', 'data-go="iosNext"') + btn2('Copiar o link para abrir no Safari', 'data-act="copy"', true) +
      '<p class="pnpG-note">No <b>Safari</b> é o jeito mais fácil.</p>';
  }
  function vInappAndroid() {
    var n = D.inappName || 'aplicativo';
    return '<h2>Abra no Chrome para instalar</h2>' +
      '<p class="sub">Você está dentro do ' + n + ', e ele não deixa instalar apps. É só abrir no Chrome:</p>' +
      btn('Abrir no Chrome', 'data-act="out"') +
      '<ol class="pnpG-howto plain" style="margin-top:14px"><li><span>Não abriu? Toque nos ' + k(I.dots) + ' no canto de cima</span></li><li><span>Toque em <b>' + T('Abrir no Chrome', 'Open in Chrome') + '</b> ou <b>' + T('Abrir no navegador', 'Open in browser') + '</b></span></li></ol>' +
      btn2('Copiar o link', 'data-act="copy"', true);
  }
  function vInappIos() {
    var n = D.inappName || 'aplicativo';
    return '<h2>Abra no Safari para instalar</h2>' +
      '<p class="sub">Você está dentro do ' + n + ', e ele não deixa instalar apps. É só abrir no Safari:</p>' +
      btn('Abrir no Safari', 'data-act="out"') +
      '<ol class="pnpG-howto plain" style="margin-top:14px"><li><span>Não abriu? Toque em ' + k(I.more) + ' no canto de cima, à direita</span></li><li><span>Toque em <b>' + T('Abrir no navegador externo', 'Open in external browser') + '</b></span></li></ol>' +
      btn2('Copiar o link', 'data-act="copy"', true);
  }

  // ---------- montagem ----------
  var root, arrow, flashT;
  var STEP = { install: 1, iosNext: 2, notify: 2, blocked: 2, done: 3 };
  function stepsBar(step) {
    var i = STEP[step]; if (!i) return '';
    if (D.standalone && i < 2) i = 2;
    return '<div class="pnpG-steps" aria-hidden="true">' + ['Instalar', 'Avisos', 'Pronto'].map(function (t, n) {
      var c = n + 1 < i || (step === 'done') ? 'ok' : n + 1 === i ? 'on' : '';
      return '<span class="' + c + '"><i></i>' + t + '</span>';
    }).join('') + '</div>';
  }
  function ensure() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'pnpG';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Instalar o app Peixe na Porta');
    root.innerHTML = '<div class="pnpG-card glass"><button type="button" class="pnpG-x" aria-label="Fechar">✕</button><div class="pnpG-body"></div><p class="pnpG-flash" role="status"></p></div>';
    root.querySelector('.pnpG-x').onclick = later;
    root.querySelector('.pnpG-body').onclick = onClick;
    document.body.appendChild(root);
  }
  function show(step, o) {
    ensure(); o = o || {}; view = step;
    var body = root.querySelector('.pnpG-body');
    body.innerHTML = stepsBar(step) + V[step](o);
    var fl = root.querySelector('.pnpG-flash'); fl.classList.remove('on'); fl.textContent = '';
    setArrow(step === 'install' && D.os === 'ios' && !D.inapp && !D.iosOther && !D.ipad ? (D.iosVer >= 2600 ? 'left' : 'center') : '');
    if (!root.classList.contains('on')) {
      document.documentElement.classList.add('pnpG-lock');
      requestAnimationFrame(function () { requestAnimationFrame(function () { root && root.classList.add('on'); }); });
    }
    root.scrollTop = 0;
    var f = body.querySelector('.pnpG-btn'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { }
  }
  function close() {
    if (!root) return;
    var r = root; root = null; view = '';
    r.classList.remove('on'); setArrow('');
    document.documentElement.classList.remove('pnpG-lock');
    setTimeout(function () { r.remove(); }, 380);
    cta();
  }
  function later() { save({ later: Date.now() }); close(); }
  function setArrow(pos) {
    if (!arrow) { arrow = document.createElement('div'); arrow.setAttribute('aria-hidden', 'true'); arrow.innerHTML = '<span>toque aqui</span><b>↓</b>'; document.body.appendChild(arrow); }
    arrow.className = 'pnpG-arrow' + (pos ? ' on ' + pos : '');
  }
  function flash(t) {
    if (!root) return; var f = root.querySelector('.pnpG-flash');
    f.textContent = t; f.classList.add('on'); clearTimeout(flashT);
    flashT = setTimeout(function () { f.classList.remove('on'); }, 3800);
  }

  // ---------- ações ----------
  function onClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    var go = b.getAttribute('data-go'), act = b.getAttribute('data-act');
    if (go) { if (go === 'notify' && D.os === 'ios' && !D.standalone) go = 'iosNext'; return show(go); }
    if (b.hasAttribute('data-later')) return later();
    if (b.hasAttribute('data-close')) { save({ done: 1 }); return close(); }
    if (b.hasAttribute('data-ios-ok')) { save({ later: Date.now(), iosAdded: 1 }); return close(); }
    if (act === 'prompt') return doPrompt();
    if (act === 'ask') return ask(b);
    if (act === 'recheck') return perm() === 'granted' ? granted() : flash('Ainda está bloqueado. Confira os passos acima.');
    if (act === 'test') return testNotify().then(function (ok) { flash(ok ? 'Aviso enviado! Olhe a barra do celular.' : 'Não deu para mandar o teste agora.'); });
    if (act === 'copy') return copy(LINK);
    if (act === 'out') return openOut();
  }
  function doPrompt() {
    if (deferred) {
      var p = deferred; deferred = null;
      p.prompt();
      p.userChoice.then(function (c) {
        if (c.outcome === 'accepted') { save({ installed: 1 }); show('notify', { justInstalled: 1 }); }
        else { waited = true; show('install', { dismissed: 1 }); }
      });
    } else if (D.simPrompt) {
      flash('Simulação: no Android abre a janela "Instalar app".');
      setTimeout(function () { if (view === 'install') show('notify', { justInstalled: 1 }); }, 1600);
    } else { waited = true; show('install'); }
  }
  function ask(b) {
    b.disabled = true;
    var done = function (p) {
      if (p === 'granted') return granted();
      if (p === 'denied') return show('blocked');
      b.disabled = false; flash('Toque em Permitir quando o celular perguntar 😉');
    };
    try {
      var r = Notification.requestPermission(done);
      if (r && r.then) r.then(done, function () { done(perm()); });
    } catch (e) { done(perm()); }
  }
  var grantedOnce = false;
  function granted() {
    if (grantedOnce) return; grantedOnce = true;
    save({ notif: 1, later: 0 });
    if (window.pnpInscrever) window.pnpInscrever(); // registra este celular no servidor (avisos de pedido e cupons)
    testNotify(); show('done');
    setTimeout(function () { grantedOnce = false; }, 1500);
  }
  function testNotify() {
    var opts = { body: 'É assim que avisamos dos cupons e do almoço de sexta.', icon: ICON, badge: BADGE, tag: 'pnp-teste', data: { url: BASE } };
    var viaSw = navigator.serviceWorker ? Promise.race([
      navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification('Prontinho! 🐟', opts).then(function () { return true; }); }),
      new Promise(function (r) { setTimeout(function () { r(false); }, 4000); })
    ]) : Promise.resolve(false);
    return viaSw.then(function (ok) {
      if (ok) return true;
      try { new Notification('Prontinho! 🐟', opts); return true; } catch (e) { return false; }
    }, function () { return false; });
  }
  function copy(t) {
    var ok = function () { flash('Link copiado! Cole no ' + (D.os === 'ios' ? 'Safari' : 'Chrome') + '.'); };
    var old = function () {
      var i = document.createElement('input'); i.value = t; i.setAttribute('readonly', ''); i.style.position = 'fixed'; i.style.opacity = '0';
      document.body.appendChild(i); i.select(); i.setSelectionRange(0, t.length);
      try { document.execCommand('copy'); ok(); } catch (e) { flash(t); }
      i.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
  }
  function openOut() {
    var u = new URL(LINK);
    location.href = D.os === 'ios'
      ? 'x-safari-' + LINK
      : 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(LINK) + ';end';
    setTimeout(function () { flash('Se não abriu, siga os passos abaixo.'); }, 1600);
  }

  // ---------- botão no cardápio + abertura no 1º acesso ----------
  function cta() {
    var w = document.getElementById('pnpCta');
    if (!w) {
      var info = document.querySelector('.info'); if (!info) return;
      w = document.createElement('div'); w.className = 'pnpG-cta'; w.id = 'pnpCta';
      info.parentNode.insertBefore(w, info);
    }
    var on = D.standalone && perm() === 'granted';
    w.innerHTML = '<button type="button" class="glass">' + (on ? '🔔 Avisos ligados' : D.standalone ? '🔔 Ativar avisos e cupons' : '📲 Instalar o app · cupons e avisos') + '</button>';
    w.firstChild.onclick = function () { start(true); };
  }
  function start(force) {
    if (D.standalone) {
      var p = perm();
      if (p === 'granted') return force ? show('done', { again: 1 }) : 0;
      if (p === 'unsupported') return force ? show('notify') : 0;
      return show(p === 'denied' ? 'blocked' : 'notify');
    }
    show('welcome');
  }
  function auto() {
    var st = load();
    if (qs.get('guia') === '1' || D.sim) return start(true);
    if (st.done && !D.standalone) return;
    if (st.later && Date.now() - st.later < (D.standalone ? 864e5 : 3 * 864e5)) return;
    if (D.standalone && perm() !== 'default') return;
    start(false);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root) later(); });
  cta();
  // o app de pedidos (loja.js) abre o guia quando precisa (ex.: iPhone sem o app instalado)
  window.pnpGuia = { abrir: function () { start(true); }, standalone: D.standalone, ios: D.os === 'ios' };
  if (!/[?&]pedido=/.test(location.search)) setTimeout(auto, D.standalone ? 600 : 1800);
})();
