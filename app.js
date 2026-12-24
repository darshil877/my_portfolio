/* ==========================================================================
   AETHER — Premium Dynamic Web Application Architecture (app.js)
   ========================================================================== */

import { initializePremium3DScenes } from './3d-effects.js';
import { initWhatsAppContactHandler } from './app.whatsapp.js';
import { initWhatsAppFabVisibility } from './app.whatsapp-fab-check.js';

const PORTAL_CATEGORIES = ['All', 'AI & ML', 'Full-Stack', 'Client Sites', 'Hackathons'];
const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';
const HOVER_CAPABLE_QUERY = '(hover: hover) and (pointer: fine)';

function isValidHttpUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed);
}

function getSafePath(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function normalizeCategories(project) {
  if (!project || !Array.isArray(project.categories)) return [];
  return project.categories
    .map((c) => String(c || '').trim())
    .filter(Boolean);
}

/* --------------------------------------------------------------------------
   VIDEO LIFECYCLE & PERFORMANCE CONTROLLER
   -------------------------------------------------------------------------- */
const activeGridVideos = new Set();
let videoVisibilityObserver = null;

function stopAndUnloadVideo(video) {
  if (!video) return;
  try { video.pause(); } catch {}
  try { video.currentTime = 0; } catch {}
  try {
    video.removeAttribute('src');
    video.load();
  } catch {}
  try { video.remove(); } catch {}
}

function pauseAndUnloadGridVideoForCard(card) {
  if (!card) return;
  const viewport = card.querySelector('.video-preview-viewport');
  if (!viewport) return;

  viewport.style.opacity = '0';
  viewport.classList.remove('opacity-100');
  viewport.classList.add('opacity-0');

  const videos = viewport.querySelectorAll('video');
  videos.forEach((video) => {
    activeGridVideos.delete(video);
    stopAndUnloadVideo(video);
  });
  viewport.innerHTML = '';
}

function pauseAllPortfolioVideos({ includeHero = false } = {}) {
  // Unload all active hover preview videos in cards
  document.querySelectorAll('.project-card').forEach((card) => {
    pauseAndUnloadGridVideoForCard(card);
  });

  // Safety sweep for any tracked video element
  activeGridVideos.forEach((video) => {
    stopAndUnloadVideo(video);
    activeGridVideos.delete(video);
  });

  if (includeHero) {
    document.querySelectorAll('video.hero-video').forEach((heroVideo) => {
      try { heroVideo.pause(); } catch {}
    });
  }
}

function resumeHeroVideoIfVisible() {
  if (document.hidden) return;
  if (window.SharedLightbox && window.SharedLightbox.isOpen()) return;
  if (document.body.classList.contains('projects-portal-open')) return;
  document.querySelectorAll('video.hero-video').forEach((heroVideo) => {
    const p = heroVideo.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  });
}

function initGlobalVideoLifecycleGuards() {
  // Expose pause hook so credentials lightbox can also halt background videos
  window.__pausePortfolioVideos = () => pauseAllPortfolioVideos({ includeHero: true });

  // Pause when browser tab becomes hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseAllPortfolioVideos({ includeHero: true });
    } else {
      resumeHeroVideoIfVisible();
    }
  });

  // Observe cards & hero video to pause/unload videos scrolled off screen
  if ('IntersectionObserver' in window) {
    videoVisibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (el.classList.contains('hero-video')) {
          if (!entry.isIntersecting) {
            try { el.pause(); } catch {}
          } else if (!document.hidden && !(window.SharedLightbox && window.SharedLightbox.isOpen()) && !document.body.classList.contains('projects-portal-open')) {
            const p = el.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          }
          return;
        }
        if (!entry.isIntersecting && el.classList.contains('project-card')) {
          pauseAndUnloadGridVideoForCard(el);
        }
      });
    }, { threshold: 0.05 });

    document.querySelectorAll('video.hero-video').forEach((heroVideo) => {
      videoVisibilityObserver.observe(heroVideo);
    });
  }
}

/* --------------------------------------------------------------------------
   SHARED PROJECT CARD COMPONENT (used by BOTH main grid & All Projects portal)
   -------------------------------------------------------------------------- */
function createProjectMediaPlaceholder(title) {
  const placeholder = document.createElement('div');
  placeholder.className = 'project-media-placeholder';
  placeholder.setAttribute('role', 'img');
  placeholder.setAttribute('aria-label', `${title || 'Project'} preview unavailable`);
  placeholder.innerHTML = `
    <svg class="w-8 h-8 text-violet-400/80" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" d="M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"></path>
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" d="M8 13l2.5-2.5L13 13l3-3 3 3"></path>
    </svg>
    <span class="text-[11px] font-mono text-slate-400">Preview</span>
  `;
  return placeholder;
}

function attachProjectThumbnail(container, imageSrc, title, className) {
  const safeImg = getSafePath(imageSrc);
  if (!safeImg) {
    container.appendChild(createProjectMediaPlaceholder(title));
    return null;
  }

  const img = document.createElement('img');
  img.src = safeImg;
  img.alt = title ? `${title} screenshot` : 'Project screenshot';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.className = className;
  img.addEventListener('error', () => {
    if (img.parentNode) img.parentNode.replaceChild(createProjectMediaPlaceholder(title), img);
  }, { once: true });

  container.appendChild(img);
  return img;
}

function createActionLink({ href, label, variant = 'primary', iconSvg = '', ariaLabel = '' }) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = variant === 'primary'
    ? 'cred-btn cred-btn-primary project-card-action'
    : 'cred-btn cred-btn-ghost project-card-action';
  if (ariaLabel) link.setAttribute('aria-label', ariaLabel);
  link.innerHTML = `<span>${label}</span>${iconSvg}`;
  link.addEventListener('click', (e) => e.stopPropagation());
  link.addEventListener('keydown', (e) => e.stopPropagation());
  return link;
}

const EXTERNAL_ICON = `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>`;
const CODE_ICON = `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path></svg>`;

function bindDesktopHoverPreview(cardElement, videoSrc) {
  if (!cardElement || !videoSrc) return;
  const hoverCapable = window.matchMedia && window.matchMedia(HOVER_CAPABLE_QUERY).matches;
  if (!hoverCapable) return;

  const viewport = cardElement.querySelector('.video-preview-viewport');
  if (!viewport || cardElement.__projectHoverBound) return;
  cardElement.__projectHoverBound = true;

  const onEnter = () => {
    if (document.hidden) return;
    if (window.SharedLightbox && window.SharedLightbox.isOpen()) return;
    if (!videoSrc) return;

    pauseAndUnloadGridVideoForCard(cardElement);

    const videoNode = document.createElement('video');
    videoNode.muted = true;
    videoNode.loop = true;
    videoNode.playsInline = true;
    videoNode.preload = 'none';
    videoNode.src = videoSrc;
    videoNode.className = 'w-full h-full object-contain bg-black/80';

    videoNode.addEventListener('error', () => {
      pauseAndUnloadGridVideoForCard(cardElement);
    }, { once: true });

    viewport.appendChild(videoNode);
    activeGridVideos.add(videoNode);

    viewport.style.opacity = '1';
    viewport.classList.remove('opacity-0');
    viewport.classList.add('opacity-100');

    const p = videoNode.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  };

  const onLeave = () => pauseAndUnloadGridVideoForCard(cardElement);

  cardElement.addEventListener('mouseenter', onEnter);
  cardElement.addEventListener('mouseleave', onLeave);
}

function createProjectCard(project, { onOpen }) {
  const card = document.createElement('article');
  card.className =
    'group relative rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl transition-all duration-300 hover:-translate-y-1.5 overflow-hidden flex flex-col justify-between project-card cursor-pointer';
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `Preview project: ${project.title || 'Untitled project'}`);
  card.dataset.projectId = project.id || '';
  card.dataset.videoSrc = getSafePath(project.videoSrc);

  const glow = document.createElement('div');
  glow.className =
    'absolute -inset-px rounded-2xl bg-gradient-to-r from-purple-500/20 via-blue-500/20 to-fuchsia-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none -z-10';
  card.appendChild(glow);

  const topWrap = document.createElement('div');

  // Media preview viewport (no <video> created until desktop hover)
  const media = document.createElement('div');
  media.className =
    'relative w-full aspect-video bg-black/40 border-b border-white/10 overflow-hidden rounded-t-2xl project-card-media';

  attachProjectThumbnail(
    media,
    project.image,
    project.title,
    'w-full h-full object-cover object-center project-thumbnail-img transition-opacity duration-300'
  );

  const hoverViewport = document.createElement('div');
  hoverViewport.className =
    'video-preview-viewport absolute inset-0 opacity-0 transition-opacity duration-300 pointer-events-none z-20 flex items-center justify-center bg-black/90';
  media.appendChild(hoverViewport);

  const gradient = document.createElement('div');
  gradient.className =
    'absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity pointer-events-none';
  media.appendChild(gradient);

  if (getSafePath(project.videoSrc)) {
    const hoverPill = document.createElement('div');
    hoverPill.className =
      'project-hover-pill absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-[10px] font-mono tracking-widest uppercase text-violet-300 pointer-events-none';
    hoverPill.textContent = 'Hover Preview';
    media.appendChild(hoverPill);
  }

  topWrap.appendChild(media);

  // Body content
  const body = document.createElement('div');
  body.className = 'p-5 sm:p-6 space-y-3';

  const titleNode = document.createElement('h3');
  titleNode.className =
    'text-lg sm:text-xl font-bold font-sans text-white tracking-tight group-hover:text-violet-300 transition-colors';
  titleNode.textContent = project.title || 'Untitled Project';
  body.appendChild(titleNode);

  const taglineNode = document.createElement('p');
  taglineNode.className = 'text-sm text-slate-400 font-medium leading-relaxed';
  taglineNode.textContent = project.tagline || project.description || '—';
  body.appendChild(taglineNode);

  if (Array.isArray(project.tech) && project.tech.length > 0) {
    const techWrap = document.createElement('div');
    techWrap.className = 'flex flex-wrap gap-1.5 pt-1';
    project.tech.forEach((rawTag) => {
      const label = String(rawTag || '').trim();
      if (!label) return;
      const chip = document.createElement('span');
      chip.className =
        'text-[10px] font-bold font-mono tracking-wider uppercase px-2.5 py-1 bg-white/5 text-gray-300 rounded-md border border-white/5';
      chip.textContent = label;
      techWrap.appendChild(chip);
    });
    body.appendChild(techWrap);
  }

  topWrap.appendChild(body);
  card.appendChild(topWrap);

  // Action footer (Open + optional Code; stopPropagation so buttons never open lightbox)
  const hasLive = isValidHttpUrl(project.liveUrl);
  const hasCode = isValidHttpUrl(project.codeUrl);

  if (hasLive || hasCode) {
    const footer = document.createElement('div');
    footer.className = 'p-5 sm:p-6 pt-0 flex flex-wrap items-center gap-2.5';

    if (hasLive) {
      footer.appendChild(
        createActionLink({
          href: project.liveUrl.trim(),
          label: 'Open',
          variant: 'primary',
          iconSvg: EXTERNAL_ICON,
          ariaLabel: `Open live site for ${project.title || 'project'} (opens in new tab)`
        })
      );
    }

    if (hasCode) {
      footer.appendChild(
        createActionLink({
          href: project.codeUrl.trim(),
          label: 'Code',
          variant: 'ghost',
          iconSvg: CODE_ICON,
          ariaLabel: `View source code for ${project.title || 'project'} (opens in new tab)`
        })
      );
    }

    card.appendChild(footer);
  }

  // Open lightbox on card click or Enter/Space (ignoring clicks from action links/buttons)
  const triggerOpen = () => {
    if (typeof onOpen === 'function') onOpen(card);
  };

  card.addEventListener('click', (e) => {
    if (e.target && e.target.closest('a, button')) return;
    triggerOpen();
  });

  card.addEventListener('keydown', (e) => {
    if (e.target !== card) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerOpen();
    }
  });

  bindDesktopHoverPreview(card, getSafePath(project.videoSrc));
  if (videoVisibilityObserver) videoVisibilityObserver.observe(card);

  return card;
}

/* --------------------------------------------------------------------------
   PROJECT LIGHTBOX (uses shared window.SharedLightbox)
   -------------------------------------------------------------------------- */
function openProjectLightbox(items, startIndex, triggerEl) {
  if (!window.SharedLightbox || !Array.isArray(items) || items.length === 0) return;

  window.SharedLightbox.open({
    items,
    index: startIndex,
    triggerEl,
    variant: 'project',
    ariaLabel: 'Project showcase preview',
    closeLabel: 'Close project preview',
    onOpen: () => {
      pauseAllPortfolioVideos({ includeHero: true });
    },
    onClose: () => {
      resumeHeroVideoIfVisible();
    },
    renderSlide: (project, _idx, _total, refs) => {
      if (refs.typeEl) refs.typeEl.textContent = 'Project';
      if (refs.titleEl) refs.titleEl.textContent = project.title || 'Untitled Project';

      const desc = project.tagline || project.description || '';
      if (refs.metaEl) {
        refs.metaEl.textContent = desc;
        refs.metaEl.classList.toggle('hidden', !desc);
      }

      // Tech tags & categories in footer
      if (refs.extraEl) {
        const cats = normalizeCategories(project);
        const tech = Array.isArray(project.tech) ? project.tech : [];
        if (cats.length > 0 || tech.length > 0) {
          refs.extraEl.classList.remove('hidden');
          cats.forEach((cat) => {
            const pill = document.createElement('span');
            pill.className = 'lb-category-chip';
            pill.textContent = cat;
            refs.extraEl.appendChild(pill);
          });
          tech.forEach((rawTag) => {
            const label = String(rawTag || '').trim();
            if (!label) return;
            const chip = document.createElement('span');
            chip.className = 'lb-tech-chip';
            chip.textContent = label;
            refs.extraEl.appendChild(chip);
          });
        }
      }

      // Footer Open + optional Code buttons
      if (refs.actionsEl) {
        if (isValidHttpUrl(project.liveUrl)) {
          refs.actionsEl.appendChild(
            createActionLink({
              href: project.liveUrl.trim(),
              label: 'Open',
              variant: 'primary',
              iconSvg: EXTERNAL_ICON,
              ariaLabel: `Open live site for ${project.title || 'project'} (opens in new tab)`
            })
          );
        }
        if (isValidHttpUrl(project.codeUrl)) {
          refs.actionsEl.appendChild(
            createActionLink({
              href: project.codeUrl.trim(),
              label: 'Code',
              variant: 'ghost',
              iconSvg: CODE_ICON,
              ariaLabel: `View source code for ${project.title || 'project'} (opens in new tab)`
            })
          );
        }
      }

      // Media stage: video (with autoplay/muted/loop/controls) OR photo fallback
      const videoSrc = getSafePath(project.videoSrc);
      const imageSrc = getSafePath(project.image);

      const showPhotoFallback = () => {
        refs.mediaEl.innerHTML = '';
        attachProjectThumbnail(
          refs.mediaEl,
          imageSrc,
          project.title,
          'cred-lb-img cred-lb-img-project-photo'
        );
      };

      if (!videoSrc) {
        showPhotoFallback();
        return null;
      }

      const wrap = document.createElement('div');
      wrap.className = 'lb-video-wrap';

      const video = document.createElement('video');
      video.className = 'lb-video-el';
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.autoplay = true;
      video.preload = 'metadata';
      if (imageSrc) video.poster = imageSrc;
      video.src = videoSrc;
      video.setAttribute('aria-label', `${project.title || 'Project'} demo video`);

      // Prominent centered Play overlay shown when autoplay is blocked or paused by user
      const centerPlayBtn = document.createElement('button');
      centerPlayBtn.type = 'button';
      centerPlayBtn.className = 'lb-video-center-play hidden';
      centerPlayBtn.setAttribute('aria-label', 'Play video');
      centerPlayBtn.setAttribute('data-no-swipe', '');
      centerPlayBtn.innerHTML = `
        <svg class="w-7 h-7 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5v14l11-7z"></path>
        </svg>
      `;

      // Accessible compact control bar (>=44px buttons, protected from swipe)
      const controls = document.createElement('div');
      controls.className = 'lb-video-controls';
      controls.setAttribute('data-no-swipe', '');

      const playPauseBtn = document.createElement('button');
      playPauseBtn.type = 'button';
      playPauseBtn.className = 'lb-video-ctrl-btn';

      const soundBtn = document.createElement('button');
      soundBtn.type = 'button';
      soundBtn.className = 'lb-video-ctrl-btn';

      const syncPlayUi = () => {
        const paused = video.paused;
        playPauseBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
        playPauseBtn.innerHTML = paused
          ? `<svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg><span>Play</span>`
          : `<svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"></path></svg><span>Pause</span>`;
        centerPlayBtn.classList.toggle('hidden', !paused);
      };

      const syncSoundUi = () => {
        const muted = video.muted;
        soundBtn.setAttribute('aria-label', muted ? 'Unmute video' : 'Mute video');
        soundBtn.innerHTML = muted
          ? `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"></path></svg><span>Muted</span>`
          : `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg><span>Sound On</span>`;
      };

      const togglePlay = () => {
        if (video.paused) {
          const p = video.play();
          if (p && typeof p.catch === 'function') p.catch(() => syncPlayUi());
        } else {
          video.pause();
        }
      };

      playPauseBtn.addEventListener('click', togglePlay);
      centerPlayBtn.addEventListener('click', togglePlay);
      soundBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        syncSoundUi();
      });

      video.addEventListener('play', syncPlayUi);
      video.addEventListener('pause', syncPlayUi);
      video.addEventListener('volumechange', syncSoundUi);

      let failed = false;
      const onError = () => {
        if (failed) return;
        failed = true;
        stopAndUnloadVideo(video);
        showPhotoFallback();
      };
      video.addEventListener('error', onError, { once: true });

      controls.appendChild(playPauseBtn);
      controls.appendChild(soundBtn);

      wrap.appendChild(video);
      wrap.appendChild(centerPlayBtn);
      wrap.appendChild(controls);
      refs.mediaEl.appendChild(wrap);

      syncPlayUi();
      syncSoundUi();

      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay blocked -> keep prominent Play button visible
          syncPlayUi();
        });
      }

      // Cleanup completely unloads video when switching slides or closing lightbox
      return () => {
        video.removeEventListener('play', syncPlayUi);
        video.removeEventListener('pause', syncPlayUi);
        video.removeEventListener('volumechange', syncSoundUi);
        video.removeEventListener('error', onError);
        stopAndUnloadVideo(video);
      };
    }
  });
}

/* --------------------------------------------------------------------------
   1. MAIN PROJECTS GRID (6 on >=768px, 3 on <768px)
   -------------------------------------------------------------------------- */
async function orchestrateDynamicProjects() {
  const gridContainer = document.getElementById('projects-grid');
  if (!gridContainer) return;

  try {
    const { PROJECTS_CONFIG } = await import('./projects-config.js');
    const allProjects = Array.isArray(PROJECTS_CONFIG) ? PROJECTS_CONFIG : [];
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);

    const renderMainGrid = () => {
      pauseAllPortfolioVideos();
      const cap = mq.matches ? 6 : 3;
      const visibleProjects = allProjects.slice(0, cap);

      gridContainer.innerHTML = '';
      visibleProjects.forEach((project, idx) => {
        const card = createProjectCard(project, {
          onOpen: (triggerEl) => openProjectLightbox(visibleProjects, idx, triggerEl)
        });
        gridContainer.appendChild(card);
      });
    };

    renderMainGrid();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', renderMainGrid);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(renderMainGrid);
    }
  } catch (err) {
    console.error('❌ Dynamic projects orchestration pipeline failure:', err);
  }
}

/* --------------------------------------------------------------------------
   2. ALL PROJECTS PORTAL (categories filter + smooth animation + Back button)
   -------------------------------------------------------------------------- */
async function initProjectsPortalWorkflow() {
  const trigger = document.getElementById('see-more-trigger');
  const closeBtn = document.getElementById('projects-portal-close');
  const portal = document.getElementById('projects-portal');
  const portalBackdrop = document.getElementById('projects-portal-backdrop');
  const portalScroll = document.getElementById('projects-portal-scroll');
  const filterBar = document.getElementById('projects-filter-bar');
  const portalGrid = document.getElementById('projects-portal-grid');

  if (!trigger || !portal || !portalGrid || !closeBtn || !filterBar) return;

  let allProjects = [];
  let activeCategory = 'All';
  let filteredProjects = [];
  let isPortalOpen = false;
  let savedScrollY = 0;
  let pushedPortalHistory = false;
  let ignoreNextPortalPopstate = false;
  let closeTimer = null;

  const getCategoryCount = (cat) => {
    if (cat === 'All') return allProjects.length;
    return allProjects.filter((p) => normalizeCategories(p).includes(cat)).length;
  };

  const renderFilterPills = () => {
    filterBar.innerHTML = '';
    PORTAL_CATEGORIES.forEach((cat) => {
      const count = getCategoryCount(cat);
      if (cat !== 'All' && count === 0) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', activeCategory === cat ? 'true' : 'false');
      btn.className = 'portal-filter-pill' + (activeCategory === cat ? ' portal-filter-pill-active' : '');
      btn.innerHTML = `<span>${cat}</span><span class="portal-filter-count">${count}</span>`;
      btn.addEventListener('click', () => {
        if (activeCategory === cat) return;
        activeCategory = cat;
        renderFilterPills();
        renderFilteredGrid(true);
      });
      filterBar.appendChild(btn);
    });
  };

  const renderFilteredGrid = (animate) => {
    filteredProjects = activeCategory === 'All'
      ? allProjects.slice()
      : allProjects.filter((p) => normalizeCategories(p).includes(activeCategory));

    const populate = () => {
      portalGrid.querySelectorAll('.project-card').forEach(pauseAndUnloadGridVideoForCard);
      portalGrid.innerHTML = '';

      if (filteredProjects.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'text-center font-mono text-sm text-slate-400 py-12';
        empty.textContent = 'No projects match this category yet.';
        portalGrid.appendChild(empty);
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8';
      filteredProjects.forEach((project, idx) => {
        const card = createProjectCard(project, {
          onOpen: (triggerEl) => openProjectLightbox(filteredProjects, idx, triggerEl)
        });
        grid.appendChild(card);
      });
      portalGrid.appendChild(grid);
    };

    if (!animate) {
      populate();
      portalGrid.classList.remove('is-filtering');
      return;
    }

    portalGrid.classList.add('is-filtering');
    setTimeout(() => {
      populate();
      if (portalScroll) portalScroll.scrollTop = 0;
      requestAnimationFrame(() => portalGrid.classList.remove('is-filtering'));
    }, 140);
  };

  const openPortal = async () => {
    if (isPortalOpen) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }

    const mod = await import('./projects-config.js');
    allProjects = Array.isArray(mod.PROJECTS_CONFIG) ? mod.PROJECTS_CONFIG : [];

    // Ensure activeCategory still has items
    if (activeCategory !== 'All' && getCategoryCount(activeCategory) === 0) {
      activeCategory = 'All';
    }

    savedScrollY = window.scrollY || window.pageYOffset || 0;
    isPortalOpen = true;
    pauseAllPortfolioVideos({ includeHero: true });

    document.body.classList.add('projects-portal-open');
    document.body.style.overflow = 'hidden';

    renderFilterPills();
    renderFilteredGrid(false);

    portal.classList.remove('hidden');
    portal.setAttribute('aria-hidden', 'false');
    if (portalScroll) portalScroll.scrollTop = 0;

    try {
      history.pushState({ __portfolioOverlay: 'portal' }, '');
      pushedPortalHistory = true;
    } catch {
      pushedPortalHistory = false;
    }

    requestAnimationFrame(() => {
      portal.classList.add('is-open');
      closeBtn.focus();
    });
  };

  const closePortal = (fromPopstate = false) => {
    if (!isPortalOpen) return;
    isPortalOpen = false;

    portal.classList.remove('is-open');
    portal.setAttribute('aria-hidden', 'true');
    pauseAllPortfolioVideos();

    if (!fromPopstate && pushedPortalHistory) {
      pushedPortalHistory = false;
      ignoreNextPortalPopstate = true;
      try {
        history.back();
      } catch {
        ignoreNextPortalPopstate = false;
      }
    } else if (fromPopstate) {
      pushedPortalHistory = false;
    }

    closeTimer = setTimeout(() => {
      portal.classList.add('hidden');
      portalGrid.innerHTML = '';
      document.body.classList.remove('projects-portal-open');
      if (!(window.SharedLightbox && window.SharedLightbox.isOpen())) {
        document.body.style.overflow = '';
      }
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
      resumeHeroVideoIfVisible();
      if (trigger && typeof trigger.focus === 'function') trigger.focus();
    }, 240);
  };

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    openPortal().catch(console.error);
  });

  closeBtn.addEventListener('click', () => closePortal(false));

  if (portalBackdrop) {
    portalBackdrop.addEventListener('click', () => closePortal(false));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isPortalOpen) return;
    // SharedLightbox handles Escape in capture phase first; guard again just in case
    if (window.SharedLightbox && window.SharedLightbox.isOpen()) return;
    e.preventDefault();
    closePortal(false);
  });

  window.addEventListener('popstate', (e) => {
    if (ignoreNextPortalPopstate) {
      ignoreNextPortalPopstate = false;
      return;
    }
    // If history popped back to the portal state (from closing a stacked lightbox), keep portal open
    if (e.state && e.state.__portfolioOverlay === 'portal') return;
    if (isPortalOpen && !(window.SharedLightbox && window.SharedLightbox.isOpen())) {
      closePortal(true);
    }
  });
}

/* --------------------------------------------------------------------------
   3. 3D HOLOGRAPHIC HOVER MATRIX TILT ALGORITHM
   -------------------------------------------------------------------------- */
function initHologramHoverMatrix() {
  const hoverCards = document.querySelectorAll('.hologram-tilt-card');

  hoverCards.forEach((card) => {
    const innerBox = card.querySelector('.hologram-tilt-inner');
    if (!innerBox) return;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -12;
      const rotateY = ((x - centerX) / centerX) * 12;

      innerBox.style.setProperty('--mouse-x', `${x}px`);
      innerBox.style.setProperty('--mouse-y', `${y}px`);
      innerBox.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    card.addEventListener('mouseleave', () => {
      innerBox.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  });
}

/* --------------------------------------------------------------------------
   4. LIVE PROJECTS COUNTER ENGINE
   -------------------------------------------------------------------------- */
async function initLiveProjectsCounter() {
  const countEl = document.getElementById('live-projects-count');
  if (!countEl) return;

  try {
    const { PROJECTS_CONFIG } = await import('./projects-config.js');
    if (!Array.isArray(PROJECTS_CONFIG)) return;
    const liveCount = PROJECTS_CONFIG.filter((item) => item && isValidHttpUrl(item.liveUrl)).length;
    countEl.textContent = String(liveCount);
  } catch (err) {
    console.error('Failed to load projects-config for live counter:', err);
  }
}

/* --------------------------------------------------------------------------
   5. PRODUCTION PRELOADER LIFECYCLE
   -------------------------------------------------------------------------- */
function orchestrateWebsitePreloader() {
  const preloader = document.getElementById('page-preloader');
  if (!preloader) return;

  const dismiss = () => preloader.classList.add('finished');
  if (document.readyState === 'complete') {
    dismiss();
    return;
  }

  window.addEventListener('load', dismiss, { once: true });
  document.addEventListener('readystatechange', () => {
    if (document.readyState === 'complete') dismiss();
  });
}

/* --------------------------------------------------------------------------
   6. SPLIT-LAYOUT CONTACT FORM HANDLER
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const feedbackStatus = document.getElementById('form-feedback-status');
  const btnText = document.getElementById('submit-btn-text');

  if (!form || !feedbackStatus || !btnText) return;

  form.addEventListener('submit', () => {
    btnText.textContent = 'Transmitting Message...';
    const btn = form.querySelector('button');
    if (btn) btn.disabled = true;

    setTimeout(() => {
      feedbackStatus.classList.remove('hidden');
      btnText.textContent = 'Send Another Message →';
      if (btn) btn.disabled = false;

      setTimeout(() => {
        feedbackStatus.classList.add('hidden');
        btnText.textContent = 'Transmit Message →';
      }, 6000);
    }, 1200);
  });
}

/* --------------------------------------------------------------------------
   7. SMOOTH ANCHOR NAV
   -------------------------------------------------------------------------- */
function initSmoothNav() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetElement = document.querySelector(this.getAttribute('href'));
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/* --------------------------------------------------------------------------
   MAIN APPLICATION BOOTSTRAPPER
   -------------------------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  orchestrateWebsitePreloader();
  initGlobalVideoLifecycleGuards();

  try { initializePremium3DScenes(); } catch (err) { console.error('❌ 3D scenes error:', err); }
  orchestrateDynamicProjects().catch((err) => console.error('❌ Dynamic projects load failed:', err));
  initProjectsPortalWorkflow().catch((err) => console.error('❌ Portal init failed:', err));

  try { initHologramHoverMatrix(); } catch (e) { console.error(e); }
  try {
    import('./milestones/milestones-renderer.js')
      .then((m) => m.renderMilestones())
      .catch((e) => console.error('Milestones failed to load:', e));
  } catch (e) { console.error(e); }

  try { initLiveProjectsCounter(); } catch (e) { console.error(e); }
  try { initWhatsAppContactHandler({ formId: 'contact-form', phoneNumber: '917257896988' }); } catch (e) { console.error(e); }
  try { initWhatsAppFabVisibility(); } catch (e) { console.error(e); }
  try { initContactForm(); } catch (e) { console.error(e); }
  try { initSmoothNav(); } catch (e) { console.error(e); }
});
