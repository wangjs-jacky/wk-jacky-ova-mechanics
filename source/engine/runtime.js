(function () {
  'use strict';

  // Pure-JS SHA-256 (works reliably under file:// where crypto.subtle may be unavailable)
  function sha256Hex(str) {
    var bytes = unescape(encodeURIComponent(str));
    var l = bytes.length;
    var words = [];
    for (var i = 0; i < l; i++) {
      words[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    }
    words[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    words[(((l + 8) >> 6) << 4) + 15] = l * 8;

    var K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    var H = [
      0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
      0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
    ];
    var W = new Array(64);
    for (var j = 0; j < words.length; j += 16) {
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var t = 0; t < 64; t++) {
        if (t < 16) {
          W[t] = words[j + t] | 0;
        } else {
          var s0 = ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3);
          var s1 = ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10);
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
        }
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (var k = 0; k < 8; k++) {
      hex += ((H[k] >>> 0).toString(16)).padStart(8, '0');
    }
    return hex;
  }

  function canonicalJson(val) {
    if (val === null || typeof val !== 'object') return JSON.stringify(val);
    if (Array.isArray(val)) return '[' + val.map(canonicalJson).join(',') + ']';
    var keys = Object.keys(val).sort();
    return '{' + keys.map(function (k) { return JSON.stringify(k) + ':' + canonicalJson(val[k]); }).join(',') + '}';
  }

  function compareIdentity(a, b) {
    if (a.bookId !== b.bookId) return a.bookId < b.bookId ? -1 : 1;
    if (a.annotationId !== b.annotationId) return a.annotationId < b.annotationId ? -1 : 1;
    if (a.revision !== b.revision) return a.revision - b.revision;
    if (a.contentHash !== b.contentHash) return a.contentHash < b.contentHash ? -1 : 1;
    return 0;
  }

  function computeAnnotationHash(payload) {
    var parents = (payload.parents || []).slice().sort(compareIdentity);
    var canonicalInput = {
      parents: parents,
      target: payload.target,
      widgetState: payload.widgetState === undefined ? null : payload.widgetState,
      feedbackType: payload.feedbackType || '个人想法记录',
      memoryRef: payload.memoryRef === undefined ? null : payload.memoryRef,
      memoryLabel: payload.memoryLabel === undefined ? null : payload.memoryLabel,
      feedback: String(payload.feedback || ''),
      promoteToMemory: Boolean(payload.promoteToMemory),
      extensions: payload.extensions || {}
    };
    return sha256Hex(canonicalJson(canonicalInput));
  }

  function uid(prefix) {
    return prefix + '.' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  // Engine registries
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
    visited: {},
    revisions: [],
    dismissedKeys: {},
    consumedKeys: {}
  };

  var pendingDraft = null;
  var lbContext = null;
  var lbPinMode = false;

  function bookMeta() {
    var snap = window.KB_MEMORY_SNAPSHOT || {};
    return {
      bookId: snap.bookId || 'book.unknown',
      version: snap.version || 'v1.0',
      consumptions: snap.consumptions || []
    };
  }

  function storagePrefix() {
    return 'wk:v1:' + encodeURIComponent(bookMeta().bookId) + ':';
  }

  function revKey(r) {
    return r.bookId + '|' + r.annotationId + '|' + r.revision + '|' + r.contentHash;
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
    var p = storagePrefix();
    var ui = safeReadStorage(p + 'ui', null);
    if (ui && typeof ui === 'object') {
      if (ui.theme === 'dark' || ui.theme === 'light') state.theme = ui.theme;
      if (ui.visited && typeof ui.visited === 'object') state.visited = ui.visited;
      if (ui.dismissedKeys && typeof ui.dismissedKeys === 'object') state.dismissedKeys = ui.dismissedKeys;
    }
    var revs = safeReadStorage(p + 'revisions', []);
    if (Array.isArray(revs)) state.revisions = revs;

    var consumed = safeReadStorage(p + 'consumed', {});
    if (consumed && typeof consumed === 'object') state.consumedKeys = consumed;

    // Union snapshot resolved consumptions into local consumed set
    var meta = bookMeta();
    var changed = false;
    meta.consumptions.forEach(function (c) {
      if (c && c.outcome === 'resolved') {
        var k = revKey(c);
        if (!state.consumedKeys[k]) {
          state.consumedKeys[k] = c.targetVersion || meta.version;
          changed = true;
        }
      }
    });
    if (changed) safeWriteStorage(p + 'consumed', state.consumedKeys);
  }

  function saveUiState() {
    return safeWriteStorage(storagePrefix() + 'ui', {
      theme: state.theme,
      visited: state.visited,
      dismissedKeys: state.dismissedKeys,
      lastPageId: currentPageId
    });
  }

  function saveRevisions() {
    return safeWriteStorage(storagePrefix() + 'revisions', state.revisions);
  }

  function activeHeads() {
    var parentSet = {};
    state.revisions.forEach(function (r) {
      (r.parents || []).forEach(function (pr) {
        parentSet[revKey(pr)] = true;
      });
    });
    return state.revisions.filter(function (r) {
      var k = revKey(r);
      return !parentSet[k] && !state.consumedKeys[k] && !state.dismissedKeys[k];
    });
  }

  // Theme
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    var label = document.getElementById('wkThemeLabel');
    if (label) label.textContent = state.theme === 'dark' ? '浅色纸面' : '暗色画板';
    saveUiState();
  }

  // DOM helpers
  function $(id) { return document.getElementById(id); }

  function showToast(elId, msg) {
    var el = $(elId);
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.hidden = true; }, 3200);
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
    if ($('wkProgressText')) $('wkProgressText').textContent = visitedCount + ' / ' + total;
    if ($('wkProgressBar')) $('wkProgressBar').style.width = Math.max(10, pct) + '%';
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

  function closeMobileSidebar() {
    var sb = $('wkSidebar'), bd = $('wkBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  // Render pins on both inline figures and active lightbox
  function renderFigurePins() {
    var heads = activeHeads().filter(function (r) { return r.target && r.target.kind === 'figure'; });
    document.querySelectorAll('[data-wk-figure]').forEach(function (figEl) {
      var targetKey = figEl.getAttribute('data-wk-figure');
      var pinLayer = figEl.querySelector('.bk-fig-overlay-pins');
      if (!pinLayer) return;
      pinLayer.innerHTML = '';
      var mine = heads.filter(function (r) { return r.target.targetKey === targetKey; });
      mine.forEach(function (r, idx) {
        var pt = r.target.shape;
        if (!pt) return;
        var pin = document.createElement('div');
        pin.className = 'wk-pin';
        pin.style.left = (pt.x * 100).toFixed(2) + '%';
        pin.style.top = (pt.y * 100).toFixed(2) + '%';
        pin.textContent = String(idx + 1);
        pinLayer.appendChild(pin);
      });
    });

    if (lbContext && $('wkLbPins')) {
      var lbPins = $('wkLbPins');
      lbPins.innerHTML = '';
      var mineLb = heads.filter(function (r) { return r.target.targetKey === lbContext.targetKey; });
      mineLb.forEach(function (r, idx) {
        var pt = r.target.shape;
        if (!pt) return;
        var pin = document.createElement('div');
        pin.className = 'wk-pin';
        pin.style.left = (pt.x * 100).toFixed(2) + '%';
        pin.style.top = (pt.y * 100).toFixed(2) + '%';
        pin.textContent = String(idx + 1);
        lbPins.appendChild(pin);
      });
    }
  }

  function renderNotesDrawer() {
    var heads = activeHeads();
    if ($('wkNotesBadge')) $('wkNotesBadge').textContent = String(heads.length);
    if ($('wkMobileBadge')) $('wkMobileBadge').textContent = String(heads.length);
    renderFigurePins();

    var list = $('wkNotesList');
    if (!list) return;
    list.innerHTML = '';
    if (!heads.length) {
      var empty = document.createElement('p');
      empty.style.cssText = 'font-size:13px;color:var(--text-3);padding:12px 4px;';
      empty.textContent = '暂无待处理批注。阅读时直接划词、点右上角「批注本讲」，或放大任意插画开启「图上点选批注」即可记录想法。';
      list.appendChild(empty);
      return;
    }
    heads.slice().reverse().forEach(function (r) {
      var card = document.createElement('div');
      card.className = 'wk-note-card';
      var pageSpec = pages.get(r.target.pageId);
      var locLabel = (pageSpec ? pageSpec.title : r.target.pageId) + ' · rev ' + r.revision;
      var meta = document.createElement('div');
      meta.className = 'wk-note-meta';
      meta.innerHTML = '<span class="wk-note-tag"></span><span></span>';
      meta.querySelector('.wk-note-tag').textContent = r.feedbackType || '批注';
      meta.querySelector('span:last-child').textContent = locLabel;
      card.appendChild(meta);

      if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
        var q = document.createElement('div');
        q.className = 'wk-note-quote';
        q.textContent = '「' + r.target.quote.exact.slice(0, 80) + '」';
        card.appendChild(q);
      } else if (r.target.kind === 'figure') {
        var fq = document.createElement('div');
        fq.className = 'wk-note-quote';
        var s = r.target.shape;
        fq.textContent = '📍 图形 ' + r.target.targetKey + ' (' + Math.round(s.x * 100) + '%, ' + Math.round(s.y * 100) + '%)';
        card.appendChild(fq);
      }

      var body = document.createElement('div');
      body.className = 'wk-note-text';
      body.textContent = r.feedback;
      card.appendChild(body);

      var ops = document.createElement('div');
      ops.className = 'wk-note-ops';

      var jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'wk-mini-link';
      jumpBtn.textContent = '定位';
      jumpBtn.addEventListener('click', function () {
        WK.navigate({
          pageId: r.target.pageId,
          contentId: r.target.contentId || undefined,
          widgetId: r.target.widgetId || undefined,
          widgetState: r.widgetState || undefined
        });
      });

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'wk-mini-link';
      editBtn.textContent = '编辑 (rev+1)';
      editBtn.addEventListener('click', function () {
        openNoteForm(r.target, r);
      });

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'wk-mini-link danger';
      delBtn.textContent = '撤下';
      delBtn.addEventListener('click', function () {
        state.dismissedKeys[revKey(r)] = new Date().toISOString();
        saveUiState();
        renderNotesDrawer();
      });

      ops.appendChild(jumpBtn);
      ops.appendChild(editBtn);
      ops.appendChild(delBtn);
      card.appendChild(ops);
      list.appendChild(card);
    });
  }

  function openNotesDrawer() {
    var d = $('wkNotesDrawer');
    if (d) d.hidden = false;
    renderNotesDrawer();
  }

  function openNoteForm(target, editingRev) {
    pendingDraft = { target: target, editingRev: editingRev || null };
    openNotesDrawer();
    var form = $('wkNoteForm');
    if (!form) return;
    form.hidden = false;
    var label = '';
    if (target.kind === 'text') {
      label = '划词目标：「' + (target.quote.exact || '').slice(0, 72) + '」';
    } else if (target.kind === 'figure') {
      label = '图上点选：' + target.targetKey + ' · 位置 (' + Math.round(target.shape.x * 100) + '%, ' + Math.round(target.shape.y * 100) + '%) · rev ' + target.figureRevision;
    } else {
      var p = pages.get(target.pageId);
      label = '整讲批注：' + (p ? p.title : target.pageId);
    }
    $('wkFormTarget').textContent = label;
    $('wkNoteType').value = editingRev ? editingRev.feedbackType : '想扩写/深挖';
    $('wkNoteText').value = editingRev ? editingRev.feedback : '';
    $('wkPromoteMemory').checked = editingRev ? Boolean(editingRev.promoteToMemory) : false;
    $('wkNoteText').focus();
  }

  function buildFeedbackPackage() {
    var meta = bookMeta();
    var heads = activeHeads();
    var pkgId = uid('pkg');
    var pkg = {
      protocolVersion: 1,
      feedbackPackageId: pkgId,
      bookId: meta.bookId,
      sourceVersion: meta.version,
      exportedAt: new Date().toISOString(),
      annotations: heads
    };
    var lines = [
      '# Web Knowledge 反馈修订包',
      '',
      '- bookId: `' + meta.bookId + '`',
      '- sourceVersion: `' + meta.version + '`',
      '- feedbackPackageId: `' + pkgId + '`',
      '- 待处理批注数: ' + heads.length,
      ''
    ];
    heads.forEach(function (r, idx) {
      lines.push('## ' + (idx + 1) + '. [' + r.feedbackType + '] ' + r.annotationId + ' (rev ' + r.revision + ')');
      lines.push('- contentHash: `' + r.contentHash + '`');
      lines.push('- pageId: `' + r.target.pageId + '`');
      if (r.target.kind === 'text') lines.push('- 原文摘录：> ' + r.target.quote.exact);
      if (r.target.kind === 'figure') {
        lines.push('- 图形定位：`' + r.target.targetKey + '` (`figureRevision=' + r.target.figureRevision + '`, x=' + r.target.shape.x.toFixed(3) + ', y=' + r.target.shape.y.toFixed(3) + ')');
      }
      lines.push('- 意见：' + r.feedback);
      if (r.promoteToMemory) lines.push('- 沉淀标记：希望沉淀至本书 `references/` 规则记忆');
      lines.push('');
    });
    return { json: pkg, markdown: lines.join('\n') };
  }

  function openLightbox(info, startInPinMode) {
    lbContext = info;
    lbPinMode = Boolean(startInPinMode);
    var lb = $('wkLightbox');
    $('wkLbImg').src = info.src;
    $('wkLbImg').alt = info.title || '';
    $('wkLbTitle').textContent = info.title || info.targetKey;
    $('wkLbCanvas').classList.toggle('pin-mode', lbPinMode);
    $('wkLbPinModeBtn').classList.toggle('active', lbPinMode);
    $('wkLbPinModeBtn').textContent = lbPinMode ? '📍 图上批注模式（点击图中任意位置）' : '📍 开启图上点选批注';
    lb.hidden = false;
    renderFigurePins();
  }

  function closeLightbox() {
    $('wkLightbox').hidden = true;
    lbPinMode = false;
  }

  // Global search
  function runSearch(query) {
    var box = $('wkSearchResults');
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
    $('wkThemeBtn').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    $('wkMobileThemeBtn').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
    $('wkMenuBtn').addEventListener('click', function () {
      $('wkSidebar').classList.toggle('open');
      $('wkBackdrop').classList.toggle('open');
    });
    $('wkBackdrop').addEventListener('click', closeMobileSidebar);

    $('wkOpenNotesBtn').addEventListener('click', openNotesDrawer);
    $('wkMobileNotesBtn').addEventListener('click', openNotesDrawer);
    $('wkCloseNotesBtn').addEventListener('click', function () { $('wkNotesDrawer').hidden = true; });
    $('wkAnnotatePageBtn').addEventListener('click', function () {
      openNoteForm({ kind: 'section', pageId: currentPageId, contentId: currentPageId, widgetId: null });
    });

    $('wkCancelNoteBtn').addEventListener('click', function () {
      $('wkNoteForm').hidden = true;
      pendingDraft = null;
    });

    $('wkNoteForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!pendingDraft) return;
      var textVal = $('wkNoteText').value.trim();
      if (!textVal) { showToast('wkDrawerToast', '请先填写批注内容。'); return; }
      var meta = bookMeta();
      var prev = pendingDraft.editingRev;
      var parents = prev ? [{ bookId: prev.bookId, annotationId: prev.annotationId, revision: prev.revision, contentHash: prev.contentHash }] : [];
      var revNum = prev ? prev.revision + 1 : 1;
      var payload = {
        parents: parents,
        target: pendingDraft.target,
        widgetState: null,
        feedbackType: $('wkNoteType').value,
        memoryRef: null,
        memoryLabel: null,
        feedback: textVal,
        promoteToMemory: $('wkPromoteMemory').checked,
        extensions: {}
      };
      var hash = computeAnnotationHash(payload);
      var record = {
        protocolVersion: 1,
        bookId: meta.bookId,
        annotationId: prev ? prev.annotationId : uid('ann'),
        revision: revNum,
        contentHash: hash,
        kbVersion: meta.version,
        createdAt: new Date().toISOString(),
        parents: payload.parents,
        target: payload.target,
        widgetState: payload.widgetState,
        feedbackType: payload.feedbackType,
        memoryRef: payload.memoryRef,
        memoryLabel: payload.memoryLabel,
        feedback: payload.feedback,
        promoteToMemory: payload.promoteToMemory,
        extensions: payload.extensions
      };
      state.revisions.push(record);
      if (!saveRevisions()) {
        state.revisions.pop();
        showToast('wkDrawerToast', '浏览器存储空间不足，保存失败，请先导出备份。');
        return;
      }
      $('wkNoteForm').hidden = true;
      pendingDraft = null;
      renderNotesDrawer();
      showToast('wkDrawerToast', '已保存批注（SHA-256 修订 rev ' + revNum + '）');
    });

    $('wkExportFeedbackBtn').addEventListener('click', function () {
      var pkg = buildFeedbackPackage();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pkg.markdown).then(function () {
          showToast('wkDrawerToast', '已复制 Markdown 修订反馈包到剪贴板！可直接发回给 AI 迭代本书。');
        }).catch(function () {
          showToast('wkDrawerToast', '剪贴板不可用，请点击右侧「下载反馈 JSON」。');
        });
      } else {
        showToast('wkDrawerToast', '当前环境不支持直接复制，请点「下载反馈 JSON」。');
      }
    });

    $('wkDownloadFeedbackBtn').addEventListener('click', function () {
      var pkg = buildFeedbackPackage();
      var blob = new Blob([JSON.stringify(pkg.json, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = bookMeta().bookId + '-feedback-' + Date.now() + '.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      showToast('wkDrawerToast', '已下载反馈包 JSON。');
    });

    // Backup & Restore modal
    $('wkBackupBtn').addEventListener('click', function () { $('wkBackupModal').hidden = false; });
    $('wkCloseBackupBtn').addEventListener('click', function () { $('wkBackupModal').hidden = true; });
    $('wkBackupModal').addEventListener('click', function (e) { if (e.target === $('wkBackupModal')) $('wkBackupModal').hidden = true; });

    $('wkDownloadBackupBtn').addEventListener('click', function () {
      var meta = bookMeta();
      var backup = {
        protocolVersion: 1,
        stateSchemaVersion: 1,
        bookId: meta.bookId,
        kbVersion: meta.version,
        exportedAt: new Date().toISOString(),
        ui: { theme: state.theme, visited: state.visited, dismissedKeys: state.dismissedKeys },
        revisions: state.revisions,
        consumedKeys: state.consumedKeys
      };
      var blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = meta.bookId + '-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      showToast('wkBackupStatus', '完整 JSON 备份已导出（含全部批注修订与消费记录）。');
    });

    $('wkImportBackupInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result || ''));
          if (data.protocolVersion !== 1 || data.bookId !== bookMeta().bookId) {
            showToast('wkBackupStatus', '导入中止：备份 bookId 或协议版本与本书不匹配。');
            return;
          }
          if ((data.stateSchemaVersion || 1) > 1) {
            showToast('wkBackupStatus', '导入中止：备份 schema 高于当前阅读器支持版本。');
            return;
          }
          var existing = {};
          state.revisions.forEach(function (r) { existing[revKey(r)] = true; });
          var added = 0;
          (data.revisions || []).forEach(function (r) {
            var k = revKey(r);
            if (!existing[k]) { state.revisions.push(r); existing[k] = true; added++; }
          });
          Object.assign(state.consumedKeys, data.consumedKeys || {});
          if (data.ui && data.ui.visited) Object.assign(state.visited, data.ui.visited);
          saveRevisions();
          saveUiState();
          safeWriteStorage(storagePrefix() + 'consumed', state.consumedKeys);
          renderToc();
          renderNotesDrawer();
          showToast('wkBackupStatus', '合并导入成功：新增 ' + added + ' 条批注修订，保留全部已消费记录。');
        } catch (err) {
          showToast('wkBackupStatus', 'JSON 解析失败：' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Search
    var sInput = $('wkSearchInput');
    sInput.addEventListener('input', function () { runSearch(sInput.value); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.wk-search-wrap')) $('wkSearchResults').hidden = true;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault(); sInput.focus();
      } else if (e.key === 'Escape') {
        closeLightbox();
        $('wkSelPop').hidden = true;
        $('wkGlossaryPop').hidden = true;
        $('wkBackupModal').hidden = true;
      }
    });

    // Text selection floating annotation trigger
    document.addEventListener('mouseup', function () {
      var sel = window.getSelection();
      var pop = $('wkSelPop');
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        pop.hidden = true;
        return;
      }
      var reader = $('wkReader');
      if (!reader || !reader.contains(sel.anchorNode)) { pop.hidden = true; return; }
      var rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect.width < 4) { pop.hidden = true; return; }
      pop.style.left = Math.max(80, Math.min(window.innerWidth - 80, rect.left + rect.width / 2)) + 'px';
      pop.style.top = Math.max(54, rect.top - 10) + 'px';
      pop.hidden = false;
    });

    $('wkSelAnnotateBtn').addEventListener('click', function () {
      var sel = window.getSelection();
      var exact = sel ? sel.toString().trim() : '';
      $('wkSelPop').hidden = true;
      if (!exact) return;
      var node = sel.anchorNode && sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      var contentEl = node && node.closest ? node.closest('[data-wk-content]') : null;
      var contentId = contentEl ? contentEl.getAttribute('data-wk-content') : currentPageId;
      openNoteForm({
        kind: 'text',
        pageId: currentPageId,
        contentId: contentId,
        widgetId: null,
        quote: { exact: exact.slice(0, 260), prefix: '', suffix: '', occurrence: null }
      });
      sel.removeAllRanges();
    });

    // Lightbox pin interactions
    $('wkLbCloseBtn').addEventListener('click', closeLightbox);
    $('wkLbPinModeBtn').addEventListener('click', function () {
      lbPinMode = !lbPinMode;
      $('wkLbCanvas').classList.toggle('pin-mode', lbPinMode);
      $('wkLbPinModeBtn').classList.toggle('active', lbPinMode);
      $('wkLbPinModeBtn').textContent = lbPinMode ? '📍 图上批注模式（点击图中任意位置）' : '📍 开启图上点选批注';
    });
    $('wkLbCanvas').addEventListener('click', function (e) {
      if (!lbPinMode || !lbContext) return;
      var img = $('wkLbImg');
      var rect = img.getBoundingClientRect();
      var x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      var y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      closeLightbox();
      openNoteForm({
        kind: 'figure',
        pageId: lbContext.pageId || currentPageId,
        contentId: lbContext.contentId || currentPageId,
        widgetId: null,
        targetKey: lbContext.targetKey,
        figureRevision: lbContext.figureRevision,
        sourceSize: { width: img.naturalWidth || 0, height: img.naturalHeight || 0 },
        shape: { kind: 'point', x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) }
      });
    });
  }

  // Public WK v1 API
  var WK = {
    protocolVersion: 1,
    sha256: sha256Hex,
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
    openFigure: function (targetKey, startPin) {
      var found = null;
      figures.forEach(function (f) { if (f.targetKey === targetKey) found = f; });
      if (found) openLightbox(found, startPin);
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
        if ($('wkMobileTitle')) $('wkMobileTitle').textContent = spec.title;
        renderToc();
        renderPager();
        renderFigurePins();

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
      bindGlobalUi();
      renderNotesDrawer();
      var ui = safeReadStorage(storagePrefix() + 'ui', null);
      var initial = (ui && ui.lastPageId && pages.has(ui.lastPageId)) ? ui.lastPageId : pageOrder[0];
      if (initial) WK.navigate({ pageId: initial });
    }
  };

  window.WK = WK;
})();
