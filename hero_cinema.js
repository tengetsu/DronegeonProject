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
