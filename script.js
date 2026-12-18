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

  function init() {
    initTheme();
  }

  return {
    THEME_STORAGE_KEY,
    THEMES,
    getInitialTheme,
    getNextTheme,
    getRevealRadius,
    init,
    isTheme,
    resolveRevealOrigin
  };
});
