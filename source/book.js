(function () {
  'use strict';

  function initSliders(root) {
    root.querySelectorAll('.bk-slider-wrap').forEach(function (wrap) {
      if (wrap._bkBound) return;
      wrap._bkBound = true;
      var stage = wrap.querySelector('.bk-slider-stage');
      var after = wrap.querySelector('.bk-slider-after');
      var divider = wrap.querySelector('.bk-slider-divider');
      var range = wrap.querySelector('.bk-slider-range');
      var widgetId = wrap.getAttribute('data-wk-widget');
      var pageId = wrap.closest('[data-wk-page]') ? wrap.closest('[data-wk-page]').getAttribute('data-wk-page') : 'page.unknown';
      var pct = Number(range ? range.value : 50);

      function setPct(v) {
        pct = Math.max(5, Math.min(95, Number(v)));
        if (after) after.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
        if (divider) divider.style.left = pct + '%';
        if (range) range.value = String(Math.round(pct));
      }
      setPct(pct);

      if (range) {
        range.addEventListener('input', function () { setPct(range.value); });
      }
      if (stage) {
        var dragging = false;
        function updateFromClientX(cx) {
          var r = stage.getBoundingClientRect();
          if (r.width > 0) setPct(((cx - r.left) / r.width) * 100);
        }
        stage.addEventListener('pointerdown', function (e) {
          dragging = true;
          stage.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        });
        stage.addEventListener('pointermove', function (e) {
          if (dragging) updateFromClientX(e.clientX);
        });
        stage.addEventListener('pointerup', function () { dragging = false; });
        stage.addEventListener('pointercancel', function () { dragging = false; });
      }

      if (widgetId && window.WK && !wrap._wkReg) {
        wrap._wkReg = true;
        window.WK.registerWidget({
          id: widgetId,
          pageId: pageId,
          stateVersion: 1,
          getState: function () { return { splitPct: pct }; },
          restoreState: function (payload) {
            if (payload && typeof payload.splitPct === 'number') setPct(payload.splitPct);
            return Promise.resolve();
          }
        });
      }
    });
  }

  function initPromptLab(root) {
    var lab = root.querySelector('#bkPromptLab');
    if (!lab || lab._bkBound) return;
    lab._bkBound = true;

    var SHARED_STYLE = window.BK_BOOK_DATA && window.BK_BOOK_DATA.sharedStyle || '';
    var state = { prop: '', camera: '', char: '', customProp: '' };

    lab.querySelectorAll('.bk-chips[data-group]').forEach(function (groupEl) {
      var g = groupEl.getAttribute('data-group');
      var active = groupEl.querySelector('.bk-chip.active');
      if (active) state[g] = active.getAttribute('data-val');
      groupEl.querySelectorAll('.bk-chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          groupEl.querySelectorAll('.bk-chip').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          state[g] = btn.getAttribute('data-val');
          render();
        });
      });
    });

    var customInput = lab.querySelector('#bkCustomProp');
    if (customInput) {
      customInput.addEventListener('input', function () {
        state.customProp = customInput.value.trim();
        render();
      });
    }

    var outEl = lab.querySelector('#bkPromptOutput');
    var copyBtn = lab.querySelector('#bkPromptCopyBtn');
    var hintEl = lab.querySelector('#bkPromptCopyHint');

    function render() {
      var propText = state.customProp
        ? ('an unmistakable, colossal transparent acrylic mechanical ' + state.customProp + ' filling the foreground, revealing gleaming copper coils, chrome hydraulic springs, brass dials, and glowing translucent conduits while keeping its iconic everyday silhouette instantly recognizable')
        : state.prop;
      outEl.textContent = state.char + ' ' + state.camera + ', interacting with ' + propText + '.\n\n' + SHARED_STYLE + ' --ar 2:3 --niji 8';
    }
    render();

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(outEl.textContent).then(function () {
            hintEl.textContent = '已复制完整 Niji 8 提示词到剪贴板！';
            copyBtn.textContent = '已复制 ✓';
            setTimeout(function () { copyBtn.textContent = '一键复制完整 Prompt'; }, 1800);
          }).catch(function () {
            hintEl.textContent = '请直接选中上方代码块手动复制。';
          });
        }
      });
    }

    if (window.WK) {
      window.WK.registerWidget({
        id: 'widget.prompt-lab',
        pageId: 'page.lab',
        stateVersion: 1,
        getState: function () { return Object.assign({}, state); },
        restoreState: function (payload) {
          if (payload && typeof payload === 'object') {
            if (payload.customProp !== undefined && customInput) {
              state.customProp = String(payload.customProp);
              customInput.value = state.customProp;
            }
            render();
          }
          return Promise.resolve();
        }
      });
    }
  }

  function initGlossary(root) {
    var glossary = (window.BK_BOOK_DATA && window.BK_BOOK_DATA.glossary) || {};
    var pop = document.getElementById('wkGlossaryPop');
    var closeBtn = document.getElementById('wkGlossaryClose');
    if (closeBtn && !closeBtn._bkBound) {
      closeBtn._bkBound = true;
      closeBtn.addEventListener('click', function () { pop.hidden = true; });
    }
    root.querySelectorAll('.bk-term[data-term]').forEach(function (el) {
      if (el._bkBound) return;
      el._bkBound = true;
      el.setAttribute('tabindex', '0');
      function open(ev) {
        ev.stopPropagation();
        var key = el.getAttribute('data-term');
        var def = glossary[key];
        if (!def) return;
        document.getElementById('wkGlossaryTerm').textContent = key;
        document.getElementById('wkGlossaryDef').textContent = def;
        var rect = el.getBoundingClientRect();
        pop.style.left = Math.max(16, Math.min(window.innerWidth - 356, rect.left)) + 'px';
        pop.style.top = Math.min(window.innerHeight - 180, rect.bottom + 8) + 'px';
        pop.hidden = false;
      }
      el.addEventListener('click', open);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
    });
  }

  function renderMemorySnapshot(root) {
    var host = root.querySelector('#bkMemoryHost');
    if (!host || host._bkBound) return;
    host._bkBound = true;
    var snap = window.KB_MEMORY_SNAPSHOT;
    if (!snap || !Array.isArray(snap.entries) || !snap.entries.length) {
      host.innerHTML = '<p class="bk-p">当前快照暂无公开规则条目。</p>';
      return;
    }
    var groupMap = {};
    (snap.groups || []).forEach(function (g) { groupMap[g.id] = g.display && g.display.title ? g.display.title : g.id; });
    var html = '<div class="bk-mem-grid">';
    snap.entries.forEach(function (entry) {
      var gNames = (entry.groupIds || []).map(function (gid) { return groupMap[gid] || gid; }).join(' · ');
      html += '<div class="bk-mem-card">';
      html += '<div class="bk-mem-meta"><span>' + (gNames || entry.kind) + '</span><span><code>' + entry.id + '</code></span></div>';
      html += '<h4>' + (entry.display && entry.display.title || entry.id) + '</h4>';
      html += '<p>' + (entry.display && entry.display.summary || '') + '</p>';
      html += '</div>';
    });
    html += '</div>';
    host.innerHTML = html;
  }

  function bindFigureButtons(root) {
    root.querySelectorAll('[data-wk-figure]').forEach(function (figEl) {
      if (figEl._bkBound) return;
      figEl._bkBound = true;
      var key = figEl.getAttribute('data-wk-figure');
      var zoomBtn = figEl.querySelector('[data-action="zoom"]');
      var pinBtn = figEl.querySelector('[data-action="pin"]');
      var stage = figEl.querySelector('.bk-fig-stage, .bk-spec-media');
      if (stage) {
        stage.addEventListener('click', function (e) {
          if (e.target.closest('.bk-fig-btn')) return;
          if (window.WK) window.WK.openFigure(key, false);
        });
      }
      if (zoomBtn) {
        zoomBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.WK) window.WK.openFigure(key, false);
        });
      }
      if (pinBtn) {
        pinBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.WK) window.WK.openFigure(key, true);
        });
      }
    });
  }

  function hydrateImages(root) {
    var images = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images) || {};
    root.querySelectorAll('img[data-bk-img]').forEach(function (img) {
      var id = img.getAttribute('data-bk-img');
      if (id && images[id]) img.src = images[id];
    });
  }

  window.BK_ENHANCE_PAGE = function (pageRoot) {
    hydrateImages(pageRoot);
    initSliders(pageRoot);
    initPromptLab(pageRoot);
    initGlossary(pageRoot);
    renderMemorySnapshot(pageRoot);
    bindFigureButtons(pageRoot);
  };
})();
