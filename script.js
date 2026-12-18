(function () {
  'use strict';

  var TG = 'https://t.me/Marina_JM';
  var NAMES = {
    format: { offline: 'офлайн, Київ', online: 'онлайн' },
    type: { individual: 'індивідуальний', group: 'груповий' }
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CFG = window.SITE_CONFIG || {};

  /* ---------- дані з бази (Supabase), якщо підключено ---------- */
  function fetchContent() {
    if (!CFG.supabaseUrl || !CFG.anonKey || !window.fetch) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 3000);
    return fetch(CFG.supabaseUrl + '/rest/v1/site_content?select=key,value', {
      headers: CFG.anonKey.indexOf('eyJ') === 0 ? { apikey: CFG.anonKey, Authorization: 'Bearer ' + CFG.anonKey } : { apikey: CFG.anonKey },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
      clearTimeout(timer);
      if (!rows) return null;
      var o = {};
      rows.forEach(function (r) { o[r.key] = r.value; });
      return o;
    }).catch(function () { return null; });
  }

  function safeImg(u) {
    if (typeof u !== 'string') return null;
    if (CFG.supabaseUrl && u.indexOf(CFG.supabaseUrl + '/storage/v1/object/public/') === 0) return u;
    if (/^img\/[\w.\-]+$/.test(u)) return u;
    return null;
  }

  function applyContent(c) {
    if (!c) return;
    /* тарифи */
    if (Array.isArray(c.plans)) {
      c.plans.forEach(function (p) {
        var el = document.querySelector('.plan[data-format="' + p.format + '"][data-type="' + p.type + '"]');
        if (!el) return;
        if (p.active === false) { el.parentNode.removeChild(el); return; }
        var price = parseInt(p.price, 10);
        if (!(price > 0)) return;
        var period = p.period === 'міс' ? 'міс' : '';
        el.setAttribute('data-price', String(price));
        el.setAttribute('data-period', period);
        $('.plan__price b', el).textContent = String(price);
        $('.plan__price span', el).textContent = period ? 'грн / ' + period : 'грн';
        if (typeof p.title === 'string' && p.title.trim()) $('h4', el).textContent = p.title.trim().slice(0, 60);
        var note = typeof p.note === 'string' ? p.note.trim().slice(0, 40) : '';
        el.setAttribute('data-note', note);
        $('.plan__kicker', el).textContent = (p.type === 'group' ? 'У групі' : 'Індивідуально') + (note ? ' · ' + note : '');
      });
    }
    /* контакти */
    var k = c.contacts;
    if (k) {
      var phone = /^\+?\d{9,15}$/.test(k.phone || '') ? k.phone : null;
      var tg = /^[A-Za-z0-9_]{4,32}$/.test(k.telegram || '') ? k.telegram : null;
      var ig = /^[A-Za-z0-9._]{1,30}$/.test(k.instagram || '') ? k.instagram : null;
      if (tg) TG = 'https://t.me/' + tg;
      $$('a[href^="tel:"]').forEach(function (a) { if (phone) a.setAttribute('href', 'tel:' + phone); });
      $$('a[href^="https://t.me/"]').forEach(function (a) {
        if (tg) a.setAttribute('href', a.getAttribute('href').replace('https://t.me/Marina_JM', TG));
      });
      $$('a[href^="https://www.instagram.com/"]').forEach(function (a) { if (ig) a.setAttribute('href', 'https://www.instagram.com/' + ig); });
      $$('.call').forEach(function (a) {
        var n = $('.call__num', a), h = a.getAttribute('href') || '';
        if (!n) return;
        if (h.indexOf('tel:') === 0 && phone) n.textContent = (typeof k.phoneText === 'string' && k.phoneText.trim()) ? k.phoneText.trim().slice(0, 24) : phone;
        if (h.indexOf('https://t.me/') === 0 && tg) n.textContent = '@' + tg;
        if (h.indexOf('instagram.com') > -1 && ig) n.textContent = ig;
      });
    }
    /* фото */
    if (c.photos) {
      $$('img[data-slot]').forEach(function (img) {
        var u = safeImg(c.photos[img.getAttribute('data-slot')]);
        if (u) img.src = u;
      });
      if (Array.isArray(c.photos.gallery)) {
        var urls = c.photos.gallery.map(safeImg).filter(Boolean);
        var strip = $('.gallery');
        if (strip && urls.length) {
          strip.innerHTML = '';
          urls.forEach(function (u) {
            var f = document.createElement('figure'); f.className = 'tile';
            var i = document.createElement('img'); i.src = u; i.alt = 'Фото Марини'; i.loading = 'lazy';
            f.appendChild(i); strip.appendChild(f);
          });
        }
      }
    }
    /* списки */
    if (Array.isArray(c.forYou) && c.forYou.length) {
      var ol = $('.steps');
      ol.innerHTML = '';
      c.forYou.slice(0, 12).forEach(function (t, i) {
        if (typeof t !== 'string' || !t.trim()) return;
        var li = document.createElement('li'); li.className = 'reveal'; li.style.setProperty('--i', i);
        var n = document.createElement('span'); n.className = 'num'; n.textContent = (i < 9 ? '0' : '') + (i + 1);
        var p = document.createElement('p'); p.textContent = t.trim().slice(0, 140);
        li.appendChild(n); li.appendChild(p); ol.appendChild(li);
      });
    }
    if (Array.isArray(c.faq) && c.faq.length) {
      var box = $('.faq');
      box.innerHTML = '';
      c.faq.slice(0, 20).forEach(function (it, i) {
        if (!it || !String(it.q || '').trim() || !String(it.a || '').trim()) return;
        var d = document.createElement('details'); d.className = 'qa'; if (i === 0) d.open = true;
        var sm = document.createElement('summary'); sm.textContent = String(it.q).trim().slice(0, 140);
        var p = document.createElement('p'); p.textContent = String(it.a).trim().slice(0, 600);
        d.appendChild(sm); d.appendChild(p); box.appendChild(d);
      });
    }
  }
  window.MarinaSite = { applyContent: applyContent };

  function main() {
  /* ---------- шапка ---------- */
  var top = $('#top');
  function onScroll() { top.classList.toggle('is-stuck', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- поява блоків ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- нахил головного фото ---------- */
  var tilt = $('[data-tilt]');
  if (tilt && !reduce && window.matchMedia('(hover:hover)').matches) {
    var vis = tilt.parentNode;
    vis.addEventListener('mousemove', function (e) {
      var r = vis.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = 'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 5) + 'deg)';
    });
    vis.addEventListener('mouseleave', function () { tilt.style.transform = ''; });
  }

  /* ---------- ціни з карток ---------- */
  var PRICES = {};
  $$('.plan').forEach(function (p) {
    var f = p.getAttribute('data-format'), t = p.getAttribute('data-type');
    PRICES[f] = PRICES[f] || {};
    PRICES[f][t] = {
      price: parseInt(p.getAttribute('data-price'), 10),
      period: p.getAttribute('data-period') || '',
      note: p.getAttribute('data-note') || ''
    };
  });
  function priceText(f, t) {
    var p = PRICES[f] && PRICES[f][t];
    if (!p) return '';
    return p.price + ' грн' + (p.period ? '/' + p.period : '');
  }

  /* ---------- перемикач формату ---------- */
  var seg = $('.seg');
  var tabs = $$('[role="tab"]', seg);
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  function showTab(i) {
    tabs.forEach(function (t, k) {
      t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      t.tabIndex = k === i ? 0 : -1;
      panels[k].hidden = k !== i;
    });
    seg.setAttribute('data-active', i === 0 ? 'offline' : 'online');
    $$('.plan', panels[i]).forEach(function (p) { p.classList.add('in'); });
  }
  if (seg && tabs.length === 2) {
    seg.hidden = false;
    tabs.forEach(function (t, i) {
      t.setAttribute('aria-selected', 'false');
      t.addEventListener('click', function () { showTab(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var n = 1 - i; showTab(n); tabs[n].focus(); }
      });
    });
    showTab(0);
  }

  /* ---------- конструктор ---------- */
  var state = { format: '', type: '' };
  var check = $('#check');
  var buy = $('#buy');
  var copyBtn = $('[data-copy]', check);
  var status = $('.receipt__status', check);
  var manual = $('.receipt__manual', check);
  var live = $('#order-live');
  var sumBox = $('[data-sum]', check);
  var unitBox = $('[data-unit]', check);
  var sumText = $('[data-sum-text]', check);
  var empty = $('.receipt__empty', check);
  var shown = '';

  function rollTo(text) {
    if (text === shown) return;
    var digits = String(text).split('');
    sumBox.innerHTML = '';
    digits.forEach(function (ch, idx) {
      var d = document.createElement('span');
      d.className = 'd';
      var strip = document.createElement('span');
      var seq = '';
      for (var n = 0; n <= 9; n++) seq += '<i>' + n + '</i>';
      strip.innerHTML = seq;
      d.appendChild(strip);
      sumBox.appendChild(d);
      var target = parseInt(ch, 10);
      strip.style.transform = reduce ? 'translateY(-' + target + 'em)' : 'translateY(0)';
      if (!reduce) {
        setTimeout(function () { strip.style.transitionDuration = (0.7 + idx * 0.18) + 's'; strip.style.transform = 'translateY(-' + target + 'em)'; }, 40);
      }
    });
    shown = text;
  }

  function orderText() {
    return 'Вітаю! Хочу ' + NAMES.format[state.format] + ', ' + NAMES.type[state.type] + ' супровід, ' + priceText(state.format, state.type);
  }

  function render() {
    $$('.opt[data-value]', check.parentNode).forEach(function (o) {
      var grp = o.parentNode.getAttribute('data-choose');
      o.setAttribute('aria-pressed', state[grp] === o.getAttribute('data-value') ? 'true' : 'false');
    });
    $$('[data-price-for]').forEach(function (el) {
      var t = el.getAttribute('data-price-for');
      var min = null;
      Object.keys(PRICES).forEach(function (f) { if (PRICES[f][t] && (min === null || PRICES[f][t].price < min)) min = PRICES[f][t].price; });
      el.textContent = state.format ? priceText(state.format, t) : (min !== null ? 'від ' + min + ' грн' : '');
      var btn = el.closest('.opt');
      if (btn) btn.disabled = !!(state.format && !(PRICES[state.format] && PRICES[state.format][t]));
    });

    var lines = {
      format: state.format === 'offline' ? 'Офлайн, Київ' : (state.format === 'online' ? 'Онлайн' : ''),
      type: state.type === 'individual' ? 'Індивідуальний' : (state.type === 'group' ? 'Груповий' : ''),
      price: state.format && state.type ? priceText(state.format, state.type) : ''
    };
    var any = !!(state.format || state.type);
    empty.hidden = any;
    ['format', 'type', 'price'].forEach(function (k) {
      var li = $('[data-line="' + k + '"]', check);
      li.hidden = !lines[k];
      if (lines[k]) $('b', li).textContent = lines[k];
    });
    $('[data-line="food"]', check).hidden = !(state.format && state.type);

    var ready = !!(state.format && state.type);
    if (ready) {
      var p = PRICES[state.format][state.type];
      rollTo(String(p.price));
      unitBox.textContent = p.period ? 'грн/міс' : 'грн';
      sumText.textContent = priceText(state.format, state.type);
      buy.setAttribute('aria-disabled', 'false');
      buy.href = TG + '?text=' + encodeURIComponent(orderText());
      copyBtn.disabled = false;
      live.textContent = 'Твій вибір: ' + orderText().replace('Вітаю! Хочу ', '');
    } else {
      shown = '';
      sumBox.innerHTML = '<span class="d">0</span>';
      unitBox.textContent = 'грн';
      sumText.textContent = '';
      buy.setAttribute('aria-disabled', 'true');
      buy.href = TG;
      copyBtn.disabled = true;
    }
    status.textContent = '';
    manual.hidden = true;
  }

  $$('.opt[data-value]').forEach(function (o) {
    o.addEventListener('click', function () {
      state[o.parentNode.getAttribute('data-choose')] = o.getAttribute('data-value');
      render();
    });
  });
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var plan = a.closest('.plan');
      state.format = plan.getAttribute('data-format');
      state.type = plan.getAttribute('data-type');
      render();
      syncForm();
    });
  });

  function copyText(text, statusEl, manualEl) {
    function fallback() {
      manualEl.hidden = false;
      manualEl.value = text;
      manualEl.focus();
      manualEl.select();
      statusEl.textContent = 'Скопіюй текст вручну і встав у Telegram.';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        statusEl.textContent = 'Скопійовано. Встав текст у Telegram.';
      }, fallback);
    } else { fallback(); }
  }
  copyBtn.addEventListener('click', function () {
    if (state.format && state.type) copyText(orderText(), status, manual);
  });
  buy.addEventListener('click', function (e) {
    if (buy.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    status.textContent = 'Відкриється Telegram — натисни «Надіслати».';
  });

  /* ---------- анкета ---------- */
  var form = $('#form');
  var fName = $('#f-name'), fContact = $('#f-contact'), fGoal = $('#f-goal'), fHealth = $('#f-health'), fComment = $('#f-comment');
  var send = $('#form-send'), fCopy = $('#form-copy'), fStatus = $('#form-status'), fManual = $('#form-manual');

  function radio(group) {
    var c = $('input[name="' + group + '"]:checked', form);
    return c ? c.value : '';
  }
  function formText() {
    var f = radio('format'), t = radio('type');
    var lines = ['Вітаю! Заповнила анкету на сайті.'];
    lines.push('Ім’я: ' + (fName.value.trim() || '—'));
    lines.push('Контакт: ' + (fContact.value.trim() || '—'));
    lines.push('Формат: ' + (f ? NAMES.format[f] : 'ще не обрала'));
    lines.push('Супровід: ' + (t ? NAMES.type[t] : 'ще не обрала'));
    if (f && t) lines.push('Ціна: ' + priceText(f, t));
    if (fGoal.value.trim()) lines.push('Ціль: ' + fGoal.value.trim());
    if (fHealth.value.trim()) lines.push('Травми та обмеження: ' + fHealth.value.trim());
    if (fComment.value.trim()) lines.push('Коментар: ' + fComment.value.trim());
    return lines.join('\n');
  }
  function syncForm() {
    function set(group, v) {
      var r = $('input[name="' + group + '"][value="' + v + '"]', form);
      if (r) r.checked = true;
    }
    if (state.format) set('format', state.format);
    if (state.type) set('type', state.type);
    updateSend();
  }
  function updateSend() { send.href = TG + '?text=' + encodeURIComponent(formText()); }
  function valid() {
    var ok = true;
    [fName, fContact].forEach(function (el) {
      var bad = !el.value.trim();
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) ok = false;
    });
    if (!ok) fStatus.textContent = 'Вкажи ім’я та телефон або Telegram, щоб Марина могла відповісти.';
    else fStatus.textContent = '';
    return ok;
  }
  form.addEventListener('input', updateSend);
  form.addEventListener('change', updateSend);
  send.addEventListener('click', function (e) {
    if (!valid()) { e.preventDefault(); return; }
    updateSend();
    fStatus.textContent = 'Відкриється Telegram — натисни «Надіслати».';
  });
  fCopy.addEventListener('click', function () {
    if (!valid()) return;
    copyText(formText(), fStatus, fManual);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  updateSend();

  /* ---------- страхи ---------- */
  $$('.fear__q').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      b.closest('.fear').classList.toggle('open', !open);
    });
  });
  var first = $('.fear__q');
  if (first) { first.setAttribute('aria-expanded', 'true'); first.closest('.fear').classList.add('open'); }

  /* ---------- галерея: перетягування мишкою ---------- */
  var strip = $('.gallery');
  if (strip && window.matchMedia('(hover:hover)').matches) {
    var down = false, sx = 0, sl = 0;
    strip.addEventListener('mousedown', function (e) { down = true; sx = e.pageX; sl = strip.scrollLeft; strip.style.scrollSnapType = 'none'; strip.style.cursor = 'grabbing'; });
    window.addEventListener('mouseup', function () { if (down) { down = false; strip.style.scrollSnapType = ''; strip.style.cursor = ''; } });
    window.addEventListener('mousemove', function (e) { if (down) { e.preventDefault(); strip.scrollLeft = sl - (e.pageX - sx); } });
  }

  /* ---------- відео: одне за раз ---------- */
  var vids = $$('video');
  vids.forEach(function (v) {
    v.addEventListener('play', function () { vids.forEach(function (o) { if (o !== v) o.pause(); }); });
  });

  render();
  }

  fetchContent().then(function (c) { applyContent(c); main(); });
})();
