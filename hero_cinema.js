/* RusTrata 2026-12-06 — autoplay movie + scroll-aware header. */
(() => {
  'use strict';
  const video = document.getElementById('hero-cinema-video');
  const header = document.getElementById('site-header');
  const about = document.getElementById('about');
  const root = document.documentElement;
  // スマホ判定の補助条件（タブレットは除外）。
  const phoneQuery = matchMedia('(pointer: coarse) and (max-width: 820px) and (orientation: portrait), (pointer: coarse) and (max-width: 1000px) and (max-height: 650px) and (orientation: landscape)');
  const portraitQuery = matchMedia('(orientation: portrait)');
  const slot = document.getElementById('phone-entrance-slot');
  const login = document.getElementById('entrance');
  const anchor = document.getElementById('desktop-entrance-anchor');
  const source = video?.querySelector('source[data-portrait-src]');
  function isPhone() { return !root.classList.contains('rustrata-tablet-pc') && (root.classList.contains('rustrata-phone') || phoneQuery.matches); }
  function syncPhone() {
    const phone = isPhone();
    root.classList.toggle('rustrata-phone-video', phone);
    if (slot && login && anchor) {
      if (phone && login.parentNode !== slot) { slot.hidden = false; slot.append(login); }
      if (!phone && login.parentNode === slot) { anchor.after(login); slot.hidden = true; }
    }
    if (!source || !video) return;
    const next = phone ? source.dataset.portraitSrc : source.dataset.desktopSrc;
    if (video.getAttribute('src') !== next) {
      const previous = video.currentTime || 0;
      video.src = next;
      if (previous > 0) video.addEventListener('loadedmetadata', () => { if (video.getAttribute('src') === next) video.currentTime = Math.min(previous, Math.max(0,video.duration-.05)); }, {once:true});
      video.load();
      startMovie();
    }
  }
  // 34.25秒以降はロゴ・告知の全体が入る表示に切り替える。動画を差し替えた場合は時刻も更新。
  function updateTitleFit() { if (video) video.classList.toggle('is-phone-title', isPhone() && video.currentTime >= 34.25); }
  if (video) { video.muted = true; video.defaultMuted = true; video.loop = true; }
  syncPhone();
  updateTitleFit();
  for (const query of [phoneQuery, portraitQuery]) {
    if (query.addEventListener) query.addEventListener('change', () => {syncPhone(); updateTitleFit();});
    else query.addListener(() => {syncPhone(); updateTitleFit();});
  }
  video?.addEventListener('timeupdate', updateTitleFit);
  video?.addEventListener('seeked', updateTitleFit);
  if (header && about) {
    let pending = false;
    function updateHeader() {
      pending = false;
      // Bounding rectangles include CSS zoom on compact desktop/tablets.
      const boundary = header.getBoundingClientRect().bottom;
      header.classList.toggle('is-hero-transparent',
        (isPhone() && slot && !slot.hidden ? slot : about).getBoundingClientRect().top > boundary + 1);
    }
    function schedule() {
      if (!pending) { pending = true; requestAnimationFrame(updateHeader); }
    }
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});
    window.addEventListener('orientationchange', schedule, {passive: true});
    window.addEventListener('pageshow', schedule);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      observer.observe(header);
      observer.observe(document.querySelector('.hero-outer'));
      if (slot) observer.observe(slot);
    }
    updateHeader();
  }
  // PC版HERO：2行目キャッチコピーの下端をENTRANCE下枠線に揃える。
  // ロゴ画像・サブタイトル・コピーをまとめて上下移動し、告知帯には重ねない。
  const hero = document.querySelector('.hero-outer');
  const logo = hero?.querySelector('.hero-title-lockup');
  const copy = hero?.querySelector('.hero-copy');
  const release = hero?.querySelector('.release-announcement');
  const desktopPointer = matchMedia('(pointer: fine)');
  if (hero && logo && copy && release && login) {
    let alignmentPending = false;
    function alignHeroLogo() {
      alignmentPending = false;
      hero.style.removeProperty('--rustrata-hero-align-y');
      if ((!desktopPointer.matches && !root.classList.contains('rustrata-tablet-pc')) || isPhone()) return;
      const copyBounds = copy.getBoundingClientRect();
      if (!copyBounds.height || !login.getBoundingClientRect().height) return;
      const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1; // PC縮小モードの倍率。
      // 2行目キャッチコピーの下端を基準にする。
      const target = login.getBoundingClientRect().bottom - copyBounds.bottom;
      const unit = root.classList.contains('rustrata-tablet-pc') ? root.clientWidth / 1920 : zoom;
      const safeBottom = release.getBoundingClientRect().top - copyBounds.bottom - 8 * unit;
      const shift = Math.min(target, safeBottom);
      hero.style.setProperty('--rustrata-hero-align-y', `${(shift / zoom).toFixed(3)}px`);
    }
    function scheduleAlignment() {
      if (!alignmentPending) { alignmentPending = true; requestAnimationFrame(alignHeroLogo); }
    }
    window.addEventListener('resize', scheduleAlignment, {passive:true});
    window.addEventListener('orientationchange', scheduleAlignment, {passive:true});
    window.addEventListener('pageshow', scheduleAlignment);
    if (desktopPointer.addEventListener) desktopPointer.addEventListener('change', scheduleAlignment);
    else desktopPointer.addListener(scheduleAlignment);
    if (document.fonts?.ready) document.fonts.ready.then(scheduleAlignment);
    if ('ResizeObserver' in window) {
      const alignmentObserver = new ResizeObserver(scheduleAlignment);
      for (const el of [hero, logo, copy, login, release]) alignmentObserver.observe(el);
    }
    alignHeroLogo();
  }
  if (!video) return;
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  function startMovie() {
    const promise = video.play();
    if (promise) promise.catch(error => { console.warn('RusTrata HERO playback:', error.name, error.message); });
  }
  startMovie();
  // Some browsers refuse autoplay even muted, so retry on the next genuine
  // interaction. Do not intercept clicks, forms, or navigation.
  function retryOnInteraction() { if (video.paused) startMovie(); }
  document.addEventListener('pointerdown', retryOnInteraction, {passive:true});
  document.addEventListener('touchend', retryOnInteraction, {passive:true});
  document.addEventListener('click', retryOnInteraction, {passive:true});
  document.addEventListener('keydown', retryOnInteraction);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && video.paused) startMovie();
  });
  window.addEventListener('pageshow', retryOnInteraction);
})();
