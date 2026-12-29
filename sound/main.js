// Звук для брендов — плееры, появление при скролле, липкое меню, pop-up политики.
// Та же логика, что в ../corp/main.js, без формы заявки. Без JS всё видно сразу, у <video> обычные controls.

document.documentElement.classList.add('js');

// Переключатель RU/EN: запоминаем выбор (тот же ключ, что на главной)
document.querySelectorAll('[data-lang]').forEach(function (link) {
  link.addEventListener('click', function () {
    try { localStorage.setItem('lang', link.dataset.lang); } catch (err) { /* приватный режим */ }
  });
});

var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Свой плеер: постер + жёлтая Play, нативные controls только после старта
var players = document.querySelectorAll('.corp-player');

players.forEach(function (player) {
  var video = player.querySelector('video');
  var play = player.querySelector('.corp-player__play');
  if (!video || !play) return;

  video.controls = false;
  play.hidden = false;

  play.addEventListener('click', function () {
    video.controls = true;
    play.hidden = true;
    player.classList.add('is-started');
    var started = video.play();
    if (started) started.catch(function () {});
    goal('video_play', { title: play.getAttribute('aria-label') || '' });
  });

  // Одновременно звучит только одно видео
  video.addEventListener('play', function () {
    players.forEach(function (other) {
      var v = other.querySelector('video');
      if (v && v !== video) v.pause();
    });
  });
});

// Постеры категорий подгружаются при подходе к карточке: роликов много, а страница должна открываться быстро
var setPoster = function (video) { video.poster = video.getAttribute('data-poster'); };
var lazyPosters = document.querySelectorAll('video[data-poster]');
if ('IntersectionObserver' in window) {
  var posterWatch = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      setPoster(entry.target);
      posterWatch.unobserve(entry.target);
    });
  }, { rootMargin: '800px 0px' });
  lazyPosters.forEach(function (video) { posterWatch.observe(video); });
} else {
  lazyPosters.forEach(setPoster);
}

// «Смотреть ещё»: без JS все ролики видны сразу, кнопки нет
document.querySelectorAll('.snd-more').forEach(function (btn) {
  var box = document.getElementById(btn.getAttribute('aria-controls'));
  var label = btn.querySelector('.snd-more__text');
  var moreText = label.textContent;
  box.hidden = true;
  btn.hidden = false;
  btn.addEventListener('click', function () {
    var open = box.hidden;
    box.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? btn.getAttribute('data-less') : moreText;
    if (open) {
      goal('more_click', { section: box.id });
    } else {
      box.querySelectorAll('video').forEach(function (v) { v.pause(); });
      btn.scrollIntoView({ block: 'center' });
    }
  });
});

// Из карточки задачи или услуги — в раздел с решением: Play первого ролика пульсирует, подсказывая, что нажать
document.querySelectorAll('.snd-task__go').forEach(function (link) {
  link.addEventListener('click', function () {
    var player = document.querySelector(link.getAttribute('href') + ' .corp-player');
    if (!player) return;
    player.classList.remove('is-hint');
    void player.offsetWidth;
    player.classList.add('is-hint');
    goal(link.classList.contains('snd-part__go') ? 'service_click' : 'task_click', { section: link.getAttribute('href') });
  });
});

if ('IntersectionObserver' in window) {
  var revealer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { revealer.observe(el); });

  // Липкое меню: подсвечиваем раздел посередине экрана
  var links = {};
  document.querySelectorAll('.corp-nav__link').forEach(function (link) {
    links[link.getAttribute('href').slice(1)] = link;
  });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var link = links[entry.target.id];
      if (link) link.classList.toggle('is-active', entry.isIntersecting);
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  Object.keys(links).forEach(function (id) {
    var section = document.getElementById(id);
    if (section) spy.observe(section);
  });
} else {
  document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-in'); });
}

// Огромные контурные номера глав чуть уезжают вбок при скролле
var nums = document.querySelectorAll('.corp-head__num');
if (!reduceMotion && nums.length) {
  var ticking = false;
  var drift = function () {
    var vh = window.innerHeight;
    nums.forEach(function (num) {
      var r = num.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2) / vh - .5;
      num.style.setProperty('--drift', (p * 120).toFixed(1) + 'px');
    });
    ticking = false;
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(drift); }
  }, { passive: true });
  drift();
}

// «Ваша задача» на первом экране: фраза печатается, стирается, печатается следующая.
// Без JS видна первая фраза; при reduced motion фразы просто сменяются.
var typer = document.querySelector('.snd-type');
if (typer) {
  var phrases = (typer.getAttribute('data-phrases') || '').split('|').map(function (t) {
    return t.replace(/&nbsp;/g, '\u00a0');
  });
  var out = typer.querySelector('.snd-type__text');
  var idx = 0, pos = phrases[0].length, del = true;
  var step = function () {
    var phrase = phrases[idx];
    if (reduceMotion) {
      idx = (idx + 1) % phrases.length;
      out.textContent = phrases[idx];
      return setTimeout(step, 3200);
    }
    if (del) {
      pos--;
      out.textContent = phrase.slice(0, pos);
      if (pos > 0) return setTimeout(step, 28);
      del = false;
      idx = (idx + 1) % phrases.length;
      return setTimeout(step, 320);
    }
    phrase = phrases[idx];
    pos++;
    out.textContent = phrase.slice(0, pos);
    if (pos < phrase.length) return setTimeout(step, 55 + Math.random() * 45);
    del = true;
    setTimeout(step, 2600);
  };
  if (phrases.length > 1) setTimeout(step, 2800);
  typer.addEventListener('click', function () { goal('hero_task_click', { phrase: out.textContent }); });
}

// «Решение» в карточках задач: слово допечатывается, когда карточка появилась на экране, затем подчёркивается
var answers = document.querySelectorAll('.snd-task__word');
if (answers.length && !reduceMotion && 'IntersectionObserver' in window) {
  var typeWord = function (el, delay) {
    var word = el.getAttribute('data-word');
    var i = 0;
    setTimeout(function tick() {
      i++;
      el.textContent = word.slice(0, i);
      if (i < word.length) setTimeout(tick, 70 + Math.random() * 50);
      else setTimeout(function () { el.parentNode.classList.remove('is-typing'); }, 500);
    }, delay);
  };
  var answerWatch = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      answerWatch.unobserve(el);
      var order = Array.prototype.indexOf.call(answers, el) % 2;
      typeWord(el, 500 + order * 350);
    });
  }, { rootMargin: '0px 0px -15% 0px' });
  answers.forEach(function (el) {
    el.setAttribute('data-word', el.textContent);
    el.textContent = '';
    el.parentNode.classList.add('is-typing');
    answerWatch.observe(el);
  });
}

// Цели Яндекс Метрики с page: 'sound'. Метрика заблокирована — молча ничего.
function goal(name, params) {
  params.page = 'sound';
  try {
    if (window.YM_ID && typeof window.ym === 'function') window.ym(window.YM_ID, 'reachGoal', name, params);
  } catch (err) { /* счётчик не должен ломать сайт */ }
}

document.addEventListener('click', function (e) {
  var el = e.target.closest('a');
  if (!el || el.closest('.privacy')) return;
  var href = el.getAttribute('href') || '';
  var type = '';
  if (href.indexOf('mailto:') === 0) type = 'mail';
  else if (href.indexOf('tel:') === 0) type = 'phone';
  else if (href.indexOf('t.me/') !== -1) type = 'telegram';
  if (type) goal('booking_click', { type: type, show: 'sound', href: href });
});

// Pop-up политики обработки данных
var privacy = document.getElementById('privacy');
if (privacy && privacy.showModal) {
  document.querySelectorAll('[data-privacy]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      privacy.showModal();
    });
  });
  privacy.querySelector('[data-close]').addEventListener('click', function () { privacy.close(); });
  privacy.addEventListener('click', function (e) { if (e.target === privacy) privacy.close(); });
}
