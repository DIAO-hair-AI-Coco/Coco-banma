/* ============================================================
   汽车课程版式切换（English First / 原版） + 英文优先标题增强
   - 本文件同时被 index.html（经典界面）和 modern.html（手册版）加载
   - 在 <head> 中提前执行：先应用上次选择，避免首屏闪一下
   - 只作用于 6 门汽车课程；首页、AI 课程、游戏页不受影响
   ============================================================ */
(function(){
  'use strict';

  var MODE_KEY = 'dse-car-en-mode';
  var root = document.documentElement;
  var modeButtons = [];

  function readStoredMode(){
    try { return localStorage.getItem(MODE_KEY) === 'old' ? 'old' : 'first'; }
    catch (e) { return 'first'; }
  }
  function setDocumentMode(mode){
    root.setAttribute('data-car-en', mode === 'old' ? 'old' : 'first');
  }

  /* 在页面主体绘制前应用偏好；HTML 默认是 first */
  setDocumentMode(readStoredMode());

  function applyMode(mode, persist){
    var m = mode === 'old' ? 'old' : 'first';
    setDocumentMode(m);
    if (persist) {
      try { localStorage.setItem(MODE_KEY, m); } catch (e) {}
    }
    modeButtons.forEach(function(btn){
      var on = btn.getAttribute('data-car-en-mode') === m;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- English-first 标题增强 ----------
     只给现有节点加 data 属性 / class / 无样式 span；
     当 data-car-en="old" 时，所有预览效果都由 CSS 关闭。 */
  var CJK = /[\u3400-\u9fff]/;
  var CAR_TRACKS = '#track-engine,#track-piston,#track-efi,#track-lube,#track-chassis,#track-trans';

  function splitEnglish(el){
    if (!el || el.dataset.pvLang) return;
    var raw = el.textContent.replace(/\s+/g, ' ').trim();
    if (!raw) return;
    var m = CJK.exec(raw);
    if (!m) {
      if (/[A-Za-z]{2}/.test(raw)) {
        el.classList.add('pv-english');
        el.dataset.pvLang = 'en';
      }
      return;
    }
    if (m.index === 0) {
      el.dataset.pvLang = 'zh';
      return;
    }
    var en = raw.slice(0, m.index).trim().replace(/\s+[—–-]\s*$/, '').trim();
    var zh = raw.slice(m.index).trim();
    if (!/[A-Za-z]{2}/.test(en)) {
      el.dataset.pvLang = 'zh';
      return;
    }
    el.textContent = '';
    var a = document.createElement('span');
    a.className = 'pv-en';
    a.lang = 'en';
    a.textContent = en;
    var b = document.createElement('span');
    b.className = 'pv-zh';
    b.lang = 'zh-CN';
    b.textContent = zh;
    el.append(a, b);
    el.classList.add('pv-split');
    el.dataset.pvLang = 'split';
  }

  function enhanceHeading(h2){
    if (h2.classList.contains('pv-en-head')) return;
    var small = h2.querySelector(':scope > small');
    if (!small) return;
    var raw = small.textContent.replace(/\s+/g, ' ').trim();
    if (!raw) return;
    var en = raw;
    var hint = '';
    var dash = raw.match(/^(.*?)\s+[—–-]\s+(.*)$/);
    if (dash && CJK.test(dash[2])) {
      en = dash[1].trim();
      hint = dash[2].trim();
    }
    Array.prototype.slice.call(h2.childNodes).forEach(function(n){
      if (n.nodeType === 3 && n.textContent.trim()) {
        var s = document.createElement('span');
        s.className = 'pv-zh-title';
        s.lang = 'zh-CN';
        s.textContent = n.textContent.trim();
        h2.replaceChild(s, n);
      }
    });
    h2.dataset.pvEn = en;
    h2.dataset.pvHint = hint;
    h2.classList.add('pv-en-head');
  }

  function enhanceCarTracks(){
    var tracks = document.querySelectorAll(CAR_TRACKS);
    Array.prototype.forEach.call(tracks, function(track){
      Array.prototype.forEach.call(track.querySelectorAll('.sec-head h2'), enhanceHeading);
      Array.prototype.forEach.call(track.querySelectorAll('.card h3'), function(h3){
        if (h3.classList.contains('pv-has-en')) return;
        var en = Array.prototype.slice.call(h3.children).find(function(el){
          return el.classList.contains('en');
        });
        if (!en) return;
        splitEnglish(en);
        if (en.classList.contains('pv-split') || en.classList.contains('pv-english')) {
          h3.classList.add('pv-has-en');
        }
      });
      Array.prototype.forEach.call(track.querySelectorAll('.deep-steps li > .en'), splitEnglish);
      Array.prototype.forEach.call(track.querySelectorAll('.q-text'), function(q){
        q.classList.toggle('pv-bilingual', !!q.querySelector(':scope > .en2'));
      });
    });
  }

  var enhanceQueued = false;
  function queueEnhance(){
    if (enhanceQueued) return;
    enhanceQueued = true;
    requestAnimationFrame(function(){
      enhanceQueued = false;
      enhanceCarTracks();
    });
  }

  function init(){
    modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-car-en-mode]'));
    applyMode(readStoredMode(), false);

    modeButtons.forEach(function(btn){
      btn.addEventListener('click', function(){
        applyMode(btn.getAttribute('data-car-en-mode'), true);
      });
    });
    window.addEventListener('storage', function(e){
      if (e.key === MODE_KEY) applyMode(e.newValue === 'old' ? 'old' : 'first', false);
    });

    /* ---------- 开关只在 6 门汽车课程中显示 ---------- */
    var switchEl = document.getElementById('carEnSwitch');
    var courseView = document.getElementById('courseView');

    function carCourseIsOpen(){
      if (!courseView || !courseView.classList.contains('active')) return false;
      var loadingEl = document.getElementById('courseLoading');
      if (loadingEl && getComputedStyle(loadingEl).display !== 'none') return false;
      var tracks = document.querySelectorAll(CAR_TRACKS);
      for (var i = 0; i < tracks.length; i++) {
        if (getComputedStyle(tracks[i]).display !== 'none') return true;
      }
      return false;
    }
    function syncSwitch(){
      if (!switchEl) return;
      switchEl.hidden = !carCourseIsOpen();
    }
    if (switchEl) {
      syncSwitch();
      window.setInterval(syncSwitch, 200);
    }

    /* ---------- 标题增强 + 懒加载内容监听 ---------- */
    var pageRoot = document.getElementById('pages');
    enhanceCarTracks();
    if (pageRoot && 'MutationObserver' in window) {
      new MutationObserver(queueEnhance).observe(pageRoot, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
