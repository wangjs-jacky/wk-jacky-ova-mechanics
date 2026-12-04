(function () {
  'use strict';

  // Safety guard: never mount in publish builds
  if (window.WK_BUILD_TARGET === 'publish') return;
  if (window.KB_MEMORY_SNAPSHOT && window.KB_MEMORY_SNAPSHOT.buildTarget === 'publish') return;

  // Pure-JS SHA-256 (deterministic under file:// where crypto.subtle may be unavailable)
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
    for (var k = 0; k < 8; k++) hex += ((H[k] >>> 0).toString(16)).padStart(8, '0');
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
      feedbackType: payload.feedbackType || '没听懂',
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

  function revKey(r) {
    return r.bookId + '|' + r.annotationId + '|' + r.revision + '|' + r.contentHash;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var DEFAULT_FEEDBACK_TYPES = [
    { id: '没听懂', label: '? 没听懂', quick: true },
    { id: '配图有问题/不够细致', label: '🖼️ 配图有问题 / 不够细致', quick: false },
    { id: '表述不准确', label: '✏️ 表述不准确', quick: true },
    { id: '风格/基调/设计原则', label: '🎨 风格 / 基调 / 设计原则', quick: true },
    { id: '想展开细讲', label: '+ 想展开细讲', quick: true }
  ];

  var DEFAULT_ROOT_CAUSES = [
    '缺熟悉类比',
    '术语跳跃/缺前置',
    '讲得不够细致',
    '表述太抽象',
    '和直觉冲突',
    '案例没对上',
    '写作基调调整',
    '前端页面/配图交互'
  ];

  var DEFAULT_MEMORY_GROUPS = [
    { kind: 'group', id: 'dim.writing-style', label: '✍️ 写作风格' },
    { kind: 'group', id: 'dim.diagram-style', label: '🖼️ 作图风格' },
    { kind: 'group', id: 'dim.frontend-design', label: '🧩 前端页面设计' },
    { kind: 'group', id: 'dim.knowledge-curation', label: '📚 内容与沉淀' }
  ];

  var SUPPORTED_STATE_SCHEMA = 1;

  var wb = {
    mounted: false,
    annotating: false,
    studioOpen: false,
    activeFilter: 'pending',
    readOnlyGuard: false,
    revisions: [],
    dismissedKeys: {},
    consumedKeys: {},
    pendingDraft: null,
    selDraft: null,
    observer: null
  };

  function bookMeta() {
    var snap = window.KB_MEMORY_SNAPSHOT || {};
    return {
      bookId: snap.bookId || 'book.unknown',
      version: snap.version || 'v1.0',
      entries: Array.isArray(snap.entries) ? snap.entries : [],
      groups: Array.isArray(snap.groups) ? snap.groups : [],
      migrations: Array.isArray(snap.migrations) ? snap.migrations : [],
      consumptions: Array.isArray(snap.consumptions) ? snap.consumptions : []
    };
  }

  function wbConfig() {
    var cfg = window.WK_WORKBENCH_CONFIG || {};
    return {
      feedbackTypes: Array.isArray(cfg.feedbackTypes) && cfg.feedbackTypes.length ? cfg.feedbackTypes : DEFAULT_FEEDBACK_TYPES,
      rootCauses: Array.isArray(cfg.rootCauses) && cfg.rootCauses.length ? cfg.rootCauses : DEFAULT_ROOT_CAUSES,
      defaultMemoryGroups: Array.isArray(cfg.memoryDimensions) && cfg.memoryDimensions.length ? cfg.memoryDimensions : DEFAULT_MEMORY_GROUPS
    };
  }

  function memoryDimensions() {
    var meta = bookMeta();
    var cfg = wbConfig();
    var dims = [];
    if (meta.groups.length) {
      meta.groups.forEach(function (g) {
        dims.push({ kind: 'group', id: g.id, label: (g.display && g.display.title) || g.id });
      });
    }
    cfg.defaultMemoryGroups.forEach(function (d) {
      if (!dims.some(function (x) { return x.id === d.id || x.label === d.label; })) {
        dims.push(d);
      }
    });
    return dims;
  }

  function storagePrefix() {
    return 'wk:v1:' + encodeURIComponent(bookMeta().bookId) + ':';
  }

  function safeRead(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    if (wb.readOnlyGuard) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadStorage() {
    var p = storagePrefix();
    var schemaMeta = safeRead(p + 'schema', null);
    if (schemaMeta && typeof schemaMeta.stateSchemaVersion === 'number' && schemaMeta.stateSchemaVersion > SUPPORTED_STATE_SCHEMA) {
      wb.readOnlyGuard = true;
    }

    // Load immutable per-revision keys (multi-tab safe) + legacy array compatibility
    var revMap = {};
    var legacyRevs = safeRead(p + 'revisions', []);
    if (Array.isArray(legacyRevs)) {
      legacyRevs.forEach(function (r) { if (r && r.contentHash) revMap[revKey(r)] = r; });
    }
    try {
      var revPrefix = p + 'rev:';
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(revPrefix) === 0) {
          var item = safeRead(k, null);
          if (item && item.contentHash) revMap[revKey(item)] = item;
        }
      }
    } catch (e) {}
    wb.revisions = Object.keys(revMap).map(function (k) { return revMap[k]; });
    wb.revisions.sort(function (a, b) {
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

    var ui = safeRead(p + 'ui', null);
    if (ui && ui.dismissedKeys && typeof ui.dismissedKeys === 'object') {
      wb.dismissedKeys = ui.dismissedKeys;
    }

    var consumed = safeRead(p + 'consumed', {});
    wb.consumedKeys = (consumed && typeof consumed === 'object') ? consumed : {};

    // Union snapshot resolved consumption receipts
    var meta = bookMeta();
    var changed = false;
    meta.consumptions.forEach(function (c) {
      if (c && c.outcome === 'resolved') {
        var k = revKey(c);
        if (!wb.consumedKeys[k]) {
          wb.consumedKeys[k] = c.targetVersion || meta.version;
          changed = true;
        }
      }
    });
    if (changed && !wb.readOnlyGuard) {
      safeWrite(p + 'consumed', wb.consumedKeys);
    }
  }

  function persistRevision(record) {
    if (wb.readOnlyGuard) return false;
    var p = storagePrefix();
    var okSingle = safeWrite(p + 'rev:' + revKey(record), record);
    if (!okSingle) return false;
    // Keep legacy list mirrored best-effort for compatibility with existing readers
    safeWrite(p + 'revisions', wb.revisions);
    safeWrite(p + 'schema', { protocolVersion: 1, stateSchemaVersion: SUPPORTED_STATE_SCHEMA });
    return true;
  }

  function persistDismissed() {
    var p = storagePrefix();
    var ui = safeRead(p + 'ui', {}) || {};
    ui.dismissedKeys = wb.dismissedKeys;
    return safeWrite(p + 'ui', ui);
  }

  function allHeads() {
    var parentSet = {};
    wb.revisions.forEach(function (r) {
      (r.parents || []).forEach(function (pr) {
        parentSet[revKey(pr)] = true;
      });
    });
    return wb.revisions.filter(function (r) {
      return !parentSet[revKey(r)];
    });
  }

  function activeHeads() {
    return allHeads().filter(function (r) {
      var k = revKey(r);
      return !wb.consumedKeys[k] && !wb.dismissedKeys[k];
    });
  }

  function resolvedHeads() {
    return allHeads().filter(function (r) {
      return Boolean(wb.consumedKeys[revKey(r)]);
    });
  }

  function pageTitleFor(pageId) {
    if (!pageId) return '当前页';
    var pageEl = document.querySelector('[data-wk-page="' + pageId + '"]');
    if (pageEl) {
      var h = pageEl.querySelector('h1, h2');
      if (h) return h.textContent.replace(/\s*\+\s*标困惑\s*/g, '').trim().slice(0, 42);
    }
    return pageId;
  }

  function currentPageId() {
    var active = document.querySelector('.wk-page.active[data-wk-page]');
    if (active) return active.getAttribute('data-wk-page');
    var first = document.querySelector('[data-wk-page]');
    return first ? first.getAttribute('data-wk-page') : 'page.root';
  }

  function computeAnalytics() {
    var pending = activeHeads();
    var all = pending.concat(resolvedHeads());
    var byPage = {};
    var byCause = {};
    var figCount = 0;
    var styleCount = 0;

    pending.forEach(function (r) {
      var pt = pageTitleFor(r.target && r.target.pageId);
      byPage[pt] = (byPage[pt] || 0) + 1;
      if ((r.target && r.target.kind === 'figure') || (r.feedbackType || '').indexOf('配图') >= 0) figCount++;
      if (r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0) styleCount++;
      var causes = (r.extensions && Array.isArray(r.extensions.rootCauses)) ? r.extensions.rootCauses : [];
      causes.forEach(function (c) { byCause[c] = (byCause[c] || 0) + 1; });
    });

    var topPages = Object.keys(byPage).map(function (k) { return { label: k, count: byPage[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
    var topCauses = Object.keys(byCause).map(function (k) { return { label: k, count: byCause[k] }; })
      .sort(function (a, b) { return b.count - a.count; });

    var advice = [];
    if (!pending.length) {
      advice.push('还没有记录新的页面批注。点击右上角开启「批注模式」，把没听懂的段落划词或在配图上拉红框，这里会自动量化困惑根因并生成写作进化建议。');
    } else {
      if (topCauses.length) {
        var topC = topCauses.slice(0, 2).map(function (x) { return '「' + x.label + '」(' + x.count + '次)'; }).join('、');
        advice.push('当前最集中的理解阻力来自 ' + topC + '——下一轮修订优先针对这类表达做结构性改写，而不是只改局部字眼。');
      }
      if (topPages.length) {
        advice.push('高频卡点集中在「' + topPages[0].label + '」(' + topPages[0].count + ' 条)，建议优先重构该讲的铺垫顺序或补充直觉图示。');
      }
      if (figCount > 0) {
        advice.push('本轮包含 ' + figCount + ' 条配图/图形批注：在清单或图下点击「复制带红框标注图」连同反馈包一起发给 AI，可避免仅凭坐标猜画面。');
      }
      if (styleCount > 0) {
        advice.push('共有 ' + styleCount + ' 条被标记为风格基调或长期规范——AI 修订后应唯一写回本书 references/ 并在下一版同步展示。');
      }
    }

    return {
      pendingCount: pending.length,
      resolvedCount: resolvedHeads().length,
      figCount: figCount,
      styleCount: styleCount,
      totalTracked: all.length,
      topPages: topPages,
      topCauses: topCauses,
      advice: advice
    };
  }

  function buildFeedbackPackage(mode) {
    var meta = bookMeta();
    var heads = activeHeads();
    var analytics = computeAnalytics();
    var pkgId = uid('pkg');
    var pkg = {
      protocolVersion: 1,
      feedbackPackageId: pkgId,
      bookId: meta.bookId,
      sourceVersion: meta.version,
      exportedAt: new Date().toISOString(),
      analytics: {
        topPages: analytics.topPages,
        topCauses: analytics.topCauses
      },
      annotations: heads
    };

    var lines = [];
    if (mode === 'writing-review') {
      lines.push('# Web Knowledge 写作风格复盘与进化建议');
      lines.push('');
      lines.push('- bookId: `' + meta.bookId + '`');
      lines.push('- sourceVersion: `' + meta.version + '`');
      lines.push('- 待处理批注数: ' + heads.length);
      lines.push('');
      lines.push('## 一、困惑根因聚类（写作短板诊断）');
      if (analytics.topCauses.length) {
        analytics.topCauses.forEach(function (c) { lines.push('- ' + c.label + '：' + c.count + ' 次'); });
      } else {
        lines.push('- （本轮尚未勾选根因标签）');
      }
      lines.push('');
      lines.push('## 二、高频卡点章节');
      if (analytics.topPages.length) {
        analytics.topPages.forEach(function (p) { lines.push('- ' + p.label + '：' + p.count + ' 条'); });
      } else {
        lines.push('- 暂无');
      }
      lines.push('');
      lines.push('## 三、标记为风格 / 长期规范的反馈');
      var styleHeads = heads.filter(function (r) { return r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0; });
      if (!styleHeads.length) {
        lines.push('- 暂无明确勾选长期规范的条目。');
      } else {
        styleHeads.forEach(function (r, idx) {
          lines.push((idx + 1) + '. [' + (r.memoryLabel || '未指定维度') + '] ' + r.feedback);
        });
      }
      lines.push('');
      lines.push('## 四、请 AI 输出');
      lines.push('1. 基于上述根因分布，总结本书当前写作/作图风格的 2–3 个系统性问题；');
      lines.push('2. 给出可唯一写回本书 `references/` 的可执行规则红线（先保持 `documented`，待真实验收后再升 `verified`）。');
      return { json: pkg, markdown: lines.join('\n') };
    }

    lines.push('# Web Knowledge 闭环反馈修订包');
    lines.push('');
    lines.push('请按 `web-knowledge` 的反馈迭代协议（`iterate-from-feedback.md`）处理以下批注：');
    lines.push('1. 仅对实际完整处理的批注写入标准 `consumption-receipt` JSON 回执（严格匹配四元组 `bookId + annotationId + revision + contentHash`）；');
    lines.push('2. 标记 `promoteToMemory: true` 或风格红线的条目，唯一写回本书 `references/` 对应条目并同步 `references/index.md`；');
    lines.push('3. 递增书版本并重建 `dev` 与 `publish` 产物。');
    lines.push('');
    lines.push('- bookId: `' + meta.bookId + '`');
    lines.push('- sourceVersion: `' + meta.version + '`');
    lines.push('- feedbackPackageId: `' + pkgId + '`');
    lines.push('- 待处理批注数: ' + heads.length);
    if (analytics.topCauses.length) {
      lines.push('- 本轮高频根因: ' + analytics.topCauses.map(function (c) { return c.label + '(' + c.count + ')'; }).join('、'));
    }
    lines.push('');

    heads.forEach(function (r, idx) {
      lines.push('## ' + (idx + 1) + '. [' + r.feedbackType + '] ' + r.annotationId + ' (rev ' + r.revision + ')');
      lines.push('- identity: `bookId=' + r.bookId + '` | `annotationId=' + r.annotationId + '` | `revision=' + r.revision + '` | `contentHash=' + r.contentHash + '`');
      lines.push('- 位置: `' + r.target.pageId + '` (' + pageTitleFor(r.target.pageId) + ')' + (r.target.contentId ? ' · content=`' + r.target.contentId + '`' : ''));
      if (r.memoryRef || r.memoryLabel) {
        lines.push('- 沉淀归属维度: ' + (r.memoryLabel || '') + (r.memoryRef ? ' (`' + r.memoryRef.kind + ':' + r.memoryRef.id + '`)' : ''));
      }
      var causes = (r.extensions && r.extensions.rootCauses) || [];
      if (causes.length) lines.push('- 困惑根因: ' + causes.join(' / '));
      if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
        lines.push('- 原文摘录：> ' + r.target.quote.exact);
      } else if (r.target.kind === 'figure') {
        var sh = r.target.shape;
        var posDesc = sh.kind === 'rect'
          ? ('红框 x=' + sh.x.toFixed(3) + ', y=' + sh.y.toFixed(3) + ', w=' + sh.width.toFixed(3) + ', h=' + sh.height.toFixed(3))
          : ('图钉 x=' + sh.x.toFixed(3) + ', y=' + sh.y.toFixed(3));
        lines.push('- 图形定位: `' + r.target.targetKey + '` (`figureRevision=' + r.target.figureRevision + '`, ' + posDesc + ')');
      }
      lines.push('- 反馈意见：' + r.feedback);
      if (r.promoteToMemory) lines.push('- 长期沉淀：是（请评估并唯一写回本书 `references/` 规则红线）');
      lines.push('');
    });

    return { json: pkg, markdown: lines.join('\n') };
  }

  function copyText(str, okMsg, failMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(function () {
        showToast(okMsg);
      }).catch(function () {
        fallbackCopy(str, okMsg, failMsg);
      });
    } else {
      fallbackCopy(str, okMsg, failMsg);
    }
  }

  function fallbackCopy(str, okMsg, failMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(ok ? okMsg : failMsg);
    } catch (e) {
      showToast(failMsg);
    }
  }

  function showToast(msg) {
    var t = document.getElementById('wkWbToast');
    if (t && wb.studioOpen) {
      t.textContent = msg;
      t.hidden = false;
      clearTimeout(t._tm);
      t._tm = setTimeout(function () { t.hidden = true; }, 3800);
      return;
    }
    var ft = document.getElementById('wkWbFloatToast');
    if (ft) {
      ft.textContent = msg;
      ft.hidden = false;
      clearTimeout(ft._tm);
      ft._tm = setTimeout(function () { ft.hidden = true; }, 3200);
    }
  }

  // Render annotated figure PNG (image or SVG + red pins/rects)
  function renderAnnotatedFigureBlob(targetKey, callback) {
    var figEl = document.querySelector('[data-wk-figure="' + targetKey + '"]');
    if (!figEl) { callback(new Error('找不到图形元素')); return; }
    var anns = activeHeads().filter(function (r) { return r.target && r.target.kind === 'figure' && r.target.targetKey === targetKey; });
    var img = figEl.querySelector('img');
    var svg = figEl.querySelector('svg');

    function drawOnCanvas(sourceEl, w, h) {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(sourceEl, 0, 0, w, h);

      var scale = Math.max(1, w / 900);
      anns.forEach(function (r, idx) {
        var sh = r.target.shape;
        if (!sh) return;
        ctx.strokeStyle = '#d93829';
        ctx.lineWidth = 3 * scale;
        var bx, by;
        if (sh.kind === 'rect') {
          var rx = sh.x * w, ry = sh.y * h, rw = sh.width * w, rh = sh.height * h;
          ctx.fillStyle = 'rgba(217, 56, 41, 0.14)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
          bx = rx; by = ry;
        } else {
          bx = sh.x * w; by = sh.y * h;
        }
        var rad = 13 * scale;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fillStyle = '#d93829';
        ctx.fill();
        ctx.lineWidth = 2.2 * scale;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.round(13 * scale) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), bx, by + 0.5);
      });

      canvas.toBlob(function (blob) {
        if (!blob) callback(new Error('PNG 导出失败'));
        else callback(null, blob);
      }, 'image/png');
    }

    if (img && img.complete && img.naturalWidth > 0) {
      try { drawOnCanvas(img, img.naturalWidth, img.naturalHeight); } catch (e) { callback(e); }
    } else if (svg) {
      var rect = svg.getBoundingClientRect();
      var xml = new XMLSerializer().serializeToString(svg);
      var svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(svgBlob);
      var tmpImg = new Image();
      tmpImg.onload = function () {
        try { drawOnCanvas(tmpImg, Math.max(800, Math.round(rect.width * 2)), Math.max(400, Math.round(rect.height * 2))); }
        catch (e) { callback(e); }
        finally { URL.revokeObjectURL(url); }
      };
      tmpImg.onerror = function () { URL.revokeObjectURL(url); callback(new Error('SVG 渲染失败')); };
      tmpImg.src = url;
    } else {
      callback(new Error('当前图形不支持直接导出'));
    }
  }

  function exportAnnotatedFigure(targetKey, downloadOnly) {
    renderAnnotatedFigureBlob(targetKey, function (err, blob) {
      if (err) { showToast('标注图导出失败：' + err.message); return; }
      if (!downloadOnly && navigator.clipboard && window.ClipboardItem) {
        navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function () {
          showToast('已复制带红框标注图到剪贴板！可直接 Cmd+V 粘贴给 AI。');
        }).catch(function () {
          triggerBlobDownload(blob, targetKey + '-annotated.png');
          showToast('剪贴板不支持直接写图片，已自动下载带红框标注图 PNG。');
        });
      } else {
        triggerBlobDownload(blob, targetKey + '-annotated.png');
        showToast('已下载带红框标注图 PNG。');
      }
    });
  }

  function triggerBlobDownload(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function observeHost() {
    if (!wb.observer) return;
    var host = document.querySelector('#wkPagesHost, #wkReader, main') || document.body;
    wb.observer.observe(host, { childList: true, subtree: true });
  }

  function enhanceFiguresAndSections() {
    if (wb.observer) wb.observer.disconnect();
    try {
      _enhanceFiguresAndSectionsInner();
    } finally {
      observeHost();
    }
  }

  function _enhanceFiguresAndSectionsInner() {
    // 1. Add "+ 标困惑" buttons next to section headings inside [data-wk-content]
    document.querySelectorAll('[data-wk-content]').forEach(function (sec) {
      if (sec.getAttribute('data-wk-wb-sec')) return;
      var h = sec.querySelector('h1, h2, h3');
      if (!h) return;
      sec.setAttribute('data-wk-wb-sec', '1');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk-wb-sec-btn';
      btn.textContent = '+ 标困惑';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var pageEl = sec.closest('[data-wk-page]');
        openFeedbackModal({
          kind: 'section',
          pageId: pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId(),
          contentId: sec.getAttribute('data-wk-content'),
          widgetId: null
        }, '没听懂', null, h.textContent.replace('+ 标困惑', '').trim());
      });
      h.appendChild(btn);
    });

    // 2. Attach direct pin/rect-draw overlay to every [data-wk-figure]
    var heads = activeHeads().filter(function (r) { return r.target && r.target.kind === 'figure'; });
    var figRevs = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.figureRevisions) || {};

    document.querySelectorAll('[data-wk-figure]').forEach(function (figEl) {
      var targetKey = figEl.getAttribute('data-wk-figure');
      var stage = figEl.querySelector('.bk-fig-stage, .bk-spec-media') || figEl;
      if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

      var overlay = stage.querySelector('.wk-wb-fig-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'wk-wb-fig-overlay';
        stage.appendChild(overlay);
        bindFigureDraw(overlay, figEl, stage, targetKey, figRevs);
      }

      // Render existing pins and red boxes
      overlay.innerHTML = '';
      var mine = heads.filter(function (r) { return r.target.targetKey === targetKey; });
      mine.forEach(function (r, idx) {
        var sh = r.target.shape;
        if (!sh) return;
        if (sh.kind === 'rect') {
          var box = document.createElement('div');
          box.className = 'wk-wb-rect';
          box.style.left = (sh.x * 100).toFixed(2) + '%';
          box.style.top = (sh.y * 100).toFixed(2) + '%';
          box.style.width = (sh.width * 100).toFixed(2) + '%';
          box.style.height = (sh.height * 100).toFixed(2) + '%';
          box.title = r.feedback;
          var badge = document.createElement('span');
          badge.className = 'wk-wb-rect-badge';
          badge.textContent = String(idx + 1);
          box.appendChild(badge);
          box.addEventListener('click', function (ev) {
            ev.stopPropagation();
            openFeedbackModal(r.target, r.feedbackType, r);
          });
          overlay.appendChild(box);
        } else {
          var pin = document.createElement('div');
          pin.className = 'wk-wb-pin';
          pin.style.left = (sh.x * 100).toFixed(2) + '%';
          pin.style.top = (sh.y * 100).toFixed(2) + '%';
          pin.textContent = String(idx + 1);
          pin.title = r.feedback;
          pin.addEventListener('click', function (ev) {
            ev.stopPropagation();
            openFeedbackModal(r.target, r.feedbackType, r);
          });
          overlay.appendChild(pin);
        }
      });

      // Add/update copy annotated figure bar below stage
      var bar = figEl.querySelector('.wk-wb-fig-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'wk-wb-fig-bar';
        bar.innerHTML =
          '<button type="button" class="wk-wb-btn wk-wb-btn-sm" data-wb-copy-fig>📋 复制带红框标注图</button>' +
          '<button type="button" class="wk-wb-btn wk-wb-btn-sm" data-wb-dl-fig>⬇ 保存标注 PNG</button>';
        bar.querySelector('[data-wb-copy-fig]').addEventListener('click', function (e) {
          e.stopPropagation();
          exportAnnotatedFigure(targetKey, false);
        });
        bar.querySelector('[data-wb-dl-fig]').addEventListener('click', function (e) {
          e.stopPropagation();
          exportAnnotatedFigure(targetKey, true);
        });
        figEl.appendChild(bar);
      }
      bar.classList.toggle('has-ann', mine.length > 0);
    });
  }

  function bindFigureDraw(overlay, figEl, stage, targetKey, figRevs) {
    var startX = 0, startY = 0, dragging = false, dragBox = null, stageRect = null;

    overlay.addEventListener('pointerdown', function (e) {
      if (!wb.annotating || e.button !== 0) return;
      if (e.target.closest('.wk-wb-pin, .wk-wb-rect')) return;
      e.preventDefault();
      e.stopPropagation();
      stageRect = overlay.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;
      startX = e.clientX;
      startY = e.clientY;
      dragging = true;
      overlay.setPointerCapture(e.pointerId);
      dragBox = document.createElement('div');
      dragBox.className = 'wk-wb-drag-box';
      overlay.appendChild(dragBox);
    });

    overlay.addEventListener('pointermove', function (e) {
      if (!dragging || !dragBox || !stageRect) return;
      var x1 = Math.max(stageRect.left, Math.min(stageRect.right, startX));
      var y1 = Math.max(stageRect.top, Math.min(stageRect.bottom, startY));
      var x2 = Math.max(stageRect.left, Math.min(stageRect.right, e.clientX));
      var y2 = Math.max(stageRect.top, Math.min(stageRect.bottom, e.clientY));
      var left = Math.min(x1, x2) - stageRect.left;
      var top = Math.min(y1, y2) - stageRect.top;
      var width = Math.abs(x2 - x1);
      var height = Math.abs(y2 - y1);
      dragBox.style.left = left + 'px';
      dragBox.style.top = top + 'px';
      dragBox.style.width = width + 'px';
      dragBox.style.height = height + 'px';
    });

    function finishDraw(e) {
      if (!dragging) return;
      dragging = false;
      if (dragBox && dragBox.parentNode) dragBox.parentNode.removeChild(dragBox);
      dragBox = null;
      if (!stageRect || !stageRect.width || !stageRect.height) return;

      var dx = Math.abs(e.clientX - startX);
      var dy = Math.abs(e.clientY - startY);
      var img = figEl.querySelector('img');
      var sourceSize = {
        width: (img && img.naturalWidth) || Math.round(stageRect.width),
        height: (img && img.naturalHeight) || Math.round(stageRect.height)
      };
      var pageEl = figEl.closest('[data-wk-page]');
      var contentEl = figEl.closest('[data-wk-content]');
      var shape;
      if (dx >= 10 || dy >= 10) {
        var x1 = Math.max(0, Math.min(1, (Math.min(startX, e.clientX) - stageRect.left) / stageRect.width));
        var y1 = Math.max(0, Math.min(1, (Math.min(startY, e.clientY) - stageRect.top) / stageRect.height));
        var x2 = Math.max(0, Math.min(1, (Math.max(startX, e.clientX) - stageRect.left) / stageRect.width));
        var y2 = Math.max(0, Math.min(1, (Math.max(startY, e.clientY) - stageRect.top) / stageRect.height));
        shape = {
          kind: 'rect',
          x: Number(x1.toFixed(4)),
          y: Number(y1.toFixed(4)),
          width: Number(Math.max(0.01, x2 - x1).toFixed(4)),
          height: Number(Math.max(0.01, y2 - y1).toFixed(4))
        };
      } else {
        var px = Math.max(0, Math.min(1, (e.clientX - stageRect.left) / stageRect.width));
        var py = Math.max(0, Math.min(1, (e.clientY - stageRect.top) / stageRect.height));
        shape = { kind: 'point', x: Number(px.toFixed(4)), y: Number(py.toFixed(4)) };
      }

      openFeedbackModal({
        kind: 'figure',
        pageId: pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId(),
        contentId: contentEl ? contentEl.getAttribute('data-wk-content') : (pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId()),
        widgetId: null,
        targetKey: targetKey,
        figureRevision: figRevs[targetKey] || 'unversioned',
        sourceSize: sourceSize,
        shape: shape
      }, '配图有问题/不够细致', null, null, { x: Math.max(startX, e.clientX) + 14, y: Math.min(startY, e.clientY) });
    }

    overlay.addEventListener('pointerup', finishDraw);
    overlay.addEventListener('pointercancel', function () {
      dragging = false;
      if (dragBox && dragBox.parentNode) dragBox.parentNode.removeChild(dragBox);
      dragBox = null;
    });
  }

  function setAnnotationMode(on) {
    wb.annotating = Boolean(on);
    document.body.classList.toggle('wk-wb-annotating', wb.annotating);
    var toggleBtn = document.getElementById('wkWbToggleBtn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('wk-wb-pill-active', wb.annotating);
      toggleBtn.textContent = wb.annotating ? '✎ 批注模式：开（点此退出）' : '✎ 开启批注模式';
    }
    var banner = document.getElementById('wkWbBanner');
    if (banner) banner.hidden = !wb.annotating;
    var selbar = document.getElementById('wkWbSelbar');
    if (selbar && !wb.annotating) selbar.hidden = true;
    enhanceFiguresAndSections();
  }

  function updateBadges() {
    var count = activeHeads().length;
    var el = document.getElementById('wkWbCount');
    if (el) {
      el.textContent = String(count);
      el.classList.toggle('has-items', count > 0);
    }
  }

  function clampStickyInView() {
    var el = document.getElementById('wkWbSticky');
    if (!el || el.hidden) return;
    var r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 14) {
      el.style.top = Math.max(60, Math.round(window.innerHeight - r.height - 14)) + 'px';
    }
  }

  function positionSticky(anchor) {
    var el = document.getElementById('wkWbSticky');
    if (!el) return;
    var w = el.offsetWidth || Math.min(344, window.innerWidth - 24);
    var h = el.offsetHeight || 220;
    var reader = document.querySelector('#wkReader, .wk-paper-sheet, main');
    var readerRect = reader ? reader.getBoundingClientRect() : null;
    // Prefer open right desk margin if wide enough (zero overlap with reading sheet or interactive labs!)
    var x;
    if (readerRect && (window.innerWidth - readerRect.right) >= (w + 18)) {
      x = readerRect.right + 12;
    } else if (anchor && typeof anchor.x === 'number') {
      x = anchor.x;
      if (x + w > window.innerWidth - 16) {
        x = typeof anchor.leftX === 'number' ? (anchor.leftX - w - 16) : (window.innerWidth - w - 18);
      }
    } else {
      x = window.innerWidth - w - 24;
    }
    var y = anchor && typeof anchor.y === 'number' ? anchor.y : 86;
    x = Math.max(12, Math.min(window.innerWidth - w - 12, x));
    y = Math.max(60, Math.min(window.innerHeight - h - 18, y));
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  }

  function openFeedbackModal(target, defaultType, editingRev, titleHint, anchor) {
    wb.pendingDraft = {
      target: target,
      editingRev: editingRev || null,
      feedbackType: (editingRev && editingRev.feedbackType) || defaultType || '没听懂',
      memoryRef: (editingRev && editingRev.memoryRef) || null,
      memoryLabel: (editingRev && editingRev.memoryLabel) || null,
      rootCauses: (editingRev && editingRev.extensions && Array.isArray(editingRev.extensions.rootCauses)) ? editingRev.extensions.rootCauses.slice() : [],
      promoteToMemory: editingRev ? Boolean(editingRev.promoteToMemory) : ((defaultType || '').indexOf('风格') >= 0),
      openSubpop: null
    };

    var dims = memoryDimensions();
    if (!wb.pendingDraft.memoryRef && dims.length) {
      var pick = dims[0];
      if ((wb.pendingDraft.feedbackType || '').indexOf('配图') >= 0) {
        pick = dims.find(function (d) { return d.label.indexOf('图') >= 0; }) || dims[0];
      }
      wb.pendingDraft.memoryRef = { kind: pick.kind, id: pick.id };
      wb.pendingDraft.memoryLabel = pick.label;
    }

    var sticky = document.getElementById('wkWbSticky');
    if (!sticky) return;
    var pTitle = pageTitleFor(target.pageId);
    var cleanHint = titleHint ? String(titleHint).replace(/\s*\+\s*标困惑\s*/g, '').trim() : '';
    document.getElementById('wkWbModalLoc').textContent = cleanHint && cleanHint !== pTitle ? (pTitle + ' · ' + cleanHint) : pTitle;

    var quoteBox = document.getElementById('wkWbModalQuote');
    if (target.kind === 'text' && target.quote && target.quote.exact) {
      quoteBox.textContent = '“' + target.quote.exact + '”';
      quoteBox.hidden = false;
    } else if (target.kind === 'figure') {
      var sh = target.shape;
      quoteBox.textContent = sh.kind === 'rect'
        ? ('🖼️ ' + target.targetKey + ' · 红框 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%, ' + Math.round(sh.width * 100) + '%×' + Math.round(sh.height * 100) + '%)')
        : ('📍 ' + target.targetKey + ' · 图钉 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%)');
      quoteBox.hidden = false;
    } else if (cleanHint) {
      quoteBox.textContent = '小节 / 主题：' + cleanHint;
      quoteBox.hidden = false;
    } else {
      quoteBox.hidden = true;
    }

    renderModalChips();
    document.getElementById('wkWbModalText').value = editingRev ? editingRev.feedback : '';
    sticky.hidden = false;
    positionSticky(anchor);
    setTimeout(function () { document.getElementById('wkWbModalText').focus(); }, 30);
  }

  function renderModalChips() {
    var cfg = wbConfig();
    var dims = memoryDimensions();
    var d = wb.pendingDraft;
    if (!d) return;

    // 1. Active compact micro-pills preview above toolbar
    var pillsHost = document.getElementById('wkWbActivePills');
    if (pillsHost) {
      var html = '<span class="wk-wb-mini-pill type">' + escHtml(d.feedbackType) + '</span>';
      if (d.memoryLabel) html += '<span class="wk-wb-mini-pill">' + escHtml(d.memoryLabel) + '</span>';
      d.rootCauses.forEach(function (c) {
        html += '<span class="wk-wb-mini-pill cause"># ' + escHtml(c) + '</span>';
      });
      if (d.promoteToMemory) html += '<span class="wk-wb-mini-pill rule">★ 长期规范</span>';
      pillsHost.innerHTML = html;
    }

    // 2. Toolbar toggle button labels & active states
    var tType = document.getElementById('wkWbBtnType');
    var tCause = document.getElementById('wkWbBtnCause');
    var tDim = document.getElementById('wkWbBtnDim');
    var tRule = document.getElementById('wkWbBtnRule');
    if (tType) tType.classList.toggle('on', d.openSubpop === 'type');
    if (tCause) {
      tCause.textContent = d.rootCauses.length ? ('根因 (' + d.rootCauses.length + ') ▾') : '根因 ▾';
      tCause.classList.toggle('on', d.openSubpop === 'cause' || d.rootCauses.length > 0);
    }
    if (tDim) tDim.classList.toggle('on', d.openSubpop === 'dim');
    if (tRule) tRule.classList.toggle('rule-on', Boolean(d.promoteToMemory));

    // 3. Expandable single sub-popover (only 1 open at a time)
    var subpop = document.getElementById('wkWbSubpop');
    var subLabel = document.getElementById('wkWbSubpopLabel');
    var subChips = document.getElementById('wkWbSubpopChips');
    if (!subpop || !subChips) return;
    if (!d.openSubpop) {
      subpop.hidden = true;
      return;
    }
    subpop.hidden = false;
    subChips.innerHTML = '';

    if (d.openSubpop === 'type') {
      subLabel.textContent = '选择反馈类型';
      cfg.feedbackTypes.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip' + (d.feedbackType === t.id ? ' selected' : '');
        b.textContent = t.label;
        b.addEventListener('click', function () {
          d.feedbackType = t.id;
          if (t.id.indexOf('风格') >= 0) d.promoteToMemory = true;
          d.openSubpop = null;
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    } else if (d.openSubpop === 'dim') {
      subLabel.textContent = '选择沉淀归属维度（references/）';
      dims.forEach(function (m) {
        var active = d.memoryRef && d.memoryRef.id === m.id;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip' + (active ? ' selected' : '');
        b.textContent = m.label;
        b.addEventListener('click', function () {
          d.memoryRef = { kind: m.kind, id: m.id };
          d.memoryLabel = m.label;
          d.openSubpop = null;
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    } else if (d.openSubpop === 'cause') {
      subLabel.textContent = '勾选困惑根因（可多选，用于自动诊断写作风格）';
      cfg.rootCauses.forEach(function (c) {
        var active = d.rootCauses.indexOf(c) >= 0;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip cause' + (active ? ' selected' : '');
        b.textContent = c;
        b.addEventListener('click', function () {
          var idx = d.rootCauses.indexOf(c);
          if (idx >= 0) d.rootCauses.splice(idx, 1);
          else d.rootCauses.push(c);
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    }
  }

  function closeFeedbackModal() {
    var sticky = document.getElementById('wkWbSticky');
    if (sticky) sticky.hidden = true;
    wb.pendingDraft = null;
  }

  function saveFeedbackModal() {
    var d = wb.pendingDraft;
    if (!d) return;
    if (wb.readOnlyGuard) {
      showToast('检测到更高版本存储 schema，当前处于只读保护模式，请先导出备份。');
      return;
    }
    var text = document.getElementById('wkWbModalText').value.trim();
    if (!text) {
      document.getElementById('wkWbModalText').focus();
      showToast('请先写下你的困惑或修改意见。');
      return;
    }
    var meta = bookMeta();
    var prev = d.editingRev;
    var parents = prev ? [{ bookId: prev.bookId, annotationId: prev.annotationId, revision: prev.revision, contentHash: prev.contentHash }] : [];
    var revNum = prev ? prev.revision + 1 : 1;
    var payload = {
      parents: parents,
      target: d.target,
      widgetState: null,
      feedbackType: d.feedbackType,
      memoryRef: d.memoryRef,
      memoryLabel: d.memoryLabel,
      feedback: text,
      promoteToMemory: Boolean(d.promoteToMemory),
      extensions: d.rootCauses.length ? { rootCauses: d.rootCauses.slice() } : {}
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
    wb.revisions.push(record);
    if (!persistRevision(record)) {
      wb.revisions.pop();
      showToast('本地存储写入失败（配额不足或只读），请先导出 JSON 备份。');
      return;
    }
    closeFeedbackModal();
    updateBadges();
    enhanceFiguresAndSections();
    if (wb.studioOpen) renderStudio();
    showToast('已保存反馈（rev ' + revNum + ' · ' + hash.slice(0, 8) + '）');
  }

  function openStudio() {
    wb.studioOpen = true;
    var el = document.getElementById('wkWbStudio');
    if (el) el.hidden = false;
    renderStudio();
  }

  function closeStudio() {
    wb.studioOpen = false;
    var el = document.getElementById('wkWbStudio');
    if (el) el.hidden = true;
  }

  function renderBars(items, emptyText) {
    if (!items.length) return '<p style="font-size:12.5px;color:var(--wb-text-3);margin:0;">' + escHtml(emptyText) + '</p>';
    var max = items[0].count || 1;
    return items.slice(0, 6).map(function (it) {
      var pct = Math.max(12, Math.round((it.count / max) * 100));
      return '<div class="wk-wb-bar-row">' +
        '<span class="wk-wb-bar-label" title="' + escHtml(it.label) + '">' + escHtml(it.label) + '</span>' +
        '<div class="wk-wb-bar-track"><div class="wk-wb-bar-fill" style="width:' + pct + '%"></div></div>' +
        '<span class="wk-wb-bar-val">' + it.count + '</span>' +
      '</div>';
    }).join('');
  }

  function renderMemoryLayer() {
    var meta = bookMeta();
    var host = document.getElementById('wkWbMemGrid');
    if (!host) return;
    if (!meta.entries.length) {
      host.innerHTML = '<div class="wk-wb-empty">当前 `references/index.md` 尚未登记带公开摘要（shareable + display）的规则条目。后续迭代沉淀后会自动同步显示在这里。</div>';
      return;
    }

    // Group dynamically by snapshot.groups (if defined) else by entry.kind
    var buckets = [];
    if (meta.groups.length) {
      var map = {};
      meta.groups.forEach(function (g) {
        var b = { id: g.id, title: (g.display && g.display.title) || g.id, summary: (g.display && g.display.summary) || '', items: [] };
        map[g.id] = b;
        buckets.push(b);
      });
      var ungrouped = { id: '_other', title: '其他已沉淀条目', summary: '', items: [] };
      meta.entries.forEach(function (e) {
        var placed = false;
        (e.groupIds || []).forEach(function (gid) {
          if (map[gid]) { map[gid].items.push(e); placed = true; }
        });
        if (!placed) ungrouped.items.push(e);
      });
      if (ungrouped.items.length) buckets.push(ungrouped);
    } else {
      var kindMap = {};
      meta.entries.forEach(function (e) {
        var k = e.kind || '知识规则';
        if (!kindMap[k]) {
          kindMap[k] = { id: k, title: k, summary: '', items: [] };
          buckets.push(kindMap[k]);
        }
        kindMap[k].items.push(e);
      });
    }

    host.innerHTML = buckets.map(function (b) {
      var statuses = b.items.map(function (x) { return (x.evidence && x.evidence.status) || 'documented'; });
      var groupStatus = statuses.length && statuses.every(function (s) { return s === 'verified'; })
        ? 'verified'
        : (statuses.some(function (s) { return s === 'verified' || s === 'partial'; }) ? 'partial' : 'documented');

      var itemsHtml = b.items.map(function (e) {
        var st = (e.evidence && e.evidence.status) || 'documented';
        var title = (e.display && e.display.title) || e.id;
        var summary = (e.display && e.display.summary) || '';
        var ops = (e.display && Array.isArray(e.display.operations)) ? e.display.operations : [];
        return '<div class="wk-wb-mem-item">' +
          '<div class="wk-wb-mem-item-top">' +
            '<span class="wk-wb-mem-item-title">' + escHtml(title) + '</span>' +
            '<span class="wk-wb-status ' + escHtml(st) + '">' + escHtml(st) + '</span>' +
          '</div>' +
          '<div>' + escHtml(summary) + '</div>' +
          (e.sourcePath ? '<div class="wk-wb-mem-path">' + escHtml(e.sourcePath) + '</div>' : '') +
          (ops.length ? '<div class="wk-wb-mem-ops">' + ops.map(function (o) { return '<span class="wk-wb-op-chip">' + escHtml(o) + '</span>'; }).join('') + '</div>' : '') +
        '</div>';
      }).join('');

      return '<div class="wk-wb-mem-card">' +
        '<div class="wk-wb-mem-head">' +
          '<h3>' + escHtml(b.title) + '</h3>' +
          '<span class="wk-wb-status ' + escHtml(groupStatus) + '">' + escHtml(groupStatus) + '</span>' +
        '</div>' +
        (b.summary ? '<div style="font-size:12.5px;color:var(--wb-text-2);">' + escHtml(b.summary) + '</div>' : '') +
        itemsHtml +
      '</div>';
    }).join('');
  }

  function renderStudio() {
    var meta = bookMeta();
    var analytics = computeAnalytics();
    var pkg = buildFeedbackPackage('full');

    document.getElementById('wkWbStatPending').textContent = String(analytics.pendingCount);
    document.getElementById('wkWbStatFig').textContent = String(analytics.figCount);
    document.getElementById('wkWbStatStyle').textContent = String(analytics.styleCount);
    document.getElementById('wkWbStatResolved').textContent = String(analytics.resolvedCount);
    document.getElementById('wkWbVerTag').textContent = meta.version;
    document.getElementById('wkWbPreviewPre').textContent = pkg.markdown;

    document.getElementById('wkWbPagesChart').innerHTML = renderBars(analytics.topPages, '开启批注模式标出卡点后，这里会自动统计哪些模块最难消化。');
    document.getElementById('wkWbCausesChart').innerHTML = renderBars(analytics.topCauses, '记录批注时点选根因标签，这里会量化“缺类比 vs 术语跳跃 vs 不够细致”。');
    document.getElementById('wkWbAdviceList').innerHTML = analytics.advice.map(function (a) { return '<li>' + escHtml(a) + '</li>'; }).join('');

    // Filter pills
    var pending = activeHeads();
    var resolved = resolvedHeads();
    var filters = [
      { id: 'pending', label: '待处理 (' + pending.length + ')' },
      { id: 'figure', label: '🖼️ 配图问题' },
      { id: 'confused', label: '? 没听懂' },
      { id: 'style', label: '🎨 偏好与基调' },
      { id: 'resolved', label: '已解决 (' + resolved.length + ')' },
      { id: 'all', label: '全部 (' + (pending.length + resolved.length) + ')' }
    ];
    var fHost = document.getElementById('wkWbFilters');
    fHost.innerHTML = '';
    filters.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wk-wb-filter' + (wb.activeFilter === f.id ? ' active' : '');
      b.textContent = f.label;
      b.addEventListener('click', function () {
        wb.activeFilter = f.id;
        renderStudio();
      });
      fHost.appendChild(b);
    });

    var list;
    if (wb.activeFilter === 'pending') list = pending;
    else if (wb.activeFilter === 'resolved') list = resolved;
    else if (wb.activeFilter === 'figure') list = pending.filter(function (r) { return (r.target && r.target.kind === 'figure') || (r.feedbackType || '').indexOf('配图') >= 0; });
    else if (wb.activeFilter === 'confused') list = pending.filter(function (r) { return (r.feedbackType || '').indexOf('没听懂') >= 0; });
    else if (wb.activeFilter === 'style') list = pending.filter(function (r) { return r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0; });
    else list = pending.concat(resolved);

    var listHost = document.getElementById('wkWbList');
    listHost.innerHTML = '';
    if (!list.length) {
      listHost.innerHTML = '<div class="wk-wb-empty">当前筛选下暂无批注。点右上角「开启批注模式」回到任意一讲划词或在图上拉红框，或点上方「+ 新增风格/配图要求」。</div>';
    } else {
      list.slice().reverse().forEach(function (r) {
        var isResolved = Boolean(wb.consumedKeys[revKey(r)]);
        var card = document.createElement('div');
        card.className = 'wk-wb-note' + (isResolved ? ' consumed' : '');

        var causes = (r.extensions && Array.isArray(r.extensions.rootCauses)) ? r.extensions.rootCauses : [];
        var tagsHtml = '<span class="wk-wb-tag' + (r.target.kind === 'figure' ? ' danger' : '') + '">' + escHtml(r.feedbackType) + '</span>';
        if (r.memoryLabel) tagsHtml += '<span class="wk-wb-tag neutral">' + escHtml(r.memoryLabel) + '</span>';
        if (r.promoteToMemory) tagsHtml += '<span class="wk-wb-tag ok">长期规范</span>';
        if (isResolved) tagsHtml += '<span class="wk-wb-tag ok">已消费 (' + escHtml(wb.consumedKeys[revKey(r)]) + ')</span>';
        causes.forEach(function (c) { tagsHtml += '<span class="wk-wb-tag neutral">' + escHtml(c) + '</span>'; });

        var quoteHtml = '';
        if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
          quoteHtml = '<div class="wk-wb-note-quote">“' + escHtml(r.target.quote.exact.slice(0, 140)) + '”</div>';
        } else if (r.target.kind === 'figure') {
          var sh = r.target.shape;
          var desc = sh.kind === 'rect'
            ? ('红框 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%, ' + Math.round(sh.width * 100) + '%×' + Math.round(sh.height * 100) + '%)')
            : ('图钉 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%)');
          quoteHtml = '<div class="wk-wb-note-quote">🖼️ ' + escHtml(r.target.targetKey) + ' · ' + desc + '</div>';
        }

        card.innerHTML =
          '<div class="wk-wb-note-head"><div class="wk-wb-tags">' + tagsHtml + '</div>' +
          '<span class="wk-wb-note-meta">' + escHtml(pageTitleFor(r.target.pageId)) + ' · rev ' + r.revision + ' · ' + escHtml(r.contentHash.slice(0, 8)) + '</span></div>' +
          quoteHtml +
          '<div class="wk-wb-note-body">' + escHtml(r.feedback) + '</div>' +
          '<div class="wk-wb-note-ops"></div>';

        var ops = card.querySelector('.wk-wb-note-ops');
        if (r.target.kind === 'figure') {
          var copyFig = document.createElement('button');
          copyFig.type = 'button';
          copyFig.className = 'wk-wb-btn wk-wb-btn-sm';
          copyFig.textContent = '📋 复制带框图';
          copyFig.addEventListener('click', function () {
            closeStudio();
            if (window.WK && window.WK.navigate) {
              window.WK.navigate({ pageId: r.target.pageId, contentId: r.target.contentId || undefined }).then(function () {
                exportAnnotatedFigure(r.target.targetKey, false);
              });
            } else {
              exportAnnotatedFigure(r.target.targetKey, false);
            }
          });
          ops.appendChild(copyFig);
        }

        var jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'wk-wb-btn wk-wb-btn-sm';
        jumpBtn.textContent = '定位原处';
        jumpBtn.addEventListener('click', function () {
          closeStudio();
          if (window.WK && window.WK.navigate) {
            window.WK.navigate({
              pageId: r.target.pageId,
              contentId: r.target.contentId || undefined,
              widgetId: r.target.widgetId || undefined,
              widgetState: r.widgetState || undefined
            });
          }
        });
        ops.appendChild(jumpBtn);

        if (!isResolved) {
          var editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'wk-wb-btn wk-wb-btn-sm';
          editBtn.textContent = '编辑 (rev+1)';
          editBtn.addEventListener('click', function () { openFeedbackModal(r.target, r.feedbackType, r); });
          ops.appendChild(editBtn);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'wk-wb-btn wk-wb-btn-sm';
          delBtn.textContent = '撤下';
          delBtn.addEventListener('click', function () {
            wb.dismissedKeys[revKey(r)] = new Date().toISOString();
            persistDismissed();
            updateBadges();
            enhanceFiguresAndSections();
            renderStudio();
          });
          ops.appendChild(delBtn);
        }

        listHost.appendChild(card);
      });
    }

    renderMemoryLayer();
  }

  function exportFullBackup() {
    var meta = bookMeta();
    var backup = {
      protocolVersion: 1,
      stateSchemaVersion: SUPPORTED_STATE_SCHEMA,
      bookId: meta.bookId,
      kbVersion: meta.version,
      exportedAt: new Date().toISOString(),
      dismissedKeys: wb.dismissedKeys,
      revisions: wb.revisions,
      consumedKeys: wb.consumedKeys
    };
    triggerBlobDownload(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      meta.bookId + '-backup-' + new Date().toISOString().slice(0, 10) + '.json'
    );
    showToast('已导出完整 JSON 备份（含全部批注修订、根因标签与消费记录）。');
  }

  function importBackupFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result || ''));
        if (data.protocolVersion !== 1 || data.bookId !== bookMeta().bookId) {
          showToast('导入中止：备份 bookId 或协议版本与本书不匹配。');
          return;
        }
        if ((data.stateSchemaVersion || 1) > SUPPORTED_STATE_SCHEMA) {
          showToast('导入中止：备份 schema 高于当前阅读器支持版本。');
          return;
        }
        var existing = {};
        wb.revisions.forEach(function (r) { existing[revKey(r)] = true; });
        var added = 0;
        (data.revisions || []).forEach(function (r) {
          if (!r || !r.contentHash) return;
          var k = revKey(r);
          if (!existing[k]) {
            wb.revisions.push(r);
            persistRevision(r);
            existing[k] = true;
            added++;
          }
        });
        Object.assign(wb.consumedKeys, data.consumedKeys || {});
        safeWrite(storagePrefix() + 'consumed', wb.consumedKeys);
        updateBadges();
        enhanceFiguresAndSections();
        renderStudio();
        showToast('合并导入成功：新增 ' + added + ' 条修订，已消费历史完整保留。');
      } catch (e) {
        showToast('JSON 解析失败：' + e.message);
      }
    };
    reader.readAsText(file);
  }

  function buildDom() {
    if (document.getElementById('wkWbRoot')) return;
    var root = document.createElement('div');
    root.id = 'wkWbRoot';
    root.className = 'wk-wb-root';
    root.innerHTML =
      // Top-right floating pill controls
      '<div class="wk-wb-floatbar" id="wkWbFloatbar">' +
        '<button type="button" class="wk-wb-pill" id="wkWbToggleBtn">✎ 开启批注模式</button>' +
        '<button type="button" class="wk-wb-pill" id="wkWbOpenStudioBtn">📋 困惑清单 <span class="wk-wb-pill-count" id="wkWbCount">0</span></button>' +
      '</div>' +
      // Floating toast when studio is closed
      '<div class="wk-wb-toast" id="wkWbFloatToast" style="position:fixed;bottom:20px;right:20px;z-index:160;box-shadow:var(--wb-shadow-2);" hidden></div>' +
      // Selection quick toolbar (only active in annotation mode)
      '<div class="wk-wb-selbar" id="wkWbSelbar" hidden>' +
        '<button type="button" data-wb-quick="没听懂">? 没听懂</button>' +
        '<button type="button" data-wb-quick="表述不准确">✏️ 表述不准</button>' +
        '<button type="button" data-wb-quick="风格/基调/设计原则">🎨 风格/基调</button>' +
        '<button type="button" data-wb-quick="想展开细讲">+ 想深挖</button>' +
      '</div>' +
      // Figma / Linear Frosted-Glass Floating Comment Card (No backdrop dim!)
      '<div class="wk-wb-sticky" id="wkWbSticky" role="dialog" aria-label="记录批注" hidden>' +
        '<div class="wk-wb-sticky-bar" id="wkWbStickyDrag">' +
          '<span class="wk-wb-sticky-title"><span class="wk-wb-sticky-grip">⋮⋮</span><span class="wk-wb-loc" id="wkWbModalLoc"></span></span>' +
          '<button type="button" class="wk-wb-close" id="wkWbModalClose" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="wk-wb-sticky-body">' +
          '<div class="wk-wb-quote-box" id="wkWbModalQuote" hidden></div>' +
          '<textarea class="wk-wb-textarea" id="wkWbModalText" placeholder="写下你的想法、困惑或修改意见…（⌘/Ctrl+Enter 保存）"></textarea>' +
          '<div class="wk-wb-active-pills" id="wkWbActivePills"></div>' +
        '</div>' +
        '<div class="wk-wb-glass-foot">' +
          '<div class="wk-wb-tool-row">' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnType">类型 ▾</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnCause">根因 ▾</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnDim">归属 ▾</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnRule" title="标记为本书长期写作/作图规范">★ 红线</button>' +
          '</div>' +
          '<button type="button" class="wk-wb-send-circle" id="wkWbModalSave" title="保存批注 (⌘/Ctrl+Enter)">↑</button>' +
        '</div>' +
        '<div class="wk-wb-subpop" id="wkWbSubpop" hidden>' +
          '<div class="wk-wb-subpop-label" id="wkWbSubpopLabel"></div>' +
          '<div class="wk-wb-chips" id="wkWbSubpopChips"></div>' +
        '</div>' +
      '</div>' +
      // Full-screen Studio: Feedback, Confusion Analytics & Memory Layer
      '<div class="wk-wb-studio" id="wkWbStudio" role="dialog" aria-modal="true" aria-label="批注反馈、困惑分析与持久记忆层" hidden>' +
        '<div class="wk-wb-studio-inner">' +
          '<div class="wk-wb-studio-top">' +
            '<button type="button" class="wk-wb-btn" id="wkWbCloseStudioBtn">← 返回阅读</button>' +
            '<span style="font-size:12px;color:var(--wb-text-3);">仅本地 Dev 写作态可见 · Publish 构建自动完全剥离</span>' +
          '</div>' +
          '<div class="wk-wb-eyebrow">SELF-ITERATING MEMORY &amp; CONFUSION ANALYTICS</div>' +
          '<h1>批注反馈、困惑分析与持久记忆层</h1>' +
          '<p class="wk-wb-studio-sub">在正文划词、在插图直接插图钉或拖拽拉红框，一键复制结构化闭环反馈包给 AI。系统自动统计困惑根因与写作短板，并把长期偏好按唯一归属沉淀回本书 <code>references/index.md</code>。</p>' +
          '<div class="wk-wb-toast" id="wkWbToast" hidden></div>' +
          '<div class="wk-wb-stats">' +
            '<div class="wk-wb-stat"><div class="wk-wb-stat-num accent" id="wkWbStatPending">0</div><div class="wk-wb-stat-label">待发给 AI 的批注</div></div>' +
            '<div class="wk-wb-stat"><div class="wk-wb-stat-num danger" id="wkWbStatFig">0</div><div class="wk-wb-stat-label">其中配图 / 图形问题</div></div>' +
            '<div class="wk-wb-stat"><div class="wk-wb-stat-num warn" id="wkWbStatStyle">0</div><div class="wk-wb-stat-label">风格 / 基调 / 长期偏好</div></div>' +
            '<div class="wk-wb-stat"><div class="wk-wb-stat-num ok" id="wkWbStatResolved">0</div><div class="wk-wb-stat-label">已解决 &amp; 已沉淀归档</div></div>' +
          '</div>' +
          '<div class="wk-wb-card wk-wb-card-accent">' +
            '<h2>📋 一键复制闭环反馈包（无需起任何本地服务）</h2>' +
            '<p class="wk-wb-card-desc">复制后直接粘进对话框发给 AI；若标了图解问题，顺手在图下点「复制带红框标注图」<code>Cmd+V</code> 一起发过去即可。</p>' +
            '<div class="wk-wb-action-row">' +
              '<button type="button" class="wk-wb-btn wk-wb-btn-primary" id="wkWbCopyFullBtn">📋 一键复制闭环反馈包</button>' +
              '<button type="button" class="wk-wb-btn" id="wkWbCopyReviewBtn">📝 复制纯写作复盘</button>' +
              '<button type="button" class="wk-wb-btn" id="wkWbAddGlobalBtn">🎨 + 新增风格/配图要求</button>' +
              '<button type="button" class="wk-wb-btn" id="wkWbDlJsonBtn">⬇ 下载反馈 JSON</button>' +
              '<button type="button" class="wk-wb-btn" id="wkWbBackupExportBtn">⇅ 导出备份</button>' +
              '<label class="wk-wb-btn" style="cursor:pointer;">⬆ 合并导入备份<input type="file" id="wkWbBackupImportInput" accept="application/json,.json" hidden /></label>' +
            '</div>' +
            '<div class="wk-wb-lifecycle">🔄 <strong>精确修订生命周期：</strong>每条批注绑定当前版本（<code id="wkWbVerTag">v1.0</code>）与 SHA-256 修订身份。AI 消费并写回 <code>resolved</code> 回执、升级版本后，刷新页面自动归档已处理批注；导出后继续编辑的 <code>rev+1</code> 绝不被误清。</div>' +
            '<details class="wk-wb-preview"><summary>预览即将复制的完整反馈与记忆更新指令</summary><pre id="wkWbPreviewPre"></pre></details>' +
          '</div>' +
          '<div class="wk-wb-section-title"><span>📊 你的困惑分布与写作优化诊断</span></div>' +
          '<div class="wk-wb-analytics-grid">' +
            '<div class="wk-wb-panel"><h3>高频卡点模块分布</h3><div id="wkWbPagesChart"></div></div>' +
            '<div class="wk-wb-panel"><h3>困惑根因维度（为什么没懂？）</h3><div id="wkWbCausesChart"></div></div>' +
          '</div>' +
          '<div class="wk-wb-advice"><h4>💡 自动提炼的写作与配图优化建议</h4><ul id="wkWbAdviceList"></ul></div>' +
          '<div class="wk-wb-section-title"><span>✏️ 我的批注清单</span><div class="wk-wb-filters" id="wkWbFilters"></div></div>' +
          '<div class="wk-wb-list" id="wkWbList"></div>' +
          '<div class="wk-wb-section-title"><span>🧠 渐进式沉淀层现状（<code>references/index.md</code>）</span></div>' +
          '<div class="wk-wb-mem-grid" id="wkWbMemGrid"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(root);

    // Mount active-mode top banner inside main reader host if available, else body top
    var banner = document.createElement('div');
    banner.id = 'wkWbBanner';
    banner.className = 'wk-wb-banner';
    banner.hidden = true;
    banner.innerHTML =
      '<div class="wk-wb-banner-text">✎ 批注模式已开启：划选任意文字标困惑 · 在插图上点击插图钉或拖拽拉红框 · 点小节标题旁「+ 标困惑」</div>' +
      '<div class="wk-wb-banner-actions">' +
        '<button type="button" class="wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm" id="wkWbBannerStudio">去汇总复制发给 AI →</button>' +
        '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbBannerExit">退出批注</button>' +
      '</div>';
    var reader = document.querySelector('#wkReader, main');
    if (reader && reader.parentNode) reader.parentNode.insertBefore(banner, reader);
    else document.body.insertBefore(banner, document.body.firstChild);

    // Event bindings
    document.getElementById('wkWbToggleBtn').addEventListener('click', function () { setAnnotationMode(!wb.annotating); });
    document.getElementById('wkWbBannerExit').addEventListener('click', function () { setAnnotationMode(false); });
    document.getElementById('wkWbBannerStudio').addEventListener('click', openStudio);
    document.getElementById('wkWbOpenStudioBtn').addEventListener('click', openStudio);
    document.getElementById('wkWbCloseStudioBtn').addEventListener('click', closeStudio);

    document.getElementById('wkWbModalClose').addEventListener('click', closeFeedbackModal);
    document.getElementById('wkWbModalSave').addEventListener('click', saveFeedbackModal);
    document.getElementById('wkWbBtnType').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'type' ? null : 'type';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnCause').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'cause' ? null : 'cause';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnDim').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'dim' ? null : 'dim';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnRule').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.promoteToMemory = !wb.pendingDraft.promoteToMemory;
      renderModalChips();
    });
    document.getElementById('wkWbModalText').addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        saveFeedbackModal();
      }
    });

    // Make sticky note freely draggable by its adhesive top bar
    (function bindStickyDrag() {
      var sticky = document.getElementById('wkWbSticky');
      var handle = document.getElementById('wkWbStickyDrag');
      var dragging = false, offX = 0, offY = 0;
      handle.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        dragging = true;
        var r = sticky.getBoundingClientRect();
        offX = e.clientX - r.left;
        offY = e.clientY - r.top;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var nx = Math.max(8, Math.min(window.innerWidth - sticky.offsetWidth - 8, e.clientX - offX));
        var ny = Math.max(8, Math.min(window.innerHeight - 60, e.clientY - offY));
        sticky.style.left = Math.round(nx) + 'px';
        sticky.style.top = Math.round(ny) + 'px';
      });
      handle.addEventListener('pointerup', function () { dragging = false; });
      handle.addEventListener('pointercancel', function () { dragging = false; });
    })();

    document.getElementById('wkWbCopyFullBtn').addEventListener('click', function () {
      copyText(buildFeedbackPackage('full').markdown, '已复制完整闭环反馈包到剪贴板！可直接发回给 AI。', '剪贴板不可用，请点击「下载反馈 JSON」或展开下方预览复制。');
    });
    document.getElementById('wkWbCopyReviewBtn').addEventListener('click', function () {
      copyText(buildFeedbackPackage('writing-review').markdown, '已复制纯写作复盘与根因诊断到剪贴板！', '剪贴板不可用，请手动复制。');
    });
    document.getElementById('wkWbAddGlobalBtn').addEventListener('click', function () {
      openFeedbackModal({ kind: 'section', pageId: currentPageId(), contentId: currentPageId(), widgetId: null }, '风格/基调/设计原则', null, '全书风格 / 配图 / 设计原则要求');
    });
    document.getElementById('wkWbDlJsonBtn').addEventListener('click', function () {
      var pkg = buildFeedbackPackage('full');
      triggerBlobDownload(new Blob([JSON.stringify(pkg.json, null, 2)], { type: 'application/json' }), bookMeta().bookId + '-feedback-' + Date.now() + '.json');
      showToast('已下载结构化反馈包 JSON。');
    });
    document.getElementById('wkWbBackupExportBtn').addEventListener('click', exportFullBackup);
    document.getElementById('wkWbBackupImportInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) importBackupFile(file);
      e.target.value = '';
    });

    // Quick selection bar buttons
    document.getElementById('wkWbSelbar').querySelectorAll('[data-wb-quick]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-wb-quick');
        var d = wb.selDraft;
        document.getElementById('wkWbSelbar').hidden = true;
        if (!d) return;
        wb.selDraft = null;
        try { window.getSelection().removeAllRanges(); } catch (e) {}
        openFeedbackModal(d.target, type, null, null, d.anchor);
      });
    });

    // Selection detection (only active in annotation mode!)
    document.addEventListener('mouseup', function (e) {
      var bar = document.getElementById('wkWbSelbar');
      if (!wb.annotating || wb.studioOpen) { bar.hidden = true; return; }
      if (e.target.closest('#wkWbRoot')) return;
      var sel = window.getSelection();
      var exact = sel && !sel.isCollapsed ? sel.toString().trim() : '';
      if (!exact || exact.length < 2) { bar.hidden = true; wb.selDraft = null; return; }
      var node = sel.anchorNode && sel.anchorNode.nodeType === 1 ? sel.anchorNode : (sel.anchorNode && sel.anchorNode.parentElement);
      var readerEl = document.querySelector('#wkReader, main') || document.body;
      if (!node || !readerEl.contains(node)) { bar.hidden = true; wb.selDraft = null; return; }
      var range = sel.getRangeAt(0);
      var rect = range.getBoundingClientRect();
      if (rect.width < 4) { bar.hidden = true; return; }

      var pageEl = node.closest('[data-wk-page]');
      var contentEl = node.closest('[data-wk-content]');
      var blockText = (contentEl || node.parentElement || readerEl).textContent || '';
      var idx = blockText.indexOf(exact);
      var prefix = idx > 0 ? blockText.slice(Math.max(0, idx - 30), idx) : '';
      var suffix = idx >= 0 ? blockText.slice(idx + exact.length, idx + exact.length + 30) : '';

      wb.selDraft = {
        anchor: { x: rect.right + 14, leftX: rect.left, y: Math.max(58, rect.top - 10) },
        target: {
          kind: 'text',
          pageId: pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId(),
          contentId: contentEl ? contentEl.getAttribute('data-wk-content') : currentPageId(),
          widgetId: null,
          quote: { exact: exact.slice(0, 260), prefix: prefix, suffix: suffix, occurrence: null }
        }
      };
      bar.style.left = Math.max(165, Math.min(window.innerWidth - 165, rect.left + rect.width / 2)) + 'px';
      bar.style.top = Math.max(54, rect.top - 10) + 'px';
      bar.hidden = false;
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!document.getElementById('wkWbSticky').hidden) closeFeedbackModal();
        else if (wb.studioOpen) closeStudio();
        else if (wb.annotating) setAnnotationMode(false);
      }
    });

    window.addEventListener('storage', function (e) {
      if (e.key && e.key.indexOf(storagePrefix()) === 0) {
        loadStorage();
        updateBadges();
        enhanceFiguresAndSections();
        if (wb.studioOpen) renderStudio();
      }
    });
  }

  function mount() {
    if (wb.mounted) return;
    wb.mounted = true;
    loadStorage();
    buildDom();
    updateBadges();
    enhanceFiguresAndSections();

    // Observe dynamic page rendering (when WK.navigate mounts lazy pages)
    if (window.MutationObserver) {
      wb.observer = new MutationObserver(function (records) {
        var relevant = records.some(function (m) {
          var t = m.target && m.target.nodeType === 1 ? m.target : (m.target && m.target.parentElement);
          return !t || !t.closest || !t.closest('.wk-wb-fig-overlay, .wk-wb-fig-bar, .wk-wb-sec-btn');
        });
        if (relevant) enhanceFiguresAndSections();
      });
      observeHost();
    }
  }

  window.WK_WORKBENCH = {
    version: '0.2.0',
    mount: mount,
    setAnnotationMode: setAnnotationMode,
    openStudio: openStudio,
    closeStudio: closeStudio,
    openFeedbackModal: openFeedbackModal,
    buildFeedbackPackage: buildFeedbackPackage,
    computeAnnotationHash: computeAnnotationHash,
    sha256: sha256Hex
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 0); });
  } else {
    setTimeout(mount, 0);
  }
})();
