'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  SWIPE_THRESHOLD,
  THEME_STORAGE_KEY,
  THEMES,
  copyTextWithFallback,
  getGlowPosition,
  getInitialTheme,
  getNextTheme,
  getProjectStatusText,
  getRevealRadius,
  getSwipeDirection,
  isTheme,
  normalizeProjectIndex,
  resolveRevealOrigin,
  writeToClipboard
} = require('../script.js');

function withGlobals(overrides, run) {
  const saved = new Map();

  for (const key of Object.keys(overrides)) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: overrides[key],
      writable: true
    });
  }

  function restore() {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }

  let result;
  try {
    result = run();
  } catch (error) {
    restore();
    throw error;
  }

  if (result && typeof result.then === 'function') {
    return result.finally(restore);
  }

  restore();
  return result;
}

function createTextareaSpy() {
  const spy = {
    attributes: {},
    range: null,
    removed: false,
    selected: 0,
    value: ''
  };

  return {
    spy,
    element: {
      style: {},
      set value(value) {
        spy.value = value;
      },
      get value() {
        return spy.value;
      },
      setAttribute(name, value) {
        spy.attributes[name] = value;
      },
      select() {
        spy.selected += 1;
      },
      setSelectionRange(start, end) {
        spy.range = [start, end];
      },
      remove() {
        spy.removed = true;
      }
    }
  };
}

test('theme constants define the persisted preference', () => {
  assert.equal(THEME_STORAGE_KEY, 'avefold-theme');
  assert.deepEqual(THEMES, ['light', 'dark']);
  assert.equal(Object.isFrozen(THEMES), true);
  assert.equal(SWIPE_THRESHOLD, 48);
});

test('isTheme only accepts light and dark', () => {
  assert.equal(isTheme('light'), true);
  assert.equal(isTheme('dark'), true);
  assert.equal(isTheme('Light'), false);
  assert.equal(isTheme('sepia'), false);
  assert.equal(isTheme(null), false);
  assert.equal(isTheme(undefined), false);
});

test('getInitialTheme prefers a stored theme over the system preference', () => {
  assert.equal(getInitialTheme('dark', false), 'dark');
  assert.equal(getInitialTheme('light', true), 'light');
  assert.equal(getInitialTheme(null, true), 'dark');
  assert.equal(getInitialTheme(null, false), 'light');
  assert.equal(getInitialTheme('sepia', true), 'dark');
  assert.equal(getInitialTheme('sepia', false), 'light');
  assert.equal(getInitialTheme(undefined, true), 'dark');
});

test('getNextTheme flips the current theme', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
  assert.equal(getNextTheme('unknown'), 'dark');
});

test('resolveRevealOrigin uses pointer coordinates or falls back to the toggle centre', () => {
  const rect = { left: 100, top: 50, width: 80, height: 40 };

  assert.deepEqual(resolveRevealOrigin({ clientX: 140, clientY: 60 }, rect), { x: 140, y: 60 });
  assert.deepEqual(resolveRevealOrigin({ clientX: 0, clientY: 0 }, rect), { x: 140, y: 70 });
  assert.deepEqual(resolveRevealOrigin(null, rect), { x: 140, y: 70 });
  assert.deepEqual(resolveRevealOrigin({ clientX: Number.NaN, clientY: 10 }, rect), { x: 140, y: 70 });
});

test('getRevealRadius reaches the farthest viewport corner', () => {
  assert.equal(getRevealRadius(0, 0, 3, 4), 5);
  assert.equal(getRevealRadius(3, 4, 3, 4), 5);
  assert.ok(
    Math.abs(getRevealRadius(150, 100, 300, 200) - Math.hypot(150, 100)) < 1e-9
  );
});

test('normalizeProjectIndex wraps indexes and guards invalid input', () => {
  assert.equal(normalizeProjectIndex(0, 3), 0);
  assert.equal(normalizeProjectIndex(2, 3), 2);
  assert.equal(normalizeProjectIndex(3, 3), 0);
  assert.equal(normalizeProjectIndex(4, 3), 1);
  assert.equal(normalizeProjectIndex(-1, 3), 2);
  assert.equal(normalizeProjectIndex(-4, 3), 2);
  assert.equal(normalizeProjectIndex(2.9, 3), 2);
  assert.equal(normalizeProjectIndex(Number.NaN, 3), 0);
  assert.equal(normalizeProjectIndex(Number.POSITIVE_INFINITY, 3), 0);
  assert.equal(normalizeProjectIndex(1, 0), 0);
  assert.equal(normalizeProjectIndex(1, -2), 0);
  assert.equal(normalizeProjectIndex(1, Number.POSITIVE_INFINITY), 0);
});

test('getSwipeDirection maps horizontal drags to carousel steps', () => {
  assert.equal(getSwipeDirection(-48), 1);
  assert.equal(getSwipeDirection(-120), 1);
  assert.equal(getSwipeDirection(48), -1);
  assert.equal(getSwipeDirection(120), -1);
  assert.equal(getSwipeDirection(-47.9), 0);
  assert.equal(getSwipeDirection(47.9), 0);
  assert.equal(getSwipeDirection(0), 0);
  assert.equal(getSwipeDirection(Number.NaN), 0);
  assert.equal(getSwipeDirection(-25, 20), 1);
  assert.equal(getSwipeDirection(-10, 20), 0);
});

test('getProjectStatusText announces the active project', () => {
  assert.equal(getProjectStatusText(0, 3, 'CryptEnv'), 'Project 1 of 3: CryptEnv');
  assert.equal(
    getProjectStatusText(2, 3, 'ShellReq API Client'),
    'Project 3 of 3: ShellReq API Client'
  );
});

test('getGlowPosition maps pointer coordinates into card space and clamps them', () => {
  const rect = { left: 10, top: 20, width: 200, height: 100 };

  assert.deepEqual(getGlowPosition(60, 50, rect), { x: 50, y: 30 });
  assert.deepEqual(getGlowPosition(-100, -100, rect), { x: 0, y: 0 });
  assert.deepEqual(getGlowPosition(500, 500, rect), { x: 200, y: 100 });
});

test('copyTextWithFallback selects a temporary textarea and cleans it up', () => {
  const { spy, element } = createTextareaSpy();
  let appended = null;
  let removedBeforeRemoval = null;

  const fakeDocument = {
    createElement(tag) {
      assert.equal(tag, 'textarea');
      return element;
    },
    body: {
      appendChild(node) {
        appended = node;
      }
    },
    execCommand(command) {
      assert.equal(command, 'copy');
      removedBeforeRemoval = spy.removed;
      return true;
    }
  };

  const result = withGlobals({ document: fakeDocument }, () =>
    copyTextWithFallback('maheshshinde9100@gmail.com')
  );

  assert.equal(result, true);
  assert.equal(appended, element);
  assert.equal(spy.value, 'maheshshinde9100@gmail.com');
  assert.equal(spy.attributes.readonly, '');
  assert.equal(spy.selected, 1);
  assert.deepEqual(spy.range, [0, 'maheshshinde9100@gmail.com'.length]);
  assert.equal(removedBeforeRemoval, false);
  assert.equal(spy.removed, true);
});

test('copyTextWithFallback reports failure when execCommand throws', () => {
  const { spy, element } = createTextareaSpy();
  const fakeDocument = {
    createElement() {
      return element;
    },
    body: {
      appendChild() {}
    },
    execCommand() {
      throw new Error('Clipboard blocked');
    }
  };

  const result = withGlobals({ document: fakeDocument }, () => copyTextWithFallback('x'));

  assert.equal(result, false);
  assert.equal(spy.removed, true);
});

test('writeToClipboard uses the async clipboard in secure contexts', async () => {
  const written = [];
  const fakeNavigator = {
    clipboard: {
      async writeText(text) {
        written.push(text);
      }
    }
  };

  const result = await withGlobals(
    { navigator: fakeNavigator, window: { isSecureContext: true } },
    () => writeToClipboard('maheshshinde9100@gmail.com')
  );

  assert.equal(result, true);
  assert.deepEqual(written, ['maheshshinde9100@gmail.com']);
});

test('writeToClipboard falls back when the clipboard permission is denied', async () => {
  const { spy, element } = createTextareaSpy();
  const fakeNavigator = {
    clipboard: {
      async writeText() {
        throw new Error('Permission denied');
      }
    }
  };

  const fakeDocument = {
    createElement() {
      return element;
    },
    body: {
      appendChild() {}
    },
    execCommand() {
      return true;
    }
  };

  const result = await withGlobals(
    {
      document: fakeDocument,
      navigator: fakeNavigator,
      window: { isSecureContext: true }
    },
    () => writeToClipboard('fallback@example.test')
  );

  assert.equal(result, true);
  assert.equal(spy.value, 'fallback@example.test');
  assert.equal(spy.removed, true);
});

test('writeToClipboard uses the fallback outside secure contexts', async () => {
  const { spy, element } = createTextareaSpy();
  const fakeDocument = {
    createElement() {
      return element;
    },
    body: {
      appendChild() {}
    },
    execCommand() {
      return false;
    }
  };

  const result = await withGlobals(
    { document: fakeDocument, navigator: {}, window: { isSecureContext: false } },
    () => writeToClipboard('insecure@example.test')
  );

  assert.equal(result, false);
  assert.equal(spy.removed, true);
});
