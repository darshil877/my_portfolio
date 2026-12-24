/* ==========================================================================
   Certifications & Credentials Renderer + Accessible Lightbox
   --------------------------------------------------------------------------
   Reads window.CERTIFICATIONS_DATA from certifications-data.js (no fetch),
   so it works both on Netlify and when opening index.html directly locally.
   ========================================================================== */
(function () {
  'use strict';

  function isSafeUrl(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed);
  }

  function isSafeLocalOrRemotePath(path) {
    if (typeof path !== 'string') return false;
    return path.trim().length > 0;
  }

  function buildMetaText(item) {
    var parts = [];
    if (item.issuer && String(item.issuer).trim()) parts.push(String(item.issuer).trim());
    if (item.date && String(item.date).trim()) parts.push(String(item.date).trim());
    return parts.join(' \u00B7 ');
  }

  function getDownloadFilename(pdfPath, title) {
    if (pdfPath) {
      var clean = String(pdfPath).split('?')[0].split('#')[0];
      var last = clean.substring(clean.lastIndexOf('/') + 1);
      if (last && /\.pdf$/i.test(last)) return last;
    }
    return (String(title || 'credential').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'credential') + '.pdf';
  }

  function createPlaceholderElement(title, isBadge) {
    var box = document.createElement('div');
    box.className = 'cred-placeholder' + (isBadge ? ' cred-placeholder-badge' : '');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', (title ? title + ' — ' : '') + 'Preview image unavailable');

    var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.6');
    icon.setAttribute('aria-hidden', 'true');
    icon.className = 'cred-placeholder-icon';
    icon.innerHTML =
      '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M12 3l7.5 3v6c0 4.5-3.1 7.9-7.5 9-4.4-1.1-7.5-4.5-7.5-9V6L12 3z" />';

    var label = document.createElement('span');
    label.className = 'cred-placeholder-text';
    label.textContent = isBadge ? 'Badge' : 'Preview unavailable';

    box.appendChild(icon);
    box.appendChild(label);
    return box;
  }

  function attachImageWithFallback(container, src, alt, className, isBadge, eager) {
    if (!isSafeLocalOrRemotePath(src)) {
      container.appendChild(createPlaceholderElement(alt, isBadge));
      return null;
    }

    var img = document.createElement('img');
    img.src = src.trim();
    img.alt = alt || (isBadge ? 'Digital badge' : 'Certificate preview');
    img.className = className;
    if (!eager) {
      img.loading = 'lazy';
      img.decoding = 'async';
    }

    img.addEventListener('load', function () {
      container.classList.add('is-loaded');
    }, { once: true });

    img.addEventListener('error', function () {
      container.classList.add('is-loaded');
      var placeholder = createPlaceholderElement(alt, isBadge);
      if (img.parentNode) {
        img.parentNode.replaceChild(placeholder, img);
      }
    }, { once: true });

    container.appendChild(img);
    return img;
  }

  function initCertifications() {
    var rawData = Array.isArray(window.CERTIFICATIONS_DATA) ? window.CERTIFICATIONS_DATA : [];
    var items = rawData.filter(function (entry) {
      return entry && typeof entry === 'object' && (entry.type === 'certificate' || entry.type === 'badge');
    });

    var certsGrid = document.getElementById('certificates-grid');
    var certsBlock = document.getElementById('certificates-subsection');
    var badgesRow = document.getElementById('badges-row');
    var badgesBlock = document.getElementById('badges-subsection');
    var certsCountEl = document.getElementById('certificates-count');
    var badgesCountEl = document.getElementById('badges-count');
    var totalCountEl = document.getElementById('credentials-total-count');
    var emptyEl = document.getElementById('credentials-empty');

    if (!certsGrid || !badgesRow) return;

    var certificates = [];
    var badges = [];
    items.forEach(function (item) {
      if (item.type === 'certificate') certificates.push(item);
      else badges.push(item);
    });

    // Keep lightbox ordering consistent with rendered page order:
    // certificates first (in file order), then badges (in file order).
    var orderedItems = certificates.concat(badges);

    // Update automatic counts
    if (certsCountEl) certsCountEl.textContent = String(certificates.length);
    if (badgesCountEl) badgesCountEl.textContent = String(badges.length);
    if (totalCountEl) totalCountEl.textContent = String(orderedItems.length);

    if (emptyEl) emptyEl.classList.toggle('hidden', orderedItems.length > 0);
    if (certsBlock) certsBlock.classList.toggle('hidden', certificates.length === 0);
    if (badgesBlock) badgesBlock.classList.toggle('hidden', badges.length === 0);

    certsGrid.innerHTML = '';
    badgesRow.innerHTML = '';

    // ---- Render Certificate Cards ----
    certificates.forEach(function (item, localIdx) {
      var globalIndex = localIdx;
      var card = document.createElement('article');
      card.className = 'cred-cert-card group';

      // Clickable thumbnail button opens lightbox
      var thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'cred-cert-thumb';
      thumbBtn.setAttribute('aria-label', 'View certificate: ' + (item.title || 'Untitled'));
      thumbBtn.addEventListener('click', function () {
        openLightbox(globalIndex, thumbBtn);
      });

      var altText = item.title
        ? item.title + (item.issuer ? ' certificate from ' + item.issuer : '')
        : 'Certificate preview';
      attachImageWithFallback(thumbBtn, item.image, altText, 'cred-cert-img', false, false);

      var zoomHint = document.createElement('span');
      zoomHint.className = 'cred-cert-zoom-hint';
      zoomHint.setAttribute('aria-hidden', 'true');
      zoomHint.textContent = 'Preview';
      thumbBtn.appendChild(zoomHint);

      card.appendChild(thumbBtn);

      // Card body
      var body = document.createElement('div');
      body.className = 'cred-cert-body';

      var titleEl = document.createElement('h4');
      titleEl.className = 'cred-cert-title';
      titleEl.textContent = item.title || 'Untitled Certificate';
      body.appendChild(titleEl);

      var metaText = buildMetaText(item);
      if (metaText) {
        var metaEl = document.createElement('p');
        metaEl.className = 'cred-cert-meta';
        metaEl.textContent = metaText;
        body.appendChild(metaEl);
      }

      // Action buttons (min 44px tall)
      var actions = document.createElement('div');
      actions.className = 'cred-cert-actions';

      var viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'cred-btn cred-btn-primary';
      viewBtn.setAttribute('aria-label', 'View ' + (item.title || 'certificate'));
      viewBtn.innerHTML =
        '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>' +
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>' +
        '</svg><span>View</span>';
      viewBtn.addEventListener('click', function () {
        openLightbox(globalIndex, viewBtn);
      });
      actions.appendChild(viewBtn);

      if (isSafeUrl(item.verify)) {
        var verifyLink = document.createElement('a');
        verifyLink.href = item.verify.trim();
        verifyLink.target = '_blank';
        verifyLink.rel = 'noopener noreferrer';
        verifyLink.className = 'cred-btn cred-btn-ghost';
        verifyLink.setAttribute('aria-label', 'Verify ' + (item.title || 'certificate') + ' (opens in new tab)');
        verifyLink.innerHTML =
          '<span>Verify</span>' +
          '<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">' +
          '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>' +
          '</svg>';
        actions.appendChild(verifyLink);
      }

      body.appendChild(actions);
      card.appendChild(body);
      certsGrid.appendChild(card);
    });

    // ---- Render Badges Row ----
    badges.forEach(function (item, localIdx) {
      var globalIndex = certificates.length + localIdx;
      var shape = (item.shape === 'circle' || item.shape === 'wide') ? item.shape : 'square';

      var wrapper = document.createElement('div');
      wrapper.className = 'cred-badge-item cred-badge-shape-' + shape;

      var trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'cred-badge-btn cred-badge-tile-' + shape;
      trigger.setAttribute('aria-label', (item.title || 'Badge') + (item.issuer ? ' — ' + item.issuer : ''));
      trigger.setAttribute('title', item.title || 'View badge');
      trigger.addEventListener('click', function () {
        openLightbox(globalIndex, trigger);
      });

      var altText = item.title
        ? item.title + (item.issuer ? ' badge from ' + item.issuer : '')
        : 'Digital badge';
      attachImageWithFallback(trigger, item.image, altText, 'cred-badge-img', true, false);

      var caption = document.createElement('span');
      caption.className = 'cred-badge-caption';
      caption.textContent = item.title || 'Badge';

      wrapper.appendChild(trigger);
      wrapper.appendChild(caption);
      badgesRow.appendChild(wrapper);
    });

    // ---- Accessible Lightbox ----
    var lightbox = document.getElementById('cred-lightbox');
    var lbBackdrop = document.getElementById('cred-lightbox-backdrop');
    var lbMedia = document.getElementById('cred-lb-media');
    var lbType = document.getElementById('cred-lb-type');
    var lbCounter = document.getElementById('cred-lb-counter');
    var lbTitle = document.getElementById('cred-lb-title');
    var lbMeta = document.getElementById('cred-lb-meta');
    var lbVerify = document.getElementById('cred-lb-verify');
    var lbDownload = document.getElementById('cred-lb-download');
    var lbClose = document.getElementById('cred-lb-close');
    var lbPrev = document.getElementById('cred-lb-prev');
    var lbNext = document.getElementById('cred-lb-next');

    if (!lightbox || !lbMedia) return;

    var currentIndex = 0;
    var lastTriggerEl = null;
    var isOpen = false;
    var previousBodyOverflow = '';

    function getFocusableElements() {
      return Array.prototype.slice.call(
        lightbox.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) {
        return !el.classList.contains('hidden') && el.offsetParent !== null;
      });
    }

    function renderSlide(index) {
      if (orderedItems.length === 0) return;
      currentIndex = (index + orderedItems.length) % orderedItems.length;
      var item = orderedItems[currentIndex];

      lbMedia.innerHTML = '';
      var isBadge = item.type === 'badge';
      var altText = item.title
        ? item.title + (item.issuer ? (isBadge ? ' badge from ' : ' certificate from ') + item.issuer : '')
        : (isBadge ? 'Digital badge' : 'Certificate preview');

      var shapeClass = isBadge ? ' cred-lb-img-badge cred-lb-img-' + (item.shape || 'square') : ' cred-lb-img-cert';
      attachImageWithFallback(lbMedia, item.image, altText, 'cred-lb-img' + shapeClass, isBadge, true);

      if (lbType) lbType.textContent = isBadge ? 'Badge' : 'Certificate';
      if (lbCounter) lbCounter.textContent = (currentIndex + 1) + ' / ' + orderedItems.length;
      if (lbTitle) lbTitle.textContent = item.title || 'Untitled Credential';

      var metaText = buildMetaText(item);
      if (lbMeta) {
        lbMeta.textContent = metaText;
        lbMeta.classList.toggle('hidden', !metaText);
      }

      if (lbVerify) {
        if (isSafeUrl(item.verify)) {
          lbVerify.href = item.verify.trim();
          lbVerify.classList.remove('hidden');
        } else {
          lbVerify.removeAttribute('href');
          lbVerify.classList.add('hidden');
        }
      }

      if (lbDownload) {
        if (isSafeLocalOrRemotePath(item.pdf)) {
          lbDownload.href = item.pdf.trim();
          lbDownload.setAttribute('download', getDownloadFilename(item.pdf, item.title));
          lbDownload.classList.remove('hidden');
        } else {
          lbDownload.removeAttribute('href');
          lbDownload.classList.add('hidden');
        }
      }

      var showNav = orderedItems.length > 1;
      if (lbPrev) lbPrev.classList.toggle('hidden', !showNav);
      if (lbNext) lbNext.classList.toggle('hidden', !showNav);
    }

    function openLightbox(index, triggerEl) {
      if (orderedItems.length === 0) return;
      lastTriggerEl = triggerEl || document.activeElement;
      isOpen = true;
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.body.classList.add('cred-lightbox-open');

      renderSlide(index);
      lightbox.classList.remove('hidden');
      lightbox.setAttribute('aria-hidden', 'false');

      // Move focus to close button for immediate keyboard control
      requestAnimationFrame(function () {
        if (lbClose) lbClose.focus();
      });
    }

    function closeLightbox() {
      if (!isOpen) return;
      isOpen = false;
      lightbox.classList.add('hidden');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = previousBodyOverflow;
      document.body.classList.remove('cred-lightbox-open');

      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
      lastTriggerEl = null;
    }

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', function () { renderSlide(currentIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { renderSlide(currentIndex + 1); });

    // Close when clicking outside dialog card
    if (lbBackdrop) {
      lbBackdrop.addEventListener('click', function (e) {
        if (e.target === lbBackdrop) closeLightbox();
      });
    }

    // Keyboard: Esc, ArrowLeft, ArrowRight, and Tab focus trap
    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderSlide(currentIndex - 1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderSlide(currentIndex + 1);
        return;
      }
      if (e.key === 'Tab') {
        var focusable = getFocusableElements();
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
    });

    // Touch swipe left/right inside lightbox preview
    var touchStartX = 0;
    var touchStartY = 0;
    var trackingTouch = false;

    lightbox.addEventListener('touchstart', function (e) {
      if (!isOpen || !e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      trackingTouch = true;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
      if (!isOpen || !trackingTouch || !e.changedTouches || e.changedTouches.length !== 1) return;
      trackingTouch = false;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) renderSlide(currentIndex + 1);
        else renderSlide(currentIndex - 1);
      }
    }, { passive: true });
  }

  // ---- Mobile Navigation Drawer Toggle ----
  function initMobileNav() {
    var toggleBtn = document.getElementById('mobile-nav-toggle');
    var drawer = document.getElementById('mobile-nav-drawer');
    if (!toggleBtn || !drawer) return;

    var openIcon = toggleBtn.querySelector('.nav-icon-open');
    var closeIcon = toggleBtn.querySelector('.nav-icon-close');

    function setOpen(open) {
      drawer.classList.toggle('hidden', !open);
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (openIcon) openIcon.classList.toggle('hidden', open);
      if (closeIcon) closeIcon.classList.toggle('hidden', !open);
    }

    toggleBtn.addEventListener('click', function () {
      var isHidden = drawer.classList.contains('hidden');
      setOpen(isHidden);
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  function boot() {
    initCertifications();
    initMobileNav();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
