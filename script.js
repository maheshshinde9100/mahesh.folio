(function (root, factory) {
  const api = factory();

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', api.init, { once: true });
    } else {
      api.init();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const THEME_STORAGE_KEY = 'avefold-theme';
  const THEMES = Object.freeze(['light', 'dark']);
  const THEME_COLORS = Object.freeze({
    light: '#f2eee4',
    dark: '#090a0f'
  });
  const SWIPE_THRESHOLD = 48;

  function isTheme(value) {
    return THEMES.includes(value);
  }

  function getInitialTheme(storedTheme, prefersDark) {
    if (isTheme(storedTheme)) return storedTheme;
    return prefersDark ? 'dark' : 'light';
  }

  function getNextTheme(theme) {
    return theme === 'dark' ? 'light' : 'dark';
  }

  function resolveRevealOrigin(event, rect) {
    const hasPointerCoords =
      event &&
      Number.isFinite(event.clientX) &&
      Number.isFinite(event.clientY) &&
      (event.clientX !== 0 || event.clientY !== 0);

    return {
      x: hasPointerCoords ? event.clientX : rect.left + rect.width / 2,
      y: hasPointerCoords ? event.clientY : rect.top + rect.height / 2
    };
  }

  function getRevealRadius(x, y, width, height) {
    return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  }

  function normalizeProjectIndex(index, total) {
    if (!Number.isFinite(total) || total <= 0) return 0;

    const count = Math.trunc(total);
    if (!Number.isFinite(index)) return 0;

    return ((Math.trunc(index) % count) + count) % count;
  }

  function getSwipeDirection(deltaX, threshold = SWIPE_THRESHOLD) {
    if (!Number.isFinite(deltaX)) return 0;
    if (deltaX <= -threshold) return 1;
    if (deltaX >= threshold) return -1;
    return 0;
  }

  function getProjectStatusText(index, total, title) {
    return `Project ${index + 1} of ${total}: ${title}`;
  }

  function readStoredTheme() {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      return isTheme(stored) ? stored : null;
    } catch {
      return null;
    }
  }

  function storeTheme(theme) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Persistence is a progressive enhancement. */
    }
  }

  function initTheme() {
    const root = document.documentElement;
    const toggle = document.querySelector('[data-theme-toggle]');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    let hasStoredPreference = readStoredTheme() !== null;

    function syncThemeUI(theme) {
      const isDark = theme === 'dark';
      const nextTheme = getNextTheme(theme);

      if (toggle) {
        toggle.setAttribute('aria-pressed', String(isDark));
        toggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
        toggle.setAttribute('title', `Switch to ${nextTheme} theme`);
      }

      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', THEME_COLORS[theme]);
      }
    }

    function applyTheme(theme) {
      const resolved = isTheme(theme) ? theme : 'light';
      root.dataset.theme = resolved;
      syncThemeUI(resolved);
    }

    function handleToggle(event) {
      const current = isTheme(root.dataset.theme) ? root.dataset.theme : 'light';
      const next = getNextTheme(current);
      hasStoredPreference = true;
      storeTheme(next);

      const canAnimateTransition =
        typeof document.startViewTransition === 'function' && !motionQuery.matches;

      if (!canAnimateTransition) {
        applyTheme(next);
        return;
      }

      const rect = toggle ? toggle.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
      const origin = resolveRevealOrigin(event, rect);
      const radius = getRevealRadius(origin.x, origin.y, window.innerWidth, window.innerHeight);

      const transition = document.startViewTransition(() => applyTheme(next));

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${origin.x}px ${origin.y}px)`,
                `circle(${radius}px at ${origin.x}px ${origin.y}px)`
              ]
            },
            {
              duration: 560,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        })
        .catch(() => {
          /* A skipped transition still leaves the new theme fully applied. */
        });
    }

    applyTheme(getInitialTheme(readStoredTheme(), systemThemeQuery.matches));

    if (toggle) {
      toggle.addEventListener('click', handleToggle);
    }

    if (typeof systemThemeQuery.addEventListener === 'function') {
      systemThemeQuery.addEventListener('change', (event) => {
        if (hasStoredPreference) return;
        applyTheme(getInitialTheme(null, event.matches));
      });
    }
  }

  function initSpotlight() {
    const scope = document.querySelector('[data-spotlight]');
    if (!scope) return;

    const region = scope.closest('.spotlight') || scope;
    const track = scope.querySelector('[data-spotlight-track]');
    const viewport = scope.querySelector('[data-spotlight-viewport]');
    const slides = Array.from(scope.querySelectorAll('[data-slide]'));
    const dots = Array.from(scope.querySelectorAll('[data-spotlight-dot]'));
    const prevButton = region.querySelector('[data-spotlight-prev]');
    const nextButton = region.querySelector('[data-spotlight-next]');
    const status = scope.querySelector('[data-spotlight-status]');

    if (!track || slides.length === 0) return;

    const titles = slides.map((slide, index) => {
      const heading = slide.querySelector('.project__title');
      return heading && heading.textContent.trim()
        ? heading.textContent.trim()
        : `Project ${index + 1}`;
    });

    let currentIndex = 0;
    let swipeStart = null;

    function goTo(rawIndex, options = {}) {
      const { announce = true } = options;
      const total = slides.length;
      const index = normalizeProjectIndex(rawIndex, total);
      currentIndex = index;

      track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;

      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === index;
        slide.toggleAttribute('inert', !isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
      });

      dots.forEach((dot, dotIndex) => {
        const isActive = dotIndex === index;
        dot.classList.toggle('is-active', isActive);

        if (isActive) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });

      if (status && announce) {
        status.textContent = getProjectStatusText(index, total, titles[index]);
      }
    }

    function goNext() {
      goTo(currentIndex + 1);
    }

    function goPrevious() {
      goTo(currentIndex - 1);
    }

    prevButton?.addEventListener('click', goPrevious);
    nextButton?.addEventListener('click', goNext);

    dots.forEach((dot, dotIndex) => {
      dot.addEventListener('click', () => {
        const requestedIndex = Number.parseInt(dot.dataset.spotlightDot ?? '', 10);
        goTo(Number.isFinite(requestedIndex) ? requestedIndex : dotIndex);
      });
    });

    region.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrevious();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'Home') {
        event.preventDefault();
        goTo(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goTo(slides.length - 1);
      }
    });

    if (viewport) {
      viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse') return;
        swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      });

      viewport.addEventListener('pointerup', (event) => {
        if (!swipeStart || swipeStart.id !== event.pointerId) return;

        const deltaX = event.clientX - swipeStart.x;
        const deltaY = event.clientY - swipeStart.y;
        swipeStart = null;

        if (Math.abs(deltaY) > Math.abs(deltaX)) return;

        const direction = getSwipeDirection(deltaX);
        if (direction !== 0) goTo(currentIndex + direction);
      });

      viewport.addEventListener('pointercancel', () => {
        swipeStart = null;
      });
    }

    goTo(0, { announce: false });
  }

  function init() {
    initTheme();
    initSpotlight();
  }

  return {
    SWIPE_THRESHOLD,
    THEME_STORAGE_KEY,
    THEMES,
    getInitialTheme,
    getNextTheme,
    getProjectStatusText,
    getRevealRadius,
    getSwipeDirection,
    init,
    initSpotlight,
    initTheme,
    isTheme,
    normalizeProjectIndex,
    resolveRevealOrigin
  };
});
