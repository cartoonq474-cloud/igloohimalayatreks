'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

// Balanced-brace top-level CSS splitter
function splitTopLevelCss(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const nodes = [];
  let i = 0;
  const n = clean.length;

  while (i < n) {
    while (i < n && /\s/.test(clean[i])) i++;
    if (i >= n) break;

    let start = i;
    while (i < n && clean[i] !== '{' && clean[i] !== ';') i++;
    if (i >= n) break;

    if (clean[i] === ';') {
      nodes.push({ type: 'at-stmt', text: clean.slice(start, i + 1).trim() });
      i++;
      continue;
    }

    // Found '{'
    const header = clean.slice(start, i).trim();
    let depth = 1;
    let bodyStart = i + 1;
    i++;
    while (i < n && depth > 0) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') depth--;
      i++;
    }
    const body = clean.slice(bodyStart, i - 1);
    nodes.push({ type: 'block', header, body, raw: clean.slice(start, i) });
  }
  return nodes;
}

function collectHomeTokens() {
  const classes = new Set();
  const ids = new Set();

  const homeHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const jsFiles = [
    'js/trek-finder.js',
    'js/inquiry-modal.js',
    'js/header-scroll.js',
    'js/reviews-tabs.js',
    'js/hero-expand.js',
    'js/hero-video.js',
    'js/activity-packages.js',
    'js/peak-climbing-carousel.js',
    'js/tour-packages-carousel.js',
    'js/how-it-works-carousel.js',
    'js/milestones-carousel.js',
    'js/best-selling-carousel.js',
    'js/trek-gallery-scroll.js',
    'js/video-modal.js',
    'js/footer-interactions.js'
  ];

  // Collect class="..." and id="..." from index.html
  for (const m of homeHtml.matchAll(/\bclass\s*=\s*["']([^"']+)["']/gi)) {
    for (const tok of m[1].split(/\s+/)) if (tok) classes.add(tok);
  }
  for (const m of homeHtml.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)) {
    if (m[1]) ids.add(m[1].trim());
  }

  // Collect class/id tokens referenced or toggled in homepage JS files
  for (const rel of jsFiles) {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) continue;
    const code = fs.readFileSync(p, 'utf8');
    for (const m of code.matchAll(/\bclass\s*=\s*[`"']([^`"']+)[`"']/gi)) {
      for (const tok of m[1].split(/\s+/)) {
        if (tok && !tok.includes('$') && /^[a-zA-Z0-9_-]+$/.test(tok)) classes.add(tok);
      }
    }
    for (const m of code.matchAll(/classList\.(?:add|remove|toggle|contains)\s*\(([^)]+)\)/g)) {
      for (const s of m[1].matchAll(/['"]([a-zA-Z0-9_-]+)['"]/g)) classes.add(s[1]);
    }
    for (const m of code.matchAll(/className\s*=\s*['"]([a-zA-Z0-9_\s-]+)['"]/g)) {
      for (const tok of m[1].split(/\s+/)) if (tok) classes.add(tok);
    }
    for (const m of code.matchAll(/\bid\s*=\s*[`"']([a-zA-Z0-9_-]+)[`"']/gi)) {
      ids.add(m[1]);
    }
    for (const m of code.matchAll(/(?:querySelector(?:All)?|getElementById|closest)\s*\(\s*['"]([^'"]+)['"]/g)) {
      for (const cm of m[1].matchAll(/\.([a-zA-Z0-9_-]+)/g)) classes.add(cm[1]);
      for (const im of m[1].matchAll(/#([a-zA-Z0-9_-]+)/g)) ids.add(im[1]);
    }
  }

  // Common dynamic state classes
  ['active', 'open', 'show', 'hidden', 'scrolled', 'header-scrolled', 'dropdown-open', 'mobile-nav-lock', 'visible', 'success', 'error'].forEach(c => classes.add(c));

  return { classes, ids };
}

function selectorMatchesHome(selector, tokens) {
  // Remove pseudo-elements, pseudo-classes (except keep inner arg check simple), and attribute selectors
  const stripped = selector
    .replace(/\[[^\]]*\]/g, '')
    .replace(/:not\([^)]*\)/g, '')
    .replace(/::?[a-zA-Z0-9_-]+(\([^)]*\))?/g, '');

  const classMatches = [...stripped.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map(m => m[1]);
  const idMatches = [...stripped.matchAll(/#([a-zA-Z0-9_-]+)/g)].map(m => m[1]);

  if (classMatches.length === 0 && idMatches.length === 0) {
    // Pure element/root/universal selector (e.g. *, html, body, h1, a, img)
    return true;
  }

  for (const c of classMatches) {
    if (!tokens.classes.has(c)) return false;
  }
  for (const id of idMatches) {
    if (!tokens.ids.has(id)) return false;
  }
  return true;
}

function splitSelectorList(header) {
  const parts = [];
  let cur = '';
  let paren = 0;
  let bracket = 0;
  for (let i = 0; i < header.length; i++) {
    const ch = header[i];
    if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);

    if (ch === ',' && paren === 0 && bracket === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function filterCssForHome(nodes, tokens) {
  const out = [];
  for (const node of nodes) {
    if (node.type === 'at-stmt') {
      out.push(node.text);
      continue;
    }
    const h = node.header;
    if (/^@(?:keyframes|-webkit-keyframes|font-face|property|layer)/i.test(h)) {
      out.push(`${h}{${minifyCss(node.body)}}`);
      continue;
    }
    if (/^@(?:media|supports|container)/i.test(h)) {
      const innerNodes = splitTopLevelCss(node.body);
      const filteredInner = filterCssForHome(innerNodes, tokens);
      if (filteredInner.length > 0) {
        out.push(`${h}{${filteredInner.join('')}}`);
      }
      continue;
    }

    const selectors = splitSelectorList(h);
    const keptSelectors = selectors.filter(s => selectorMatchesHome(s, tokens));
    if (keptSelectors.length > 0) {
      const minBody = minifyCss(node.body);
      if (minBody) {
        out.push(`${keptSelectors.join(',')}{${minBody}}`);
      }
    }
  }
  return out;
}

function collectCriticalHomeTokens() {
  const classes = new Set([
    'mobile-header-actions', 'mobile-quick-whatsapp', 'mobile-nav-toggle',
    'hamburger-bar', 'header-scrolled', 'active', 'dropdown-open', 'mobile-nav-lock',
    'header-cta-desktop', 'currency-switcher', 'currency-switcher--mobile',
    'currency-switcher-btn', 'currency-switcher-label', 'currency-switcher-chevron',
    'currency-dropdown-menu', 'currency-option', 'open'
  ]);
  const ids = new Set(['hero-bg-video-1', 'hero-bg-video-2', 'hero-subheading-p', 'hero-extra-text', 'hero-learn-more-btn', 'hero-btn-label', 'hero-btn-icon']);
  const homeHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const start = homeHtml.indexOf('<header class="main-header">');
  const end = homeHtml.indexOf('<!-- Section: Real Client Himalayan Summit Milestones');
  const heroHtml = (start !== -1 && end !== -1) ? homeHtml.slice(start, end) : homeHtml.slice(0, 45000);

  for (const m of heroHtml.matchAll(/\bclass\s*=\s*["']([^"']+)["']/gi)) {
    for (const tok of m[1].split(/\s+/)) if (tok) classes.add(tok);
  }
  for (const m of heroHtml.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)) {
    if (m[1]) ids.add(m[1].trim());
  }
  return { classes, ids };
}

function buildCssAssets() {
  const indexCssPath = path.join(ROOT, 'index.css');
  const footerCssPath = path.join(ROOT, 'footer.css');

  const indexCss = fs.readFileSync(indexCssPath, 'utf8');
  const footerCss = fs.readFileSync(footerCssPath, 'utf8');

  const indexMin = minifyCss(indexCss);
  const footerMin = minifyCss(footerCss);

  fs.writeFileSync(path.join(ROOT, 'index.min.css'), indexMin, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'footer.min.css'), footerMin, 'utf8');

  const tokens = collectHomeTokens();
  const topNodes = splitTopLevelCss(indexCss);
  const homeMin = filterCssForHome(topNodes, tokens).join('');
  fs.writeFileSync(path.join(ROOT, 'home.min.css'), homeMin, 'utf8');

  const critTokens = collectCriticalHomeTokens();
  // Exclude large mega-menu desktop panel styles from critical above-the-fold CSS (still in home.min.css)
  ['mega-menu-dropdown', 'mega-menu-container', 'mega-menu-sidebar', 'mega-sidebar-item', 'mega-menu-content-wrap', 'mega-top-bar', 'mega-talk-pill', 'mega-tab-content', 'mega-content-grid', 'mega-col', 'mega-col-title', 'mega-trek-link', 'mobile-accordion-menu', 'mobile-accordion-overview-link', 'mobile-accordion-group-title', 'nav-dropdown-menu', 'nav-dropdown-link', 'tour-dropdown-menu', 'tour-dropdown-col-title'].forEach(c => critTokens.classes.delete(c));
  const navHideCss = '.mobile-accordion-menu,.mobile-drawer-footer,.nav-dropdown-menu,.tour-dropdown-menu,.mega-tab-content{display:none}.mega-menu-dropdown{position:absolute;top:calc(100% + 4px);left:0;right:0;opacity:0;visibility:hidden;overflow:hidden;z-index:200}@media (max-width: 1024px){.mega-menu-dropdown{display:none !important}}';
  const perfCss = '.summit-milestones-section,#best-selling-packages,#activity-packages,#short-treks-packages,#peak-climbing,#tour-packages,#how-it-works,#why-igloo,#reviews-section,#resources-section,.himalayan-ref-footer{content-visibility:auto;contain-intrinsic-size:auto 550px}';
  const criticalMin = filterCssForHome(topNodes, critTokens).join('') + navHideCss + perfCss;

  // Update <style id="critical-css"> in index.html if marker exists
  const indexHtmlPath = path.join(ROOT, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    let html = fs.readFileSync(indexHtmlPath, 'utf8');
    if (html.includes('<style id="critical-css">')) {
      const updated = html.replace(/<style id="critical-css">[\s\S]*?<\/style>/, `<style id="critical-css">${criticalMin}</style>`);
      if (updated !== html) fs.writeFileSync(indexHtmlPath, updated, 'utf8');
    }
  }

  return {
    indexMinKB: +(indexMin.length / 1024).toFixed(1),
    indexMinGzKB: +(zlib.gzipSync(indexMin).length / 1024).toFixed(1),
    homeMinKB: +(homeMin.length / 1024).toFixed(1),
    homeMinGzKB: +(zlib.gzipSync(homeMin).length / 1024).toFixed(1),
    criticalMinKB: +(criticalMin.length / 1024).toFixed(1),
    criticalMinGzKB: +(zlib.gzipSync(criticalMin).length / 1024).toFixed(1),
    footerMinKB: +(footerMin.length / 1024).toFixed(1),
    footerMinGzKB: +(zlib.gzipSync(footerMin).length / 1024).toFixed(1)
  };
}

if (require.main === module) {
  const stats = buildCssAssets();
  console.log('CSS build complete:', stats);
}

module.exports = { buildCssAssets, minifyCss };
