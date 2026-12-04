(function () {
  'use strict';

  var WK = window.WK;
  var DATA = window.BK_BOOK_DATA;
  var ASSETS = window.KB_ASSETS_INLINE || { images: {}, figureRevisions: {} };
  if (!WK || !DATA) return;

  var host = document.getElementById('wkPagesHost');

  // 1. Register every page & upfront static search content (works even before a page is opened)
  DATA.pages.forEach(function (pageSpec, idx) {
    var mountedEl = null;

    WK.registerPage({
      id: pageSpec.id,
      title: pageSpec.title,
      group: pageSpec.group,
      order: idx,
      prepare: function () {
        if (!mountedEl) {
          mountedEl = document.createElement('article');
          mountedEl.className = 'wk-page';
          mountedEl.setAttribute('data-wk-page', pageSpec.id);
          mountedEl.innerHTML = pageSpec.render();
          host.appendChild(mountedEl);
          if (typeof window.BK_ENHANCE_PAGE === 'function') {
            window.BK_ENHANCE_PAGE(mountedEl);
          }
        }
        return { root: mountedEl, ready: Promise.resolve() };
      }
    });

    (pageSpec.sections || []).forEach(function (sec) {
      WK.registerContent({
        id: sec.id,
        pageId: pageSpec.id,
        title: sec.title,
        searchText: sec.searchText || ''
      });
    });
  });

  // 2. Register all annotatable figures with deterministic build-derived figureRevision
  (DATA.figures || []).forEach(function (f) {
    WK.registerFigure({
      id: f.id,
      targetKey: f.targetKey,
      pageId: f.pageId,
      contentId: f.contentId,
      title: f.title,
      src: ASSETS.images[f.imgId] || '',
      figureRevision: ASSETS.figureRevisions[f.targetKey] || 'untracked'
    });
  });
})();
