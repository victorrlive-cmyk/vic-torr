// Адрес Cloudflare Worker'а для заявок (см. _handoff/server/booking-worker.js).
// Пока пусто — форма открывает письмо через mailto.
const BOOKING_ENDPOINT = '';

const BOOKING_EMAIL = 'vic.torr.live@gmail.com';

document.documentElement.classList.add('js');

// Тексты, которые пишет скрипт: русская версия — /index.html, английская — /en/, беларуская — /be/, китайская — /zh/ (по <html lang>)
const TEXTS = {
  ru: {
    where: 'Где слушать', fill: 'Укажите телефон, Telegram или почту.',
    phone: 'Телефон', email: 'Почта', sending: 'Отправляем…', submit: 'Отправить заявку',
    fail: 'Не получилось отправить. Напишите на ' + BOOKING_EMAIL + ' или Дмитрию в Telegram.',
  },
  be: {
    where: 'Дзе слухаць', fill: 'Пазначце тэлефон, Telegram або пошту.',
    phone: 'Тэлефон', email: 'Пошта', sending: 'Адпраўляем…', submit: 'Адправіць заяўку',
    fail: 'Не атрымалася адправіць. Напішыце на ' + BOOKING_EMAIL + ' або Дзмітрыю ў Telegram.',
  },
  en: {
    where: 'Where to listen to', fill: 'Enter a phone, Telegram or email.',
    phone: 'Phone', email: 'Email', sending: 'Sending…', submit: 'Send request',
    fail: 'Could not send. Write to ' + BOOKING_EMAIL + ' or to Dmitriy on Telegram.',
  },
  'zh-Hans': {
    where: '在哪里收听', fill: '请填写电话、Telegram 或邮箱。',
    phone: '电话', email: '邮箱', sending: '发送中…', submit: '发送请求',
    fail: '发送失败。请发邮件至 ' + BOOKING_EMAIL + '，或通过 Telegram 联系 Dmitriy。',
  },
};
const T = TEXTS[document.documentElement.lang] || TEXTS.ru;

// Переключатель BY/RU/EN/中文: запоминаем выбор — автоопределение по языку браузера больше не вмешивается
document.querySelectorAll('[data-lang]').forEach((link) => {
  link.addEventListener('click', () => {
    try { localStorage.setItem('lang', link.dataset.lang); } catch (err) { /* приватный режим */ }
  });
});

// Плавный скролл «Слушать» → блок платформ
document.querySelectorAll('[data-scroll-to]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = document.getElementById(link.dataset.scrollTo);
    if (!target) return;
    e.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = document.querySelector('.nav');
    const top = target.getBoundingClientRect().top + window.scrollY - 24 - (nav ? nav.offsetHeight : 0);
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + target.id);
  });
});

// Липкое меню: подсвечиваем раздел, который сейчас посередине экрана.
// «Видео» (#reels) лежит внутри «Музыки» (#listen) — если посередине оба, горит тот, что правее в меню.
if ('IntersectionObserver' in window) {
  const links = {};
  document.querySelectorAll('.nav__link').forEach((link) => {
    links[link.getAttribute('href').slice(1)] = link;
  });
  const visible = new Set();
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visible.add(entry.target.id);
      else visible.delete(entry.target.id);
    });
    const current = Object.keys(links).filter((id) => visible.has(id)).pop();
    Object.keys(links).forEach((id) => links[id].classList.toggle('is-active', id === current));
  }, { rootMargin: '-50% 0px -50% 0px' });
  Object.keys(links).forEach((id) => {
    const section = document.getElementById(id);
    if (section) spy.observe(section);
  });

  // Появление блоков при скролле
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => revealer.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'));
}

// Видео Live Show: постер + жёлтая Play, нативные controls только после старта.
// Без JS кнопка скрыта, у <video> работают обычные controls.
document.querySelectorAll('.video').forEach((box) => {
  const video = box.querySelector('video');
  const play = box.querySelector('.video__play');
  if (!video || !play) return;
  video.controls = false;
  play.hidden = false;
  play.addEventListener('click', () => {
    video.controls = true;
    play.hidden = true;
    box.classList.add('is-started');
    video.play().catch(() => {});
  });
});

// Одновременно звучит только одно видео
const videos = document.querySelectorAll('video');
videos.forEach((video) => {
  video.addEventListener('play', () => {
    videos.forEach((other) => { if (other !== video) other.pause(); });
  });
});

// Pop-up «Где слушать»: кнопки и плитки с data-listen открывают прямые ссылки на трек.
// Без JS (или без <dialog>) работает обычный href — BandLink.
const pick = document.getElementById('pick');

if (pick && pick.showModal) {
  const groups = pick.querySelectorAll('[data-release]');
  document.querySelectorAll('[data-listen]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const group = pick.querySelector('[data-release="' + link.dataset.listen + '"]');
      if (!group) return;
      e.preventDefault();
      groups.forEach((g) => { g.hidden = g !== group; });
      pick.setAttribute('aria-label', T.where + ' «' + group.dataset.title + '»');
      videos.forEach((v) => v.pause());
      pick.showModal();
      document.body.classList.add('no-scroll');
    });
  });
  pick.querySelector('[data-pick-close]').addEventListener('click', () => pick.close());
  // клик по затемнению вокруг окна
  pick.addEventListener('click', (e) => { if (e.target === pick) pick.close(); });
  // стриминг открылся в новой вкладке — окно закрываем, чтобы вернуться на страницу
  pick.querySelectorAll('.platform').forEach((a) => a.addEventListener('click', () => pick.close()));
  pick.addEventListener('close', () => document.body.classList.remove('no-scroll'));
}

// Цели Яндекс Метрики — один обработчик на весь документ.
// Счётчик подключается в <head> index.html (YM_ID). Метрика заблокирована или не настроена — молча ничего.
const goal = (name, params) => {
  try {
    if (window.YM_ID && typeof window.ym === 'function') window.ym(window.YM_ID, 'reachGoal', name, params);
  } catch (err) { /* счётчик не должен ломать сайт */ }
};

const PLATFORMS = [
  ['music.yandex', 'yandex'], ['vk.com', 'vk'], ['vk.ru', 'vk'], ['apple.com', 'apple'],
  ['zvuk.com', 'zvuk'], ['spotify.com', 'spotify'], ['mts.ru', 'kion'],
];

document.addEventListener('click', (e) => {
  const el = e.target.closest('a, button');
  if (!el) return;
  const href = el.getAttribute('href') || '';

  const release = el.dataset.listen || el.dataset.releaseLink;
  if (release) goal('listen_click', { release });
  if (el.dataset.releaseLink) goal('presave_click', { release: el.dataset.releaseLink });
  if (el.dataset.lang) goal('lang_switch', { lang: el.dataset.lang });

  // Площадка в pop-up #pick — конкретный трек; в блоке #platforms — страница артиста
  if (el.classList.contains('platform')) {
    const group = el.closest('#pick [data-release]');
    const found = PLATFORMS.find(([domain]) => href.includes(domain));
    goal('platform_click', { release: group ? group.dataset.release : 'artist', platform: found ? found[1] : 'other' });
  }

  // «Польза»: скачивание скрипта с GitHub
  if (href.includes('github.com/victorrlive-cmyk/vic-torr-bitwig-video')) {
    goal('useful_github');
    return;
  }

  // Канал — отдельная цель, это подписка, а не букинг. Отправка формы — в обработчике submit ниже
  if (href.includes('t.me/vic_torr_808')) {
    goal('telegram_click', { place: el.closest('[id]') ? el.closest('[id]').id : 'hero' });
    return;
  }

  let booking = '';
  if (el.id === 'booking-toggle') booking = 'form';
  else if (/docs\/.+\.pdf$/.test(href)) booking = 'pdf';
  else if (el.closest('.privacy')) booking = '';
  else if (href.startsWith('mailto:')) booking = 'mail';
  else if (href.startsWith('tel:')) booking = 'phone';
  else if (href.includes('t.me/')) booking = 'telegram';
  if (booking) goal('booking_click', { type: booking, href });
});

// Pop-up «Политика обработки данных»
const privacy = document.getElementById('privacy');

if (privacy && privacy.showModal) {
  const close = () => privacy.close();
  document.querySelectorAll('[data-privacy]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      privacy.showModal();
      document.body.classList.add('no-scroll');
    });
  });
  privacy.querySelector('[data-privacy-close]').addEventListener('click', close);
  // клик по затемнению вокруг окна
  privacy.addEventListener('click', (e) => { if (e.target === privacy) close(); });
  privacy.addEventListener('close', () => document.body.classList.remove('no-scroll'));
}

// Форма BOOKING
const toggle = document.getElementById('booking-toggle');
const form = document.getElementById('booking-form');
const sent = document.getElementById('booking-sent');

if (toggle && form) {
  const error = form.querySelector('.form__error');
  const submit = form.querySelector('.form__submit');

  const showError = (text) => {
    error.textContent = text;
    error.hidden = !text;
  };

  toggle.addEventListener('click', () => {
    const open = form.hidden;
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    sent.hidden = true;
    showError('');
    if (open) form.querySelector('input').focus();
  });

  form.addEventListener('input', () => showError(''));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(
      ['phone', 'telegram', 'email', 'message'].map((n) => [n, form.elements[n].value.trim()])
    );

    if (!data.phone && !data.telegram && !data.email) {
      showError(T.fill);
      return;
    }

    goal('booking_click', { type: 'submit' });

    if (!BOOKING_ENDPOINT) {
      const body = T.phone + ': ' + data.phone + '\nTelegram: ' + data.telegram + '\n' + T.email + ': ' + data.email + '\n\n' + data.message;
      window.location.href = 'mailto:' + BOOKING_EMAIL +
        '?subject=' + encodeURIComponent('Booking Vic Torr Live Show') +
        '&body=' + encodeURIComponent(body);
      return;
    }

    submit.disabled = true;
    submit.textContent = T.sending;
    try {
      const r = await fetch(BOOKING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, page: location.href }),
      });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      form.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      sent.hidden = false;
    } catch (err) {
      showError(T.fail);
    } finally {
      submit.disabled = false;
      submit.textContent = T.submit;
    }
  });
}
