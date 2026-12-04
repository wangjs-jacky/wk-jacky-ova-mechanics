(function () {
  'use strict';

  // Pure reading runtime (v0.2.0): TOC, search, theme, navigation, widget state, lightbox zoom.
  // Authoring workbench is decoupled into devScripts and stripped from publish builds.
  var pages = new Map();
  var pageOrder = [];
  var contents = new Map();
  var widgets = new Map();
  var figures = new Map();

  var currentPageId = null;
  var activeNavController = null;
  var started = false;
  var state = {
    theme: 'light',
    font: 'sans',
    size: 'md',
    visited: {}
  };

  function bookMeta() {
    var snap = window.KB_MEMORY_SNAPSHOT || {};
    return {
      bookId: snap.bookId || 'book.unknown',
      version: snap.version || 'v1.0'
    };
  }

  function storagePrefix() {
    return 'wk:v1:' + encodeURIComponent(bookMeta().bookId) + ':';
  }

  function safeReadStorage(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadPersistedState() {
    var ui = safeReadStorage(storagePrefix() + 'ui', null);
    if (ui && typeof ui === 'object') {
      if (ui.theme === 'dark' || ui.theme === 'light') state.theme = ui.theme;
      if (ui.font === 'serif' || ui.font === 'sans') state.font = ui.font;
      if (ui.size === 'sm' || ui.size === 'md' || ui.size === 'lg') state.size = ui.size;
      if (ui.visited && typeof ui.visited === 'object') state.visited = ui.visited;
    }
  }

  function saveUiState() {
    var prev = safeReadStorage(storagePrefix() + 'ui', {}) || {};
    prev.theme = state.theme;
    prev.font = state.font;
    prev.size = state.size;
    prev.visited = state.visited;
    prev.lastPageId = currentPageId;
    return safeWriteStorage(storagePrefix() + 'ui', prev);
  }

  function $(id) { return document.getElementById(id); }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    var icon = $('wkThemeIcon');
    if (icon) icon.textContent = state.theme === 'dark' ? '☀' : '☾';
    saveUiState();
  }

  function applyReaderTuner(font, size) {
    if (font === 'serif' || font === 'sans') state.font = font;
    if (size === 'sm' || size === 'md' || size === 'lg') state.size = size;
    document.documentElement.setAttribute('data-font', state.font);
    document.documentElement.setAttribute('data-size', state.size);
    var fb = $('wkFontToggleBtn');
    if (fb) {
      fb.classList.toggle('active', state.font === 'serif');
      fb.textContent = state.font === 'serif' ? '宋' : '黑';
    }
    var sb = $('wkSizeToggleBtn');
    if (sb) {
      sb.textContent = state.size === 'sm' ? 'A-' : (state.size === 'lg' ? 'A+' : 'A');
    }
    saveUiState();
  }

  function closeMobileSidebar() {
    var sb = $('wkSidebar'), bd = $('wkBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  function renderToc() {
    var toc = $('wkToc');
    if (!toc) return;
    toc.innerHTML = '';
    var lastGroup = null;
    var visitedCount = 0;
    pageOrder.forEach(function (pid) {
      var spec = pages.get(pid);
      if (state.visited[pid]) visitedCount++;
      if (spec.group && spec.group !== lastGroup) {
        var gEl = document.createElement('div');
        gEl.className = 'wk-toc-group';
        gEl.textContent = spec.group;
        toc.appendChild(gEl);
        lastGroup = spec.group;
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk-toc-item' + (pid === currentPageId ? ' active' : '') + (state.visited[pid] ? ' visited' : '');
      btn.innerHTML = '<span class="wk-toc-dot"></span><span></span>';
      btn.querySelector('span:last-child').textContent = spec.title;
      btn.addEventListener('click', function () {
        WK.navigate({ pageId: pid });
        closeMobileSidebar();
      });
      toc.appendChild(btn);
    });
    var total = pageOrder.length || 1;
    var pct = Math.round((visitedCount / total) * 100);
    if ($('wkReadPct')) $('wkReadPct').textContent = '你已经读了 ' + pct + ' %';
    if ($('wkProgressBar')) $('wkProgressBar').style.width = Math.max(8, pct) + '%';
    if ($('wkHeroProgress')) $('wkHeroProgress').textContent = '已掌握 ' + visitedCount + ' / ' + total + ' 篇';
  }

  function renderPager() {
    var pager = $('wkPager');
    if (!pager) return;
    pager.innerHTML = '';
    var idx = pageOrder.indexOf(currentPageId);
    if (idx > 0) {
      var prevSpec = pages.get(pageOrder[idx - 1]);
      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'wk-pager-btn prev';
      prevBtn.innerHTML = '<span class="wk-pager-dir">← 上一讲</span><span class="wk-pager-title"></span>';
      prevBtn.querySelector('.wk-pager-title').textContent = prevSpec.title;
      prevBtn.addEventListener('click', function () { WK.navigate({ pageId: prevSpec.id }); });
      pager.appendChild(prevBtn);
    }
    if (idx >= 0 && idx < pageOrder.length - 1) {
      var nextSpec = pages.get(pageOrder[idx + 1]);
      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'wk-pager-btn next';
      nextBtn.innerHTML = '<span class="wk-pager-dir">下一讲 →</span><span class="wk-pager-title"></span>';
      nextBtn.querySelector('.wk-pager-title').textContent = nextSpec.title;
      nextBtn.addEventListener('click', function () { WK.navigate({ pageId: nextSpec.id }); });
      pager.appendChild(nextBtn);
    }
  }

  function openLightbox(info) {
    var lb = $('wkLightbox');
    if (!lb) return;
    $('wkLbImg').src = info.src;
    $('wkLbImg').alt = info.title || '';
    $('wkLbTitle').textContent = info.title || info.targetKey;
    lb.hidden = false;
  }

  function closeLightbox() {
    var lb = $('wkLightbox');
    if (lb) lb.hidden = true;
  }

  function runSearch(query) {
    var box = $('wkSearchResults');
    if (!box) return;
    var q = (query || '').trim().toLowerCase();
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    var hits = [];
    contents.forEach(function (c) {
      var hay = (c.title + ' ' + c.searchText).toLowerCase();
      var pos = hay.indexOf(q);
      if (pos >= 0) {
        var snippetStart = Math.max(0, pos - 20);
        var snippet = (c.title + ' ' + c.searchText).slice(snippetStart, snippetStart + 68);
        hits.push({ item: c, snippet: snippet });
      }
    });
    box.innerHTML = '';
    if (!hits.length) {
      var none = document.createElement('div');
      none.style.cssText = 'padding:8px 10px;font-size:12px;color:var(--text-3);';
      none.textContent = '未找到匹配内容';
      box.appendChild(none);
    } else {
      hits.slice(0, 10).forEach(function (h) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wk-sr-item';
        btn.innerHTML = '<span class="wk-sr-title"></span><span class="wk-sr-snippet"></span>';
        btn.querySelector('.wk-sr-title').textContent = h.item.title;
        btn.querySelector('.wk-sr-snippet').textContent = '…' + h.snippet + '…';
        btn.addEventListener('click', function () {
          box.hidden = true;
          WK.navigate({ pageId: h.item.pageId, contentId: h.item.id });
          closeMobileSidebar();
        });
        box.appendChild(btn);
      });
    }
    box.hidden = false;
  }

  function bindGlobalUi() {
    if ($('wkThemeBtn')) $('wkThemeBtn').addEventListener('click', function () { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); });
    if ($('wkFontToggleBtn')) {
      $('wkFontToggleBtn').addEventListener('click', function () {
        applyReaderTuner(state.font === 'serif' ? 'sans' : 'serif', state.size);
      });
    }
    if ($('wkSizeToggleBtn')) {
      $('wkSizeToggleBtn').addEventListener('click', function () {
        var order = ['sm', 'md', 'lg'];
        var next = order[(order.indexOf(state.size) + 1) % order.length];
        applyReaderTuner(state.font, next);
      });
    }
    if ($('wkCollapseBtn')) {
      $('wkCollapseBtn').addEventListener('click', function () {
        document.body.classList.toggle('wk-side-collapsed');
      });
    }
    if ($('wkTopBtn')) {
      $('wkTopBtn').addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    if ($('wkMenuBtn')) {
      $('wkMenuBtn').addEventListener('click', function () {
        if (window.innerWidth > 980) {
          document.body.classList.remove('wk-side-collapsed');
        } else {
          $('wkSidebar').classList.toggle('open');
          $('wkBackdrop').classList.toggle('open');
        }
      });
    }
    if ($('wkBackdrop')) $('wkBackdrop').addEventListener('click', closeMobileSidebar);
    if ($('wkLbCloseBtn')) $('wkLbCloseBtn').addEventListener('click', closeLightbox);
    if ($('wkLightbox')) $('wkLightbox').addEventListener('click', function (e) { if (e.target === this) closeLightbox(); });

    var sInput = $('wkSearchInput');
    if (sInput) {
      sInput.addEventListener('input', function () { runSearch(sInput.value); });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.wk-search-wrap') && $('wkSearchResults')) $('wkSearchResults').hidden = true;
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
          e.preventDefault(); sInput.focus();
        } else if (e.key === 'Escape') {
          closeLightbox();
          if ($('wkGlossaryPop')) $('wkGlossaryPop').hidden = true;
        }
      });
    }
  }

  var WK = {
    protocolVersion: 1,
    registerPage: function (spec) {
      if (!spec || !spec.id) throw new Error('registerPage requires id');
      if (pages.has(spec.id)) throw new Error('Duplicate page id: ' + spec.id);
      pages.set(spec.id, spec);
      pageOrder.push(spec.id);
      return function () {
        pages.delete(spec.id);
        pageOrder = pageOrder.filter(function (x) { return x !== spec.id; });
      };
    },
    registerContent: function (spec) {
      if (!spec || !spec.id || !spec.pageId) throw new Error('registerContent requires id and pageId');
      if (contents.has(spec.id)) throw new Error('Duplicate content id: ' + spec.id);
      contents.set(spec.id, spec);
      return function () { contents.delete(spec.id); };
    },
    registerWidget: function (spec) {
      if (!spec || !spec.id || !spec.pageId) throw new Error('registerWidget requires id and pageId');
      if (widgets.has(spec.id)) throw new Error('Duplicate widget id: ' + spec.id);
      widgets.set(spec.id, spec);
      return function () { widgets.delete(spec.id); };
    },
    registerFigure: function (spec) {
      if (!spec || !spec.id || !spec.targetKey) throw new Error('registerFigure requires id and targetKey');
      if (figures.has(spec.id)) throw new Error('Duplicate figure id: ' + spec.id);
      figures.set(spec.id, spec);
      return function () { figures.delete(spec.id); };
    },
    openFigure: function (targetKey) {
      var found = null;
      figures.forEach(function (f) { if (f.targetKey === targetKey) found = f; });
      if (found) openLightbox(found);
    },
    navigate: function (target) {
      if (!target || !target.pageId || !pages.has(target.pageId)) {
        return Promise.resolve({ status: 'missing-target', target: target, reason: 'Page not registered' });
      }
      if (activeNavController) activeNavController.abort();
      var controller = new AbortController();
      activeNavController = controller;
      var spec = pages.get(target.pageId);

      return Promise.resolve().then(function () {
        return spec.prepare({ signal: controller.signal });
      }).then(function (handle) {
        if (controller.signal.aborted) return { status: 'aborted', target: target };
        return Promise.resolve(handle && handle.ready).then(function () { return handle; });
      }).then(function () {
        if (controller.signal.aborted) return { status: 'aborted', target: target };
        document.querySelectorAll('.wk-page').forEach(function (el) {
          el.classList.toggle('active', el.getAttribute('data-wk-page') === target.pageId);
        });
        currentPageId = target.pageId;
        state.visited[target.pageId] = true;
        saveUiState();
        if ($('wkCrumb')) $('wkCrumb').textContent = (spec.group ? spec.group + ' · ' : '') + spec.title;
        var pageNum = pageOrder.indexOf(target.pageId) + 1;
        if ($('wkHeroKicker')) $('wkHeroKicker').textContent = (spec.group || 'WEB KNOWLEDGE') + ' · 第 ' + pageNum + ' / ' + pageOrder.length + ' 篇';
        if ($('wkHeroTitle')) $('wkHeroTitle').textContent = spec.title;
        if ($('wkHeroChapter')) $('wkHeroChapter').textContent = '章节 ' + pageNum + ' / ' + pageOrder.length;
        // Bind chapter-matched inline cover artwork to hero banner
        var heroImages = ['hero-summit', 'douyin-turntable', 'exp-espresso', 'hero-camera', 'hero-summit', 'hero-keyboard', 'pit-hp-v1', 'hero-console', 'hero-headphones'];
        var imgMap = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images) || {};
        var heroKey = heroImages[(pageNum - 1) % heroImages.length];
        if ($('wkHeroBg') && imgMap[heroKey]) {
          $('wkHeroBg').style.backgroundImage = 'url("' + imgMap[heroKey] + '")';
        }
        renderToc();
        renderPager();

        if (target.widgetId && target.widgetState && widgets.has(target.widgetId)) {
          var w = widgets.get(target.widgetId);
          if (w.stateVersion !== target.widgetState.stateVersion) {
            return { status: 'state-incompatible', target: target };
          }
          return Promise.resolve(w.restoreState(target.widgetState.payload, { signal: controller.signal }))
            .then(function () { return { status: 'located', target: target }; });
        }

        if (target.contentId) {
          var el = document.querySelector('[data-wk-content="' + target.contentId + '"]');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            el.classList.add('wk-flash');
            setTimeout(function () { el.classList.remove('wk-flash'); }, 1200);
            return { status: 'located', target: target };
          }
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
        return { status: 'located', target: target };
      }).catch(function (err) {
        if (controller.signal.aborted) return { status: 'aborted', target: target };
        return { status: 'prepare-failed', target: target, reason: String(err && err.message || err) };
      });
    },
    start: function () {
      if (started) return;
      started = true;
      loadPersistedState();
      applyTheme(state.theme);
      applyReaderTuner(state.font, state.size);
      bindGlobalUi();
      var ui = safeReadStorage(storagePrefix() + 'ui', null);
      var initial = (ui && ui.lastPageId && pages.has(ui.lastPageId)) ? ui.lastPageId : pageOrder[0];
      if (initial) WK.navigate({ pageId: initial });
    }
  };

  window.WK = WK;
})();
