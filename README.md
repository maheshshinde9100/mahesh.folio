# Mahesh Shinde — Profile Card

A responsive, zero-dependency personal profile card for **Mahesh Shinde**, Software Engineer. Built with semantic HTML, modern CSS, and vanilla JavaScript for the AveFold Software Engineer practical assignment.

The page presents Mahesh's role, core stack (Java & Spring Boot, JavaScript, React.js), and three selected projects — **CryptEnv**, **MS-UI-KIT**, and **ShellReq API Client** — inside a single polished card with light/dark theming and a keyboard-, swipe-, and pointer-friendly project spotlight.

## Preview

| Light theme | Dark theme |
| --- | --- |
| ![Desktop profile card in light theme](docs/previews/desktop-light.png) | ![Desktop profile card in dark theme showing MS-UI-KIT](docs/previews/desktop-dark.png) |

<p align="center">
  <img src="docs/previews/mobile-light.png" width="320" alt="Mobile profile card in light theme showing the full stacked layout" />
</p>

## Features

- **Personal profile** — name, role, location, bio, email CTA, and social links (GitHub, LinkedIn, Portfolio).
- **Three technical skills** — Java & Spring Boot, JavaScript, and React.js, each with its own icon, accent hue, and short summary.
- **Project spotlight carousel** — CryptEnv, MS-UI-KIT, and ShellReq API Client with original SVG icon thumbnails. Includes previous/next buttons, dot navigation, wrap-around, `ArrowLeft` / `ArrowRight` / `Home` / `End` keys, touch swipe, slide announcements for screen readers, and `inert` off-screen slides.
- **Persistent light/dark theme** — a no-flash inline bootstrap applies the saved theme before first paint, follows `prefers-color-scheme` until the visitor chooses a side, stays in sync with live OS theme changes, and persists the choice in `localStorage` (`avefold-theme`). Switching uses a circular View Transition reveal from the toggle, with an instant fallback for browsers without View Transitions or with reduced motion enabled.
- **Copy email** — copies the address with the async Clipboard API and falls back to a temporary selection when permission or context is unavailable. Shows an inline "Copied!" state plus a toast, then resets.
- **Pointer-reactive card glow** — a soft highlight follows the cursor across the card on fine-pointer devices, driven by CSS custom properties and `requestAnimationFrame`, and skipped for touch or reduced-motion users.
- **Responsive layout** — a two-column card on desktop collapses to a single stacked column on tablet and mobile, with fluid type and spacing verified from 320px to 1440px.
- **Accessible by default** — skip link, one `h1`, landmarks, visible focus rings, ARIA labels/roles, live regions, decorative SVGs hidden from assistive tech, and a reduced-motion path.

## Tech Stack

- **HTML5** — semantic structure, inline SVG icons, inline theme bootstrap.
- **CSS** — custom properties, grid/flexbox, `clamp()` fluid sizing, `color-mix()`, backdrop filters, mask-image textures, and media queries for responsiveness, hover capability, and reduced motion.
- **JavaScript (ES2023)** — no framework and no runtime dependencies; a UMD-style IIFE exposes pure helpers for Node tests and initializes the page in the browser.
- **Node.js** — built-in `http` static server for local preview and built-in `node:test` for the test suite. No packages to install.
- **Fonts** — Manrope and Instrument Serif from Google Fonts, with system font fallbacks when offline.

## Getting Started

Requires Node.js 18 or newer (developed and tested on Node 24).

```bash
npm start
```

Open <http://127.0.0.1:4173>. To use another port or host:

```bash
PORT=8080 HOST=0.0.0.0 npm start
```

If `4173` is already in use, stop the other Node server or choose another port. In PowerShell, use `$env:PORT='8080'; npm start`; in Bash, use `PORT=8080 npm start`.

The site is fully static and works without a build step:

- Keep `index.html`, `styles.css`, `script.js`, and the `assets/` folder together.
- `npm start` serves the folder with correct MIME types and a `no-cache` header.
- Google Fonts are the only network request; offline, the page falls back to system fonts.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Serves the site locally at `http://127.0.0.1:4173` using `server.mjs`. |
| `npm test` | Runs all 32 tests with `node --test`. |
| `npm run check` | Syntax-checks `script.js` and `server.mjs` with `node --check`. |

## Project Structure

```text
AveFold/
├── index.html                  # Page markup, inline theme bootstrap, SVG icons
├── styles.css                  # Design tokens, themes, layout, components, motion
├── script.js                   # Theme, carousel, clipboard, glow, footer year
├── server.mjs                  # Zero-dependency static file server
├── package.json                # Scripts and metadata
├── assets/
│   ├── profile.webp            # Profile portrait
│   └── thumbnails/
│       ├── cryptenv.svg        # CryptEnv tile icon
│       ├── ms-ui-kit.svg       # MS-UI-KIT tile icon
│       └── shellreq.svg        # ShellReq API Client tile icon
├── tests/
│   ├── script.test.js          # Pure helper and clipboard behavior tests
│   ├── content.test.js         # Markup, content, asset, and CSS contract tests
│   └── server.test.mjs         # Static server routing and security tests
├── docs/previews/              # Screenshots used in this README
└── tmp/                        # Local QA artifacts (git-ignored)
```

## Projects Featured

| Project | Type | Summary | Stack |
| --- | --- | --- | --- |
| **CryptEnv** | Security platform | AES-256-GCM secrets vault with versioning, JIT access, and runtime injection. | Java, Spring Boot, React |
| **MS-UI-KIT** | React library | A glassmorphic React UI library with theming, motion, and 30+ polished components. | React, Tailwind CSS, Framer Motion |
| **ShellReq API Client** | Developer tool | A terminal-native REST client for testing APIs from the CLI, VS Code, and JetBrains IDEs. | JavaScript, Node.js, VS Code API |

## Testing and QA

### Automated tests

`npm test` runs 32 tests across three files:

- **`tests/script.test.js`** — theme selection and toggling, reveal geometry, carousel index wrapping, swipe direction thresholds, glow coordinate clamping, live status text, and clipboard behavior (Clipboard API success, permission denial fallback, insecure-context fallback, and `execCommand` failure).
- **`tests/content.test.js`** — verifies the page's metadata, single `h1`, role, three skills, three project slides and controls, local assets (including the WebP signature and SVG thumbnails), contact/social links, unique IDs, theme bootstrap ordering, theme/thumbnail CSS hooks, reduced-motion coverage, and absence of leftover placeholder content.
- **`tests/server.test.mjs`** — boots `server.mjs` on an ephemeral port and checks MIME types, caching headers, binary serving, `HEAD` responses, `405` on unsupported methods, `404` for missing files and bare directories, and `403` for encoded path traversal and malformed URLs.

### Browser QA

The finished page was exercised in headless Chrome through the DevTools Protocol:

- Layout checks at 1280, 1100, 1024, 768, 640, 480, 390, 360, and 320px with no horizontal overflow; desktop card fits the first viewport.
- Theme toggle, `localStorage` persistence across reload, system-preference fallback, live system theme changes, and stored-preference precedence.
- Carousel buttons, dots, keyboard navigation and wrap-around, touch swipe, ARIA state, live announcements, and inert inactive slides.
- Copy-email feedback and toast, image loading (profile photo and all three thumbnails), and reduced-motion behavior.
- Touch targets: theme toggle 68×44px, primary actions 48px tall (full-width on mobile), carousel arrows 42×42px, and dots 34×34px.
- No console errors, exceptions, or failed asset requests.

## Customization

- **Content** — edit text, links, skills, and slides directly in `index.html`; each slide's dot and accessible label should match its project.
- **Theme and layout tokens** — adjust the custom properties at the top of `styles.css`; light and dark palettes live in the `:root` and `[data-theme="dark"]` blocks.
- **Theme storage key** — update `THEME_STORAGE_KEY` in `script.js` and the matching `storageKey` in the inline bootstrap in `index.html`.
- **Assets** — replace `assets/profile.webp` and the SVG files in `assets/thumbnails/`; keep the filenames or update the matching `src` values and tests.

## Contact

- Email: [maheshshinde9100@gmail.com](mailto:maheshshinde9100@gmail.com)
- GitHub: [github.com/maheshshinde9100](https://github.com/maheshshinde9100)
- LinkedIn: [linkedin.com/in/maheshshinde9100](https://www.linkedin.com/in/maheshshinde9100)
- Portfolio: [shindemahesh.vercel.app](https://shindemahesh.vercel.app)

## License

MIT
