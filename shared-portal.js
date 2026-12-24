/* ==========================================================================
   Shared Expanded Portal Controller (shared-portal.js)
   --------------------------------------------------------------------------
   Reusable full-screen overlay portal for:
     - All Projects portal (app.js)
     - All Certificates portal (certifications.js)
     - All Badges portal (certifications.js)

   Handles smooth fade + slide-up transition, scroll locking, exact scroll
   position restoration, WhatsApp FAB hiding, Escape & Back button stacking
   with SharedLightbox, and focus management.
   Classic script so it works over both http(s) and local file://.
   ========================================================================== */
(function () {
  'use strict';

  var openPortals = new Set();
  var ignorePopstateCount = 0;

  function syncPortalBodyClass() {
    var hasAny = openPortals.size > 0;
    document.body.classList.toggle('portal-overlay-open', hasAny);
    document.body.classList.toggle('projects-portal-open', hasAny);
  }

  function createPortalController(options) {
    var portal = options && options.portalEl;
    var closeBtn = options && options.closeBtnEl;
    var backdrop = options && options.backdropEl;
    var scrollContainer = options && options.scrollEl;
    var portalId = (options && options.id) || (portal && portal.id) || 'portal';

    if (!portal || !closeBtn) return null;

    var isOpen = false;
    var savedScrollY = 0;
    var lastTriggerEl = null;
    var pushedHistory = false;
    var closeTimer = null;

    function open(triggerEl, onBeforeOpen) {
      if (isOpen) return;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }

      lastTriggerEl = triggerEl || document.activeElement;
      savedScrollY = window.scrollY || window.pageYOffset || 0;
      isOpen = true;

      if (openPortals.size === 0) {
        document.body.style.overflow = 'hidden';
      }
      openPortals.add(portalId);
      syncPortalBodyClass();

      if (typeof onBeforeOpen === 'function') {
        try { onBeforeOpen(); } catch (err) { console.warn('Portal onBeforeOpen error:', err); }
      }

      portal.classList.remove('hidden');
      portal.setAttribute('aria-hidden', 'false');
      if (scrollContainer) scrollContainer.scrollTop = 0;

      try {
        history.pushState({ __portfolioOverlay: 'portal', portalId: portalId }, '');
        pushedHistory = true;
      } catch (err) {
        pushedHistory = false;
      }

      requestAnimationFrame(function () {
        portal.classList.add('is-open');
        if (closeBtn && typeof closeBtn.focus === 'function') {
          closeBtn.focus();
        }
      });
    }

    function close(fromPopstate) {
      if (!isOpen) return;
      isOpen = false;

      portal.classList.remove('is-open');
      portal.setAttribute('aria-hidden', 'true');

      if (typeof options.onClosing === 'function') {
        try { options.onClosing(); } catch (err) { console.warn('Portal onClosing error:', err); }
      }

      if (!fromPopstate && pushedHistory) {
        pushedHistory = false;
        ignorePopstateCount++;
        try {
          history.back();
        } catch (err) {
          ignorePopstateCount = Math.max(0, ignorePopstateCount - 1);
        }
      } else if (fromPopstate) {
        pushedHistory = false;
      }

      var triggerToRestore = lastTriggerEl;
      lastTriggerEl = null;

      closeTimer = setTimeout(function () {
        closeTimer = null;
        portal.classList.add('hidden');
        if (typeof options.onClosed === 'function') {
          try { options.onClosed(); } catch (err) { console.warn('Portal onClosed error:', err); }
        }

        openPortals.delete(portalId);
        syncPortalBodyClass();

        var lightboxOpen = window.SharedLightbox && window.SharedLightbox.isOpen();
        if (openPortals.size === 0 && !lightboxOpen) {
          document.body.style.overflow = '';
        }

        window.scrollTo({ top: savedScrollY, behavior: 'instant' });

        if (triggerToRestore && typeof triggerToRestore.focus === 'function' && document.contains(triggerToRestore)) {
          triggerToRestore.focus();
        }
      }, 240);
    }

    closeBtn.addEventListener('click', function () {
      close(false);
    });

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        close(false);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !isOpen) return;
      if (window.SharedLightbox && window.SharedLightbox.isOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      close(false);
    });

    window.addEventListener('popstate', function (e) {
      if (ignorePopstateCount > 0) {
        ignorePopstateCount--;
        return;
      }
      // Returning from a stacked lightbox lands on this portal's history state — keep it open
      if (e.state && e.state.__portfolioOverlay === 'portal' && e.state.portalId === portalId) {
        return;
      }
      if (isOpen && !(window.SharedLightbox && window.SharedLightbox.isOpen())) {
        close(true);
      }
    });

    return {
      open: open,
      close: function () { close(false); },
      isOpen: function () { return isOpen; },
      scrollToTop: function () {
        if (scrollContainer) scrollContainer.scrollTop = 0;
      }
    };
  }

  window.SharedPortal = {
    create: createPortalController,
    hasOpenPortal: function () { return openPortals.size > 0; }
  };
})();
