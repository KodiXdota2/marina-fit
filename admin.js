(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var configured = !!(CFG.supabaseUrl && CFG.anonKey);
  var sb = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }

  /* ---------- значення за замовчуванням (те, що зараз на сайті) ---------- */
  var DEFAULTS = {
    plans: [
      { format: 'offline', type: 'individual', title: 'Індивідуальний супровід', price: 5500, period: 'міс', note: '', active: true },
      { format: 'offline', type: 'group', title: 'Груповий супровід', price: 1500, period: 'міс', note: '', active: true },
      { format: 'online', type: 'individual', title: 'Індивідуальний супровід', price: 4800, period: '', note: '', active: true },
      { format: 'online', type: 'group', title: 'Груповий супровід', price: 1000, period: 'міс', note: 'до 6 людей', active: true }
    ],
    photos: {
      hero: 'img/mom-leaves.jpg', about: 'img/mom-bed.jpg', fears: 'img/mom-garden.jpg', foryou: 'img/neck-hand.jpg', anketa: 'img/back-kneel.jpg',
      gallery: ['img/neck-lotus.jpg', 'img/back-arm.jpg', 'img/neck-arm.jpg', 'img/neck-profile.jpg', 'img/mom-pond.jpg']
    },
    contacts: { phone: '+380993891922', phoneText: '+380 99 389 1922', telegram: 'Marina_JM', instagram: 'marinagordeeva_fit' },
    forYou: [
      'Болить шия наприкінці дня',
      'Весь день сидиш у «позі креветки»',
      'Працюєш за комп’ютером і мало рухаєшся',
      'Хочеш почати з нуля',
      'Хочеш рухатися безпечно, поступово і без гонитви за ідеалом'
    ],
    faq: [
      { q: 'Які є формати?', a: 'Тренування офлайн у Києві та онлайн. Для обох форматів є індивідуальний і груповий супровід.' },
      { q: 'Скільки людей в онлайн-групі?', a: 'До 6 людей.' },
      { q: 'Чи входить харчування?', a: 'Ні, харчування не входить у програму.' },
      { q: 'Як записатися?', a: 'Подзвони на +380 99 389 1922, напиши в Telegram @Marina_JM або заповни анкету на цій сторінці. Також можна зібрати свій супровід і натиснути «Купити» — відкриється Telegram з готовим текстом.' }
    ]
  };
  var SLOT_NAMES = { hero: 'Головний екран', about: 'Про Марину', fears: 'Блок «Що ти відчуваєш?»', foryou: 'Блок «Це для тебе»', anketa: 'Анкета' };

  var data = JSON.parse(JSON.stringify(DEFAULTS));
  var user = null;

  /* ---------- екрани ---------- */
  function show(id) {
    ['screen-login', 'screen-app'].forEach(function (s) { $('#' + s).hidden = s !== id; });
  }
  function banner(text) { var b = $('#banner'); b.textContent = text || ''; b.hidden = !text; }
  function status(key, text, err) {
    var s = $('[data-status="' + key + '"]');
    s.textContent = text; s.classList.toggle('err', !!err);
    if (!err && text) setTimeout(function () { if (s.textContent === text) s.textContent = ''; }, 4000);
  }

  /* ---------- збереження ---------- */
  function saveKey(key, value) {
    if (!configured) return Promise.resolve();   // режим перегляду: нікуди не пишемо
    return sb.from('site_content').upsert({ key: key, value: value, updated_at: new Date().toISOString() }).then(function (r) {
      if (r.error) throw r.error;
    });
  }

  /* ---------- тарифи ---------- */
  var FORMAT_NAME = { offline: 'Офлайн · Київ', online: 'Онлайн' };
  var TYPE_NAME = { individual: 'Індивідуальний', group: 'Груповий' };
  function renderPlans() {
    var box = $('#plans-list'); box.innerHTML = '';
    data.plans.forEach(function (p, i) {
      var title = el('input', { value: p.title, maxlength: '60' });
      var price = el('input', { type: 'number', min: '1', step: '1', value: String(p.price) });
      var period = el('select');
      [['міс', 'за місяць'], ['', 'без періоду']].forEach(function (o) {
        var op = el('option', { value: o[0], text: o[1] }); if (p.period === o[0]) op.selected = true; period.appendChild(op);
      });
      var note = el('input', { value: p.note || '', maxlength: '40', placeholder: 'наприклад: до 6 людей' });
      var active = el('input', { type: 'checkbox' }); active.checked = p.active !== false;
      title.oninput = function () { p.title = title.value; };
      price.oninput = function () { p.price = parseInt(price.value, 10) || 0; };
      period.onchange = function () { p.period = period.value; };
      note.oninput = function () { p.note = note.value; };
      active.onchange = function () { p.active = active.checked; };
      box.appendChild(el('div', { class: 'card' }, [
        el('div', { class: 'card__head' }, [
          el('b', { text: FORMAT_NAME[p.format] + ' · ' + TYPE_NAME[p.type] }),
          el('label', { class: 'switch' }, [active, el('span', { text: 'Показувати на сайті' })])
        ]),
        el('div', { class: 'grid' }, [
          el('label', { text: 'Назва' }, [title]),
          el('label', { text: 'Ціна, грн' }, [price]),
          el('label', { text: 'Період' }, [period]),
          el('label', { text: 'Примітка' }, [note])
        ])
      ]));
    });
  }

  /* ---------- фото ---------- */
  function compress(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob(function (b) { URL.revokeObjectURL(url); b ? resolve(b) : reject(new Error('Не вдалося обробити фото')); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { reject(new Error('Це не схоже на фото')); };
      img.src = url;
    });
  }
  function upload(file, name) {
    return compress(file).then(function (blob) {
      if (!configured) return URL.createObjectURL(blob);   // режим перегляду
      var path = name + '-' + Date.now() + '.jpg';
      return sb.storage.from('site-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) {
        if (r.error) throw r.error;
        return sb.storage.from('site-photos').getPublicUrl(path).data.publicUrl;
      });
    });
  }
  function preview(u) { return /^(img\/|https:|blob:)/.test(u) ? u : ''; }

  function renderPhotos() {
    var slots = $('#slots'); slots.innerHTML = '';
    Object.keys(SLOT_NAMES).forEach(function (key) {
      var img = el('img', { alt: SLOT_NAMES[key], src: preview(data.photos[key] || '') });
      var inp = el('input', { type: 'file', accept: 'image/*', hidden: '' });
      inp.onchange = function () {
        if (!inp.files[0]) return;
        status('photos', 'Завантажую…');
        upload(inp.files[0], key).then(function (u) { data.photos[key] = u; img.src = preview(u); status('photos', 'Фото обрано. Натисніть «Зберегти фото».'); })
          .catch(function (e) { status('photos', e.message || 'Помилка завантаження', true); });
      };
      slots.appendChild(el('div', { class: 'slot' }, [
        img, el('b', { text: SLOT_NAMES[key] }),
        el('label', { class: 'btn btn--soft file' }, [el('span', { text: 'Замінити' }), inp])
      ]));
    });
    renderGallery();
  }
  function renderGallery() {
    var g = $('#gallery'); g.innerHTML = '';
    data.photos.gallery.forEach(function (u, i) {
      function mv(d) { return function () { var a = data.photos.gallery, j = i + d; if (j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t; renderGallery(); }; }
      var up = el('button', { type: 'button', 'aria-label': 'Лівіше', text: '←' }); up.onclick = mv(-1);
      var dn = el('button', { type: 'button', 'aria-label': 'Правіше', text: '→' }); dn.onclick = mv(1);
      var del = el('button', { type: 'button', class: 'del', text: 'Видалити' });
      del.onclick = function () { data.photos.gallery.splice(i, 1); renderGallery(); };
      g.appendChild(el('div', { class: 'g-item' }, [el('img', { alt: 'Фото ' + (i + 1), src: preview(u) }), el('div', { class: 'row' }, [up, dn]), del]));
    });
  }
  $('#gallery-add').onchange = function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    status('photos', 'Завантажую…');
    files.reduce(function (p, f) {
      return p.then(function () { return upload(f, 'gallery').then(function (u) { data.photos.gallery.push(u); }); });
    }, Promise.resolve()).then(function () { renderGallery(); status('photos', 'Додано. Натисніть «Зберегти фото».'); })
      .catch(function (err) { status('photos', err.message || 'Помилка завантаження', true); });
    e.target.value = '';
  };

  /* ---------- контакти ---------- */
  function renderContacts() {
    ['phone', 'phoneText', 'telegram', 'instagram'].forEach(function (k) { $('#c-' + k).value = data.contacts[k] || ''; });
  }
  function readContacts() {
    var c = {};
    ['phone', 'phoneText', 'telegram', 'instagram'].forEach(function (k) { c[k] = $('#c-' + k).value.trim().replace(/^@/, ''); });
    if (!/^\+?\d{9,15}$/.test(c.phone)) throw new Error('Телефон: лише цифри, наприклад +380993891922');
    if (!/^[A-Za-z0-9_]{4,32}$/.test(c.telegram)) throw new Error('Telegram: 4–32 символи (латиниця, цифри, _)');
    if (!/^[A-Za-z0-9._]{1,30}$/.test(c.instagram)) throw new Error('Instagram: латиниця, цифри, . і _');
    if (c.phoneText) c.phoneText = c.phoneText.slice(0, 24);
    return c;
  }

  /* ---------- тексти ---------- */
  function renderTexts() {
    $('#t-foryou').value = data.forYou.join('\n');
    renderFaq();
  }
  function renderFaq() {
    var box = $('#faq-list'); box.innerHTML = '';
    data.faq.forEach(function (f, i) {
      var q = el('input', { value: f.q, maxlength: '140' });
      var a = el('textarea', { rows: '3', maxlength: '600' }); a.value = f.a;
      q.oninput = function () { f.q = q.value; };
      a.oninput = function () { f.a = a.value; };
      var del = el('button', { type: 'button', class: 'btn btn--danger', text: 'Видалити' });
      del.onclick = function () { data.faq.splice(i, 1); renderFaq(); };
      box.appendChild(el('div', { class: 'card' }, [el('label', { text: 'Питання' }, [q]), el('label', { text: 'Відповідь' }, [a]), del]));
    });
  }
  $('#faq-add').onclick = function () { data.faq.push({ q: '', a: '' }); renderFaq(); };

  /* ---------- кнопки «Зберегти» ---------- */
  $$('[data-save]').forEach(function (b) {
    b.onclick = function () {
      var key = b.getAttribute('data-save'), p;
      try {
        if (key === 'plans') {
          data.plans.forEach(function (x) { if (!(x.price > 0)) throw new Error('Вкажіть ціну більше нуля для: ' + FORMAT_NAME[x.format] + ', ' + TYPE_NAME[x.type]); });
          p = saveKey('plans', data.plans);
        } else if (key === 'photos') {
          p = saveKey('photos', data.photos);
        } else if (key === 'contacts') {
          data.contacts = readContacts();
          p = saveKey('contacts', data.contacts);
        } else if (key === 'texts') {
          data.forYou = $('#t-foryou').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          data.faq = data.faq.filter(function (f) { return f.q.trim() && f.a.trim(); });
          p = Promise.all([saveKey('forYou', data.forYou), saveKey('faq', data.faq)]);
          renderFaq();
        }
      } catch (e) { status(key, e.message, true); return; }
      status(key, 'Зберігаю…');
      p.then(function () { status(key, configured ? 'Збережено ✓ Оновіть сайт, щоб побачити.' : 'Режим перегляду: нічого не збережено.'); })
        .catch(function (e) { status(key, 'Не вдалося зберегти: ' + (e.message || e), true); });
    };
  });

  /* ---------- вкладки ---------- */
  $$('.tabs button').forEach(function (t) {
    t.onclick = function () {
      $$('.tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
      ['plans', 'photos', 'contacts', 'texts'].forEach(function (k) { $('#tab-' + k).hidden = k !== t.getAttribute('data-tab'); });
    };
  });

  /* ---------- завантаження даних ---------- */
  function mergeLoaded(rows) {
    (rows || []).forEach(function (r) {
      if (r.key === 'photos') data.photos = Object.assign({}, DEFAULTS.photos, r.value);
      else if (r.key === 'contacts') data.contacts = Object.assign({}, DEFAULTS.contacts, r.value);
      else if (DEFAULTS[r.key] !== undefined) data[r.key] = r.value;
    });
  }
  function startApp() {
    $('#user-email').textContent = user ? user.email : 'режим перегляду';
    var load = configured ? sb.from('site_content').select('key,value').then(function (r) { if (r.error) throw r.error; mergeLoaded(r.data); }) : Promise.resolve();
    load.then(function () {
      renderPlans(); renderPhotos(); renderContacts(); renderTexts();
      show('screen-app');
    }).catch(function (e) { show('screen-login'); $('#login-msg').textContent = 'Не вдалося завантажити дані: ' + (e.message || e); });
  }

  /* ---------- вхід ---------- */
  function loadLib() {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      s.onload = resolve; s.onerror = function () { reject(new Error('Не вдалося завантажити бібліотеку входу')); };
      document.head.appendChild(s);
    });
  }
  function checkAdmin(session) {
    user = session.user;
    return sb.from('admins').select('email').eq('email', (user.email || '').toLowerCase()).then(function (r) {
      if (r.error) throw r.error;
      if (!r.data || !r.data.length) {
        return sb.auth.signOut().then(function () {
          show('screen-login');
          $('#login-msg').textContent = 'Для акаунта ' + user.email + ' немає доступу до адмін-панелі.';
        });
      }
      startApp();
    });
  }

  if (!configured) {
    banner('Режим перегляду: Supabase ще не підключено (див. backend/SETUP.md). Можна оглянути панель, але зміни не зберігаються.');
    user = null;
    startApp();
    $('#btn-logout').hidden = true;
  } else {
    show('screen-login');
    loadLib().then(function () {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.anonKey);
      $('#btn-login').onclick = function () {
        $('#login-msg').textContent = '';
        sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      };
      $('#btn-logout').onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
      return sb.auth.getSession();
    }).then(function (r) {
      if (r.data && r.data.session) return checkAdmin(r.data.session);
    }).catch(function (e) { $('#login-msg').textContent = e.message || String(e); });
  }
})();
