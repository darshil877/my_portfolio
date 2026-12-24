/* ==========================================================================
   Certifications & Credentials Renderer (certifications.js)
   --------------------------------------------------------------------------
   Reads window.CERTIFICATIONS_DATA from certifications-data.js (no fetch),
   calculates every count automatically, and uses window.SharedLightbox.
   ========================================================================== */
(function () {
  'use strict';

  function isSafeUrl(url) {
    if (typeof url !== 'string') return false;
    return /^https?:\/\//i.test(url.trim());
  }

  function hasPath(path) {
    return typeof path === 'string' && path.trim().length > 0;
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
    return (
      String(title || 'credential')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'credential'
    ) + '.pdf';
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
    if (!hasPath(src)) {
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
      if (img.parentNode) img.parentNode.replaceChild(placeholder, img);
    }, { once: true });

    container.appendChild(img);
    return img;
  }

  function openCredentialLightbox(orderedItems, index, triggerEl) {
    if (!window.SharedLightbox) return;

    window.SharedLightbox.open({
      items: orderedItems,
      index: index,
      triggerEl: triggerEl,
      variant: 'credential',
      ariaLabel: 'Credential preview',
      closeLabel: 'Close credential preview',
      onOpen: function () {
        if (typeof window.__pausePortfolioVideos === 'function') {
          window.__pausePortfolioVideos();
        }
      },
      renderSlide: function (item, _idx, _total, refs) {
        var isBadge = item.type === 'badge';
        var altText = item.title
          ? item.title + (item.issuer ? (isBadge ? ' badge from ' : ' certificate from ') + item.issuer : '')
          : (isBadge ? 'Digital badge' : 'Certificate preview');

        var shapeClass = isBadge
          ? ' cred-lb-img-badge cred-lb-img-' + (item.shape || 'square')
          : ' cred-lb-img-cert';
        attachImageWithFallback(refs.mediaEl, item.image, altText, 'cred-lb-img' + shapeClass, isBadge, true);

        if (refs.typeEl) refs.typeEl.textContent = isBadge ? 'Badge' : 'Certificate';
        if (refs.titleEl) refs.titleEl.textContent = item.title || 'Untitled Credential';

        var metaText = buildMetaText(item);
        if (refs.metaEl) {
          refs.metaEl.textContent = metaText;
          refs.metaEl.classList.toggle('hidden', !metaText);
        }

        if (refs.actionsEl) {
          if (isSafeUrl(item.verify)) {
            var verifyLink = document.createElement('a');
            verifyLink.href = item.verify.trim();
            verifyLink.target = '_blank';
            verifyLink.rel = 'noopener noreferrer';
            verifyLink.className = 'cred-btn cred-btn-primary';
            verifyLink.innerHTML =
              '<span>Verify Credential</span>' +
              '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">' +
              '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>' +
              '</svg>';
            refs.actionsEl.appendChild(verifyLink);
          }

          if (hasPath(item.pdf)) {
            var downloadLink = document.createElement('a');
            downloadLink.href = item.pdf.trim();
            downloadLink.setAttribute('download', getDownloadFilename(item.pdf, item.title));
            downloadLink.className = 'cred-btn cred-btn-ghost';
            downloadLink.innerHTML =
              '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">' +
              '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>' +
              '</svg><span>Download PDF</span>';
            refs.actionsEl.appendChild(downloadLink);
          }
        }
      }
    });
  }

  function updateCredentialCounts(certificatesCount, badgesCount) {
    var total = certificatesCount + badgesCount;

    var certsCountEl = document.getElementById('certificates-count');
    var badgesCountEl = document.getElementById('badges-count');
    var totalCountEl = document.getElementById('credentials-total-count');
    var certsLabelEl = document.getElementById('certificates-label');
    var badgesLabelEl = document.getElementById('badges-label');

    if (certsCountEl) certsCountEl.textContent = String(certificatesCount);
    if (badgesCountEl) badgesCountEl.textContent = String(badgesCount);
    if (totalCountEl) totalCountEl.textContent = String(total);
    if (certsLabelEl) certsLabelEl.textContent = certificatesCount === 1 ? 'Certificate' : 'Certificates';
    if (badgesLabelEl) badgesLabelEl.textContent = badgesCount === 1 ? 'Badge' : 'Badges';

    // Also update any element tagged with data-cred-count="total|certificates|badges"
    document.querySelectorAll('[data-cred-count]').forEach(function (el) {
      var kind = el.getAttribute('data-cred-count');
      if (kind === 'certificates') el.textContent = String(certificatesCount);
      else if (kind === 'badges') el.textContent = String(badgesCount);
      else if (kind === 'total') el.textContent = String(total);
    });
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
    var emptyEl = document.getElementById('credentials-empty');

    if (!certsGrid || !badgesRow) return;

    var certificates = [];
    var badges = [];
    items.forEach(function (item) {
      if (item.type === 'certificate') certificates.push(item);
      else badges.push(item);
    });

    var orderedItems = certificates.concat(badges);

    // Calculate every displayed count strictly from CERTIFICATIONS_DATA
    updateCredentialCounts(certificates.length, badges.length);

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

      var thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'cred-cert-thumb';
      thumbBtn.setAttribute('aria-label', 'View certificate: ' + (item.title || 'Untitled'));
      thumbBtn.addEventListener('click', function () {
        openCredentialLightbox(orderedItems, globalIndex, thumbBtn);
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
        openCredentialLightbox(orderedItems, globalIndex, viewBtn);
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
        openCredentialLightbox(orderedItems, globalIndex, trigger);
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
      setOpen(drawer.classList.contains('hidden'));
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
