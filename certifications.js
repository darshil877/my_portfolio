/* ==========================================================================
   Certifications & Credentials Renderer (certifications.js)
   --------------------------------------------------------------------------
   Reads window.CERTIFICATIONS_DATA, MAIN_CERTIFICATE_LIMIT, and
   MAIN_BADGE_LIMIT from certifications-data.js (no fetch).
   Uses window.SharedPortal for separate "All Certificates" and "All Badges"
   views and window.SharedLightbox scoped strictly to the clicked group.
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

  function parseLimit(value, fallback) {
    return typeof value === 'number' && isFinite(value) && value >= 0
      ? Math.floor(value)
      : fallback;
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

  function openGroupLightbox(groupItems, index, triggerEl, groupKind) {
    if (!window.SharedLightbox || !Array.isArray(groupItems) || groupItems.length === 0) return;

    var isBadgeGroup = groupKind === 'badge';

    window.SharedLightbox.open({
      items: groupItems,
      index: index,
      triggerEl: triggerEl,
      variant: 'credential',
      ariaLabel: isBadgeGroup ? 'Badge preview' : 'Certificate preview',
      closeLabel: isBadgeGroup ? 'Close badge preview' : 'Close certificate preview',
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
        if (refs.titleEl) refs.titleEl.textContent = item.title || (isBadge ? 'Untitled Badge' : 'Untitled Certificate');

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

  function createCertificateCard(item, listForLightbox, idx) {
    var card = document.createElement('article');
    card.className = 'cred-cert-card group';

    var thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'cred-cert-thumb';
    thumbBtn.setAttribute('aria-label', 'View certificate: ' + (item.title || 'Untitled'));
    thumbBtn.addEventListener('click', function () {
      openGroupLightbox(listForLightbox, idx, thumbBtn, 'certificate');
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
      openGroupLightbox(listForLightbox, idx, viewBtn, 'certificate');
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
    return card;
  }

  function createBadgeItem(item, listForLightbox, idx) {
    var shape = (item.shape === 'circle' || item.shape === 'wide') ? item.shape : 'square';

    var wrapper = document.createElement('div');
    wrapper.className = 'cred-badge-item cred-badge-shape-' + shape;

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cred-badge-btn cred-badge-tile-' + shape;
    trigger.setAttribute('aria-label', (item.title || 'Badge') + (item.issuer ? ' — ' + item.issuer : ''));
    trigger.setAttribute('title', item.title || 'View badge');
    trigger.addEventListener('click', function () {
      openGroupLightbox(listForLightbox, idx, trigger, 'badge');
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
    return wrapper;
  }

  function updateCredentialCounts(certificatesCount, badgesCount) {
    var total = certificatesCount + badgesCount;
    var certsLabel = certificatesCount === 1 ? 'Certificate' : 'Certificates';
    var badgesLabel = badgesCount === 1 ? 'Badge' : 'Badges';

    var certsLabelEl = document.getElementById('certificates-label');
    var badgesLabelEl = document.getElementById('badges-label');
    var certsPortalLabelEl = document.getElementById('certificates-portal-label');
    var badgesPortalLabelEl = document.getElementById('badges-portal-label');

    if (certsLabelEl) certsLabelEl.textContent = certsLabel;
    if (badgesLabelEl) badgesLabelEl.textContent = badgesLabel;
    if (certsPortalLabelEl) certsPortalLabelEl.textContent = certsLabel;
    if (badgesPortalLabelEl) badgesPortalLabelEl.textContent = badgesLabel;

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

    var moreCertsWrap = document.getElementById('view-more-certificates-wrap');
    var moreCertsBtn = document.getElementById('view-more-certificates');
    var moreBadgesWrap = document.getElementById('view-more-badges-wrap');
    var moreBadgesBtn = document.getElementById('view-more-badges');

    if (!certsGrid || !badgesRow) return;

    var certificates = [];
    var badges = [];
    items.forEach(function (item) {
      if (item.type === 'certificate') certificates.push(item);
      else badges.push(item);
    });

    var certLimit = parseLimit(window.MAIN_CERTIFICATE_LIMIT, certificates.length);
    var badgeLimit = parseLimit(window.MAIN_BADGE_LIMIT, badges.length);

    var mainCertificates = certificates.slice(0, certLimit);
    var mainBadges = badges.slice(0, badgeLimit);

    // Totals always include hidden items
    updateCredentialCounts(certificates.length, badges.length);

    if (emptyEl) emptyEl.classList.toggle('hidden', certificates.length + badges.length > 0);
    if (certsBlock) certsBlock.classList.toggle('hidden', certificates.length === 0);
    if (badgesBlock) badgesBlock.classList.toggle('hidden', badges.length === 0);

    // Render main section groups separately
    certsGrid.innerHTML = '';
    mainCertificates.forEach(function (item, idx) {
      certsGrid.appendChild(createCertificateCard(item, mainCertificates, idx));
    });

    badgesRow.innerHTML = '';
    mainBadges.forEach(function (item, idx) {
      badgesRow.appendChild(createBadgeItem(item, mainBadges, idx));
    });

    // Show each "View More" button only when its group exceeds its limit
    if (moreCertsWrap) {
      moreCertsWrap.classList.toggle('hidden', certificates.length <= certLimit);
    }
    if (moreBadgesWrap) {
      moreBadgesWrap.classList.toggle('hidden', badges.length <= badgeLimit);
    }

    // Wire separate All Certificates portal (reuses SharedPortal)
    if (window.SharedPortal && moreCertsBtn) {
      var certsPortalGrid = document.getElementById('certificates-portal-grid');
      var certsPortal = window.SharedPortal.create({
        id: 'certificates-portal',
        portalEl: document.getElementById('certificates-portal'),
        closeBtnEl: document.getElementById('certificates-portal-close'),
        backdropEl: document.getElementById('certificates-portal-backdrop'),
        scrollEl: document.getElementById('certificates-portal-scroll'),
        onClosed: function () {
          if (certsPortalGrid) certsPortalGrid.innerHTML = '';
        }
      });

      if (certsPortal && certsPortalGrid) {
        moreCertsBtn.addEventListener('click', function () {
          certsPortal.open(moreCertsBtn, function () {
            if (typeof window.__pausePortfolioVideos === 'function') {
              window.__pausePortfolioVideos();
            }
            certsPortalGrid.innerHTML = '';
            certificates.forEach(function (item, idx) {
              certsPortalGrid.appendChild(createCertificateCard(item, certificates, idx));
            });
          });
        });
      }
    }

    // Wire separate All Badges portal (reuses SharedPortal)
    if (window.SharedPortal && moreBadgesBtn) {
      var badgesPortalRow = document.getElementById('badges-portal-row');
      var badgesPortal = window.SharedPortal.create({
        id: 'badges-portal',
        portalEl: document.getElementById('badges-portal'),
        closeBtnEl: document.getElementById('badges-portal-close'),
        backdropEl: document.getElementById('badges-portal-backdrop'),
        scrollEl: document.getElementById('badges-portal-scroll'),
        onClosed: function () {
          if (badgesPortalRow) badgesPortalRow.innerHTML = '';
        }
      });

      if (badgesPortal && badgesPortalRow) {
        moreBadgesBtn.addEventListener('click', function () {
          badgesPortal.open(moreBadgesBtn, function () {
            if (typeof window.__pausePortfolioVideos === 'function') {
              window.__pausePortfolioVideos();
            }
            badgesPortalRow.innerHTML = '';
            badges.forEach(function (item, idx) {
              badgesPortalRow.appendChild(createBadgeItem(item, badges, idx));
            });
          });
        });
      }
    }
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
