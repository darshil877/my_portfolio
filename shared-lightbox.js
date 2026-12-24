/* ==========================================================================
   Shared Accessible Lightbox Component (shared-lightbox.js)
   --------------------------------------------------------------------------
   Reused by both Certifications & Credentials and Projects (main grid and
   All Projects portal). Classic script so it works over http(s) and file://.
   ========================================================================== */
(function () {
  'use strict';

  var currentConfig = null;
  var currentIndex = 0;
  var lastTriggerEl = null;
  var isOpenFlag = false;
  var slideCleanup = null;
  var pushedHistory = false;
  var ignoreNextPopstate = false;
  var previousBodyOverflow = '';
  var bound = false;

  function getRefs() {
    return {
      root: document.getElementById('cred-lightbox'),
      backdrop: document.getElementById('cred-lightbox-backdrop'),
      dialog: document.querySelector('#cred-lightbox .cred-lb-dialog'),
      typeEl: document.getElementById('cred-lb-type'),
      counterEl: document.getElementById('cred-lb-counter'),
      mediaEl: document.getElementById('cred-lb-media'),
      titleEl: document.getElementById('cred-lb-title'),
      metaEl: document.getElementById('cred-lb-meta'),
      extraEl: document.getElementById('cred-lb-extra'),
      actionsEl: document.getElementById('cred-lb-actions'),
      closeBtn: document.getElementById('cred-lb-close'),
      prevBtn: document.getElementById('cred-lb-prev'),
      nextBtn: document.getElementById('cred-lb-next')
    };
  }

  function runSlideCleanup() {
    if (typeof slideCleanup === 'function') {
      try {
        slideCleanup();
      } catch (err) {
        console.warn('Lightbox cleanup error:', err);
      }
    }
    slideCleanup = null;
  }

  function getFocusableElements(root) {
    return Array.prototype.slice.call(
      root.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.classList.contains('hidden') && el.offsetParent !== null;
    });
  }

  function renderCurrentSlide() {
    if (!currentConfig || !Array.isArray(currentConfig.items) || currentConfig.items.length === 0) return;
    var refs = getRefs();
    if (!refs.root || !refs.mediaEl) return;

    runSlideCleanup();

    var total = currentConfig.items.length;
    currentIndex = ((currentIndex % total) + total) % total;
    var item = currentConfig.items[currentIndex];

    // Clear previous slide content cleanly
    refs.mediaEl.innerHTML = '';
    if (refs.extraEl) {
      refs.extraEl.innerHTML = '';
      refs.extraEl.classList.add('hidden');
    }
    if (refs.actionsEl) refs.actionsEl.innerHTML = '';
    if (refs.metaEl) {
      refs.metaEl.textContent = '';
      refs.metaEl.classList.add('hidden');
    }
    if (refs.dialog) {
      refs.dialog.classList.toggle('cred-lb-dialog-project', currentConfig.variant === 'project');
    }

    if (refs.counterEl) refs.counterEl.textContent = (currentIndex + 1) + ' / ' + total;
    if (refs.prevBtn) refs.prevBtn.classList.toggle('hidden', total <= 1);
    if (refs.nextBtn) refs.nextBtn.classList.toggle('hidden', total <= 1);

    if (typeof currentConfig.renderSlide === 'function') {
      var cleanup = currentConfig.renderSlide(item, currentIndex, total, refs);
      if (typeof cleanup === 'function') slideCleanup = cleanup;
    }
  }

  function stepSlide(delta) {
    if (!isOpenFlag || !currentConfig || !currentConfig.items || currentConfig.items.length <= 1) return;
    currentIndex += delta;
    renderCurrentSlide();
  }

  function finishClose(fromPopstate) {
    if (!isOpenFlag) return;
    var refs = getRefs();
    var onClose = currentConfig && currentConfig.onClose;

    isOpenFlag = false;
    runSlideCleanup();

    if (refs.root) {
      refs.root.classList.add('hidden');
      refs.root.setAttribute('aria-hidden', 'true');
    }
    if (refs.mediaEl) refs.mediaEl.innerHTML = '';
    if (refs.extraEl) {
      refs.extraEl.innerHTML = '';
      refs.extraEl.classList.add('hidden');
    }
    if (refs.actionsEl) refs.actionsEl.innerHTML = '';
    if (refs.dialog) refs.dialog.classList.remove('cred-lb-dialog-project');

    document.body.classList.remove('cred-lightbox-open');

    // Keep body scroll locked if any expanded portal is still open underneath
    var portalOpen =
      document.body.classList.contains('portal-overlay-open') ||
      document.body.classList.contains('projects-portal-open');
    if (!portalOpen) {
      document.body.style.overflow = previousBodyOverflow;
    }

    if (!fromPopstate && pushedHistory) {
      pushedHistory = false;
      ignoreNextPopstate = true;
      try {
        history.back();
      } catch (err) {
        ignoreNextPopstate = false;
      }
    } else if (fromPopstate) {
      pushedHistory = false;
    }

    currentConfig = null;

    if (typeof onClose === 'function') {
      try { onClose(); } catch (err) { console.warn(err); }
    }

    var focusTarget = lastTriggerEl;
    lastTriggerEl = null;
    if (focusTarget && typeof focusTarget.focus === 'function' && document.contains(focusTarget)) {
      requestAnimationFrame(function () {
        focusTarget.focus();
      });
    }
  }

  function bindGlobalEvents() {
    if (bound) return;
    var refs = getRefs();
    if (!refs.root) return;
    bound = true;

    if (refs.closeBtn) {
      refs.closeBtn.addEventListener('click', function () {
        finishClose(false);
      });
    }
    if (refs.prevBtn) {
      refs.prevBtn.addEventListener('click', function () {
        stepSlide(-1);
      });
    }
    if (refs.nextBtn) {
      refs.nextBtn.addEventListener('click', function () {
        stepSlide(1);
      });
    }
    if (refs.backdrop) {
      refs.backdrop.addEventListener('click', function (e) {
        if (e.target === refs.backdrop) finishClose(false);
      });
    }

    // Capture phase so Escape closes ONLY the lightbox when stacked over the portal
    document.addEventListener('keydown', function (e) {
      if (!isOpenFlag) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishClose(false);
        return;
      }

      var tag = (document.activeElement && document.activeElement.tagName) || '';
      var isField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (!isField && e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        stepSlide(-1);
        return;
      }
      if (!isField && e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        stepSlide(1);
        return;
      }
      if (e.key === 'Tab') {
        var focusable = getFocusableElements(refs.root);
        if (focusable.length === 0) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }, true);

    // Browser / Android Back button closes only the lightbox first
    window.addEventListener('popstate', function (e) {
      if (ignoreNextPopstate) {
        ignoreNextPopstate = false;
        e.stopImmediatePropagation();
        return;
      }
      if (isOpenFlag) {
        e.stopImmediatePropagation();
        finishClose(true);
      }
    }, true);

    // Safe touch swipe: ignores video controls, interactive buttons/links, and vertical scrolls
    var touchStartX = 0;
    var touchStartY = 0;
    var trackingTouch = false;

    refs.root.addEventListener('touchstart', function (e) {
      if (!isOpenFlag || !e.touches || e.touches.length !== 1) return;
      var target = e.target;
      if (
        target &&
        target.closest &&
        target.closest('video, .lb-video-controls, [data-no-swipe], button, a, input, select, textarea')
      ) {
        trackingTouch = false;
        return;
      }
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      trackingTouch = true;
    }, { passive: true });

    refs.root.addEventListener('touchend', function (e) {
      if (!isOpenFlag || !trackingTouch || !e.changedTouches || e.changedTouches.length !== 1) return;
      trackingTouch = false;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      // Require clear horizontal swipe so vertical scrolling inside details never collides
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        stepSlide(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    refs.root.addEventListener('touchcancel', function () {
      trackingTouch = false;
    }, { passive: true });
  }

  function openLightbox(config) {
    if (!config || !Array.isArray(config.items) || config.items.length === 0) return;
    bindGlobalEvents();

    var refs = getRefs();
    if (!refs.root || !refs.mediaEl) return;

    var wasAlreadyOpen = isOpenFlag;
    if (typeof config.onOpen === 'function') {
      try { config.onOpen(); } catch (err) { console.warn(err); }
    }

    currentConfig = config;
    currentIndex = typeof config.index === 'number' ? config.index : 0;
    lastTriggerEl = config.triggerEl || document.activeElement;
    isOpenFlag = true;

    if (!wasAlreadyOpen) {
      var portalAlreadyOpen =
        document.body.classList.contains('portal-overlay-open') ||
        document.body.classList.contains('projects-portal-open');
      if (!portalAlreadyOpen) {
        previousBodyOverflow = document.body.style.overflow;
      }
      document.body.style.overflow = 'hidden';
      document.body.classList.add('cred-lightbox-open');

      try {
        history.pushState({ __portfolioOverlay: 'lightbox' }, '');
        pushedHistory = true;
      } catch (err) {
        pushedHistory = false;
      }
    }

    refs.root.setAttribute('aria-label', config.ariaLabel || 'Media preview');
    if (refs.closeBtn) {
      refs.closeBtn.setAttribute('aria-label', config.closeLabel || 'Close preview');
    }

    renderCurrentSlide();
    refs.root.classList.remove('hidden');
    refs.root.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(function () {
      if (refs.closeBtn) refs.closeBtn.focus();
    });
  }

  window.SharedLightbox = {
    open: openLightbox,
    close: function () { finishClose(false); },
    isOpen: function () { return isOpenFlag; }
  };
})();
