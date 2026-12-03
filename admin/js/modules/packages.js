import { apiRequest, parseJsonResponse, showToast } from '../api.js';
import { mountRichEditor, getRichEditorHtml } from '../components/richEditor.js';
import { mountMediaPicker } from '../components/mediaPicker.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function previewUrl(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
}

function isVideoMediaUrl(raw) {
  return /\.(mp4|webm|mov)(\?|#|$)/i.test(String(raw || '').trim());
}

function syncMediaPreviewElement(previewId, url, alt = '') {
  const existing = document.getElementById(previewId);
  if (!existing) return;
  const wantVideo = Boolean(url && isVideoMediaUrl(url));
  const isCurrentlyVideo = existing.tagName === 'VIDEO';
  const nextSrc = url ? previewUrl(url) : '';

  if (wantVideo !== isCurrentlyVideo) {
    let el;
    if (wantVideo) {
      el = document.createElement('video');
      el.src = nextSrc;
      el.muted = true;
      el.loop = true;
      el.autoplay = true;
      el.playsInline = true;
      el.preload = 'metadata';
    } else {
      el = document.createElement('img');
      if (nextSrc) el.src = nextSrc;
      el.alt = alt || existing.getAttribute('alt') || '';
      el.loading = 'lazy';
    }
    el.id = previewId;
    existing.replaceWith(el);
    return;
  }
  if (nextSrc) {
    if (existing.getAttribute('src') !== nextSrc) {
      existing.src = nextSrc;
    }
  } else {
    existing.removeAttribute('src');
  }
}

function normalizeArray(val) {
  return Array.isArray(val) ? val : [];
}

function normalizePricing(pkg) {
  const gp = pkg && pkg.groupPricingJson;
  if (gp && !Array.isArray(gp) && typeof gp === 'object') {
    return {
      intro: gp.intro || '',
      tiers: normalizeArray(gp.tiers),
      tableRows: normalizeArray(gp.tableRows),
      sidebarTiers: normalizeArray(gp.sidebarTiers),
      sidebarBullets: normalizeArray(gp.sidebarBullets)
    };
  }
  return {
    intro: '',
    tiers: Array.isArray(gp) ? gp : [],
    tableRows: [],
    sidebarTiers: [],
    sidebarBullets: []
  };
}

function normalizePacking(pkg) {
  const pl = pkg && pkg.packingListJson;
  if (pl && !Array.isArray(pl) && typeof pl === 'object') {
    return {
      intro: pl.intro || '',
      bannerTitle: pl.bannerTitle || '',
      bannerDesc: pl.bannerDesc || '',
      concludingNote: pl.concludingNote || '',
      categories: normalizeArray(pl.categories).map((c) => ({
        title: c.title || '',
        items: normalizeArray(c.items)
      }))
    };
  }
  return {
    intro: '',
    bannerTitle: '',
    bannerDesc: '',
    concludingNote: '',
    categories: Array.isArray(pl) ? [{ title: 'Packing List', items: pl }] : []
  };
}

function normalizeReadBeforeBook(pkg) {
  const rb = pkg && pkg.readBeforeBookJson;
  if (rb && !Array.isArray(rb) && typeof rb === 'object') {
    return {
      title: rb.title || '',
      subtitle: rb.subtitle || '',
      secondarySubtitle: rb.secondarySubtitle || '',
      items: normalizeArray(rb.items)
    };
  }
  return {
    title: '',
    subtitle: '',
    secondarySubtitle: '',
    items: Array.isArray(rb) ? rb : []
  };
}

function normalizeTagsMeta(pkg) {
  const t = pkg && pkg.tagsJson;
  if (t && !Array.isArray(t) && typeof t === 'object') {
    return {
      sidebarBadge: t.sidebarBadge || '',
      itineraryIntro: t.itineraryIntro || '',
      expertCta: t.expertCta || { title: '', subtitle: '', status: '' },
      whyBookTitle: t.whyBookTitle || '',
      whyBookIntro: t.whyBookIntro || '',
      whyBookCards: normalizeArray(t.whyBookCards),
      bookingBanner: t.bookingBanner || { title: '', body: '' },
      bottomCta: t.bottomCta || { badge: '', title: '', body: '' },
      routeMap: t.routeMap || { title: '', subtitle: '', imageUrl: '' },
      faqCategories: normalizeArray(t.faqCategories)
    };
  }
  return {
    sidebarBadge: '',
    itineraryIntro: '',
    expertCta: { title: '', subtitle: '', status: '' },
    whyBookTitle: '',
    whyBookIntro: '',
    whyBookCards: [],
    bookingBanner: { title: '', body: '' },
    bottomCta: { badge: '', title: '', body: '' },
    routeMap: { title: '', subtitle: '', imageUrl: '' },
    faqCategories: []
  };
}

export async function renderPackagesModule(container, { hasPerm }) {
  const state = {
    type: '',
    status: '',
    q: '',
    page: 1,
    options: { destinations: [], categories: [], packages: [] },
    optionsLoaded: false,
    optionsStale: true
  };
  const canWrite = hasPerm('packages:write');
  const canPublish = hasPerm('packages:publish');
  const canDelete = hasPerm('packages:delete');

  async function ensureOptionsLoaded() {
    if (state.optionsLoaded && !state.optionsStale) return state.options;
    try {
      state.options = await apiRequest('/admin/packages/options');
      state.optionsLoaded = true;
      state.optionsStale = false;
    } catch (_err) {
      // keep existing fallback options
    }
    return state.options;
  }

  async function loadPackages() {
    const params = new URLSearchParams({ page: String(state.page), limit: '25' });
    if (state.type) params.set('type', state.type);
    if (state.status) params.set('status', state.status);
    if (state.q) params.set('q', state.q);

    const res = await fetch(`/api/v1/admin/packages?${params.toString()}`, { credentials: 'same-origin' });
    const json = await parseJsonResponse(res, 'Failed to load packages.');
    if (!res.ok || !json.success) throw new Error((json.error && json.error.message) || 'Failed to load packages.');
    return json;
  }

  function adminFactIconSvg(category) {
    const c = String(category || '').toLowerCase();
    if (c.includes('alt') || c.includes('elev')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>';
    }
    if (c.includes('diff') || c.includes('grade') || c.includes('fit')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';
    }
    if (c.includes('accomm') || c.includes('stay') || c.includes('lodge') || c.includes('hotel')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
    }
    if (c.includes('meal') || c.includes('food')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>';
    }
    if (c.includes('season') || c.includes('time') || c.includes('month')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
    }
    if (c.includes('group') || c.includes('guide') || c.includes('team') || c.includes('porter')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    }
    if (c.includes('permit') || c.includes('pass') || c.includes('visa') || c.includes('doc')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
    }
    if (c.includes('transport') || c.includes('flight') || c.includes('drive')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>';
    }
    if (c.includes('start') || c.includes('end') || c.includes('region') || c.includes('route') || c.includes('dest')) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
    }
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  }

  function renderFactRowHtml(f = {}, idx = 0) {
    return `
      <div class="admin-fact-card" data-fact-row>
        <div class="admin-fact-icon-badge" data-fact-icon>${adminFactIconSvg(f.category)}</div>
        <div class="admin-fact-fields">
          <div class="admin-fact-top">
            <input type="text" data-k="category" value="${escapeHtml(f.category || '')}" placeholder="CATEGORY TAG">
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Fact">&times;</button>
          </div>
          <input type="text" data-k="value" value="${escapeHtml(f.value || '')}" placeholder="Headline value (e.g. 9 Days)">
          <div class="admin-fact-bottom">
            <input type="text" data-k="subtitle" value="${escapeHtml(f.subtitle || '')}" placeholder="Subtitle note">
            <input type="number" data-k="altitudeM" min="0" value="${escapeHtml(f.altitudeM ?? '')}" placeholder="Alt (m)" title="Optional data-altitude-m for visualizer">
          </div>
        </div>
      </div>`;
  }

  function renderHighlightRowHtml(text = '') {
    return `
      <div class="admin-highlight-item" data-highlight-row>
        <span class="admin-highlight-check" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </span>
        <input type="text" data-k="text" value="${escapeHtml(text)}" placeholder="Enter highlight bullet statement...">
        <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Highlight">&times;</button>
      </div>`;
  }

  const WHY_BOOK_ICONS = [
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  ];

  function renderWhyCardRowHtml(item = {}, idx = 0) {
    const iconSvg = WHY_BOOK_ICONS[idx % WHY_BOOK_ICONS.length];
    return `
      <div class="admin-why-card" data-why-row>
        <div class="admin-why-icon-badge" aria-hidden="true">${iconSvg}</div>
        <div class="admin-why-fields">
          <div class="admin-why-head">
            <input type="text" data-k="a" value="${escapeHtml(item.title || '')}" placeholder="Card Title (e.g. Trip Briefing &amp; Gear Check)">
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Card">&times;</button>
          </div>
          <textarea data-k="b" rows="2" placeholder="Explain how your team delivers this benefit...">${escapeHtml(item.desc || '')}</textarea>
        </div>
      </div>`;
  }

  const SIDEBAR_SPARKLE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#1A96C8" style="flex-shrink: 0;"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>';

  function renderSidebarTierRowHtml(item = {}) {
    const labelVal = item.label ?? item.title ?? '';
    const priceVal = item.price ?? item.text ?? '';
    const isBest = /best/i.test(String(priceVal));
    return `
      <div class="admin-sb-tier-row ${isBest ? 'is-best' : ''}" data-sidebar-tier-row>
        <input type="text" data-k="a" value="${escapeHtml(labelVal)}" placeholder="Group Label (e.g. 2–4 people)">
        <input type="text" data-k="b" value="${escapeHtml(priceVal)}" placeholder="Price (e.g. USD 1,445 / person (Best Rate))">
        <div class="admin-sb-row-actions">
          <button type="button" class="admin-itin-mini-btn admin-sb-tier-up" title="Move Up">&uarr;</button>
          <button type="button" class="admin-itin-mini-btn admin-sb-tier-down" title="Move Down">&darr;</button>
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Rate Row">&times;</button>
        </div>
      </div>`;
  }

  function renderSidebarBulletRowHtml(text = '') {
    return `
      <div class="admin-sb-bullet-row" data-sidebar-bullet-row>
        <span class="admin-sb-sparkle" aria-hidden="true">${SIDEBAR_SPARKLE_SVG}</span>
        <input type="text" data-k="text" value="${escapeHtml(text)}" placeholder="e.g. Trek Leading by well trained Team">
        <div class="admin-sb-row-actions">
          <button type="button" class="admin-itin-mini-btn admin-sb-bullet-up" title="Move Up">&uarr;</button>
          <button type="button" class="admin-itin-mini-btn admin-sb-bullet-down" title="Move Down">&darr;</button>
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Bullet">&times;</button>
        </div>
      </div>`;
  }

  function renderSimplePairHtml(attrName, item = {}, idx = 0, labelA = 'Title', labelB = 'Description') {
    const valA = typeof item === 'string' ? item : (item.title || item.label || item.category || '');
    const valB = typeof item === 'string' ? '' : (item.text || item.desc || item.price || item.status || '');
    return `
      <div class="pkg-repeater-card" ${attrName}>
        <div class="pkg-repeater-head">
          <span class="pkg-repeater-title">#${idx + 1}</span>
          <button type="button" class="btn btn-outline btn-sm pkg-remove-row">Remove</button>
        </div>
        <div class="pkg-inline-grid-2">
          <div class="form-field"><label>${escapeHtml(labelA)}</label><input type="text" data-k="a" value="${escapeHtml(valA)}"></div>
          <div class="form-field"><label>${escapeHtml(labelB)}</label><input type="text" data-k="b" value="${escapeHtml(valB)}"></div>
        </div>
      </div>`;
  }

  function renderIncExcCardHtml(kind, item = {}) {
    const isInc = kind === 'inc';
    const valA = typeof item === 'string' ? item : (item.title || '');
    const valB = typeof item === 'string' ? '' : (item.text || item.desc || '');
    const attrName = isInc ? 'data-inc-row' : 'data-exc-row';
    const iconSvg = isInc
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F6851F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="16 10 11 15 8 12"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    return `
      <div class="admin-inc-exc-card ${isInc ? 'include' : 'exclude'}" ${attrName}>
        <div class="admin-inc-exc-icon" aria-hidden="true">${iconSvg}</div>
        <div class="admin-inc-exc-body">
          <div class="admin-inc-exc-head">
            <input type="text" data-k="a" value="${escapeHtml(valA)}" placeholder="${isInc ? 'Inclusion Title (e.g. Airport Transfers)' : 'Exclusion Title (e.g. International Flights)'}">
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Item">&times;</button>
          </div>
          <textarea data-k="b" rows="2" placeholder="${isInc ? 'Explain what this includes on the route...' : 'Explain what travellers arrange separately...'}">${escapeHtml(valB)}</textarea>
        </div>
      </div>`;
  }

  function splitDayNarrativeAndPhotos(rawHtml) {
    const html = String(rawHtml || '').trim();
    if (!html) return { narrativeHtml: '', photos: [] };
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    const photos = [];
    const seen = new Set();
    const pushImg = (img) => {
      const src = img.getAttribute('src') || '';
      if (!src) return;
      const cleanSrc = previewUrl(src);
      if (seen.has(cleanSrc)) return;
      seen.add(cleanSrc);
      photos.push({ src: cleanSrc, alt: img.getAttribute('alt') || '' });
    };

    tmp.querySelectorAll('.itinerary-photos-grid, .itinerary-single-figure').forEach((grid) => {
      grid.querySelectorAll('img').forEach(pushImg);
      grid.remove();
    });
    tmp.querySelectorAll('figure').forEach((fig) => {
      if (fig.querySelector('img')) {
        const textNodes = [];
        Array.from(fig.childNodes).forEach((node) => {
          if (node.nodeType === 3 && node.textContent.trim()) {
            textNodes.push(node.textContent.trim());
          }
        });
        fig.querySelectorAll('img').forEach(pushImg);
        if (textNodes.length > 0) {
          const p = document.createElement('p');
          p.textContent = textNodes.join(' ');
          fig.replaceWith(p);
        } else {
          fig.remove();
        }
      }
    });
    tmp.querySelectorAll('p').forEach((p) => {
      if (!p.querySelector('img, iframe, video') && !p.textContent.replace(/\u00a0/g, '').trim()) {
        p.remove();
      }
    });
    return { narrativeHtml: tmp.innerHTML.trim(), photos };
  }

  function renderItinPhotoCardHtml(photo = {}) {
    const srcVal = previewUrl(photo.src || '');
    return `
      <div class="admin-itin-photo-card" data-itin-photo-item data-src="${escapeHtml(srcVal)}">
        <div class="admin-itin-photo-thumb">
          <img src="${escapeHtml(srcVal)}" alt="${escapeHtml(photo.alt || '')}" loading="lazy" decoding="async">
          <div class="admin-itin-photo-actions">
            <button type="button" class="admin-itin-photo-left" title="Move Left">&larr;</button>
            <button type="button" class="admin-itin-photo-right" title="Move Right">&rarr;</button>
            <button type="button" class="danger admin-itin-photo-remove" title="Remove Photo">&times;</button>
          </div>
        </div>
        <div class="admin-itin-photo-meta">
          <input type="text" data-k="photoAlt" value="${escapeHtml(photo.alt || '')}" placeholder="Alt text / caption">
        </div>
      </div>`;
  }

  function buildEbcStyleSubtitle(d = {}) {
    const parts = [];
    if (d.routeSummary) {
      parts.push(String(d.routeSummary).trim());
    } else if (d.altitudeM !== '' && d.altitudeM !== null && d.altitudeM !== undefined && Number.isFinite(Number(d.altitudeM))) {
      parts.push(`Overnight ~${Number(d.altitudeM).toLocaleString()} m`);
    }
    if (d.distanceKm) parts.push(String(d.distanceKm).trim());
    if (d.durationHours) parts.push(String(d.durationHours).trim());
    if (parts.length < 2 && d.accommodation) parts.push(String(d.accommodation).trim());
    if (parts.length < 3 && d.meals) parts.push(String(d.meals).trim());
    return parts.filter(Boolean).slice(0, 3).join(' • ');
  }

  function formatDaySubPreview(d) {
    const cleanTitle = String(d.title || '').replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim();
    const split = d._split || splitDayNarrativeAndPhotos(d.descriptionHtml || '');
    const photoCount = typeof d._photoCount === 'number' ? d._photoCount : split.photos.length;
    const hasNarrative = Boolean(String(split.narrativeHtml || '').replace(/<[^>]+>/g, '').trim() || /<img\b/i.test(String(split.narrativeHtml || '')));
    const chips = [];
    if (d.altitudeM !== '' && d.altitudeM !== null && d.altitudeM !== undefined && Number.isFinite(Number(d.altitudeM))) {
      chips.push({ cls: 'alt', label: `${Number(d.altitudeM).toLocaleString()} m` });
    }
    if (d.durationHours) chips.push({ cls: 'time', label: String(d.durationHours).trim() });
    if (d.distanceKm) chips.push({ cls: '', label: String(d.distanceKm).trim() });
    if (d.accommodation) chips.push({ cls: 'stay', label: String(d.accommodation).trim() });
    if (hasNarrative) chips.push({ cls: 'narrative', label: 'Narrative ✓' });
    if (photoCount > 0) chips.push({ cls: 'photos', label: `${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}` });
    const ebcSub = buildEbcStyleSubtitle(d);
    return {
      cleanTitle: cleanTitle || 'Untitled Day Stage',
      subLine: String(d.subtitle || '').trim() || ebcSub || 'Full trail schedule',
      chipsHtml: chips.map((c) => `<span class="admin-itin-chip ${c.cls}">${escapeHtml(c.label)}</span>`).join('')
    };
  }

  function renderDayRowHtml(d = {}, idx = 0, isOpen = idx === 0) {
    const dayNum = d.dayNumber || idx + 1;
    const split = splitDayNarrativeAndPhotos(d.descriptionHtml || '');
    const prev = formatDaySubPreview({ ...d, _split: split });
    const photos = split.photos;
    return `
      <div class="admin-itin-card ${isOpen ? 'is-open' : ''}" data-day-row>
        <div class="admin-itin-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
          <div class="admin-itin-header-left">
            <h5 class="admin-itin-day-title">
              <span class="admin-itin-day-label">Day ${escapeHtml(dayNum)}:</span>
              <span class="admin-itin-title-text">${escapeHtml(prev.cleanTitle)}</span>
            </h5>
            <p class="admin-itin-subtitle-preview">${escapeHtml(prev.subLine)}</p>
            <div class="admin-itin-preview-chips">${prev.chipsHtml}</div>
          </div>
          <div class="admin-itin-header-right">
            <button type="button" class="admin-itin-mini-btn admin-itin-up" title="Move Day Up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn admin-itin-down" title="Move Day Down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn admin-itin-insert-below" title="Insert New Day Below">+ Below</button>
            <button type="button" class="admin-itin-mini-btn admin-itin-dup" title="Duplicate Day">Duplicate</button>
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Day">Remove</button>
            <span class="admin-itin-chevron" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </div>
        </div>
        <div class="admin-itin-body">
          <div class="admin-itin-core-grid">
            <div class="form-field"><label>Day #</label><input type="number" data-k="dayNumber" min="1" value="${escapeHtml(dayNum)}"></div>
            <div class="form-field"><label>Day Title *</label><input type="text" data-k="title" value="${escapeHtml(d.title || '')}" placeholder="e.g. Arrival in Kathmandu" required></div>
            <div class="form-field"><label>Max Altitude (m)</label><input type="number" data-k="altitudeM" min="0" value="${escapeHtml(d.altitudeM ?? '')}" placeholder="1400"></div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <div class="admin-itin-sub-row">
              <label style="margin:0;">Card Header Subtitle <small style="color:#64748B; font-weight:500;">(EBC format: Route • Distance • Travel Time or Overnight Alt • Stay • Meals)</small></label>
              <button type="button" class="admin-itin-autofill-btn" title="Generate EBC-style subtitle from fields below">Auto-fill EBC Style</button>
            </div>
            <input type="text" data-k="subtitle" value="${escapeHtml(d.subtitle || '')}" placeholder="e.g. Overnight ~1,400 m • 3-Star Hotel in Kathmandu • Welcome Dinner">
          </div>

          <!-- 6 Color-Coded Meta Badges Mirroring Frontend .itinerary-meta-box -->
          <div class="admin-itin-meta-box">
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #FAF5FF; color: #7C3AED;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              </div>
              <div class="form-field"><label>Route</label><input type="text" data-k="routeSummary" value="${escapeHtml(d.routeSummary || '')}" placeholder="Lukla (2,860 m) to Phakding (2,610 m)"></div>
            </div>
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #EFF6FF; color: #1D4ED8;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
              </div>
              <div class="form-field"><label>Main Activity</label><input type="text" data-k="activityType" value="${escapeHtml(d.activityType || '')}" placeholder="Airport Pickup &amp; Briefing"></div>
            </div>
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #EEF2FF; color: #4F46E5;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div class="form-field"><label>Travel Time</label><input type="text" data-k="durationHours" value="${escapeHtml(d.durationHours || '')}" placeholder="~3–4 hours walking"></div>
            </div>
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #FFFBEB; color: #D97706;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>
              </div>
              <div class="form-field"><label>Distance</label><input type="text" data-k="distanceKm" value="${escapeHtml(d.distanceKm || '')}" placeholder="~8 km"></div>
            </div>
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #ECFDF5; color: #059669;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              </div>
              <div class="form-field"><label>Stay</label><input type="text" data-k="accommodation" value="${escapeHtml(d.accommodation || '')}" placeholder="Teahouse / 3-Star Hotel"></div>
            </div>
            <div class="admin-itin-meta-field">
              <div class="admin-itin-meta-badge" style="background: #FFF1F2; color: #E11D48;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/></svg>
              </div>
              <div class="form-field"><label>Meals</label><input type="text" data-k="meals" value="${escapeHtml(d.meals || '')}" placeholder="Breakfast, lunch and dinner"></div>
            </div>
          </div>

          <div class="form-field" style="margin-top:12px;">
            <label>Day Narrative Description</label>
            <div class="pkg-rte-host" data-k="descriptionHtml" data-rte-compact="1" data-initial-html="${escapeHtml(split.narrativeHtml)}"></div>
          </div>

          <!-- Dedicated Day Photos Grid (Mirrors EBC 4-Column 4:3 .itinerary-photos-grid) -->
          <div class="admin-itin-photos-section">
            <div class="admin-itin-photos-head">
              <div class="admin-itin-photos-title">
                <span>Day Photos (EBC 4:3 Grid)</span>
                <span class="admin-itin-count-pill" data-itin-photo-count>${photos.length} ${photos.length === 1 ? 'Photo' : 'Photos'}</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm admin-itin-add-photo">+ Pick Photo</button>
                <button type="button" class="btn btn-outline btn-sm admin-itin-toggle-url-bar">+ Paste URL</button>
              </div>
            </div>
            <div class="rte-drawer-bar hidden" data-itin-url-bar style="margin-bottom:10px;">
              <input type="text" data-k="newPhotoUrl" placeholder="images/... or https://...">
              <input type="text" data-k="newPhotoAlt" placeholder="Alt text">
              <button type="button" class="btn btn-primary btn-sm admin-itin-add-photo-url-apply">Add</button>
              <button type="button" class="btn btn-outline btn-sm admin-itin-add-photo-url-close">Cancel</button>
            </div>
            <div class="admin-itin-photos-empty ${photos.length > 0 ? 'hidden' : ''}" data-itin-photos-empty>
              No day photos yet — pick 1 to 4 photos from Media Library to mirror the Everest Base Camp 4:3 day gallery.
            </div>
            <div class="admin-itin-photos-grid ${photos.length === 0 ? 'hidden' : ''}" data-itin-photos-grid>
              ${photos.map((p) => renderItinPhotoCardHtml(p)).join('')}
            </div>
            <div class="admin-itin-photo-picker-host hidden" data-itin-picker-host></div>
          </div>
        </div>
      </div>`;
  }

  function renderTierRowHtml(t = {}, idx = 0) {
    const isBest = Boolean(t.highlight || /best/i.test(t.note || '') || idx === 2);
    return `
      <div class="admin-tier-card ${isBest ? 'best-value' : ''}" data-tier-row>
        <button type="button" class="admin-itin-mini-btn danger pkg-remove-row admin-tier-remove" title="Remove Tier">&times;</button>
        <input type="text" data-k="label" value="${escapeHtml(t.label || '')}" placeholder="Group Size (e.g. 2–4 People)">
        <input type="text" data-k="price" value="${escapeHtml(t.price || '')}" placeholder="USD 1,405">
        <input type="text" data-k="note" value="${escapeHtml(t.note || '')}" placeholder="Best Value / Small Group">
      </div>`;
  }

  function buildStandard2026Departures(curPrice, curDays) {
    const priceNum = Number(curPrice || 995);
    const days = Math.max(1, Number(curDays || 10));
    const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const seeds = [
      { month: 'AUG', day: '05', sMonth: 7, sDay: 5, status: 'AVAILABLE' },
      { month: 'AUG', day: '09', sMonth: 7, sDay: 9, status: 'AVAILABLE' },
      { month: 'AUG', day: '13', sMonth: 7, sDay: 13, status: 'AVAILABLE' },
      { month: 'AUG', day: '17', sMonth: 7, sDay: 17, status: 'AVAILABLE' },
      { month: 'AUG', day: '21', sMonth: 7, sDay: 21, status: 'AVAILABLE' },
      { month: 'AUG', day: '24', sMonth: 7, sDay: 24, status: 'AVAILABLE' },
      { month: 'SEP', day: '02', sMonth: 8, sDay: 2, status: 'GUARANTEED' },
      { month: 'SEP', day: '10', sMonth: 8, sDay: 10, status: 'AVAILABLE' },
      { month: 'OCT', day: '04', sMonth: 9, sDay: 4, status: 'GUARANTEED' },
      { month: 'OCT', day: '15', sMonth: 9, sDay: 15, status: 'AVAILABLE' },
      { month: 'NOV', day: '02', sMonth: 10, sDay: 2, status: 'AVAILABLE' },
      { month: 'DEC', day: '01', sMonth: 11, sDay: 1, status: 'AVAILABLE' }
    ];
    const priceText = `$${priceNum.toLocaleString()} pp`;
    return seeds.map((sd) => {
      const endDt = new Date(2026, sd.sMonth, sd.sDay + Math.max(0, days - 1));
      const title = `${mNames[sd.sMonth]} ${sd.sDay} – ${mNames[endDt.getMonth()]} ${endDt.getDate()}, ${endDt.getFullYear()}`;
      return { month: sd.month, day: sd.day, title, status: sd.status, price: priceText };
    });
  }

  function renderDepartureRowHtml(dep = {}, idx = 0) {
    const mon = String(dep.month || 'SEP').toUpperCase().slice(0, 3);
    const dayStr = String(dep.day || '05').padStart(2, '0');
    return `
      <div class="admin-dep-row" data-dep-row data-month="${escapeHtml(mon)}">
        <div class="admin-dep-badge">
          <div class="admin-dep-badge-top" data-dep-badge-mon>${escapeHtml(mon)}</div>
          <div class="admin-dep-badge-day" data-dep-badge-day>${escapeHtml(dayStr)}</div>
        </div>
        <div class="admin-dep-fields">
          <div class="form-field"><label>Month</label><input type="text" data-k="month" value="${escapeHtml(mon)}" placeholder="OCT" maxlength="3"></div>
          <div class="form-field"><label>Day</label><input type="text" data-k="day" value="${escapeHtml(dayStr)}" placeholder="12" maxlength="2"></div>
          <div class="form-field"><label>Date Range Title</label><input type="text" data-k="title" value="${escapeHtml(dep.title || '')}" placeholder="Oct 12 – Oct 21, 2026"></div>
          <div class="form-field"><label>Status</label><input type="text" data-k="status" value="${escapeHtml(dep.status || 'AVAILABLE')}"></div>
          <div class="form-field"><label>Price pp</label><input type="text" data-k="price" value="${escapeHtml(dep.price || '')}" placeholder="$890 pp"></div>
        </div>
        <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Departure">&times;</button>
      </div>`;
  }

  function renderPackingItemHtml(item = {}) {
    return `
      <div class="admin-pack-item-card" data-pack-item>
        <div class="admin-pack-item-top">
          <input type="text" data-k="label" value="${escapeHtml(item.label || '')}" placeholder="Gear name">
          <input type="text" data-k="qty" value="${escapeHtml(item.qty || '')}" placeholder="Qty">
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-pack-item" title="Remove Item">&times;</button>
        </div>
        <input type="text" data-k="desc" value="${escapeHtml(item.desc || '')}" placeholder="Description / usage">
      </div>`;
  }

  const PACK_CAT_THEMES = [
    { icon: '🥾', bg: '#FFF7ED', color: '#EA580C' },
    { icon: '🧥', bg: '#EFF6FF', color: '#1D4ED8' },
    { icon: '⛺', bg: '#F5F3FF', color: '#7C3AED' },
    { icon: '🧼', bg: '#ECFDF5', color: '#059669' },
    { icon: '🔌', bg: '#FEF3C7', color: '#D97706' },
    { icon: '📄', bg: '#FFF1F2', color: '#E11D48' }
  ];

  function renderPackingCategoryHtml(cat = {}, idx = 0) {
    const items = normalizeArray(cat.items);
    const theme = PACK_CAT_THEMES[idx % PACK_CAT_THEMES.length];
    return `
      <div class="admin-pack-cat-card" data-pack-cat>
        <div class="admin-pack-cat-head">
          <span class="admin-pack-cat-badge" style="background:${theme.bg}; color:${theme.color};">${theme.icon}</span>
          <input type="text" data-k="title" value="${escapeHtml(cat.title || '')}" placeholder="Category Title (e.g. Hiking Gear)">
          <button type="button" class="admin-itin-mini-btn pkg-add-pack-item">+ Item</button>
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Category">&times;</button>
        </div>
        <div data-pack-items-wrap>
          ${items.map((it) => renderPackingItemHtml(it)).join('')}
        </div>
      </div>`;
  }

  function adminDetailIconSvg(key = '') {
    const k = String(key || '').toLowerCase();
    const base = 'width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    if (k.includes('difficulty') || k.includes('fitness')) {
      return `<svg ${base}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;
    }
    if (k.includes('altitude') || k.includes('acclimat')) {
      return `<svg ${base}><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>`;
    }
    if (k.includes('insurance') || k.includes('medical')) {
      return `<svg ${base}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`;
    }
    if (k.includes('accommodation') || k.includes('room') || k.includes('lodge') || k.includes('hotel')) {
      return `<svg ${base}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
    }
    if (k.includes('food') || k.includes('diet') || k.includes('meal')) {
      return `<svg ${base}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>`;
    }
    if (k.includes('water') || k.includes('drink')) {
      return `<svg ${base}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
    }
    if (k.includes('guide') || k.includes('porter')) {
      return `<svg ${base}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
    }
    if (k.includes('shower') || k.includes('charg') || k.includes('comm')) {
      return `<svg ${base}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
    }
    if (k.includes('flight') || k.includes('transport') || k.includes('delay')) {
      return `<svg ${base}><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`;
    }
    return `<svg ${base}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
  }

  function renderDetailTopicHtml(t = {}, idx = 0, isOpen = idx === 0) {
    const idStr = t.id || `topic-${idx + 1}`;
    const hasContent = Boolean(String(t.contentHtml || '').replace(/<[^>]+>/g, '').trim());
    return `
      <div class="admin-detail-card ${isOpen ? 'is-open' : ''} ${hasContent ? 'is-ready' : ''}" data-detail-row>
        <div class="admin-detail-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
          <div class="admin-detail-header-left">
            <div class="admin-detail-icon-box">
              <span data-detail-icon>${adminDetailIconSvg(idStr || t.title)}</span>
              <div class="admin-detail-check-bubble" title="Briefing status">
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
            </div>
            <div class="admin-detail-title-meta">
              <h5 class="admin-detail-title-preview">${escapeHtml(t.title || `Topic #${idx + 1}`)}</h5>
              <span class="admin-detail-id-chip">${escapeHtml(idStr)}</span>
            </div>
          </div>
          <div class="admin-itin-header-right">
            <button type="button" class="admin-itin-mini-btn admin-detail-up" title="Move Topic Up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn admin-detail-down" title="Move Topic Down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Topic">Remove</button>
            <span class="admin-detail-chevron" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </div>
        </div>
        <div class="admin-detail-body">
          <div class="form-row-2">
            <div class="form-field"><label>Topic Key ID</label><input type="text" data-k="id" value="${escapeHtml(idStr)}" placeholder="e.g. difficulty"></div>
            <div class="form-field"><label>Heading Title</label><input type="text" data-k="title" value="${escapeHtml(t.title || '')}" placeholder="e.g. Trek Difficulty and Fitness"></div>
          </div>
          <div class="form-field" style="margin-top:10px;"><label>Topic Briefing Content</label><div class="pkg-rte-host" data-k="contentHtml" data-rte-compact="1" data-initial-html="${escapeHtml(t.contentHtml || '')}"></div></div>
        </div>
      </div>`;
  }

  function parseAltMeters(val) {
    const num = parseInt(String(val || '').replace(/,/g, ''), 10);
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function getAltBadgeMeta(meters) {
    if (!meters) return { cls: 'admin-alt-val-low', label: 'Standard' };
    if (meters >= 3800) return { cls: 'admin-alt-val-high', label: 'High Pass' };
    if (meters >= 2500) return { cls: 'admin-alt-val-med', label: 'Alpine Zone' };
    return { cls: 'admin-alt-val-low', label: 'Valley Stage' };
  }

  function renderAltTableRowHtml(r = {}) {
    const meters = parseAltMeters(r.altitude);
    const meta = getAltBadgeMeta(meters);
    return `
      <div class="admin-alt-row" data-alt-row>
        <input type="text" data-k="day" value="${escapeHtml(r.day || '')}" placeholder="Day 1">
        <input type="text" data-k="stop" value="${escapeHtml(r.stop || '')}" placeholder="Overnight Stop / Location">
        <input type="text" data-k="altitude" value="${escapeHtml(r.altitude || '')}" placeholder="3,850 m">
        <span class="admin-alt-val-badge ${meta.cls}" data-alt-tier-badge>${escapeHtml(meta.label)}</span>
        <div style="display:flex; gap:4px; justify-content:flex-end;">
          <button type="button" class="admin-itin-mini-btn admin-alt-up" title="Move Up">&uarr;</button>
          <button type="button" class="admin-itin-mini-btn admin-alt-down" title="Move Down">&darr;</button>
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-alt-row" title="Remove Stop">&times;</button>
        </div>
      </div>`;
  }

  function renderHigherPlaceRowHtml(hp = {}, idx = 0) {
    const isFirst = idx % 2 === 0;
    const iconSvg = isFirst
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';
    const tagCls = isFirst ? 'amber' : 'sky';
    const iconBg = isFirst ? '#FFF7ED' : '#F0F9FF';
    const iconColor = isFirst ? '#D97706' : '#0284C7';
    const featStroke = isFirst ? '#1A96C8' : '#10B981';
    return `
      <article class="admin-hp-card" data-hp-row>
        <div class="admin-hp-top">
          <input type="text" class="admin-hp-tag-input ${tagCls}" data-k="tag" value="${escapeHtml(hp.tag || '')}" placeholder="${isFirst ? 'Day 4 • High Pass' : 'Day 3 • Alpine Settlement'}">
          <input type="text" class="admin-hp-alt-input" data-k="altitude" value="${escapeHtml(hp.altitude || '')}" placeholder="3,850 m">
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Place">&times;</button>
        </div>
        <div class="admin-hp-title-wrap">
          <span class="admin-hp-icon-box" style="background:${iconBg}; color:${iconColor};">${iconSvg}</span>
          <input type="text" data-k="title" value="${escapeHtml(hp.title || '')}" placeholder="Milestone / Viewpoint Title">
        </div>
        <textarea data-k="desc" rows="2" placeholder="Describe panoramic views, acclimatisation role, or trail milestone...">${escapeHtml(hp.desc || '')}</textarea>
        <div class="admin-hp-feature-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${featStroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          <input type="text" data-k="featureTag" value="${escapeHtml(hp.featureTag || '')}" placeholder="${isFirst ? 'Scenic Himalayan Vista' : 'Safe Ascent Profile'}">
        </div>
      </article>`;
  }

  const SEASON_STAT_THEMES = [
    {
      tagBg: '#FEF3C7', tagColor: '#B45309', iconBg: '#FFFBEB', iconColor: '#D97706',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
    },
    {
      tagBg: '#ECFDF5', tagColor: '#059669', iconBg: '#ECFDF5', iconColor: '#10B981',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/></svg>'
    },
    {
      tagBg: '#EFF6FF', tagColor: '#1D4ED8', iconBg: '#EFF6FF', iconColor: '#2563EB',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>'
    },
    {
      tagBg: '#F0FDFA', tagColor: '#0F766E', iconBg: '#F0FDFA', iconColor: '#0D9488',
      icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>'
    }
  ];

  function renderSeasonCardHtml(sc = {}, idx = 0) {
    const theme = SEASON_STAT_THEMES[idx % SEASON_STAT_THEMES.length];
    return `
      <div class="admin-alt-stat-card" data-season-card>
        <div class="admin-alt-stat-header">
          <input type="text" data-k="tag" value="${escapeHtml(sc.tag || '')}" placeholder="Peak Season" style="flex:1; min-width:0; border:0; border-radius:999px; background:${theme.tagBg}; color:${theme.tagColor}; font-size:0.7rem; font-weight:800; text-transform:uppercase; padding:3px 9px; outline:none;">
          <span class="admin-alt-stat-icon" style="background:${theme.iconBg}; color:${theme.iconColor};">${theme.icon}</span>
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove Card">&times;</button>
        </div>
        <input type="text" data-k="season" value="${escapeHtml(sc.season || '')}" placeholder="Autumn (Sep–Nov)" style="width:100%; border:1px solid #CBD5E1; border-radius:7px; padding:6px 8px; font-weight:700; font-size:0.9rem; color:#0E3458;">
        <input type="text" data-k="rangeDesc" value="${escapeHtml(sc.rangeDesc || '')}" placeholder="Crisp skies & festive trails" style="width:100%; border:1px solid #E2E8F0; border-radius:6px; padding:5px 8px; font-size:0.8rem; color:#475569;">
      </div>`;
  }

  function getSeasonCardTheme(seasonName = '', idx = 0) {
    const s = String(seasonName || '').toLowerCase();
    if (s.includes('spring')) {
      return { border: '#10B981', iconBg: '#ECFDF5', iconCol: '#10B981', pillBg: '#DCFCE7', pillCol: '#166534', pillBorder: '#BBF7D0', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/></svg>' };
    }
    if (s.includes('autumn') || s.includes('fall')) {
      return { border: '#F6851F', iconBg: '#FFF7ED', iconCol: '#EA580C', pillBg: '#FFEDD5', pillCol: '#9A3412', pillBorder: '#FED7AA', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' };
    }
    if (s.includes('winter')) {
      return { border: '#3B82F6', iconBg: '#EFF6FF', iconCol: '#2563EB', pillBg: '#EFF6FF', pillCol: '#1D4ED8', pillBorder: '#BFDBFE', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>' };
    }
    if (s.includes('monsoon') || s.includes('summer')) {
      return { border: '#0D9488', iconBg: '#F0FDFA', iconCol: '#0D9488', pillBg: '#FEF3C7', pillCol: '#92400E', pillBorder: '#FDE68A', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>' };
    }
    const fallbacks = [
      { border: '#10B981', iconBg: '#ECFDF5', iconCol: '#10B981', pillBg: '#DCFCE7', pillCol: '#166534', pillBorder: '#BBF7D0' },
      { border: '#F6851F', iconBg: '#FFF7ED', iconCol: '#EA580C', pillBg: '#FFEDD5', pillCol: '#9A3412', pillBorder: '#FED7AA' },
      { border: '#3B82F6', iconBg: '#EFF6FF', iconCol: '#2563EB', pillBg: '#EFF6FF', pillCol: '#1D4ED8', pillBorder: '#BFDBFE' },
      { border: '#0D9488', iconBg: '#F0FDFA', iconCol: '#0D9488', pillBg: '#FEF3C7', pillCol: '#92400E', pillBorder: '#FDE68A' }
    ];
    const fb = fallbacks[idx % fallbacks.length];
    return { ...fb, icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/></svg>' };
  }

  function renderSeasonalTableRowHtml(r = {}, idx = 0) {
    const th = getSeasonCardTheme(r.season, idx);
    return `
      <div class="admin-season-cond-card" data-wtable-row style="border-top: 4px solid ${th.border};">
        <div class="admin-season-cond-top">
          <span class="admin-season-icon-box" style="background:${th.iconBg}; color:${th.iconCol};">${th.icon}</span>
          <input type="text" data-k="season" value="${escapeHtml(r.season || '')}" placeholder="Spring">
          <input type="text" data-k="months" value="${escapeHtml(r.months || '')}" placeholder="March–May" style="background:${th.pillBg}; color:${th.pillCol}; border:1px solid ${th.pillBorder};">
          <button type="button" class="admin-itin-mini-btn danger pkg-remove-wtable-row" title="Remove Season">&times;</button>
        </div>
        <textarea data-k="expect" rows="3" placeholder="Describe daytime/nighttime temperatures, visibility, trail surface, and seasonal conditions...">${escapeHtml(r.expect || '')}</textarea>
        <div class="admin-season-bestfor">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${th.iconCol}" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <strong>Best For:</strong>
          <input type="text" data-k="bestFor" value="${escapeHtml(r.bestFor || '')}" placeholder="e.g. Rhododendron blooms &amp; mild days">
        </div>
      </div>`;
  }

  const ADMIN_FAQ_CATS = [
    {
      enumKey: 'GENERAL',
      domKey: 'general',
      label: 'General & Route',
      chipBg: '#E0F2FE',
      chipColor: '#0369A1',
      icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    },
    {
      enumKey: 'GEAR',
      domKey: 'gear',
      label: 'Gear & Porters',
      chipBg: '#FEF3C7',
      chipColor: '#B45309',
      icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>'
    },
    {
      enumKey: 'HEALTH',
      domKey: 'health',
      label: 'Health & Altitude',
      chipBg: '#ECFDF5',
      chipColor: '#047857',
      icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>'
    },
    {
      enumKey: 'BOOKING',
      domKey: 'booking',
      label: 'Booking & Solo Trekkers',
      chipBg: '#F3E8FF',
      chipColor: '#6D28D9',
      icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
    }
  ];

  function resolveFaqCatsMeta(catLabels = []) {
    return ADMIN_FAQ_CATS.map((def) => {
      const found = Array.isArray(catLabels) ? catLabels.find((c) => c && c.enumKey === def.enumKey) : null;
      return {
        ...def,
        label: (found && found.label && String(found.label).trim()) || def.label
      };
    });
  }

  function getFaqCatMeta(enumKey, catLabels = []) {
    const resolved = resolveFaqCatsMeta(catLabels);
    return resolved.find((c) => c.enumKey === enumKey) || resolved[0];
  }

  function renderFaqRowHtml(f = {}, idx = 0, catLabels = [], isOpen = idx === 0) {
    const resolvedCats = resolveFaqCatsMeta(catLabels);
    const activeCatKey = resolvedCats.some((c) => c.enumKey === f.category) ? f.category : 'GENERAL';
    const catMeta = getFaqCatMeta(activeCatKey, resolvedCats);
    return `
      <div class="admin-faq-item ${isOpen ? 'is-open' : ''}" data-faq-row data-faq-category="${escapeHtml(activeCatKey)}">
        <div class="admin-faq-item-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
          <div class="admin-faq-item-left">
            <span class="admin-faq-cat-chip" data-faq-chip style="background:${catMeta.chipBg}; color:${catMeta.chipColor};">${escapeHtml(catMeta.label)}</span>
            <span class="admin-faq-q-preview">${escapeHtml(f.question || 'New FAQ Question...')}</span>
          </div>
          <div class="admin-itin-header-right">
            <button type="button" class="admin-itin-mini-btn admin-faq-up" title="Move FAQ Up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn admin-faq-down" title="Move FAQ Down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn danger pkg-remove-row" title="Remove FAQ">Remove</button>
            <span class="admin-faq-toggle-circle" aria-hidden="true">&#8250;</span>
          </div>
        </div>
        <div class="admin-faq-item-body">
          <div class="form-row-2">
            <div class="form-field">
              <label>Category</label>
              <select data-k="category">
                ${resolvedCats.map((c) => `<option value="${c.enumKey}" ${activeCatKey === c.enumKey ? 'selected' : ''}>${escapeHtml(c.label)} (${c.enumKey})</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Question *</label><input type="text" data-k="question" value="${escapeHtml(f.question || '')}" placeholder="e.g. Can I do this trek without previous experience?" required></div>
          </div>
          <div class="form-field" style="margin-top:10px;"><label>Answer *</label><div class="pkg-rte-host" data-k="answerHtml" data-rte-compact="1" data-initial-html="${escapeHtml(f.answerHtml || '')}"></div></div>
        </div>
      </div>`;
  }

  function attachMediaPicker(targetInputId, targetPreviewId = null) {
    const pickerHost = document.getElementById('pkg-media-picker-box');
    if (!pickerHost) return;
    const isRouteMap = targetInputId === 'pkg-map-url';
    mountMediaPicker(pickerHost, {
      title: isRouteMap ? 'Pick Route Map Image from Media Library' : 'Pick or Upload Photo / Video from Media Library',
      resourceType: isRouteMap ? 'IMAGE' : 'ALL',
      onSelect: ({ url, alt }) => {
        const input = document.getElementById(targetInputId);
        if (input) {
          input.value = url;
          const slotCard = input.closest('[data-hero-slot], [data-extra-gal-row]');
          const altInput = slotCard ? slotCard.querySelector('[data-k="altText"]') : null;
          if (altInput && !altInput.value.trim() && alt) {
            altInput.value = alt;
          }
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (targetPreviewId) {
          syncMediaPreviewElement(targetPreviewId, url, alt);
        }
      }
    });
    pickerHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  let extraGalSeq = 0;
  function renderExtraGalleryCardHtml(g = {}, idx = 0) {
    const uid = `extra-${++extraGalSeq}`;
    const imgVal = g.imageUrl || (g.media ? (g.media.legacyLocalPath || g.media.secureUrl || '') : '') || '';
    const altVal = g.caption || g.altText || (g.media && g.media.altText) || '';
    const isVid = (g.media && g.media.resourceType === 'VIDEO') || isVideoMediaUrl(imgVal);
    return `
      <div class="admin-extra-gal-card" data-extra-gal-row>
        <div class="admin-extra-gal-thumb">
          ${isVid
            ? `<video id="extra-prev-${uid}" src="${escapeHtml(previewUrl(imgVal))}" muted playsinline preload="none" style="background:linear-gradient(135deg,#0F172A,#1E293B);"></video>`
            : `<img id="extra-prev-${uid}" src="${escapeHtml(previewUrl(imgVal))}" alt="${escapeHtml(altVal || 'Gallery Media')}" loading="lazy">`}
          <span class="admin-extra-gal-order">#${idx + 1}${isVid ? ' &bull; VIDEO' : ''}</span>
          <button type="button" class="admin-extra-gal-remove" title="Remove item">&times;</button>
        </div>
        <div class="admin-extra-gal-body">
          <input id="extra-img-${uid}" type="text" data-k="imageUrl" value="${escapeHtml(imgVal)}" placeholder="images/gallery/... or video/...">
          <input id="extra-alt-${uid}" type="text" data-k="altText" value="${escapeHtml(altVal)}" placeholder="Caption / alt text">
          <button type="button" class="btn btn-outline btn-sm pkg-pick-media" data-target="extra-img-${uid}" data-preview="extra-prev-${uid}" style="width:100%;">Replace Media</button>
        </div>
      </div>`;
  }

  async function openPackageModal(pkgId = null) {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    const titleEl = document.getElementById('phase2-modal-title');
    const bodyEl = document.getElementById('phase2-modal-body');

    let pkg = null;
    const [pkgRes] = await Promise.all([
      pkgId ? apiRequest(`/admin/packages/${pkgId}`) : Promise.resolve(null),
      ensureOptionsLoaded()
    ]);
    if (pkgRes) {
      pkg = pkgRes.package;
    }

    if (modalPanel) modalPanel.classList.add('modal-panel-xl');

    const pricing = normalizePricing(pkg);
    const packing = normalizePacking(pkg);
    const readBefore = normalizeReadBeforeBook(pkg);
    const tagsMeta = normalizeTagsMeta(pkg);
    const altObj = (pkg && pkg.altitudeProfileJson && typeof pkg.altitudeProfileJson === 'object') ? pkg.altitudeProfileJson : {};
    const weatherObj = (pkg && pkg.weatherProfileJson && typeof pkg.weatherProfileJson === 'object') ? pkg.weatherProfileJson : {};
    const tripFacts = normalizeArray(pkg && pkg.tripFactsJson);
    const highlights = normalizeArray(pkg && pkg.highlightsJson);
    const inclusions = normalizeArray(pkg && pkg.inclusionsJson);
    const exclusions = normalizeArray(pkg && pkg.exclusionsJson);
    const departures = normalizeArray(pkg && pkg.departureDatesJson);
    const itineraryDays = normalizeArray(pkg && pkg.itineraryDays);
    const faqs = normalizeArray(pkg && pkg.faqs);
    const resolvedFaqCats = resolveFaqCatsMeta(tagsMeta.faqCategories);
    const faqCatsState = resolvedFaqCats.map((c) => ({ ...c }));
    const availableRecPackages = (state.options.packages || []).filter((p) => !pkg || p.id !== pkg.id);
    const validRecIdSet = new Set(availableRecPackages.map((p) => p.id));
    let selectedRecIds = normalizeArray(pkg && pkg.recommendations)
      .map((r) => r.recommendedPackageId)
      .filter((id) => validRecIdSet.has(id))
      .slice(0, 4);

    const heroSlots = [
      { slot: 'HERO_MAIN', label: 'Tile 1 — Hero Main Panoramic', badge: 'Main Left • OG / Twitter Image', hint: 'Spans 2 rows on the left & hosts the TripAdvisor Travelers’ Choice badge' },
      { slot: 'HERO_TILE_1', label: 'Tile 2 — Top Middle', badge: 'Sub-Tile 1', hint: 'Panoramic ridge, valley, or trail vista' },
      { slot: 'HERO_TILE_2', label: 'Tile 3 — Top Right', badge: 'Sub-Tile 2 • See All Photos', hint: 'Hosts the “See all photos” lightbox trigger on desktop' },
      { slot: 'HERO_TILE_3', label: 'Tile 4 — Bottom Middle', badge: 'Sub-Tile 3', hint: 'Local villages, homestays, or teahouses' },
      { slot: 'HERO_TILE_4', label: 'Tile 5 — Bottom Right', badge: 'Sub-Tile 4', hint: 'Cultural heritage, passes, or alpine highlights' }
    ];
    const rawGalleries = normalizeArray(pkg && pkg.galleries);
    const heroSlotNameSet = new Set(heroSlots.map((hs) => hs.slot));
    const hasNamedHeroSlots = rawGalleries.some((g) => heroSlotNameSet.has(g.slot));
    const usedHeroGalIds = new Set();
    const heroMatchedGals = heroSlots.map((hs, idx) => {
      const m = rawGalleries.find((g) => g.slot === hs.slot)
        || (!hasNamedHeroSlots && rawGalleries[idx] && rawGalleries[idx].slot !== 'GALLERY' ? rawGalleries[idx] : null);
      if (m && m.id !== undefined) usedHeroGalIds.add(m.id);
      return m;
    });
    const galleryBySlot = (_slot, idx) => heroMatchedGals[idx] || null;
    const initialExtraGalleries = rawGalleries.filter((g) => (
      (g.id === undefined || !usedHeroGalIds.has(g.id)) &&
      (g.slot === 'GALLERY' || !heroSlotNameSet.has(g.slot))
    ));
    const routeMapImgUrl = (pkg && pkg.routeMapMedia && (pkg.routeMapMedia.legacyLocalPath || pkg.routeMapMedia.secureUrl))
      || (tagsMeta.routeMap && tagsMeta.routeMap.imageUrl) || '';
    const heroStarSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="#1A96C8" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
    const heroCheckSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    const initialHeroCount = heroSlots.filter((hs, idx) => {
      const g = galleryBySlot(hs.slot, idx);
      return Boolean(g && g.media && (g.media.legacyLocalPath || g.media.secureUrl));
    }).length;
    const initialDestName = (pkg && pkg.destination && pkg.destination.name) || 'Nepal Himalayas';
    const initialDiffLabel = (pkg && pkg.difficulty) || 'MODERATE';
    const initialDaysCount = pkg ? pkg.durationDays : 14;
    const initialTitleLabel = (pkg && pkg.title) || 'Himalayan Trek';
    const initialDayText = `${initialDaysCount} ${initialDaysCount === 1 ? 'Day' : 'Days'}`;

    const liveRoute = pkg && pkg.status === 'PUBLISHED'
      ? `/${pkg.type === 'TOUR' ? 'tour' : 'trek'}/${pkg.slug}/`
      : '';
    const cloneOptionsHtml = (state.options.packages || [])
      .filter((p) => !pkg || p.id !== pkg.id)
      .map((p) => `<option value="${p.id}">${escapeHtml(p.title)} (${p.durationDays}d • ${p.type})</option>`)
      .join('');

    titleEl.textContent = pkg ? `Edit Package — ${pkg.title}` : 'New Trekking / Tour Package';

    bodyEl.innerHTML = `
      <form id="pkg-form" class="stack-form" novalidate>
        <div class="pkg-quickstart-bar">
          <div class="pkg-quickstart-left">
            <span class="pkg-quickstart-label">Quick Template:</span>
            <select id="pkg-clone-src" class="pkg-quickstart-select" aria-label="Source package template">
              <option value="">-- Clone empty sections from existing package --</option>
              ${cloneOptionsHtml}
            </select>
            <button type="button" id="pkg-clone-btn" class="btn btn-outline btn-sm">Import Sections</button>
            <button type="button" id="pkg-fill-defaults-btn" class="btn btn-outline btn-sm">1-Click Fill Gold Defaults</button>
          </div>
          ${liveRoute ? `<a href="${escapeHtml(liveRoute)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live Page &#8599;</a>` : ''}
        </div>

        <div class="pkg-editor-tabs" role="tablist">
          <button type="button" class="pkg-tab-btn active" data-tab="basic">Basic &amp; Sidebar</button>
          <button type="button" class="pkg-tab-btn" data-tab="hero">Hero &amp; Gallery <span class="pkg-tab-badge" id="tab-badge-hero">${initialExtraGalleries.length > 0 ? `${initialHeroCount}/5+${initialExtraGalleries.length}` : `${initialHeroCount}/5`}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="overview">Facts &amp; Overview <span class="pkg-tab-badge" id="tab-badge-facts">${tripFacts.length}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="itinerary">Itinerary <span class="pkg-tab-badge" id="tab-badge-days">${itineraryDays.length}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="includes">Includes &amp; Excludes <span class="pkg-tab-badge" id="tab-badge-inc">${inclusions.length}/${exclusions.length}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="packing">Prices, Dates &amp; Packing <span class="pkg-tab-badge" id="tab-badge-pack">${packing.categories.length}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="details">Before Book, Alt &amp; Weather <span class="pkg-tab-badge" id="tab-badge-details">${readBefore.items.length}</span></button>
          <button type="button" class="pkg-tab-btn" data-tab="faqs">FAQs &amp; SEO <span class="pkg-tab-badge" id="tab-badge-faqs">${faqs.length}</span></button>
        </div>

        <!-- TAB 1: Basic & Sidebar -->
        <div class="pkg-tab-pane active" data-pane="basic">
          <div class="admin-basic-layout">
            <div class="admin-basic-main">
              <!-- Card 1: Core Package Identity & Classification -->
              <div class="admin-section-card">
                <div class="pkg-section-head" style="margin-bottom: 12px;">
                  <div class="admin-itin-title-wrap">
                    <h4>Core Package Identity &amp; Classification</h4>
                  </div>
                  <span class="admin-route-preview-chip" id="pkg-live-path-chip">/${pkg && pkg.type === 'TOUR' ? 'tour' : 'trek'}/${escapeHtml((pkg && pkg.slug) || 'your-trek-slug')}/</span>
                </div>
                <div class="form-row-2">
                  <div class="form-field"><label>Title *</label><input id="pkg-title" type="text" value="${escapeHtml(pkg ? pkg.title : '')}" placeholder="e.g. Ruby Valley Heritage Trail" required></div>
                  <div class="form-field"><label>URL Slug *</label><input id="pkg-slug" type="text" value="${escapeHtml(pkg ? pkg.slug : '')}" placeholder="everest-base-camp-trek" required></div>
                </div>
                <div class="form-row-3" style="margin-top:10px;">
                  <div class="form-field"><label>Trek Key (DOM/Chart ID) *</label><input id="pkg-key" type="text" value="${escapeHtml(pkg ? pkg.trekKey : '')}" placeholder="everest-base-camp-trek" required></div>
                  <div class="form-field">
                    <label>Type</label>
                    <select id="pkg-type">
                      ${['TREK', 'TOUR', 'PEAK_CLIMB'].map((t) => `<option value="${t}" ${pkg && pkg.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-field">
                    <label>Difficulty</label>
                    <select id="pkg-diff">
                      ${['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS'].map((d) => `<option value="${d}" ${pkg && pkg.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div class="form-row-3" style="margin-top:10px;">
                  <div class="form-field">
                    <label>Destination Region</label>
                    <select id="pkg-dest">
                      <option value="">None</option>
                      ${state.options.destinations.map((d) => `<option value="${d.id}" ${pkg && pkg.destinationId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-field">
                    <label>Package Category</label>
                    <select id="pkg-cat">
                      <option value="">None (Use Package Type)</option>
                      <optgroup label="Trekking Categories (→ /nepal-trekking-packages)">
                        ${state.options.categories
                          .filter((c) => c.listingPage !== 'tour')
                          .map((c) => `<option value="${c.id}" data-slug="${escapeHtml(c.slug)}" data-listing="trekking" ${pkg && pkg.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
                          .join('')}
                      </optgroup>
                      <optgroup label="Tour Categories (→ /nepal-tour-packages)">
                        ${state.options.categories
                          .filter((c) => c.listingPage === 'tour')
                          .map((c) => `<option value="${c.id}" data-slug="${escapeHtml(c.slug)}" data-listing="tour" ${pkg && pkg.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
                          .join('')}
                      </optgroup>
                    </select>
                    <small id="pkg-listing-placement-hint" style="display:block; margin-top:4px; font-size:0.76rem; color:#0E3458; font-weight:600;"></small>
                  </div>
                  <div class="form-field">
                    <label>Status</label>
                    <select id="pkg-status">
                      ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${(!pkg && s === 'PUBLISHED') || (pkg && pkg.status === s) ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div style="margin-top:10px;">
                  <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.86rem; font-weight:600; color:#0E3458;">
                    <input id="pkg-featured" type="checkbox" ${pkg && pkg.isFeatured ? 'checked' : ''} style="width:auto;"> Feature on Homepage / Highlights
                  </label>
                </div>
              </div>

              <!-- Card 2: Hero Price, Duration & Altitude (Single Source of Truth) -->
              <div class="admin-section-card">
                <div class="pkg-section-head" style="margin-bottom: 12px;">
                  <div class="admin-itin-title-wrap">
                    <h4>Pricing, Duration &amp; Elevation (Single Source of Truth)</h4>
                  </div>
                </div>
                <div class="form-row-3">
                  <div class="form-field"><label>Duration (Days) *</label><input id="pkg-days" type="number" min="1" value="${pkg ? pkg.durationDays : 14}" required></div>
                  <div class="form-field"><label>Max Altitude (m)</label><input id="pkg-alt" type="number" min="0" value="${pkg && pkg.maxAltitudeM !== null ? pkg.maxAltitudeM : ''}" placeholder="e.g. 3850"></div>
                  <div class="form-field"><label>Starting Price (USD) *</label><input id="pkg-price" type="number" step="0.01" min="0" value="${pkg ? pkg.startingPriceUsd : 1495}" required></div>
                </div>
                <div class="admin-ssot-note">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  <span>Syncs live across the Sticky Sidebar Card, Hero badges, JSON-LD schema, and pre-filled WhatsApp inquiry link.</span>
                </div>
              </div>

              <!-- Card 3: Sidebar Booking Card — Ribbon & Tiered Group Pricing -->
              <div class="admin-section-card">
                <div class="pkg-section-head" style="margin-bottom: 12px;">
                  <div class="admin-itin-title-wrap">
                    <h4>
                      Sidebar Ribbon &amp; Tiered Group Pricing
                      <span class="admin-itin-count-pill" id="pkg-sb-tiers-count-pill">${pricing.sidebarTiers.length} Tiers</span>
                    </h4>
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" id="pkg-fill-sidebar-tiers" class="btn btn-outline btn-sm">Fill 4 Standard Tiers</button>
                    <button type="button" id="pkg-add-sidebar-tier" class="btn btn-primary btn-sm">+ Add Rate Row</button>
                  </div>
                </div>

                <div class="form-field" style="margin-bottom: 12px;">
                  <label>Top-Right Corner Ribbon Badge</label>
                  <input id="pkg-sidebar-badge" type="text" value="${escapeHtml(tagsMeta.sidebarBadge || 'BEST SELLER')}" placeholder="BEST SELLER">
                  <div class="admin-ribbon-presets" id="pkg-ribbon-presets">
                    ${['BEST SELLER', 'TEST ROUTE', 'NEW ROUTE', 'POPULAR', 'LIMITED SPOTS'].map((preset) => (
                      `<button type="button" class="admin-ribbon-preset-btn ${(tagsMeta.sidebarBadge || 'BEST SELLER').toUpperCase() === preset ? 'active' : ''}" data-ribbon-preset="${preset}">${preset}</button>`
                    )).join('')}
                  </div>
                </div>

                <label style="display:block; font-size:0.78rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">
                  Collapsible Tiered Group Pricing Rows <small style="font-weight:500; text-transform:none; color:#64748B;">(include &ldquo;Best Rate&rdquo; to highlight in orange)</small>
                </label>
                <div id="pkg-sidebar-tiers-list" class="admin-sb-tier-list">
                  ${pricing.sidebarTiers.map((t) => renderSidebarTierRowHtml(t)).join('')}
                </div>
              </div>

              <!-- Card 4: Sidebar Booking Card — Trust & Feature Bullets -->
              <div class="admin-section-card" style="margin-bottom: 0;">
                <div class="pkg-section-head" style="margin-bottom: 12px;">
                  <div class="admin-itin-title-wrap">
                    <h4>
                      Sidebar Trust &amp; Feature Bullets
                      <span class="admin-itin-count-pill" id="pkg-sb-bullets-count-pill">${pricing.sidebarBullets.length} Bullets</span>
                    </h4>
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" id="pkg-fill-sidebar-bullets" class="btn btn-outline btn-sm">Fill 5 Standard Bullets</button>
                    <button type="button" id="pkg-add-sidebar-bullet" class="btn btn-primary btn-sm">+ Add Bullet</button>
                  </div>
                </div>
                <div id="pkg-sidebar-bullets-list" class="admin-sb-bullets-list">
                  ${pricing.sidebarBullets.map((b) => renderSidebarBulletRowHtml(b)).join('')}
                </div>
                <textarea id="pkg-sidebar-bullets" class="hidden" rows="5" aria-hidden="true">${escapeHtml(pricing.sidebarBullets.join('\n'))}</textarea>
              </div>
            </div>

            <!-- Right Column: Live Sticky Booking Card Preview (Mirrors /trek/.../ .sidebar-booking-card) -->
            <aside class="admin-sb-preview-col" aria-label="Live Sidebar Booking Card Preview">
              <div class="admin-sb-preview-kicker">
                <span class="admin-sb-preview-pill">
                  <span class="admin-sb-preview-dot"></span>
                  Live Frontend Preview
                </span>
                <span class="admin-sb-preview-hint">Sticky Booking Card</span>
              </div>

              <div class="admin-sb-preview-card">
                <div class="admin-sb-preview-ribbon" id="pkg-sb-prev-ribbon">${escapeHtml(tagsMeta.sidebarBadge || 'BEST SELLER')}</div>

                <span class="admin-sb-preview-from">FROM</span>
                <div class="admin-sb-preview-price-row">
                  <span class="admin-sb-preview-price" id="pkg-sb-prev-price">$${Number(pkg ? pkg.startingPriceUsd : 1495).toLocaleString()}</span>
                  <span class="admin-sb-preview-per">/ person</span>
                  <span class="admin-sb-preview-days" id="pkg-sb-prev-days">${pkg ? pkg.durationDays : 14} ${(pkg ? pkg.durationDays : 14) === 1 ? 'day' : 'days'} trip</span>
                </div>

                <button type="button" class="admin-sb-preview-gd-toggle" id="pkg-sb-prev-gd-toggle" aria-expanded="false">
                  <span>TIERED GROUP PRICING</span>
                  <span class="admin-sb-preview-gd-chevron">&#9660;</span>
                </button>
                <div class="admin-sb-preview-gd-content is-collapsed" id="pkg-sb-prev-gd-content"></div>

                <button type="button" class="admin-sb-preview-btn-primary" tabindex="-1">Book Now</button>
                <button type="button" class="admin-sb-preview-btn-secondary" tabindex="-1">Make an Enquiry</button>

                <ul class="admin-sb-preview-bullets" id="pkg-sb-prev-bullets"></ul>

                <div class="admin-sb-preview-help">
                  <div>
                    <span class="admin-sb-preview-help-kicker">INSTANT HELP</span>
                    <strong class="admin-sb-preview-help-title">Call or WhatsApp</strong>
                  </div>
                  <div class="admin-sb-preview-help-btns">
                    <span class="admin-sb-preview-call" title="Direct Phone Call">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    </span>
                    <span class="admin-sb-preview-wa" id="pkg-sb-prev-wa" title="WhatsApp Pre-fill Preview">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <!-- TAB 2: Hero & Gallery (Mirrors /trek/.../ Page Title Section, 5-Tile Bento Collage, Route Map & CTAs) -->
        <div class="pkg-tab-pane" data-pane="hero">
          <!-- Card 1: Hero Header & 5-Tile Bento Gallery -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 14px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Hero Header &amp; 5-Tile Bento Gallery
                  <span class="admin-itin-count-pill" id="pkg-hero-count-pill">${initialHeroCount}/5 Images</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <span class="admin-hero-og-pill">Tile 1 feeds og:image &amp; twitter:image</span>
                <button type="button" id="pkg-hero-pick-multi" class="btn btn-primary btn-sm">+ Add Multiple Images / Videos</button>
              </div>
            </div>

            <!-- Live Frontend Hero Header Mirror -->
            <div class="admin-hero-stage">
              <div class="admin-hero-pills-row">
                <span class="admin-hero-pill-copper" id="pkg-hero-prev-meta">${escapeHtml(initialDestName)} &bull; ${escapeHtml(initialDiffLabel)}</span>
                <span class="admin-hero-pill-social">
                  <span class="admin-hero-ta-dot" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="#FFFFFF" width="10" height="10"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  </span>
                  <strong style="color:#0E3458;">5.0</strong>
                  <span>reviews on <strong style="color:#0E3458;">TripAdvisor</strong></span>
                </span>
                <span class="admin-hero-pill-social">
                  <strong style="color:#0E3458;">5.0</strong>
                  <span style="display:inline-flex; gap:1px;" aria-hidden="true">${heroStarSvg}${heroStarSvg}${heroStarSvg}${heroStarSvg}${heroStarSvg}</span>
                  <span><strong style="color:#0E3458;">169</strong> Google reviews</span>
                </span>
              </div>

              <h3 class="admin-hero-prev-title" id="pkg-hero-prev-title">${escapeHtml(initialTitleLabel)} &mdash; ${escapeHtml(initialDayText)}</h3>

              <div class="admin-hero-summary-box">
                <div class="admin-hero-summary-head">
                  <label for="pkg-summary">Hero Summary Paragraph <small style="font-weight:500; text-transform:none; color:#64748B;">(renders right below the H1 heading)</small></label>
                  <span class="admin-hero-summary-stats" id="pkg-hero-summary-stats">0 words &bull; 0 chars</span>
                </div>
                <textarea id="pkg-summary" class="admin-hero-summary-input" rows="3" placeholder="Introductory paragraph shown right below the hero heading (ideal 50–80 words)...">${escapeHtml(pkg ? (pkg.heroSummary || '') : '')}</textarea>
              </div>
            </div>

            <!-- Live 5-Image Bento Collage Mirror -->
            <div class="admin-hero-bento-wrap">
              <div class="admin-hero-bento">
                ${heroSlots.map((hs, idx) => {
                  const g = galleryBySlot(hs.slot, idx);
                  const imgVal = g && g.media ? (g.media.legacyLocalPath || g.media.secureUrl || '') : '';
                  const isVid = (g && g.media && g.media.resourceType === 'VIDEO') || isVideoMediaUrl(imgVal);
                  const tileMods = idx === 0
                    ? 'admin-hero-bento-tile--main'
                    : (idx === 2 ? 'admin-hero-bento-tile--top-right' : (idx === 4 ? 'admin-hero-bento-tile--bottom-right' : ''));
                  return `
                    <div class="admin-hero-bento-tile ${tileMods} ${imgVal ? 'has-img' : ''}" data-bento-idx="${idx}">
                      ${isVid
                        ? `<video id="hero-prev-${idx}" src="${escapeHtml(previewUrl(imgVal))}" muted loop autoplay playsinline preload="metadata"></video>`
                        : `<img id="hero-prev-${idx}" ${imgVal ? `src="${escapeHtml(previewUrl(imgVal))}"` : ''} alt="${escapeHtml(hs.label)}">`}
                      <span class="admin-hero-bento-chip">${idx === 0 ? 'Tile 1 &bull; Main' : `Tile ${idx + 1}`}${isVid ? ' &bull; Video' : ''}</span>
                      <button type="button" class="admin-hero-bento-pick pkg-pick-media" data-target="hero-img-${idx}" data-preview="hero-prev-${idx}">Choose Media</button>
                      <div class="admin-hero-bento-empty">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                        <span>${escapeHtml(hs.label)}</span>
                      </div>
                      ${idx === 0 ? `
                        <div class="admin-hero-tc-badge" aria-hidden="true">
                          <span class="admin-hero-tc-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="#FFFFFF" stroke="none"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                          </span>
                          <span class="admin-hero-tc-text">
                            <span>Travelers' Choice</span>
                            <span>Best of the Best 2026</span>
                          </span>
                        </div>` : ''}
                      ${idx === 2 ? `<span class="admin-hero-see-all-badge" aria-hidden="true">See all photos</span>` : ''}
                    </div>`;
                }).join('')}
              </div>
            </div>

            <div id="pkg-media-picker-box" class="hidden"></div>

            <!-- 5-Slot URL & Alt-Text Inspector -->
            <div class="admin-hero-slots-grid">
              ${heroSlots.map((hs, idx) => {
                const g = galleryBySlot(hs.slot, idx);
                const imgVal = g && g.media ? (g.media.legacyLocalPath || g.media.secureUrl || '') : '';
                const altVal = (g && (g.caption || (g.media && g.media.altText))) || '';
                return `
                  <div class="admin-hero-slot-card ${idx === 0 ? 'admin-hero-slot-card--main' : ''}" data-hero-slot="${hs.slot}" data-sort="${idx}">
                    <div class="admin-hero-slot-head">
                      <div class="admin-hero-slot-title">
                        <span class="admin-hero-slot-badge">${escapeHtml(hs.label)} <small style="font-weight:600; color:#1A96C8;">(${escapeHtml(hs.badge)})</small></span>
                        <span class="admin-hero-slot-hint">${escapeHtml(hs.hint)}</span>
                      </div>
                      <div class="admin-hero-slot-actions">
                        ${idx > 0 ? `<button type="button" class="admin-itin-mini-btn admin-hero-make-main" data-slot-idx="${idx}" title="Swap this photo into Tile 1 (Hero Main)">Make Main</button>` : ''}
                        <button type="button" class="btn btn-outline btn-sm pkg-pick-media" data-target="hero-img-${idx}" data-preview="hero-prev-${idx}">Choose Media</button>
                        <button type="button" class="admin-itin-mini-btn danger admin-hero-clear-slot" data-slot-idx="${idx}" title="Clear Slot">&times;</button>
                      </div>
                    </div>
                    <div class="admin-hero-slot-fields">
                      <div class="form-field"><label>Image URL / Path</label><input id="hero-img-${idx}" type="text" data-k="imageUrl" value="${escapeHtml(imgVal)}" placeholder="images/gallery/..."></div>
                      <div class="form-field"><label>Alt Text / Caption</label><input id="hero-alt-${idx}" type="text" data-k="altText" value="${escapeHtml(altVal)}" placeholder="Descriptive alt text"></div>
                    </div>
                  </div>`;
              }).join('')}
            </div>

            <!-- Additional Gallery Media (Extra GALLERY slots for See All Photos Lightbox) -->
            <div class="admin-extra-gal-wrap">
              <div class="pkg-section-head" style="margin-bottom: 6px;">
                <div class="admin-itin-title-wrap">
                  <h4 style="font-size:0.95rem; margin:0;">
                    Additional Gallery Photos &amp; Videos (&ldquo;See all photos&rdquo; Lightbox)
                    <span class="admin-itin-count-pill" id="pkg-extra-gal-count-pill">${initialExtraGalleries.length} ${initialExtraGalleries.length === 1 ? 'Item' : 'Items'}</span>
                  </h4>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button type="button" id="pkg-extra-pick-multi" class="btn btn-outline btn-sm">+ Add Multiple Photos / Videos</button>
                  <button type="button" id="pkg-extra-clear" class="btn btn-outline btn-sm">Clear Extra</button>
                </div>
              </div>
              <small class="metric-sub" style="display:block; margin-bottom:4px;">Extra expedition images &amp; videos stored on this trek beyond the 5 Hero Bento tiles. When adding multiple files from the top button, empty Hero tiles fill first and any overflow goes here automatically.</small>
              <div id="pkg-extra-gallery-grid" class="admin-extra-gal-grid">
                ${initialExtraGalleries.length
                  ? initialExtraGalleries.map((g, idx) => renderExtraGalleryCardHtml(g, idx)).join('')
                  : '<div class="admin-extra-gal-empty">No extra gallery photos yet. Click <strong>+ Add Multiple Photos</strong> (or <strong>+ Add Multiple Images</strong> above) to select or upload a batch of images at once.</div>'}
              </div>
            </div>
          </div>

          <!-- Card 2: Route Map Section (#section-map) -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>Route Map Section (#section-map)</h4>
              </div>
              <button type="button" class="btn btn-outline btn-sm pkg-pick-media" data-target="pkg-map-url" data-preview="pkg-map-prev">Choose Map Media</button>
            </div>
            <div class="admin-hero-map-layout">
              <div class="admin-map-preview-card">
                <div class="admin-map-preview-media ${routeMapImgUrl ? 'has-img' : ''}" id="pkg-map-prev-box">
                  <img id="pkg-map-prev" ${routeMapImgUrl ? `src="${escapeHtml(previewUrl(routeMapImgUrl))}"` : ''} alt="Route Map Preview">
                  <div class="admin-map-preview-empty">No route map selected — section hidden when blank</div>
                  <span class="admin-map-official-pill">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="#F6851F"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    Official Route Map
                  </span>
                  <span class="admin-map-enlarge-pill">Click to Enlarge Map</span>
                </div>
                <div class="admin-map-preview-bar">
                  <span><strong style="color:#0E3458;">Standard:</strong> High-Resolution Topographic Map</span>
                  <span style="color:#1A96C8; font-weight:700;">Download &bull; Full Screen</span>
                </div>
              </div>
              <div class="stack-form" style="gap: 10px;">
                <div class="form-field"><label>Route Map Image Path/URL</label><input id="pkg-map-url" type="text" value="${escapeHtml(routeMapImgUrl)}" placeholder="images/everes-base-camp-trek-map.jpg"></div>
                <div class="form-field"><label>Map Section Title</label><input id="pkg-map-title" type="text" value="${escapeHtml(tagsMeta.routeMap.title || '')}" placeholder="e.g. ${escapeHtml(initialTitleLabel)} Route Map"></div>
                <div class="form-field"><label>Map Section Intro</label><input id="pkg-map-sub" type="text" value="${escapeHtml(tagsMeta.routeMap.subtitle || '')}" placeholder="Topographic route overview and trail stops..."></div>
              </div>
            </div>
          </div>

          <!-- Card 3: Booking Banner & Bottom Dark Gradient CTA -->
          <div class="admin-section-card" style="margin-bottom: 0;">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>Booking Banner &amp; Bottom Dark Gradient CTA</h4>
              </div>
            </div>
            <div class="admin-cta-split">
              <div class="admin-booking-mirror-card">
                <span class="admin-booking-mirror-kicker">Section 9 &bull; Mid-Page Booking Banner (#section-booking)</span>
                <div class="form-field">
                  <label>Booking Section Title</label>
                  <input id="pkg-book-title" type="text" value="${escapeHtml(tagsMeta.bookingBanner.title || '')}" placeholder="Book ${escapeHtml(initialTitleLabel)}">
                </div>
                <div class="form-field">
                  <label>Booking Section Paragraph</label>
                  <textarea id="pkg-book-body" rows="3" placeholder="Share your preferred travel dates, number of travellers, and any questions...">${escapeHtml(tagsMeta.bookingBanner.body || '')}</textarea>
                </div>
                <div class="admin-booking-mirror-btns" aria-hidden="true">
                  <span class="admin-btn-pill-orange">Enquire Now</span>
                  <span class="admin-btn-pill-wa">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                    WhatsApp Inquiry
                  </span>
                </div>
              </div>

              <div class="admin-dark-cta-mirror">
                <div class="admin-dark-cta-glow-tr" aria-hidden="true"></div>
                <div class="admin-dark-cta-glow-bl" aria-hidden="true"></div>
                <div class="form-field">
                  <label>Bottom CTA Kicker Pill (#section-faqs bottom)</label>
                  <input id="pkg-cta-badge" class="admin-dark-cta-badge-input" type="text" value="${escapeHtml(tagsMeta.bottomCta.badge || '')}" placeholder="PLAN YOUR HIMALAYAN EXPEDITION">
                </div>
                <div class="form-field">
                  <label>Bottom CTA Heading</label>
                  <input id="pkg-cta-title" class="admin-dark-cta-title-input" type="text" value="${escapeHtml(tagsMeta.bottomCta.title || '')}" placeholder="Book ${escapeHtml(initialTitleLabel)}">
                </div>
                <div class="form-field">
                  <label>Bottom CTA Body</label>
                  <textarea id="pkg-cta-body" class="admin-dark-cta-body-input" rows="2" placeholder="Send your preferred dates, group size, and questions to confirm availability...">${escapeHtml(tagsMeta.bottomCta.body || '')}</textarea>
                </div>
                <div class="admin-dark-cta-trust-strip" aria-hidden="true">
                  <span class="admin-dark-cta-trust-item">${heroCheckSvg} 100% Guaranteed Departures</span>
                  <span class="admin-dark-cta-trust-item">${heroCheckSvg} 2–4 Hr Response Time</span>
                  <span class="admin-dark-cta-trust-item">${heroCheckSvg} Certified High-Altitude Sherpa Guides</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 3: Trip Facts & Overview (Mirrors Frontend Facts, Overview, Highlights & Why Book) -->
        <div class="pkg-tab-pane" data-pane="overview">
          <!-- 1. Key Trip Facts Grid -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Key Trip Facts
                  <span class="admin-itin-count-pill" id="pkg-facts-count-pill">${tripFacts.length} Facts</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-14-facts" class="btn btn-outline btn-sm">Fill 14 Standard Facts</button>
                <button type="button" id="pkg-add-fact" class="btn btn-primary btn-sm">+ Add Fact</button>
              </div>
            </div>
            <div id="pkg-facts-list" class="admin-facts-grid">
              ${tripFacts.map((f, i) => renderFactRowHtml(f, i)).join('')}
            </div>
          </div>

          <!-- 2. Overview Narrative -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 10px;">
              <div class="admin-itin-title-wrap">
                <h4>${escapeHtml(pkg ? pkg.title : 'Package')} Overview Narrative</h4>
              </div>
            </div>
            <div id="pkg-overview-editor"></div>
          </div>

          <!-- 3. Ask Experts WhatsApp CTA Banner Card -->
          <div class="admin-expert-cta-card">
            <div class="admin-expert-cta-head">
              <div class="admin-expert-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0891B2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <div>
                <h4 style="margin:0; font-size:0.95rem; color:#0E3458;">Ask Experts WhatsApp Banner (#section-overview)</h4>
                <small style="color:#0369A1;">Mirrors the live chat banner right beneath the overview narrative</small>
              </div>
            </div>
            <div class="form-row-3">
              <div class="form-field"><label>Banner Title</label><input id="pkg-exp-title" type="text" value="${escapeHtml(tagsMeta.expertCta.title || '')}" placeholder="Want to know more about this trek?"></div>
              <div class="form-field"><label>Subtitle</label><input id="pkg-exp-sub" type="text" value="${escapeHtml(tagsMeta.expertCta.subtitle || '')}" placeholder="Chat with us — real Himalayan experts, not bots."></div>
              <div class="form-field"><label>Response Time Pill</label><input id="pkg-exp-status" type="text" value="${escapeHtml(tagsMeta.expertCta.status || '')}" placeholder="Replies within 2–4 hours"></div>
            </div>
          </div>

          <!-- 4. Trip Highlights Card (Emerald Checkmark Grid) -->
          <div class="admin-section-card-slate">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <h4 style="display:flex; align-items:center; gap:8px; margin:0; color:#0E3458; font-size:1rem;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#F6851F" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                <span>Trip Highlights</span>
                <span class="admin-itin-count-pill" id="pkg-hl-count-pill">${highlights.length} Items</span>
              </h4>
              <button type="button" id="pkg-add-highlight" class="btn btn-primary btn-sm">+ Add Highlight</button>
            </div>
            <div id="pkg-highlights-list" class="admin-highlights-grid">
              ${highlights.map((h) => renderHighlightRowHtml(h)).join('')}
            </div>
          </div>

          <!-- 5. Why Book With Us Cards -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Why Book With Us Cards
                  <span class="admin-itin-count-pill" id="pkg-why-count-pill">${tagsMeta.whyBookCards.length} Cards</span>
                </h4>
              </div>
              <button type="button" id="pkg-add-why" class="btn btn-primary btn-sm">+ Add Card</button>
            </div>
            <div class="form-row-2" style="margin-bottom:12px;">
              <div class="form-field"><label>Why Book Section Title</label><input id="pkg-why-title" type="text" value="${escapeHtml(tagsMeta.whyBookTitle || '')}" placeholder="Why Book with Igloo Himalaya Treks?"></div>
              <div class="form-field"><label>Why Book Section Intro</label><input id="pkg-why-intro" type="text" value="${escapeHtml(tagsMeta.whyBookIntro || '')}" placeholder="We prepare every traveller in Kathmandu and provide seamless mountain logistics..."></div>
            </div>
            <div id="pkg-why-list" class="admin-why-grid">
              ${tagsMeta.whyBookCards.map((w, i) => renderWhyCardRowHtml(w, i)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 4: Itinerary Days (Mirrors Frontend #section-itinerary Timeline Architecture) -->
        <div class="pkg-tab-pane" data-pane="itinerary">
          <div class="admin-itin-header-bar">
            <div class="admin-itin-title-wrap">
              <h4>
                Itinerary — Day by Day
                <span class="admin-itin-count-pill" id="pkg-itin-count-pill">${itineraryDays.length} ${itineraryDays.length === 1 ? 'Day' : 'Days'}</span>
              </h4>
              <div class="admin-itin-stats-row">
                <span class="admin-itin-stat-pill" id="pkg-itin-peak-pill">Peak: -- m</span>
                <span class="admin-itin-stat-pill" id="pkg-itin-narr-pill">0/${itineraryDays.length} Narratives</span>
                <span class="admin-itin-stat-pill" id="pkg-itin-photos-pill">0 Photos</span>
              </div>
            </div>
            <div class="admin-itin-actions">
              <button type="button" id="pkg-itin-expand-all" class="btn btn-outline btn-sm">Expand All Days</button>
              <button type="button" id="pkg-itin-renumber" class="btn btn-outline btn-sm">Auto-Number (1..N)</button>
              <button type="button" id="pkg-itin-sync-duration" class="btn btn-outline btn-sm">Match Duration</button>
              <button type="button" id="pkg-add-day" class="btn btn-primary btn-sm">+ Add Day</button>
            </div>
            <div class="form-field" style="flex: 1 1 100%; margin: 2px 0 0 0;">
              <label>Itinerary Intro Paragraph <small style="color:#64748B; font-weight:500;">(shown right beneath the Itinerary heading on the live page)</small></label>
              <textarea id="pkg-itin-intro" rows="2" placeholder="Leave blank to use default duration summary, or write a custom itinerary overview paragraph...">${escapeHtml(tagsMeta.itineraryIntro || '')}</textarea>
            </div>
          </div>

          <div id="pkg-itin-empty" class="admin-itin-empty-card ${itineraryDays.length > 0 ? 'hidden' : ''}">
            <h5>No itinerary days added yet</h5>
            <p>Build your day-by-day route timeline, altitude tags, stay/meal badges, and narrative descriptions.</p>
            <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="pkg-empty-add-day">+ Add Day 1</button>
              <button type="button" class="btn btn-outline btn-sm" id="pkg-empty-gen-days">Generate Days from Duration</button>
            </div>
          </div>

          <div id="pkg-days-list" class="admin-itin-timeline ${itineraryDays.length === 0 ? 'is-empty' : ''}">
            ${itineraryDays.map((d, i) => renderDayRowHtml(d, i, i === 0)).join('')}
          </div>
        </div>

        <!-- TAB 5: Includes & Excludes (Mirrors Live #section-includes 2-Column Card Grid) -->
        <div class="pkg-tab-pane" data-pane="includes">
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 14px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  What’s Included in ${escapeHtml(pkg ? pkg.title : 'Package')}
                  <span class="admin-itin-count-pill" id="pkg-inc-count-pill">${inclusions.length} Included</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-std-inc" class="btn btn-outline btn-sm">Fill Standard Includes</button>
                <button type="button" id="pkg-add-inc" class="btn btn-primary btn-sm">+ Add Inclusion</button>
              </div>
            </div>
            <div id="pkg-inc-list" class="admin-inc-exc-grid">
              ${inclusions.map((item) => renderIncExcCardHtml('inc', item)).join('')}
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 14px;">
              <div class="admin-itin-title-wrap" style="border-left-color: #EF4444;">
                <h4>
                  What’s Not Included in ${escapeHtml(pkg ? pkg.title : 'Package')}
                  <span class="admin-itin-count-pill" id="pkg-exc-count-pill" style="background:#FEF2F2; color:#DC2626;">${exclusions.length} Excluded</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-std-exc" class="btn btn-outline btn-sm">Fill Standard Excludes</button>
                <button type="button" id="pkg-add-exc" class="btn btn-primary btn-sm">+ Add Exclusion</button>
              </div>
            </div>
            <div id="pkg-exc-list" class="admin-inc-exc-grid">
              ${exclusions.map((item) => renderIncExcCardHtml('exc', item)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 6: Prices, Dates & Packing (Mirrors Live Sections 4 & 5) -->
        <div class="pkg-tab-pane" data-pane="packing">
          <!-- Group Size Pricing 4-Column Stat Cards -->
          <div class="admin-section-card">
            <div class="admin-dates-header">
              <div class="admin-itin-title-wrap">
                <h4>
                  Dates &amp; Availability — Group Pricing
                  <span class="admin-itin-count-pill" id="pkg-tiers-count-pill">${pricing.tiers.length} Tiers</span>
                </h4>
              </div>
              <div class="admin-dates-mode-pills" id="pkg-admin-dates-mode-pills">
                <button type="button" class="admin-dates-mode-pill active" data-admin-dates-mode="group">Group Departures</button>
                <button type="button" class="admin-dates-mode-pill" data-admin-dates-mode="private">Private Calendar (Auto-enabled)</button>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-4-tiers" class="btn btn-outline btn-sm">Fill 4 Group Tiers</button>
                <button type="button" id="pkg-add-tier" class="btn btn-primary btn-sm">+ Add Price Tier</button>
              </div>
            </div>

            <div id="pkg-admin-private-cal-info" class="admin-private-cal-preview hidden">
              <strong>Dual-Month Interactive Private Calendar Enabled</strong>
              <span>Visitors on the live page can switch to &ldquo;Private Trip Dates&rdquo;, pick any start date on the interactive 2-month calendar, and automatically select a <strong>${pkg ? pkg.durationDays : 14}-day</strong> trip window linked directly to the booking inquiry modal.</span>
            </div>

            <div class="form-field" style="margin-bottom:10px;">
              <label>Group Departures Intro Note <small style="color:#64748B; font-weight:500;">(shown under Dates &amp; Availability heading)</small></label>
              <textarea id="pkg-gp-intro" rows="2" placeholder="Prices are in US dollars per person. Contact us with your travel dates and group size...">${escapeHtml(pricing.intro)}</textarea>
            </div>

            <div id="pkg-tiers-list" class="admin-tier-grid">
              ${pricing.tiers.map((t, i) => renderTierRowHtml(t, i)).join('')}
            </div>

            <div class="pkg-section-head" style="margin-top:18px;">
              <h4>Booking Table Rows <small style="color:#64748B; font-weight:500;">(optional quote/tour table rows)</small></h4>
              <button type="button" id="pkg-add-trow" class="btn btn-outline btn-sm">+ Add Row</button>
            </div>
            <div id="pkg-trows-list" class="pkg-repeater-list">
              ${pricing.tableRows.map((r, i) => renderSimplePairHtml('data-trow-row', r, i, 'Booking Category', 'Price / Quotation Status')).join('')}
            </div>
          </div>

          <!-- Group Departure Dates Card (Mirrors .dates-card-container + Calendar Leaf Badges) -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom:12px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Scheduled Group Departures
                  <span class="admin-itin-count-pill" id="pkg-deps-count-pill">${departures.length} Departures</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-2026-deps" class="btn btn-outline btn-sm">Fill 2026 Departures</button>
                <button type="button" id="pkg-add-dep" class="btn btn-primary btn-sm">+ Add Departure</button>
              </div>
            </div>

            <div class="admin-dep-topbar">
              <span class="admin-dep-year-badge">2026</span>
              <div class="admin-dep-month-tabs" id="pkg-dep-month-tabs">
                <button type="button" class="admin-dep-month-btn active" data-dep-filter="ALL">ALL</button>
                ${['AUG', 'SEP', 'OCT', 'NOV', 'DEC'].map((m) => `<button type="button" class="admin-dep-month-btn" data-dep-filter="${m}">${m}</button>`).join('')}
              </div>
            </div>

            <div id="pkg-deps-list" class="admin-dep-list">
              ${departures.map((d, i) => renderDepartureRowHtml(d, i)).join('')}
            </div>
          </div>

          <!-- Section 5 — Packing & Equipment Checklist (Mirrors Live Rental Banner + 2-Column Categories) -->
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap">
                <h4>
                  What to Pack — Gear Checklist
                  <span class="admin-itin-count-pill" id="pkg-pack-count-pill">${packing.categories.length} Categories</span>
                </h4>
              </div>
              <button type="button" id="pkg-add-pack-cat" class="btn btn-primary btn-sm">+ Add Gear Category</button>
            </div>
            <div class="form-field"><label>Packing Intro Paragraph</label><textarea id="pkg-pack-intro" rows="2">${escapeHtml(packing.intro)}</textarea></div>

            <div class="admin-rental-banner">
              <div class="admin-rental-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><polyline points="10 6 14 10 10 14"/></svg>
              </div>
              <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:8px;">
                <div style="font-size:0.86rem; font-weight:800; color:#0E3458;">Complimentary Equipment Banner <span class="admin-rental-badge">Included Free</span></div>
                <div class="form-row-2">
                  <div class="form-field"><label>Banner Title</label><input id="pkg-pack-banner-title" type="text" value="${escapeHtml(packing.bannerTitle)}"></div>
                  <div class="form-field"><label>Concluding Packing Note</label><input id="pkg-pack-note" type="text" value="${escapeHtml(packing.concludingNote)}"></div>
                </div>
                <div class="form-field"><label>Banner Text</label><input id="pkg-pack-banner-desc" type="text" value="${escapeHtml(packing.bannerDesc)}"></div>
              </div>
            </div>

            <div id="pkg-pack-cats-list" class="admin-packing-grid">
              ${packing.categories.map((c, i) => renderPackingCategoryHtml(c, i)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 7: Read Before You Book, Altitude & Weather (Mirrors Live Sections 6, 7 & 8) -->
        <div class="pkg-tab-pane" data-pane="details">
          <!-- Section 6: Read Before You Book -->
          <div class="admin-details-shell">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Section 6 — Read Before You Book
                  <span class="admin-itin-count-pill" id="pkg-rb-count-pill">${readBefore.items.length} Topics</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-10-details" class="btn btn-outline btn-sm">Fill 10 Standard Topics</button>
                <button type="button" id="pkg-add-detail" class="btn btn-primary btn-sm">+ Add Topic</button>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-field"><label>Section Main Title</label><input id="pkg-rb-title" type="text" value="${escapeHtml(readBefore.title)}" placeholder="Read Before You Book"></div>
              <div class="form-field"><label>Primary Subtitle</label><input id="pkg-rb-sub" type="text" value="${escapeHtml(readBefore.subtitle)}" placeholder="Before booking, review route pacing, altitude precautions, accommodation, and permits..."></div>
            </div>
            <div class="form-field" style="margin-top:8px;">
              <label>Secondary Contact Subtitle (HTML)</label>
              <input id="pkg-rb-sub2" type="text" value="${escapeHtml(readBefore.secondarySubtitle)}" placeholder="Need advice before booking? Feel free to &lt;a href=&quot;https://wa.me/9779860843980&quot; target=&quot;_blank&quot;&gt;WhatsApp us&lt;/a&gt; directly.">
            </div>

            <!-- Live Progress Ring Tracker & Expand/Collapse Bar (Mirrors .details-controls-bar) -->
            <div class="admin-details-controls-bar">
              <div class="admin-details-progress">
                <div class="admin-details-ring-box">
                  <svg width="44" height="44" aria-hidden="true">
                    <circle class="admin-details-ring-bg" r="18" cx="22" cy="22"></circle>
                    <circle class="admin-details-ring-bar" id="pkg-rb-ring-bar" r="18" cx="22" cy="22" stroke-dasharray="113.1" stroke-dashoffset="113.1"></circle>
                  </svg>
                </div>
                <div class="admin-details-progress-text">
                  <span class="admin-details-progress-count" id="pkg-rb-progress-count">0/${readBefore.items.length} briefed</span>
                  <span class="admin-details-progress-sub">Click topic cards below to expand and edit essential briefings</span>
                </div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-rb-expand-all" class="btn btn-outline btn-sm">Expand All Topics</button>
                <button type="button" id="pkg-rb-collapse-all" class="btn btn-outline btn-sm">Collapse All Topics</button>
              </div>
            </div>

            <div id="pkg-details-list" class="admin-detail-accordion-list">
              ${readBefore.items.map((t, i) => renderDetailTopicHtml(t, i, i === 0)).join('')}
            </div>
          </div>

          <!-- Section 7: Elevation Profile -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div class="admin-itin-title-wrap">
                <h4>
                  Section 7 — Elevation Profile (#section-altitude-profile)
                  <span class="admin-itin-count-pill" id="pkg-alt-count-pill">${normalizeArray(altObj.overnightTable).length} Stops</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-alt-sync-itin" class="btn btn-outline btn-sm">Sync Stops from Itinerary</button>
                <button type="button" id="pkg-add-alt-row" class="btn btn-primary btn-sm">+ Add Stop</button>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-field"><label>Altitude Section Heading</label><input id="pkg-alt-title" type="text" value="${escapeHtml(altObj.sectionTitle || '')}" placeholder="Altitude Profile of ${escapeHtml(pkg ? pkg.title : 'Trek')}"></div>
              <div class="form-field"><label>Altitude Section Intro</label><input id="pkg-alt-intro" type="text" value="${escapeHtml(altObj.intro || '')}" placeholder="Interactive elevation map showing daily gain and acclimatisation stopping points..."></div>
            </div>

            <!-- 4-Card Quick-Metric Altitude Ribbon (Mirrors .alt-stats-grid) -->
            <div class="admin-alt-stats-grid" id="pkg-alt-stats-ribbon">
              <div class="admin-alt-stat-card">
                <div class="admin-alt-stat-header">
                  <span class="admin-alt-stat-tag" style="color:#B45309; background:#FEF3C7;">Peak Objective</span>
                  <span class="admin-alt-stat-icon" style="background:#FFF7ED; color:#D97706;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>
                  </span>
                </div>
                <div class="admin-alt-stat-value" id="pkg-alt-stat-peak">-- m</div>
                <div class="admin-alt-stat-label" id="pkg-alt-stat-peak-sub">Highest point</div>
              </div>
              <div class="admin-alt-stat-card">
                <div class="admin-alt-stat-header">
                  <span class="admin-alt-stat-tag" style="color:#1D4ED8; background:#EFF6FF;">Trailhead Start</span>
                  <span class="admin-alt-stat-icon" style="background:#F0F9FF; color:#0284C7;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  </span>
                </div>
                <div class="admin-alt-stat-value" id="pkg-alt-stat-base">-- m</div>
                <div class="admin-alt-stat-label" id="pkg-alt-stat-base-sub">Starting camp</div>
              </div>
              <div class="admin-alt-stat-card">
                <div class="admin-alt-stat-header">
                  <span class="admin-alt-stat-tag" style="color:#047857; background:#ECFDF5;">Summit Gain</span>
                  <span class="admin-alt-stat-icon" style="background:#ECFDF5; color:#10B981;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                  </span>
                </div>
                <div class="admin-alt-stat-value" id="pkg-alt-stat-span">+-- m</div>
                <div class="admin-alt-stat-label" id="pkg-alt-stat-span-sub">Net elevation gain</div>
              </div>
              <div class="admin-alt-stat-card">
                <div class="admin-alt-stat-header">
                  <span class="admin-alt-stat-tag" style="color:#6D28D9; background:#F5F3FF;">Route Pacing</span>
                  <span class="admin-alt-stat-icon" style="background:#F5F3FF; color:#7C3AED;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  </span>
                </div>
                <div class="admin-alt-stat-value" id="pkg-alt-stat-days">${pkg ? pkg.durationDays : 14} Days</div>
                <div class="admin-alt-stat-label">Gradual acclimatisation itinerary</div>
              </div>
            </div>

            <!-- Live Elevation Map SVG Preview Card (Mirrors .altitude-chart-card) -->
            <div class="admin-alt-chart-card">
              <div class="admin-alt-chart-head">
                <div>
                  <h5 class="admin-alt-chart-title">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    <span>Interactive Elevation Map (Live Preview)</span>
                  </h5>
                  <p class="admin-alt-chart-sub">Auto-plotted from Overnight Altitudes below — mirrors the live chart curve.</p>
                </div>
                <span class="admin-alt-max-pill" id="pkg-alt-max-pill">Max: -- m</span>
              </div>
              <div id="pkg-alt-svg-preview" class="admin-alt-svg-wrap"></div>
            </div>

            <!-- Overnight Altitudes Card (Mirrors .alt-table-card) -->
            <div class="admin-alt-table-card">
              <div class="admin-alt-table-header">
                <h5>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>
                  <span>Overnight Altitudes</span>
                </h5>
                <span class="admin-itin-count-pill">Elevation Breakdown</span>
              </div>
              <div class="admin-alt-table-colhead">
                <span>Day</span>
                <span>Overnight Stop</span>
                <span>Approx. Altitude</span>
                <span>Zone Tier</span>
                <span style="text-align:right;">Order</span>
              </div>
              <div id="pkg-alt-table-list">${normalizeArray(altObj.overnightTable).map((r) => renderAltTableRowHtml(r)).join('')}</div>
              <div class="admin-alt-table-footer">Elevations are approximate and follow the overnight stops in our itinerary.</div>
            </div>

            <!-- Higher Places You Visit Card Grid (Mirrors .higher-places-grid) -->
            <div style="margin-top: 16px;">
              <div class="pkg-section-head" style="margin-bottom: 10px;">
                <div>
                  <h4 style="display:flex; align-items:center; gap:7px; margin:0; color:#0E3458; font-size:0.98rem;">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#F6851F" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    <span>Higher Places You Visit</span>
                  </h4>
                  <small style="color:#64748B;">Daytime viewpoints and high-altitude milestones along the route.</small>
                </div>
                <button type="button" id="pkg-add-hp" class="btn btn-outline btn-sm">+ Add Place</button>
              </div>
              <div id="pkg-hp-list" class="admin-higher-places-grid">
                ${normalizeArray(altObj.higherPlaces).map((hp, i) => renderHigherPlaceRowHtml(hp, i)).join('')}
              </div>
            </div>

            <!-- Acclimatisation & Altitude Guidance Banner (Mirrors .alt-lodging-note-card) -->
            <div class="admin-alt-note-card">
              <span class="admin-alt-note-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              </span>
              <input id="pkg-alt-note" type="text" value="${escapeHtml(altObj.lodgingNote || '')}" placeholder="Gradual elevation scheduling allows your body time to acclimatise before reaching the highest section of the itinerary.">
            </div>
          </div>

          <!-- Section 8: Weather & Best Time -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom: 12px;">
              <div>
                <div class="admin-itin-title-wrap">
                  <h4>
                    Section 8 — Weather &amp; Best Time (#section-weather)
                    <span class="admin-itin-count-pill" id="pkg-w-count-pill">${normalizeArray(weatherObj.seasonalTable).length} Seasons</span>
                  </h4>
                </div>
                <div class="admin-section-accent-bar"></div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-4-seasons" class="btn btn-outline btn-sm">Fill 4 Standard Seasons</button>
                <button type="button" id="pkg-add-scard" class="btn btn-outline btn-sm">+ Add Quick Card</button>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-field"><label>Weather Section Heading</label><input id="pkg-w-title" type="text" value="${escapeHtml(weatherObj.sectionTitle || '')}" placeholder="Weather and Best Time for ${escapeHtml(pkg ? pkg.title : 'Trek')}"></div>
              <div class="form-field"><label>Climate Region Label (Visualizer)</label><input id="pkg-w-region-title" type="text" value="${escapeHtml(weatherObj.regionTitle || '')}" placeholder="Ganesh Himal / Regional Climate"></div>
            </div>
            <div class="form-field" style="margin-top:8px;">
              <label>Weather Section Intro</label>
              <textarea id="pkg-w-intro" rows="2" placeholder="Spring, from March to May, and autumn, from September to November, generally provide the most favourable walking conditions...">${escapeHtml(weatherObj.intro || '')}</textarea>
            </div>

            <!-- 4 Seasonal Quick Stat Cards (Mirrors .alt-stats-grid ribbon) -->
            <div id="pkg-scards-list" class="admin-alt-stats-grid" style="margin-top:14px;">
              ${normalizeArray(weatherObj.seasonCards).map((sc, i) => renderSeasonCardHtml(sc, i)).join('')}
            </div>

            <!-- Interactive Temperature & Climate Visualizer Preview Card -->
            <div class="admin-alt-chart-card">
              <div class="admin-alt-chart-head">
                <div>
                  <h5 class="admin-alt-chart-title">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
                    <span>Interactive Temperature &amp; Climate Visualizer (Preview)</span>
                  </h5>
                  <p class="admin-alt-chart-sub">Monthly regional temperature range &amp; daily elevation cooling profile.</p>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <button type="button" id="pkg-w-sync-daily" class="btn btn-outline btn-sm">Sync Daily Temps from Altitude</button>
                  <span style="font-size:0.76rem; font-weight:700; color:#059669; background:#ECFDF5; border:1px solid #A7F3D0; padding:4px 11px; border-radius:999px;">Optimal: Spring &amp; Autumn</span>
                </div>
              </div>
              <div id="pkg-weather-svg-preview" class="admin-alt-svg-wrap"></div>
            </div>

            <!-- Seasonal Weather Conditions (Mirrors Ruby Valley 4-Card Color-Accented Grid) -->
            <div class="admin-weather-seasons-box">
              <div class="pkg-section-head" style="margin-bottom:4px;">
                <h4 style="display:flex; align-items:center; gap:9px; margin:0; color:#0E3458; font-size:1rem;">
                  <span style="display:inline-flex; width:30px; height:30px; border-radius:8px; background:#EFF8FC; color:#1A96C8; align-items:center; justify-content:center;">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
                  </span>
                  <span>Seasonal Weather Conditions</span>
                </h4>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="font-size:0.74rem; font-weight:700; color:#0E3458; background:#E0F2FE; border:1px solid #BAE6FD; padding:3px 10px; border-radius:999px;">Year-Round Climate Patterns</span>
                  <button type="button" id="pkg-add-wrow" class="btn btn-primary btn-sm">+ Add Season Card</button>
                </div>
              </div>
              <div id="pkg-wtable-list" class="admin-season-cond-grid">
                ${normalizeArray(weatherObj.seasonalTable).map((r, i) => renderSeasonalTableRowHtml(r, i)).join('')}
              </div>
            </div>

            <!-- 2-Column Comparative Weather Advice Cards -->
            <div class="admin-weather-advice-grid">
              <div class="admin-advice-card">
                <div class="admin-advice-head">
                  <span class="admin-advice-icon" style="background:#E0F2FE; color:#1A96C8;">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
                  </span>
                  <div style="flex:1; min-width:0;">
                    <input id="pkg-w-rctitle" type="text" value="${escapeHtml(weatherObj.routeChangeTitle || '')}" placeholder="How Weather Changes Along the Route">
                  </div>
                </div>
                <div class="admin-advice-callout sky">
                  <textarea id="pkg-w-rctext" rows="3" placeholder="Explain temperature shifts from lower valleys to high passes...">${escapeHtml(weatherObj.routeChangeText || '')}</textarea>
                </div>
                <div class="admin-advice-tip">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" style="flex-shrink:0;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  <input id="pkg-w-tip1" type="text" value="${escapeHtml(weatherObj.routeChangeTip || '')}" placeholder="Daypack Tip (e.g. Carry windproof outer shells and thermal layers for high passes.)">
                </div>
              </div>

              <div class="admin-advice-card">
                <div class="admin-advice-head">
                  <span class="admin-advice-icon" style="background:#ECFDF5; color:#10B981;">
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
                  </span>
                  <div style="flex:1; min-width:0;">
                    <input id="pkg-w-bstitle" type="text" value="${escapeHtml(weatherObj.bestSeasonTitle || '')}" placeholder="Which Season Should You Choose?">
                  </div>
                </div>
                <div class="admin-advice-callout emerald">
                  <textarea id="pkg-w-bstext" rows="3" placeholder="Recommend Spring vs Autumn vs Winter/Monsoon based on traveller priorities...">${escapeHtml(weatherObj.bestSeasonText || '')}</textarea>
                </div>
                <div class="admin-advice-tip">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  <input id="pkg-w-tip2" type="text" value="${escapeHtml(weatherObj.bestSeasonTip || '')}" placeholder="Specialist Tip (e.g. Contact our team for real-time pass and trail conditions.)">
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 8: FAQs, Recommendations & SEO (Mirrors #section-faqs & .you-might-like-section) -->
        <div class="pkg-tab-pane" data-pane="faqs">
          <!-- Section 11 — Categorized FAQs -->
          <div class="admin-faq-shell">
            <div class="pkg-section-head" style="margin-bottom:4px;">
              <div>
                <h4 class="admin-faq-accent-title">
                  <span class="admin-faq-accent-bar"></span>
                  <span>${escapeHtml(pkg ? pkg.title : 'Trek')} FAQs</span>
                  <span class="admin-itin-count-pill" id="pkg-faqs-count-pill">${faqs.length} ${faqs.length === 1 ? 'FAQ' : 'FAQs'}</span>
                </h4>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" id="pkg-fill-standard-faqs" class="btn btn-outline btn-sm">Fill Standard FAQs</button>
                <button type="button" id="pkg-add-faq" class="btn btn-primary btn-sm">+ Add FAQ</button>
              </div>
            </div>

            <div class="admin-faq-layout">
              <!-- Left Sidebar Category Card (Mirrors .faq-sidebar-card) -->
              <aside class="admin-faq-sidebar-card">
                <div class="admin-faq-category-nav" id="pkg-faq-cat-nav">
                  <button type="button" class="admin-faq-cat-btn" data-faq-cat="ALL" aria-pressed="false">
                    <span class="admin-faq-cat-icon">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    </span>
                    <span class="admin-faq-cat-label">All Categories</span>
                    <span class="admin-faq-cat-badge" data-faq-count="ALL">${faqs.length}</span>
                  </button>
                  ${faqCatsState.map((cat, idx) => {
                    const count = faqs.filter((f) => (f.category || 'GENERAL') === cat.enumKey).length;
                    return `
                      <button type="button" class="admin-faq-cat-btn ${idx === 0 ? 'active' : ''}" data-faq-cat="${cat.enumKey}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
                        <span class="admin-faq-cat-icon">${cat.icon}</span>
                        <span class="admin-faq-cat-label" data-faq-sidebar-label="${cat.enumKey}">${escapeHtml(cat.label)}</span>
                        <span class="admin-faq-cat-badge" data-faq-count="${cat.enumKey}">${count}</span>
                      </button>`;
                  }).join('')}
                </div>

                <div class="admin-faq-labels-box">
                  <button type="button" class="admin-faq-labels-toggle" id="pkg-faq-labels-toggle" aria-expanded="false">
                    <span>Customize Category Labels</span>
                    <span>&#9662;</span>
                  </button>
                  <div class="admin-faq-labels-inputs hidden" id="pkg-faq-cat-labels-wrap">
                    ${faqCatsState.map((cat) => `
                      <label class="admin-faq-label-row">
                        <span>${cat.enumKey}</span>
                        <input type="text" data-faq-cat-label-input="${cat.enumKey}" value="${escapeHtml(cat.label)}">
                      </label>`).join('')}
                  </div>
                </div>
              </aside>

              <!-- Right Main Panel (Mirrors .faq-main-panel) -->
              <div class="admin-faq-main-panel">
                <div class="admin-faq-panel-header">
                  <h5 class="admin-faq-active-title">
                    <span id="pkg-faq-active-cat-title">${escapeHtml(faqCatsState[0].label)}</span>
                    <span class="admin-itin-count-pill" id="pkg-faq-panel-count">${faqs.filter((f) => (f.category || 'GENERAL') === 'GENERAL').length} items</span>
                  </h5>
                  <div class="admin-faq-panel-actions">
                    <button type="button" class="admin-faq-expand-btn" id="pkg-faq-expand-all">Expand All</button>
                    <button type="button" class="btn btn-outline btn-sm" id="pkg-faq-add-in-cat">+ Add in Category</button>
                  </div>
                </div>
                <div id="pkg-faqs-list" class="admin-faq-list">
                  ${faqs.map((f, i) => renderFaqRowHtml(f, i, faqCatsState, i === 0)).join('')}
                </div>
                <div id="pkg-faq-empty-state" class="admin-faq-empty hidden">
                  <p style="margin:0 0 10px 0;">No FAQs in this category yet.</p>
                  <button type="button" class="btn btn-outline btn-sm" id="pkg-faq-empty-add">+ Add FAQ to this Category</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Section 12 — You Might Also Like (.you-might-like-section mirror) -->
          <div class="admin-yml-shell">
            <div class="admin-yml-header">
              <div>
                <span class="admin-yml-pill-tag">MORE ADVENTURES</span>
                <div class="admin-yml-title-row">
                  <span class="admin-yml-accent-bar"></span>
                  <h4 class="admin-yml-title">You Might Also Like</h4>
                  <span class="admin-itin-count-pill" id="pkg-yml-count-pill">${selectedRecIds.length} / 4 Selected</span>
                </div>
                <p class="admin-yml-subtitle">Consider these curated journeys in the Himalayas if you want an alternative pace, duration, or regional corridor. Remaining empty slots auto-fill from featured published packages.</p>
              </div>
              <button type="button" id="pkg-yml-clear-btn" class="btn btn-outline btn-sm">Clear Selection</button>
            </div>

            <!-- Live 4-Card Visual Preview Grid -->
            <div class="admin-yml-preview-grid" id="pkg-yml-preview-grid"></div>

            <!-- Searchable Package Selector -->
            <div class="admin-yml-picker">
              <div class="admin-yml-picker-toolbar">
                <input type="search" id="pkg-yml-search" placeholder="Search packages by title, slug, or region...">
                <div class="admin-dep-month-tabs" id="pkg-yml-type-tabs">
                  <button type="button" class="admin-dep-month-btn active" data-yml-type="ALL">ALL</button>
                  <button type="button" class="admin-dep-month-btn" data-yml-type="TREK">TREK</button>
                  <button type="button" class="admin-dep-month-btn" data-yml-type="TOUR">TOUR</button>
                  <button type="button" class="admin-dep-month-btn" data-yml-type="PEAK_CLIMB">PEAK CLIMB</button>
                </div>
              </div>
              <div class="admin-yml-options-grid" id="pkg-recs-grid"></div>
            </div>
          </div>

          <!-- SEO & OpenGraph Metadata + Live SERP Snippet Preview -->
          <div class="admin-section-card">
            <div class="pkg-section-head" style="margin-bottom:12px;">
              <div class="admin-itin-title-wrap">
                <h4>SEO, Canonical &amp; OpenGraph Metadata</h4>
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label>SEO Meta Title <span class="admin-seo-char-badge" id="pkg-seo-title-count">0 / 60</span></label>
                <input id="pkg-seo-title" type="text" value="${escapeHtml(pkg && pkg.seo ? pkg.seo.metaTitle : '')}" placeholder="e.g. Ruby Valley Heritage Trail — 9 Days — Igloo Himalaya Treks">
              </div>
              <div class="form-field">
                <label>Canonical URL</label>
                <input id="pkg-seo-canon" type="text" value="${escapeHtml(pkg && pkg.seo ? (pkg.seo.canonicalUrl || '') : '')}" placeholder="https://www.igloohimalayatreks.com/trek/...">
              </div>
            </div>
            <div class="form-row-2" style="margin-top:10px;">
              <div class="form-field">
                <label>SEO Meta Description <span class="admin-seo-char-badge" id="pkg-seo-desc-count">0 / 160</span></label>
                <textarea id="pkg-seo-desc" rows="2" placeholder="Concise search summary (120–160 characters recommended)...">${escapeHtml(pkg && pkg.seo ? (pkg.seo.metaDescription || '') : '')}</textarea>
              </div>
              <div class="form-field">
                <label>Keywords</label>
                <textarea id="pkg-seo-kw" rows="2" placeholder="ruby valley trek, ganesh himal trek, tamang heritage trail">${escapeHtml(pkg && pkg.seo ? (pkg.seo.keywords || '') : '')}</textarea>
              </div>
            </div>
            <div class="admin-seo-preview-box">
              <div class="admin-seo-preview-kicker">Google Search Snippet Preview</div>
              <div class="admin-seo-serp-url" id="pkg-seo-serp-url">https://www.igloohimalayatreks.com/...</div>
              <div class="admin-seo-serp-title" id="pkg-seo-serp-title">${escapeHtml((pkg && pkg.seo && pkg.seo.metaTitle) || (pkg ? pkg.title : 'Package Title'))}</div>
              <div class="admin-seo-serp-desc" id="pkg-seo-serp-desc">${escapeHtml((pkg && pkg.seo && pkg.seo.metaDescription) || (pkg && pkg.heroSummary) || 'Meta description preview will appear here...')}</div>
            </div>
          </div>
        </div>

        <div class="pkg-modal-footer">
          <div id="pkg-form-err" class="alert alert-error hidden"></div>
          <div class="modal-actions" style="justify-content:space-between; align-items:center;">
            <div>
              ${pkg && canDelete ? '<button type="button" id="pkg-delete-btn" class="btn btn-outline" style="color:#B91C1C;">Delete Package</button>' : ''}
            </div>
            <div style="display:flex; gap:10px;">
              <button type="button" class="btn btn-outline" id="pkg-cancel-btn">Cancel</button>
              <button type="submit" class="btn btn-primary" id="pkg-save-btn">Save &amp; Sync Package</button>
            </div>
          </div>
        </div>
      </form>
    `;

    modal.classList.remove('hidden');

    const overviewEditorHost = document.getElementById('pkg-overview-editor');
    if (overviewEditorHost) {
      mountRichEditor(overviewEditorHost, {
        label: 'FULL OVERVIEW',
        initialHtml: pkg ? (pkg.overviewHtml || '') : '',
        placeholder: 'Write detailed trip overview headings, callout quotes, and paragraphs...',
        minHeight: 280
      });
    }

    const mountCompactEditors = (rootEl) => {
      rootEl.querySelectorAll('.pkg-rte-host').forEach((host) => {
        if (host.dataset.rteMounted === '1') return;
        host.dataset.rteMounted = '1';
        mountRichEditor(host, {
          initialHtml: host.dataset.initialHtml || '',
          compact: true,
          minHeight: 130,
          placeholder: 'Write formatted content...'
        });
      });
    };
    const activeInitialPane = bodyEl.querySelector('.pkg-tab-pane.active');
    if (activeInitialPane) mountCompactEditors(activeInitialPane);

    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

    const refreshTabBadges = () => {
      const heroFilled = Array.from(bodyEl.querySelectorAll('[data-hero-slot] input[data-k="imageUrl"]')).filter((i) => i.value.trim()).length;
      const extraGalCount = bodyEl.querySelectorAll('#pkg-extra-gallery-grid [data-extra-gal-row] input[data-k="imageUrl"]').length
        ? Array.from(bodyEl.querySelectorAll('#pkg-extra-gallery-grid [data-extra-gal-row] input[data-k="imageUrl"]')).filter((i) => i.value.trim()).length
        : 0;
      const factCount = bodyEl.querySelectorAll('[data-fact-row]').length;
      const hlCount = bodyEl.querySelectorAll('[data-highlight-row]').length;
      const whyCount = bodyEl.querySelectorAll('[data-why-row]').length;
      const dayCount = bodyEl.querySelectorAll('[data-day-row]').length;
      const incCount = bodyEl.querySelectorAll('[data-inc-row]').length;
      const excCount = bodyEl.querySelectorAll('[data-exc-row]').length;
      const tierCount = bodyEl.querySelectorAll('[data-tier-row]').length;
      const depCount = bodyEl.querySelectorAll('[data-dep-row]').length;
      const packCatCount = bodyEl.querySelectorAll('[data-pack-cat]').length;
      setTxt('tab-badge-hero', extraGalCount > 0 ? `${heroFilled}/5+${extraGalCount}` : `${heroFilled}/5`);
      setTxt('pkg-hero-count-pill', extraGalCount > 0 ? `${heroFilled}/5 Hero + ${extraGalCount} Gallery` : `${heroFilled}/5 Images`);
      setTxt('pkg-extra-gal-count-pill', `${extraGalCount} ${extraGalCount === 1 ? 'Photo' : 'Photos'}`);
      setTxt('tab-badge-facts', String(factCount));
      setTxt('pkg-facts-count-pill', `${factCount} ${factCount === 1 ? 'Fact' : 'Facts'}`);
      setTxt('pkg-hl-count-pill', `${hlCount} ${hlCount === 1 ? 'Item' : 'Items'}`);
      setTxt('pkg-why-count-pill', `${whyCount} ${whyCount === 1 ? 'Card' : 'Cards'}`);
      setTxt('tab-badge-days', String(dayCount));
      setTxt('pkg-itin-count-pill', `${dayCount} ${dayCount === 1 ? 'Day' : 'Days'}`);
      setTxt('tab-badge-inc', `${incCount}/${excCount}`);
      setTxt('pkg-inc-count-pill', `${incCount} Included`);
      setTxt('pkg-exc-count-pill', `${excCount} Excluded`);
      setTxt('tab-badge-pack', String(packCatCount));
      setTxt('pkg-tiers-count-pill', `${tierCount} ${tierCount === 1 ? 'Tier' : 'Tiers'}`);
      setTxt('pkg-deps-count-pill', `${depCount} ${depCount === 1 ? 'Departure' : 'Departures'}`);
      setTxt('pkg-pack-count-pill', `${packCatCount} ${packCatCount === 1 ? 'Category' : 'Categories'}`);
      const detailCount = bodyEl.querySelectorAll('[data-detail-row]').length;
      const altStopCount = bodyEl.querySelectorAll('[data-alt-row]').length;
      const seasonRowCount = bodyEl.querySelectorAll('[data-wtable-row]').length;
      setTxt('tab-badge-details', String(detailCount));
      setTxt('pkg-rb-count-pill', `${detailCount} ${detailCount === 1 ? 'Topic' : 'Topics'}`);
      setTxt('pkg-alt-count-pill', `${altStopCount} ${altStopCount === 1 ? 'Stop' : 'Stops'}`);
      setTxt('pkg-w-count-pill', `${seasonRowCount} ${seasonRowCount === 1 ? 'Season' : 'Seasons'}`);
      const faqCount = bodyEl.querySelectorAll('[data-faq-row]').length;
      setTxt('tab-badge-faqs', String(faqCount));
      setTxt('pkg-faqs-count-pill', `${faqCount} ${faqCount === 1 ? 'FAQ' : 'FAQs'}`);
    };

    const assembleDayDescriptionHtml = (card) => {
      if (!card) return '';
      const rteHost = card.querySelector('[data-k="descriptionHtml"]');
      const proseHtml = rteHost ? getRichEditorHtml(rteHost).trim() : '';
      const photos = Array.from(card.querySelectorAll('[data-itin-photo-item]')).map((item) => ({
        src: previewUrl(item.getAttribute('data-src') || ''),
        alt: (item.querySelector('[data-k="photoAlt"]')?.value || '').trim()
      })).filter((p) => p.src);

      let photosHtml = '';
      if (photos.length === 1) {
        const p = photos[0];
        photosHtml = `<figure class="itinerary-single-figure"><img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.alt)}" loading="lazy" decoding="async"></figure>`;
      } else if (photos.length >= 2) {
        photosHtml = `<div class="itinerary-photos-grid">${photos
          .map((p) => `<div class="itinerary-photo-wrapper"><img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.alt)}" loading="lazy" decoding="async"></div>`)
          .join('')}</div>`;
      }
      return [proseHtml, photosHtml].filter(Boolean).join('\n').trim();
    };

    const syncItineraryStats = () => {
      const daysListEl = document.getElementById('pkg-days-list');
      const emptyEl = document.getElementById('pkg-itin-empty');
      const cards = Array.from(bodyEl.querySelectorAll('#pkg-days-list [data-day-row]'));
      if (daysListEl) daysListEl.classList.toggle('is-empty', cards.length === 0);
      if (emptyEl) emptyEl.classList.toggle('hidden', cards.length > 0);

      let peakAlt = 0;
      let narrCount = 0;
      let totalPhotos = 0;
      cards.forEach((card, idx) => {
        const altRaw = card.querySelector('[data-k="altitudeM"]')?.value;
        const altNum = altRaw !== '' && altRaw !== undefined ? Number(altRaw) : 0;
        if (Number.isFinite(altNum) && altNum > peakAlt) peakAlt = altNum;
        const rteHost = card.querySelector('[data-k="descriptionHtml"]');
        const html = rteHost ? getRichEditorHtml(rteHost) : '';
        if (String(html).replace(/<[^>]+>/g, '').trim() || /<img\b/i.test(String(html))) {
          narrCount++;
        }
        const photoCards = card.querySelectorAll('[data-itin-photo-item]');
        const pCount = photoCards.length;
        totalPhotos += pCount;
        const countPill = card.querySelector('[data-itin-photo-count]');
        if (countPill) countPill.textContent = `${pCount} ${pCount === 1 ? 'Photo' : 'Photos'}`;
        const gridEl = card.querySelector('[data-itin-photos-grid]');
        const emptyPhEl = card.querySelector('[data-itin-photos-empty]');
        if (gridEl) gridEl.classList.toggle('hidden', pCount === 0);
        if (emptyPhEl) emptyPhEl.classList.toggle('hidden', pCount > 0);

        const upBtn = card.querySelector('.admin-itin-up');
        const downBtn = card.querySelector('.admin-itin-down');
        if (upBtn) upBtn.disabled = idx === 0;
        if (downBtn) downBtn.disabled = idx === cards.length - 1;
      });
      setTxt('pkg-itin-peak-pill', peakAlt > 0 ? `Peak: ${peakAlt.toLocaleString()} m` : 'Peak: -- m');
      setTxt('pkg-itin-narr-pill', `${narrCount}/${cards.length} Narratives`);
      setTxt('pkg-itin-photos-pill', `${totalPhotos} ${totalPhotos === 1 ? 'Photo' : 'Photos'}`);

      const expandBtn = document.getElementById('pkg-itin-expand-all');
      if (expandBtn) {
        const allOpen = cards.length > 0 && cards.every((c) => c.classList.contains('is-open'));
        expandBtn.textContent = allOpen ? 'Collapse All Days' : 'Expand All Days';
      }
    };

    const syncDayCardHeader = (card) => {
      if (!card) return;
      const dayNum = card.querySelector('[data-k="dayNumber"]')?.value || '';
      const rawTitle = card.querySelector('[data-k="title"]')?.value || '';
      const altVal = card.querySelector('[data-k="altitudeM"]')?.value;
      const subVal = card.querySelector('[data-k="subtitle"]')?.value || '';
      const durVal = card.querySelector('[data-k="durationHours"]')?.value || '';
      const distVal = card.querySelector('[data-k="distanceKm"]')?.value || '';
      const stayVal = card.querySelector('[data-k="accommodation"]')?.value || '';
      const mealsVal = card.querySelector('[data-k="meals"]')?.value || '';
      const routeVal = card.querySelector('[data-k="routeSummary"]')?.value || '';
      const rteHost = card.querySelector('[data-k="descriptionHtml"]');
      const descHtml = rteHost ? getRichEditorHtml(rteHost) : '';
      const photoCount = card.querySelectorAll('[data-itin-photo-item]').length;
      const prev = formatDaySubPreview({
        title: rawTitle,
        subtitle: subVal,
        altitudeM: altVal,
        durationHours: durVal,
        distanceKm: distVal,
        accommodation: stayVal,
        meals: mealsVal,
        routeSummary: routeVal,
        _split: { narrativeHtml: descHtml, photos: [] },
        _photoCount: photoCount
      });
      const lblEl = card.querySelector('.admin-itin-day-label');
      const tEl = card.querySelector('.admin-itin-title-text');
      const sEl = card.querySelector('.admin-itin-subtitle-preview');
      const chipsEl = card.querySelector('.admin-itin-preview-chips');
      if (lblEl) lblEl.textContent = `Day ${dayNum || '?'}:`;
      if (tEl) tEl.textContent = prev.cleanTitle;
      if (sEl) sEl.textContent = prev.subLine;
      if (chipsEl) chipsEl.innerHTML = prev.chipsHtml;
      syncItineraryStats();
    };

    // Auto-slugify and auto-trekKey when creating a new package, plus smart SEO title sync on title edits
    {
      const titleInput = document.getElementById('pkg-title');
      const slugInput = document.getElementById('pkg-slug');
      const keyInput = document.getElementById('pkg-key');
      const daysInput = document.getElementById('pkg-days');
      const seoTitleInput = document.getElementById('pkg-seo-title');
      let slugManual = Boolean(pkg);
      let keyManual = Boolean(pkg);
      let seoTitleManual = false;
      const initialPkgTitle = pkg ? String(pkg.title || '').trim() : '';
      const initialSeoTitle = seoTitleInput ? seoTitleInput.value.trim() : '';

      if (slugInput) slugInput.addEventListener('input', () => { slugManual = true; });
      if (keyInput) keyInput.addEventListener('input', () => { keyManual = true; });
      if (seoTitleInput) seoTitleInput.addEventListener('input', () => { seoTitleManual = true; });
      if (titleInput) {
        titleInput.addEventListener('input', () => {
          const newTitle = titleInput.value.trim();
          const autoSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          if (!pkg) {
            if (slugInput && !slugManual) slugInput.value = autoSlug;
            if (keyInput && !keyManual) keyInput.value = autoSlug;
          }
          if (seoTitleInput && !seoTitleManual && newTitle) {
            const daysVal = Number(daysInput?.value || (pkg && pkg.durationDays) || 1);
            const daysLbl = `${daysVal} ${daysVal === 1 ? 'Day' : 'Days'}`;
            if (initialPkgTitle && initialSeoTitle && initialSeoTitle.includes(initialPkgTitle)) {
              seoTitleInput.value = initialSeoTitle.replace(initialPkgTitle, newTitle);
            } else if (/^Redirecting to /i.test(initialSeoTitle)) {
              seoTitleInput.value = `${newTitle} — ${daysLbl} — Igloo Himalaya Treks`;
            }
          }
        });
      }
    }

    // 1-Click Fill Gold Standard Defaults handler
    const fillDefaultsBtn = document.getElementById('pkg-fill-defaults-btn');
    if (fillDefaultsBtn) {
      fillDefaultsBtn.addEventListener('click', () => {
        const curTitle = (document.getElementById('pkg-title')?.value || 'Himalayan Package').trim();
        const curDays = Number(document.getElementById('pkg-days')?.value || 14);
        const curAlt = Number(document.getElementById('pkg-alt')?.value || 0);
        const curPrice = Number(document.getElementById('pkg-price')?.value || 995);

        const factsList = document.getElementById('pkg-facts-list');
        if (factsList && factsList.children.length === 0) {
          const defaultFacts = [
            { category: 'DESTINATION', value: 'Nepal Himalayas', subtitle: 'Curated alpine route' },
            { category: 'DURATION', value: `${curDays} Days`, subtitle: 'Full arrival to departure' },
            { category: 'MAX ALTITUDE', value: curAlt ? `${curAlt.toLocaleString()} m` : 'Moderate Altitude', subtitle: 'Highest route point' },
            { category: 'TRIP GRADE', value: document.getElementById('pkg-diff')?.value || 'MODERATE', subtitle: 'Consecutive daily stages' },
            { category: 'ACCOMMODATION', value: 'Hotel & Teahouse Lodges', subtitle: 'Clean twin-sharing stays' },
            { category: 'BEST SEASONS', value: 'Spring & Autumn', subtitle: 'Mar–May & Sep–Nov' }
          ];
          factsList.innerHTML = defaultFacts.map((f, i) => renderFactRowHtml(f, i)).join('');
        }

        const whyList = document.getElementById('pkg-why-list');
        if (whyList && whyList.children.length === 0) {
          const whyDefaults = [
            { title: 'Trip Briefing & Gear Check', desc: 'Complete Kathmandu pre-trip briefing and equipment inspection with your lead guide.' },
            { title: 'Licensed Local Guide & Crew', desc: 'Government-certified English-speaking guide trained in altitude safety and local culture.' },
            { title: 'Complimentary Expedition Gear', desc: '4-season down sleeping bag, warm down jacket, and waterproof duffel provided on loan.' },
            { title: '24/7 Local Safety Coordination', desc: 'Direct Kathmandu operations desk monitoring weather and transport schedules.' }
          ];
          whyList.innerHTML = whyDefaults.map((w, i) => renderWhyCardRowHtml(w, i)).join('');
        }

        const tiersList = document.getElementById('pkg-tiers-list');
        if (tiersList && tiersList.children.length === 0) {
          const defaultTiers = [
            { label: '1 Person (Solo)', price: `USD ${Math.round(curPrice * 1.15).toLocaleString()}`, note: 'Private Support' },
            { label: '2–4 People', price: `USD ${curPrice.toLocaleString()}`, note: 'Small Group' },
            { label: '5–7 People', price: `USD ${Math.round(curPrice * 0.92).toLocaleString()}`, note: 'Best Value' },
            { label: '8+ People', price: 'Quote', note: 'Request Quote' }
          ];
          tiersList.innerHTML = defaultTiers.map((t, i) => renderTierRowHtml(t, i)).join('');
        }

        const sbTiers = document.getElementById('pkg-sidebar-tiers-list');
        if (sbTiers && sbTiers.children.length === 0) {
          sbTiers.innerHTML = [
            { label: '1 person (Solo Traveller)', price: `USD ${Math.round(curPrice * 1.15).toLocaleString()} / person` },
            { label: '2–4 people', price: `USD ${curPrice.toLocaleString()} / person` },
            { label: '5–9 people', price: `USD ${Math.round(curPrice * 0.92).toLocaleString()} / person (Best Rate)` },
            { label: 'Other group sizes (10+)', price: 'Request a quote' }
          ].map((t) => renderSidebarTierRowHtml(t)).join('');
        }

        const sbBulletsList = document.getElementById('pkg-sidebar-bullets-list');
        if (sbBulletsList && sbBulletsList.children.length === 0) {
          const defaultBullets = [
            'Trek Leading by well trained Team',
            'Hassle-Free & Instant Booking',
            '100% Customers Satisfaction',
            'Reasonable Price & Best Service',
            'No Hidden Cost & Secure Payment'
          ];
          sbBulletsList.innerHTML = defaultBullets.map((b) => renderSidebarBulletRowHtml(b)).join('');
        }
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));

        const depsList = document.getElementById('pkg-deps-list');
        if (depsList && depsList.children.length === 0) {
          depsList.innerHTML = buildStandard2026Departures(curPrice, curDays).map((d, i) => renderDepartureRowHtml(d, i)).join('');
        }

        const packCats = document.getElementById('pkg-pack-cats-list');
        if (packCats && packCats.children.length === 0) {
          const defaultPack = [
            { title: 'Hiking Gear', items: [{ label: 'Waterproof Trekking Boots', desc: 'Broken in beforehand with solid ankle grip', qty: '1 pair' }, { label: 'Daypack (25–35 L)', desc: 'For water, extra layers and valuables', qty: '1 pc' }, { label: 'Trekking Poles', desc: 'Adjustable poles for descents', qty: '1 pair' }] },
            { title: 'Clothing & Layers', items: [{ label: 'Moisture-Wicking Base Layers', desc: 'Breathable merino or synthetic tops', qty: '3–4 pcs' }, { label: 'Down Jacket & Waterproof Shell', desc: 'Windproof outer layer + warm insulation', qty: '1 each' }] },
            { title: 'Travel Documents & First Aid', items: [{ label: 'Passport + Photos + Insurance', desc: 'Emergency evacuation coverage & permit photos', qty: '1 set' }, { label: 'Sunscreen SPF 50+ & First Aid', desc: 'UV protection, blister plasters & prescriptions', qty: '1 kit' }] }
          ];
          packCats.innerHTML = defaultPack.map((c, i) => renderPackingCategoryHtml(c, i)).join('');
        }

        const scards = document.getElementById('pkg-scards-list');
        if (scards && scards.children.length === 0) {
          scards.innerHTML = [
            { tag: 'Peak Visibility', season: 'Autumn (Sep–Nov)', rangeDesc: 'Crisp blue skies & festive trails' },
            { tag: 'Wildflowers', season: 'Spring (Mar–May)', rangeDesc: 'Rhododendrons & pleasant days' },
            { tag: 'Peaceful Trails', season: 'Winter (Dec–Feb)', rangeDesc: 'Quiet lodges & bright sun' },
            { tag: 'Lush Valleys', season: 'Monsoon (Jun–Aug)', rangeDesc: 'Green hills & rainshadow corridors' }
          ].map((sc, i) => renderSeasonCardHtml(sc, i)).join('');
        }

        const altTableList = document.getElementById('pkg-alt-table-list');
        if (altTableList && altTableList.children.length === 0) {
          const dayCards = Array.from(document.querySelectorAll('#pkg-days-list [data-day-row]'));
          const peakM = Math.max(0, curAlt || 0) || 2500;
          const startM = Math.min(1400, peakM);
          let altRows = [];
          if (dayCards.length >= 2) {
            altRows = dayCards.map((card, idx) => {
              const dNum = card.querySelector('[data-k="dayNumber"]')?.value.trim() || String(idx + 1);
              const rawTitle = card.querySelector('[data-k="title"]')?.value.trim() || '';
              const cleanStop = rawTitle.replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim() || `Stage ${dNum}`;
              const dAlt = Number(card.querySelector('[data-k="altitudeM"]')?.value || 0) || startM;
              return { day: `Day ${dNum}`, stop: cleanStop, altitude: `${dAlt.toLocaleString()} m` };
            });
          } else {
            const day1Card = dayCards[0];
            const day1Stop = day1Card
              ? (day1Card.querySelector('[data-k="title"]')?.value.trim().replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim() || 'Arrival & Orientation')
              : 'Arrival & Orientation';
            const day1Alt = (day1Card && Number(day1Card.querySelector('[data-k="altitudeM"]')?.value || 0)) || startM;
            const midDay = curDays > 2 ? `Day ${Math.ceil(curDays / 2)}` : (curDays === 2 ? 'Day 2' : 'High Point');
            const endDay = curDays > 1 ? `Day ${curDays}` : 'Finish';
            altRows = [
              { day: 'Day 1', stop: day1Stop, altitude: `${day1Alt.toLocaleString()} m` },
              { day: midDay, stop: `${curTitle} High Point`, altitude: `${Math.max(day1Alt, peakM).toLocaleString()} m` },
              { day: endDay, stop: 'Return / Departure', altitude: `${day1Alt.toLocaleString()} m` }
            ];
          }
          altTableList.innerHTML = altRows.map((r) => renderAltTableRowHtml(r)).join('');
        }

        const hpList = document.getElementById('pkg-hp-list');
        if (hpList && hpList.children.length === 0) {
          const peakM = Math.max(0, curAlt || 0) || 2500;
          hpList.innerHTML = [
            { tag: 'Highlight Point', title: `${curTitle} High Point`, altitude: `${peakM.toLocaleString()} m`, desc: 'Highest scenic viewpoint or pass reached along the itinerary.', featureTag: 'Panoramic View' },
            { tag: 'Pacing & Comfort', title: 'Gradual Elevation Gain', altitude: 'Steady Stages', desc: 'Balanced daily stage pacing for comfortable adaptation throughout the trip.', featureTag: 'Guided Support' }
          ].map((hp, i) => renderHigherPlaceRowHtml(hp, i)).join('');
        }

        if (!document.getElementById('pkg-rb-title')?.value.trim()) document.getElementById('pkg-rb-title').value = `Read Before You Book — ${curTitle}`;
        if (!document.getElementById('pkg-cta-title')?.value.trim()) document.getElementById('pkg-cta-title').value = `Book ${curTitle}`;
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        refreshTabBadges();
        showToast('Populated Gold Standard default sections cleanly!', 'success');
      });
    }

    // Clone Sections From Existing Package handler
    const cloneBtn = document.getElementById('pkg-clone-btn');
    if (cloneBtn) {
      cloneBtn.addEventListener('click', async () => {
        const srcId = Number(document.getElementById('pkg-clone-src')?.value || 0);
        if (!srcId) {
          showToast('Choose a source package from the template dropdown first.', 'error');
          return;
        }
        cloneBtn.disabled = true;
        cloneBtn.textContent = 'Importing...';
        try {
          const res = await apiRequest(`/admin/packages/${srcId}`);
          const src = res.package;
          if (!src) throw new Error('Source package not found.');

          const srcTags = normalizeTagsMeta(src);
          const srcPricing = normalizePricing(src);
          const srcPack = normalizePacking(src);
          const srcRb = normalizeReadBeforeBook(src);
          const srcAlt = (src.altitudeProfileJson && typeof src.altitudeProfileJson === 'object') ? src.altitudeProfileJson : {};
          const srcWeather = (src.weatherProfileJson && typeof src.weatherProfileJson === 'object') ? src.weatherProfileJson : {};

          // Populate empty Hero images & map
          const srcGals = normalizeArray(src.galleries);
          heroSlots.forEach((hs, idx) => {
            const urlEl = document.getElementById(`hero-img-${idx}`);
            const prevEl = document.getElementById(`hero-prev-${idx}`);
            if (urlEl && !urlEl.value.trim()) {
              const g = srcGals.find((x) => x.slot === hs.slot) || srcGals[idx];
              const u = g && g.media ? (g.media.legacyLocalPath || g.media.secureUrl || '') : '';
              if (u) {
                urlEl.value = u;
                if (prevEl) prevEl.src = previewUrl(u);
              }
            }
          });
          const mapEl = document.getElementById('pkg-map-url');
          if (mapEl && !mapEl.value.trim()) {
            const mapUrl = (src.routeMapMedia && (src.routeMapMedia.legacyLocalPath || src.routeMapMedia.secureUrl)) || (srcTags.routeMap && srcTags.routeMap.imageUrl) || '';
            if (mapUrl) {
              mapEl.value = mapUrl;
              const prevMap = document.getElementById('pkg-map-prev');
              if (prevMap) prevMap.src = previewUrl(mapUrl);
            }
          }

          if (document.getElementById('pkg-facts-list').children.length === 0 && normalizeArray(src.tripFactsJson).length) {
            document.getElementById('pkg-facts-list').innerHTML = src.tripFactsJson.map((f, i) => renderFactRowHtml(f, i)).join('');
          }
          if (document.getElementById('pkg-highlights-list').children.length === 0 && normalizeArray(src.highlightsJson).length) {
            document.getElementById('pkg-highlights-list').innerHTML = src.highlightsJson.map((h, i) => renderHighlightRowHtml(h, i)).join('');
          }
          if (document.getElementById('pkg-why-list').children.length === 0 && srcTags.whyBookCards.length) {
            document.getElementById('pkg-why-list').innerHTML = srcTags.whyBookCards.map((w, i) => renderWhyCardRowHtml(w, i)).join('');
          }
          if (document.getElementById('pkg-why-title') && !document.getElementById('pkg-why-title').value.trim() && srcTags.whyBookTitle) {
            document.getElementById('pkg-why-title').value = srcTags.whyBookTitle;
          }
          if (document.getElementById('pkg-why-intro') && !document.getElementById('pkg-why-intro').value.trim() && srcTags.whyBookIntro) {
            document.getElementById('pkg-why-intro').value = srcTags.whyBookIntro;
          }
          if (document.getElementById('pkg-inc-list').children.length === 0 && normalizeArray(src.inclusionsJson).length) {
            document.getElementById('pkg-inc-list').innerHTML = src.inclusionsJson.map((item) => renderIncExcCardHtml('inc', item)).join('');
          }
          if (document.getElementById('pkg-exc-list').children.length === 0 && normalizeArray(src.exclusionsJson).length) {
            document.getElementById('pkg-exc-list').innerHTML = src.exclusionsJson.map((item) => renderIncExcCardHtml('exc', item)).join('');
          }
          if (document.getElementById('pkg-tiers-list').children.length === 0 && srcPricing.tiers.length) {
            document.getElementById('pkg-tiers-list').innerHTML = srcPricing.tiers.map((t, i) => renderTierRowHtml(t, i)).join('');
          }
          if (document.getElementById('pkg-sidebar-tiers-list').children.length === 0 && srcPricing.sidebarTiers.length) {
            document.getElementById('pkg-sidebar-tiers-list').innerHTML = srcPricing.sidebarTiers.map((t) => renderSidebarTierRowHtml(t)).join('');
          }
          if (!document.getElementById('pkg-sidebar-bullets').value.trim() && srcPricing.sidebarBullets.length) {
            document.getElementById('pkg-sidebar-bullets').value = srcPricing.sidebarBullets.join('\n');
            const sbBulletsList = document.getElementById('pkg-sidebar-bullets-list');
            if (sbBulletsList && sbBulletsList.children.length === 0) {
              sbBulletsList.innerHTML = srcPricing.sidebarBullets.map((b) => renderSidebarBulletRowHtml(b)).join('');
            }
          }
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
          if (document.getElementById('pkg-deps-list').children.length === 0 && normalizeArray(src.departureDatesJson).length) {
            document.getElementById('pkg-deps-list').innerHTML = src.departureDatesJson.map((d, i) => renderDepartureRowHtml(d, i)).join('');
          }
          if (document.getElementById('pkg-pack-cats-list').children.length === 0 && srcPack.categories.length) {
            document.getElementById('pkg-pack-cats-list').innerHTML = srcPack.categories.map((c, i) => renderPackingCategoryHtml(c, i)).join('');
          }
          if (!document.getElementById('pkg-pack-intro').value.trim() && srcPack.intro) document.getElementById('pkg-pack-intro').value = srcPack.intro;
          if (!document.getElementById('pkg-pack-banner-title').value.trim() && srcPack.bannerTitle) document.getElementById('pkg-pack-banner-title').value = srcPack.bannerTitle;
          if (!document.getElementById('pkg-pack-banner-desc').value.trim() && srcPack.bannerDesc) document.getElementById('pkg-pack-banner-desc').value = srcPack.bannerDesc;

          if (document.getElementById('pkg-details-list').children.length === 0 && srcRb.items.length) {
            const detHost = document.getElementById('pkg-details-list');
            detHost.innerHTML = srcRb.items.map((t, i) => renderDetailTopicHtml(t, i, i === 0)).join('');
            mountCompactEditors(detHost);
          }
          if (document.getElementById('pkg-alt-table-list').children.length === 0 && normalizeArray(srcAlt.overnightTable).length) {
            document.getElementById('pkg-alt-table-list').innerHTML = srcAlt.overnightTable.map((r) => renderAltTableRowHtml(r)).join('');
          }
          if (document.getElementById('pkg-hp-list').children.length === 0 && normalizeArray(srcAlt.higherPlaces).length) {
            document.getElementById('pkg-hp-list').innerHTML = srcAlt.higherPlaces.map((hp, i) => renderHigherPlaceRowHtml(hp, i)).join('');
          }
          if (document.getElementById('pkg-alt-note') && !document.getElementById('pkg-alt-note').value.trim() && srcAlt.lodgingNote) {
            document.getElementById('pkg-alt-note').value = srcAlt.lodgingNote;
          }
          if (document.getElementById('pkg-scards-list').children.length === 0 && normalizeArray(srcWeather.seasonCards).length) {
            document.getElementById('pkg-scards-list').innerHTML = srcWeather.seasonCards.map((sc, i) => renderSeasonCardHtml(sc, i)).join('');
          }
          if (document.getElementById('pkg-wtable-list').children.length === 0 && normalizeArray(srcWeather.seasonalTable).length) {
            document.getElementById('pkg-wtable-list').innerHTML = srcWeather.seasonalTable.map((r, i) => renderSeasonalTableRowHtml(r, i)).join('');
          }
          if (document.getElementById('pkg-w-rctitle') && !document.getElementById('pkg-w-rctitle').value.trim() && srcWeather.routeChangeTitle) {
            document.getElementById('pkg-w-rctitle').value = srcWeather.routeChangeTitle;
          }
          if (document.getElementById('pkg-w-rctext') && !document.getElementById('pkg-w-rctext').value.trim() && srcWeather.routeChangeText) {
            document.getElementById('pkg-w-rctext').value = srcWeather.routeChangeText;
          }
          if (document.getElementById('pkg-w-tip1') && !document.getElementById('pkg-w-tip1').value.trim() && srcWeather.routeChangeTip) {
            document.getElementById('pkg-w-tip1').value = srcWeather.routeChangeTip;
          }
          if (document.getElementById('pkg-w-bstitle') && !document.getElementById('pkg-w-bstitle').value.trim() && srcWeather.bestSeasonTitle) {
            document.getElementById('pkg-w-bstitle').value = srcWeather.bestSeasonTitle;
          }
          if (document.getElementById('pkg-w-bstext') && !document.getElementById('pkg-w-bstext').value.trim() && srcWeather.bestSeasonText) {
            document.getElementById('pkg-w-bstext').value = srcWeather.bestSeasonText;
          }
          if (document.getElementById('pkg-w-tip2') && !document.getElementById('pkg-w-tip2').value.trim() && srcWeather.bestSeasonTip) {
            document.getElementById('pkg-w-tip2').value = srcWeather.bestSeasonTip;
          }
          if (document.getElementById('pkg-faqs-list').children.length === 0 && normalizeArray(src.faqs).length) {
            const faqsHost = document.getElementById('pkg-faqs-list');
            faqsHost.innerHTML = src.faqs.map((f, i) => renderFaqRowHtml(f, i, faqCatsState, i === 0)).join('');
            mountCompactEditors(faqsHost);
          }

          refreshTabBadges();
          bodyEl.dispatchEvent(new CustomEvent('pkg:hero-refresh'));
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab8-refresh'));
          showToast(`Imported empty template sections from "${src.title}"`, 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          cloneBtn.disabled = false;
          cloneBtn.textContent = 'Import Sections';
        }
      });
    }

    // Tab switching
    const tabs = bodyEl.querySelectorAll('.pkg-tab-btn');
    const panes = bodyEl.querySelectorAll('.pkg-tab-pane');
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        tabs.forEach((b) => b.classList.toggle('active', b === btn));
        panes.forEach((p) => {
          const isMatch = p.getAttribute('data-pane') === target;
          p.classList.toggle('active', isMatch);
          if (isMatch) mountCompactEditors(p);
        });
      });
    });

    // Global delegated clicks for repeaters & timeline accordion cards
    bodyEl.onclick = (e) => {
      const remCard = e.target.closest('.pkg-remove-row');
      if (remCard) {
        const card = remCard.closest('.pkg-repeater-card, .admin-itin-card, .admin-fact-card, .admin-highlight-item, .admin-why-card, .admin-inc-exc-card, .admin-tier-card, .admin-dep-row, .admin-pack-cat-card, .admin-detail-card, .admin-hp-card, .admin-alt-stat-card, .admin-faq-item, .admin-sb-tier-row, .admin-sb-bullet-row');
        if (card) card.remove();
        refreshTabBadges();
        syncItineraryStats();
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab8-refresh'));
        return;
      }
      const sbTierUp = e.target.closest('.admin-sb-tier-up');
      if (sbTierUp) {
        const row = sbTierUp.closest('.admin-sb-tier-row');
        if (row && row.previousElementSibling) {
          row.parentNode.insertBefore(row, row.previousElementSibling);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
        }
        return;
      }
      const sbTierDown = e.target.closest('.admin-sb-tier-down');
      if (sbTierDown) {
        const row = sbTierDown.closest('.admin-sb-tier-row');
        if (row && row.nextElementSibling) {
          row.parentNode.insertBefore(row.nextElementSibling, row);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
        }
        return;
      }
      const sbBulletUp = e.target.closest('.admin-sb-bullet-up');
      if (sbBulletUp) {
        const row = sbBulletUp.closest('.admin-sb-bullet-row');
        if (row && row.previousElementSibling) {
          row.parentNode.insertBefore(row, row.previousElementSibling);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
        }
        return;
      }
      const sbBulletDown = e.target.closest('.admin-sb-bullet-down');
      if (sbBulletDown) {
        const row = sbBulletDown.closest('.admin-sb-bullet-row');
        if (row && row.nextElementSibling) {
          row.parentNode.insertBefore(row.nextElementSibling, row);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab1-refresh'));
        }
        return;
      }
      const faqUp = e.target.closest('.admin-faq-up');
      if (faqUp) {
        const card = faqUp.closest('.admin-faq-item');
        if (card) {
          let prev = card.previousElementSibling;
          while (prev && prev.classList.contains('is-hidden-cat')) prev = prev.previousElementSibling;
          if (prev) card.parentNode.insertBefore(card, prev);
        }
        return;
      }
      const faqDown = e.target.closest('.admin-faq-down');
      if (faqDown) {
        const card = faqDown.closest('.admin-faq-item');
        if (card) {
          let next = card.nextElementSibling;
          while (next && next.classList.contains('is-hidden-cat')) next = next.nextElementSibling;
          if (next) card.parentNode.insertBefore(next, card);
        }
        return;
      }
      const faqHeader = e.target.closest('.admin-faq-item-header');
      if (faqHeader && !e.target.closest('.admin-itin-mini-btn')) {
        const card = faqHeader.closest('.admin-faq-item');
        if (card) {
          const open = card.classList.toggle('is-open');
          faqHeader.setAttribute('aria-expanded', open ? 'true' : 'false');
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab8-refresh'));
        }
        return;
      }
      const moveUp = e.target.closest('.admin-itin-up');
      if (moveUp) {
        const card = moveUp.closest('.admin-itin-card');
        if (card && card.previousElementSibling) {
          card.parentNode.insertBefore(card, card.previousElementSibling);
          syncItineraryStats();
        }
        return;
      }
      const moveDown = e.target.closest('.admin-itin-down');
      if (moveDown) {
        const card = moveDown.closest('.admin-itin-card');
        if (card && card.nextElementSibling) {
          card.parentNode.insertBefore(card.nextElementSibling, card);
          syncItineraryStats();
        }
        return;
      }
      const detailUp = e.target.closest('.admin-detail-up');
      if (detailUp) {
        const card = detailUp.closest('.admin-detail-card');
        if (card && card.previousElementSibling) {
          card.parentNode.insertBefore(card, card.previousElementSibling);
        }
        return;
      }
      const detailDown = e.target.closest('.admin-detail-down');
      if (detailDown) {
        const card = detailDown.closest('.admin-detail-card');
        if (card && card.nextElementSibling) {
          card.parentNode.insertBefore(card.nextElementSibling, card);
        }
        return;
      }
      const detailHeader = e.target.closest('.admin-detail-header');
      if (detailHeader && !e.target.closest('.admin-itin-mini-btn')) {
        const card = detailHeader.closest('.admin-detail-card');
        if (card) {
          const open = card.classList.toggle('is-open');
          detailHeader.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        return;
      }
      const altUp = e.target.closest('.admin-alt-up');
      if (altUp) {
        const row = altUp.closest('.admin-alt-row');
        if (row && row.previousElementSibling) {
          row.parentNode.insertBefore(row, row.previousElementSibling);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        }
        return;
      }
      const altDown = e.target.closest('.admin-alt-down');
      if (altDown) {
        const row = altDown.closest('.admin-alt-row');
        if (row && row.nextElementSibling) {
          row.parentNode.insertBefore(row.nextElementSibling, row);
          bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        }
        return;
      }
      const insertBelowBtn = e.target.closest('.admin-itin-insert-below');
      if (insertBelowBtn) {
        const card = insertBelowBtn.closest('.admin-itin-card');
        if (card) {
          const nextNum = (Number(card.querySelector('[data-k="dayNumber"]')?.value) || 0) + 1;
          card.insertAdjacentHTML('afterend', renderDayRowHtml({ dayNumber: nextNum }, nextNum - 1, true));
          const inserted = card.nextElementSibling;
          mountCompactEditors(inserted);
          refreshTabBadges();
          syncItineraryStats();
          inserted.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }
      const dupBtn = e.target.closest('.admin-itin-dup');
      if (dupBtn) {
        const card = dupBtn.closest('.admin-itin-card');
        if (card) {
          const dayData = {
            dayNumber: (Number(card.querySelector('[data-k="dayNumber"]')?.value) || 0) + 1,
            title: `${card.querySelector('[data-k="title"]')?.value || ''} (Copy)`.trim(),
            altitudeM: card.querySelector('[data-k="altitudeM"]')?.value || '',
            subtitle: card.querySelector('[data-k="subtitle"]')?.value || '',
            routeSummary: card.querySelector('[data-k="routeSummary"]')?.value || '',
            activityType: card.querySelector('[data-k="activityType"]')?.value || '',
            durationHours: card.querySelector('[data-k="durationHours"]')?.value || '',
            distanceKm: card.querySelector('[data-k="distanceKm"]')?.value || '',
            accommodation: card.querySelector('[data-k="accommodation"]')?.value || '',
            meals: card.querySelector('[data-k="meals"]')?.value || '',
            descriptionHtml: assembleDayDescriptionHtml(card)
          };
          card.insertAdjacentHTML('afterend', renderDayRowHtml(dayData, 0, true));
          const cloned = card.nextElementSibling;
          mountCompactEditors(cloned);
          refreshTabBadges();
          syncItineraryStats();
        }
        return;
      }
      const autofillBtn = e.target.closest('.admin-itin-autofill-btn');
      if (autofillBtn) {
        const card = autofillBtn.closest('.admin-itin-card');
        if (card) {
          const generated = buildEbcStyleSubtitle({
            altitudeM: card.querySelector('[data-k="altitudeM"]')?.value,
            routeSummary: card.querySelector('[data-k="routeSummary"]')?.value,
            distanceKm: card.querySelector('[data-k="distanceKm"]')?.value,
            durationHours: card.querySelector('[data-k="durationHours"]')?.value,
            accommodation: card.querySelector('[data-k="accommodation"]')?.value,
            meals: card.querySelector('[data-k="meals"]')?.value
          });
          const subInput = card.querySelector('[data-k="subtitle"]');
          if (subInput && generated) {
            subInput.value = generated;
            syncDayCardHeader(card);
          } else {
            showToast('Fill Altitude, Route, Stay, or Time first to generate an EBC-style subtitle.', 'error');
          }
        }
        return;
      }
      const addItinPhotoBtn = e.target.closest('.admin-itin-add-photo');
      if (addItinPhotoBtn) {
        const card = addItinPhotoBtn.closest('.admin-itin-card');
        const pickerHost = card?.querySelector('[data-itin-picker-host]');
        if (card && pickerHost) {
          pickerHost.classList.remove('hidden');
          mountMediaPicker(pickerHost, {
            title: 'Select Day Photo (EBC 4:3 Gallery)',
            onSelect: ({ url, alt }) => {
              const grid = card.querySelector('[data-itin-photos-grid]');
              if (grid) {
                grid.insertAdjacentHTML('beforeend', renderItinPhotoCardHtml({ src: url, alt: alt || '' }));
                syncDayCardHeader(card);
              }
              pickerHost.classList.add('hidden');
              pickerHost.innerHTML = '';
            },
            onClose: () => {
              pickerHost.classList.add('hidden');
              pickerHost.innerHTML = '';
            }
          });
        }
        return;
      }
      const toggleUrlBarBtn = e.target.closest('.admin-itin-toggle-url-bar');
      if (toggleUrlBarBtn) {
        const card = toggleUrlBarBtn.closest('.admin-itin-card');
        const bar = card?.querySelector('[data-itin-url-bar]');
        if (bar) bar.classList.toggle('hidden');
        return;
      }
      const closeUrlBarBtn = e.target.closest('.admin-itin-add-photo-url-close');
      if (closeUrlBarBtn) {
        const bar = closeUrlBarBtn.closest('[data-itin-url-bar]');
        if (bar) bar.classList.add('hidden');
        return;
      }
      const applyUrlBtn = e.target.closest('.admin-itin-add-photo-url-apply');
      if (applyUrlBtn) {
        const card = applyUrlBtn.closest('.admin-itin-card');
        const bar = applyUrlBtn.closest('[data-itin-url-bar]');
        const srcIn = bar?.querySelector('[data-k="newPhotoUrl"]');
        const altIn = bar?.querySelector('[data-k="newPhotoAlt"]');
        const rawSrc = (srcIn?.value || '').trim();
        if (card && rawSrc) {
          const grid = card.querySelector('[data-itin-photos-grid]');
          if (grid) {
            grid.insertAdjacentHTML('beforeend', renderItinPhotoCardHtml({ src: rawSrc, alt: (altIn?.value || '').trim() }));
            syncDayCardHeader(card);
          }
          if (srcIn) srcIn.value = '';
          if (altIn) altIn.value = '';
          if (bar) bar.classList.add('hidden');
        }
        return;
      }
      const photoLeftBtn = e.target.closest('.admin-itin-photo-left');
      if (photoLeftBtn) {
        const item = photoLeftBtn.closest('[data-itin-photo-item]');
        if (item && item.previousElementSibling) {
          item.parentNode.insertBefore(item, item.previousElementSibling);
        }
        return;
      }
      const photoRightBtn = e.target.closest('.admin-itin-photo-right');
      if (photoRightBtn) {
        const item = photoRightBtn.closest('[data-itin-photo-item]');
        if (item && item.nextElementSibling) {
          item.parentNode.insertBefore(item.nextElementSibling, item);
        }
        return;
      }
      const photoRemBtn = e.target.closest('.admin-itin-photo-remove');
      if (photoRemBtn) {
        const card = photoRemBtn.closest('.admin-itin-card');
        const item = photoRemBtn.closest('[data-itin-photo-item]');
        if (item) item.remove();
        if (card) syncDayCardHeader(card);
        return;
      }
      const itinHeader = e.target.closest('.admin-itin-header');
      if (itinHeader && !e.target.closest('.admin-itin-mini-btn')) {
        const card = itinHeader.closest('.admin-itin-card');
        if (card) {
          const open = card.classList.toggle('is-open');
          itinHeader.setAttribute('aria-expanded', open ? 'true' : 'false');
          syncItineraryStats();
        }
        return;
      }
      const remPackItem = e.target.closest('.pkg-remove-pack-item');
      if (remPackItem) {
        const row = remPackItem.closest('[data-pack-item]');
        if (row) row.remove();
        return;
      }
      const addPackItem = e.target.closest('.pkg-add-pack-item');
      if (addPackItem) {
        const wrap = addPackItem.closest('.pkg-repeater-card, .admin-pack-cat-card').querySelector('[data-pack-items-wrap]');
        if (wrap) wrap.insertAdjacentHTML('beforeend', renderPackingItemHtml({}));
        return;
      }
      const remAlt = e.target.closest('.pkg-remove-alt-row');
      if (remAlt) {
        const row = remAlt.closest('[data-alt-row]');
        if (row) row.remove();
        refreshTabBadges();
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        return;
      }
      const remW = e.target.closest('.pkg-remove-wtable-row');
      if (remW) {
        const row = remW.closest('[data-wtable-row]');
        if (row) row.remove();
        refreshTabBadges();
        bodyEl.dispatchEvent(new CustomEvent('pkg:tab7-refresh'));
        return;
      }
      const pickBtn = e.target.closest('.pkg-pick-media');
      if (pickBtn) {
        attachMediaPicker(pickBtn.getAttribute('data-target'), pickBtn.getAttribute('data-preview'));
      }
    };

    // Live thumbnail update when URL typed manually
    bodyEl.querySelectorAll('[data-hero-slot] input[data-k="imageUrl"], #pkg-map-url').forEach((inp) => {
      const updateImg = () => {
        if (inp.id === 'pkg-map-url') {
          const mapImg = document.getElementById('pkg-map-prev');
          if (mapImg) mapImg.src = previewUrl(inp.value);
        } else {
          const slotCard = inp.closest('[data-hero-slot]');
          const idx = slotCard ? slotCard.getAttribute('data-sort') : null;
          if (idx !== null) syncMediaPreviewElement(`hero-prev-${idx}`, inp.value.trim());
        }
        refreshTabBadges();
        bodyEl.dispatchEvent(new CustomEvent('pkg:hero-refresh'));
      };
      inp.addEventListener('input', updateImg);
      inp.addEventListener('change', updateImg);
    });

    // --- TAB 2 Live Hero Header, Bento Gallery & Route Map Sync ---
    const syncHeroTab = () => {
      const titleVal = (document.getElementById('pkg-title')?.value || '').trim() || 'Himalayan Trek';
      const daysNum = Math.max(1, Number(document.getElementById('pkg-days')?.value || 14));
      const dayText = `${daysNum} ${daysNum === 1 ? 'Day' : 'Days'}`;
      const diffVal = document.getElementById('pkg-diff')?.value || 'MODERATE';
      const destSelect = document.getElementById('pkg-dest');
      const destOpt = destSelect && destSelect.selectedIndex >= 0 ? destSelect.options[destSelect.selectedIndex] : null;
      const destText = destOpt && destOpt.value ? destOpt.textContent.trim() : 'Nepal Himalayas';

      const metaPill = document.getElementById('pkg-hero-prev-meta');
      if (metaPill) metaPill.textContent = `${destText} • ${diffVal}`;

      const heroTitleEl = document.getElementById('pkg-hero-prev-title');
      if (heroTitleEl) heroTitleEl.textContent = `${titleVal} — ${dayText}`;

      const summaryVal = document.getElementById('pkg-summary')?.value || '';
      const words = summaryVal.trim() ? summaryVal.trim().split(/\s+/).length : 0;
      const chars = summaryVal.length;
      const statsEl = document.getElementById('pkg-hero-summary-stats');
      if (statsEl) statsEl.textContent = `${words} ${words === 1 ? 'word' : 'words'} • ${chars} chars`;

      bodyEl.querySelectorAll('.admin-hero-bento-tile[data-bento-idx]').forEach((tile) => {
        const idx = tile.getAttribute('data-bento-idx');
        const urlInput = document.getElementById(`hero-img-${idx}`);
        const val = (urlInput && urlInput.value.trim()) || '';
        tile.classList.toggle('has-img', Boolean(val));
        syncMediaPreviewElement(`hero-prev-${idx}`, val);
        const chip = tile.querySelector('.admin-hero-bento-chip');
        if (chip) {
          const baseLabel = Number(idx) === 0 ? 'Tile 1 • Main' : `Tile ${Number(idx) + 1}`;
          chip.textContent = val && isVideoMediaUrl(val) ? `${baseLabel} • Video` : baseLabel;
        }
      });

      const mapUrlVal = (document.getElementById('pkg-map-url')?.value || '').trim();
      const mapBox = document.getElementById('pkg-map-prev-box');
      const mapImg = document.getElementById('pkg-map-prev');
      if (mapBox) mapBox.classList.toggle('has-img', Boolean(mapUrlVal));
      if (mapImg && mapUrlVal && mapImg.getAttribute('src') !== previewUrl(mapUrlVal)) {
        mapImg.src = previewUrl(mapUrlVal);
      } else if (mapImg && !mapUrlVal) {
        mapImg.removeAttribute('src');
      }
      refreshTabBadges();
    };

    syncHeroTab();
    bodyEl.addEventListener('pkg:hero-refresh', syncHeroTab);
    ['pkg-title', 'pkg-days', 'pkg-diff', 'pkg-dest', 'pkg-summary'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', syncHeroTab);
      document.getElementById(id)?.addEventListener('change', syncHeroTab);
    });

    bodyEl.querySelectorAll('.admin-hero-bento-tile[data-bento-idx]').forEach((tile) => {
      tile.addEventListener('click', (e) => {
        if (e.target.closest('.pkg-pick-media')) return;
        const idx = tile.getAttribute('data-bento-idx');
        attachMediaPicker(`hero-img-${idx}`, `hero-prev-${idx}`);
      });
    });

    document.getElementById('pkg-map-prev-box')?.addEventListener('click', () => {
      attachMediaPicker('pkg-map-url', 'pkg-map-prev');
    });

    bodyEl.querySelectorAll('.admin-hero-make-main').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.getAttribute('data-slot-idx');
        const mainUrl = document.getElementById('hero-img-0');
        const mainAlt = document.getElementById('hero-alt-0');
        const srcUrl = document.getElementById(`hero-img-${idx}`);
        const srcAlt = document.getElementById(`hero-alt-${idx}`);
        if (!mainUrl || !srcUrl) return;
        const tmpUrl = mainUrl.value;
        const tmpAlt = mainAlt ? mainAlt.value : '';
        mainUrl.value = srcUrl.value;
        srcUrl.value = tmpUrl;
        if (mainAlt && srcAlt) {
          mainAlt.value = srcAlt.value;
          srcAlt.value = tmpAlt;
        }
        syncHeroTab();
        showToast('Swapped image into Tile 1 (Hero Main Panoramic).', 'success');
      });
    });

    bodyEl.querySelectorAll('.admin-hero-clear-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = btn.getAttribute('data-slot-idx');
        const urlEl = document.getElementById(`hero-img-${idx}`);
        const altEl = document.getElementById(`hero-alt-${idx}`);
        if (urlEl) urlEl.value = '';
        if (altEl) altEl.value = '';
        syncHeroTab();
      });
    });

    const syncExtraGalleryUi = () => {
      const grid = document.getElementById('pkg-extra-gallery-grid');
      if (!grid) return;
      const rows = Array.from(grid.querySelectorAll('[data-extra-gal-row]'));
      rows.forEach((row, i) => {
        const ord = row.querySelector('.admin-extra-gal-order');
        const urlVal = row.querySelector('input[data-k="imageUrl"]')?.value.trim() || '';
        if (ord) ord.textContent = isVideoMediaUrl(urlVal) ? `#${i + 1} • VIDEO` : `#${i + 1}`;
      });
      if (rows.length === 0 && !grid.querySelector('.admin-extra-gal-empty')) {
        grid.innerHTML = '<div class="admin-extra-gal-empty">No extra gallery items yet. Click <strong>+ Add Multiple Photos / Videos</strong> (or <strong>+ Add Multiple Images / Videos</strong> above) to select or upload a batch at once.</div>';
      }
      refreshTabBadges();
    };

    const appendExtraGalleryItems = (items) => {
      const grid = document.getElementById('pkg-extra-gallery-grid');
      if (!grid || !items.length) return 0;
      const emptyEl = grid.querySelector('.admin-extra-gal-empty');
      if (emptyEl) emptyEl.remove();
      let startIdx = grid.querySelectorAll('[data-extra-gal-row]').length;
      items.forEach((item) => {
        grid.insertAdjacentHTML('beforeend', renderExtraGalleryCardHtml({
          imageUrl: item.url,
          altText: item.alt,
          media: item.isVideo ? { resourceType: 'VIDEO' } : undefined
        }, startIdx++));
      });
      syncExtraGalleryUi();
      return items.length;
    };

    const attachMultiGalleryPicker = (mode = 'hero-then-extra') => {
      const pickerHost = document.getElementById('pkg-media-picker-box');
      if (!pickerHost) return;
      mountMediaPicker(pickerHost, {
        title: mode === 'extra' ? 'Select or Upload Photos & Videos for Additional Gallery' : 'Select or Upload Multiple Photos & Videos',
        resourceType: 'ALL',
        multiple: true,
        confirmLabel: 'Add Selected Media',
        onSelectMultiple: (items) => {
          if (!items || !items.length) return;
          let filledHero = 0;
          const remaining = [];
          items.forEach((item) => {
            if (mode === 'hero-then-extra') {
              let slotIdx = -1;
              for (let i = 0; i < heroSlots.length; i += 1) {
                const inp = document.getElementById(`hero-img-${i}`);
                if (inp && !inp.value.trim()) {
                  slotIdx = i;
                  break;
                }
              }
              if (slotIdx !== -1) {
                const inp = document.getElementById(`hero-img-${slotIdx}`);
                const altInp = document.getElementById(`hero-alt-${slotIdx}`);
                inp.value = item.url;
                if (altInp && !altInp.value.trim() && item.alt) {
                  altInp.value = item.alt;
                }
                filledHero += 1;
                return;
              }
            }
            remaining.push(item);
          });
          const addedExtra = appendExtraGalleryItems(remaining);
          syncHeroTab();
          const summaryParts = [];
          if (filledHero > 0) summaryParts.push(`${filledHero} Hero tile${filledHero === 1 ? '' : 's'}`);
          if (addedExtra > 0) summaryParts.push(`${addedExtra} extra gallery photo${addedExtra === 1 ? '' : 's'}`);
          showToast(`Added ${summaryParts.join(' & ') || `${items.length} image(s)`}.`, 'success');
        }
      });
      pickerHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    document.getElementById('pkg-hero-pick-multi')?.addEventListener('click', () => attachMultiGalleryPicker('hero-then-extra'));
    document.getElementById('pkg-extra-pick-multi')?.addEventListener('click', () => attachMultiGalleryPicker('extra'));
    document.getElementById('pkg-extra-clear')?.addEventListener('click', () => {
      const grid = document.getElementById('pkg-extra-gallery-grid');
      if (!grid) return;
      grid.innerHTML = '';
      syncExtraGalleryUi();
    });

    const extraGalGridEl = document.getElementById('pkg-extra-gallery-grid');
    if (extraGalGridEl) {
      extraGalGridEl.addEventListener('click', (e) => {
        const remBtn = e.target.closest('.admin-extra-gal-remove');
        if (remBtn) {
          remBtn.closest('[data-extra-gal-row]')?.remove();
          syncExtraGalleryUi();
        }
      });
      extraGalGridEl.addEventListener('change', (e) => {
        const inp = e.target.closest('input[data-k="imageUrl"]');
        if (!inp) return;
        const card = inp.closest('[data-extra-gal-row]');
        const prev = card?.querySelector('.admin-extra-gal-thumb img, .admin-extra-gal-thumb video');
        if (prev && prev.id) syncMediaPreviewElement(prev.id, inp.value.trim());
        syncExtraGalleryUi();
      });
      extraGalGridEl.addEventListener('input', (e) => {
        const inp = e.target.closest('input[data-k="imageUrl"]');
        if (!inp) return;
        const card = inp.closest('[data-extra-gal-row]');
        const prev = card?.querySelector('.admin-extra-gal-thumb img, .admin-extra-gal-thumb video');
        if (prev && prev.id) syncMediaPreviewElement(prev.id, inp.value.trim());
        syncExtraGalleryUi();
      });
    }

    // --- TAB 1 Live Sidebar Booking Card Preview & Sync ---
    const syncSidebarTab = () => {
      const titleVal = (document.getElementById('pkg-title')?.value || '').trim() || 'Himalayan Trek';
      const slugVal = (document.getElementById('pkg-slug')?.value || '').trim() || 'your-trek-slug';
      const typeVal = document.getElementById('pkg-type')?.value || 'TREK';
      const daysNum = Math.max(1, Number(document.getElementById('pkg-days')?.value || 14));
      const priceNum = Number(document.getElementById('pkg-price')?.value || 0);
      const badgeVal = (document.getElementById('pkg-sidebar-badge')?.value || '').trim() || 'BEST SELLER';

      const pathChip = document.getElementById('pkg-live-path-chip');
      if (pathChip) pathChip.textContent = `/${typeVal === 'TOUR' ? 'tour' : 'trek'}/${slugVal}/`;

      const catSelect = document.getElementById('pkg-cat');
      const selectedCatOpt = catSelect && catSelect.selectedOptions ? catSelect.selectedOptions[0] : null;
      const catListing = selectedCatOpt ? selectedCatOpt.getAttribute('data-listing') : '';
      const resolvedListing = catListing || (typeVal === 'TOUR' ? 'tour' : 'trekking');
      const placementHint = document.getElementById('pkg-listing-placement-hint');
      if (placementHint) {
        const targetRoute = resolvedListing === 'tour' ? '/nepal-tour-packages' : '/nepal-trekking-packages';
        placementHint.innerHTML = `Shows card on <span style="color:#1A96C8;">${targetRoute}</span> when Published`;
      }

      const prevRibbon = document.getElementById('pkg-sb-prev-ribbon');
      if (prevRibbon) prevRibbon.textContent = badgeVal;

      document.querySelectorAll('#pkg-ribbon-presets [data-ribbon-preset]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ribbon-preset') === badgeVal.toUpperCase());
      });

      const prevPrice = document.getElementById('pkg-sb-prev-price');
      if (prevPrice) prevPrice.textContent = `$${(Number.isFinite(priceNum) ? priceNum : 0).toLocaleString()}`;

      const prevDays = document.getElementById('pkg-sb-prev-days');
      if (prevDays) prevDays.textContent = `${daysNum} ${daysNum === 1 ? 'day' : 'days'} trip`;

      const tierRows = Array.from(bodyEl.querySelectorAll('#pkg-sidebar-tiers-list [data-sidebar-tier-row]'));
      const tiersData = tierRows.map((row) => {
        const label = row.querySelector('[data-k="a"]')?.value.trim() || '';
        const price = row.querySelector('[data-k="b"]')?.value.trim() || '';
        row.classList.toggle('is-best', /best/i.test(price));
        return { label, price };
      }).filter((t) => t.label || t.price);

      const tiersPill = document.getElementById('pkg-sb-tiers-count-pill');
      if (tiersPill) tiersPill.textContent = `${tierRows.length} ${tierRows.length === 1 ? 'Tier' : 'Tiers'}`;

      const gdContent = document.getElementById('pkg-sb-prev-gd-content');
      if (gdContent) {
        if (tiersData.length > 0) {
          gdContent.innerHTML = tiersData.map((t) => `
            <div class="admin-sb-preview-gd-row">
              <span>${escapeHtml(t.label || 'Group Size')}</span>
              <strong class="${/best/i.test(t.price) ? 'is-best' : ''}">${escapeHtml(t.price)}</strong>
            </div>`).join('');
        } else {
          gdContent.innerHTML = '<div style="color:#64748B; font-size:0.78rem; text-align:center; padding:4px 0;">No custom rate rows — frontend auto-calculates tiers from Starting Price.</div>';
        }
      }

      const bulletRows = Array.from(bodyEl.querySelectorAll('#pkg-sidebar-bullets-list [data-sidebar-bullet-row]'));
      const bulletsData = bulletRows.map((row) => row.querySelector('[data-k="text"]')?.value.trim() || '').filter(Boolean);

      const hiddenBullets = document.getElementById('pkg-sidebar-bullets');
      if (hiddenBullets) hiddenBullets.value = bulletsData.join('\n');

      const bulletsPill = document.getElementById('pkg-sb-bullets-count-pill');
      if (bulletsPill) bulletsPill.textContent = `${bulletRows.length} ${bulletRows.length === 1 ? 'Bullet' : 'Bullets'}`;

      const prevBullets = document.getElementById('pkg-sb-prev-bullets');
      if (prevBullets) {
        const displayBullets = bulletsData.length > 0
          ? bulletsData
          : ['Trek Leading by well trained Team', 'Hassle-Free & Instant Booking', '100% Customers Satisfaction'];
        prevBullets.innerHTML = displayBullets.map((b) => `
          <li>
            ${SIDEBAR_SPARKLE_SVG}
            <span>${escapeHtml(b)}</span>
          </li>`).join('');
      }

      const waPreview = document.getElementById('pkg-sb-prev-wa');
      if (waPreview) {
        waPreview.title = `WhatsApp: "Hello Igloo Himalaya Treks, I would like to inquire about ${titleVal} — ${daysNum} Days starting from USD ${priceNum}."`;
      }
    };

    syncSidebarTab();
    bodyEl.addEventListener('pkg:tab1-refresh', syncSidebarTab);

    ['pkg-title', 'pkg-slug', 'pkg-type', 'pkg-cat', 'pkg-days', 'pkg-price', 'pkg-sidebar-badge'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', syncSidebarTab);
      document.getElementById(id)?.addEventListener('change', syncSidebarTab);
    });
    const catSelectEl = document.getElementById('pkg-cat');
    const typeSelectEl = document.getElementById('pkg-type');
    let typeManuallyChosen = Boolean(pkg);
    if (typeSelectEl) {
      typeSelectEl.addEventListener('change', () => { typeManuallyChosen = true; });
    }
    if (catSelectEl && typeSelectEl) {
      catSelectEl.addEventListener('change', () => {
        const opt = catSelectEl.selectedOptions && catSelectEl.selectedOptions[0];
        const slug = opt ? opt.getAttribute('data-slug') : '';
        const listing = opt ? opt.getAttribute('data-listing') : '';
        if (!typeManuallyChosen && slug) {
          if (listing === 'tour') typeSelectEl.value = 'TOUR';
          else if (slug === 'peak-climbing') typeSelectEl.value = 'PEAK_CLIMB';
          else typeSelectEl.value = 'TREK';
          syncSidebarTab();
          updateSeoPreview();
        }
      });
    }
    document.getElementById('pkg-sidebar-tiers-list')?.addEventListener('input', syncSidebarTab);
    document.getElementById('pkg-sidebar-bullets-list')?.addEventListener('input', syncSidebarTab);

    document.getElementById('pkg-ribbon-presets')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ribbon-preset]');
      if (!btn) return;
      const badgeInput = document.getElementById('pkg-sidebar-badge');
      if (badgeInput) {
        badgeInput.value = btn.getAttribute('data-ribbon-preset') || 'BEST SELLER';
        syncSidebarTab();
      }
    });

    document.getElementById('pkg-sb-prev-gd-toggle')?.addEventListener('click', () => {
      const toggleBtn = document.getElementById('pkg-sb-prev-gd-toggle');
      const contentEl = document.getElementById('pkg-sb-prev-gd-content');
      if (!toggleBtn || !contentEl) return;
      const isOpen = toggleBtn.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      contentEl.classList.toggle('is-collapsed', !isOpen);
    });

    document.getElementById('pkg-fill-sidebar-tiers')?.addEventListener('click', () => {
      const list = document.getElementById('pkg-sidebar-tiers-list');
      if (!list) return;
      const curPrice = Number(document.getElementById('pkg-price')?.value || 995);
      list.innerHTML = [
        { label: '1 person (Solo Traveller)', price: `USD ${Math.round(curPrice * 1.15).toLocaleString()} / person` },
        { label: '2–4 people', price: `USD ${curPrice.toLocaleString()} / person` },
        { label: '5–9 people', price: `USD ${Math.round(curPrice * 0.92).toLocaleString()} / person (Best Rate)` },
        { label: 'Other group sizes (10+)', price: 'Request a quote' }
      ].map((t) => renderSidebarTierRowHtml(t)).join('');
      syncSidebarTab();
      showToast('Populated 4 tiered group pricing rows.', 'success');
    });

    document.getElementById('pkg-fill-sidebar-bullets')?.addEventListener('click', () => {
      const list = document.getElementById('pkg-sidebar-bullets-list');
      if (!list) return;
      list.innerHTML = [
        'Trek Leading by well trained Team',
        'Hassle-Free & Instant Booking',
        '100% Customers Satisfaction',
        'Reasonable Price & Best Service',
        'No Hidden Cost & Secure Payment'
      ].map((b) => renderSidebarBulletRowHtml(b)).join('');
      syncSidebarTab();
      showToast('Populated 5 standard sidebar trust bullets.', 'success');
    });

    // + Add button bindings
    document.getElementById('pkg-add-sidebar-tier').addEventListener('click', () => {
      const list = document.getElementById('pkg-sidebar-tiers-list');
      list.insertAdjacentHTML('beforeend', renderSidebarTierRowHtml({}));
      syncSidebarTab();
    });
    document.getElementById('pkg-add-sidebar-bullet')?.addEventListener('click', () => {
      const list = document.getElementById('pkg-sidebar-bullets-list');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', renderSidebarBulletRowHtml(''));
      syncSidebarTab();
      list.lastElementChild?.querySelector('input')?.focus();
    });
    document.getElementById('pkg-facts-list').addEventListener('input', (e) => {
      if (e.target.matches('[data-k="category"]')) {
        const card = e.target.closest('.admin-fact-card');
        const iconHost = card ? card.querySelector('[data-fact-icon]') : null;
        if (iconHost) iconHost.innerHTML = adminFactIconSvg(e.target.value);
      }
    });
    const fill14Btn = document.getElementById('pkg-fill-14-facts');
    if (fill14Btn) {
      fill14Btn.addEventListener('click', () => {
        const list = document.getElementById('pkg-facts-list');
        if (!list) return;
        const curDays = Number(document.getElementById('pkg-days')?.value || 14);
        const curAlt = Number(document.getElementById('pkg-alt')?.value || 0);
        const curDiff = document.getElementById('pkg-diff')?.value || 'MODERATE';
        const curType = document.getElementById('pkg-type')?.value || 'TREK';
        const templateFacts = [
          { category: 'DESTINATION', value: 'Nepal Himalayas', subtitle: 'Curated alpine route' },
          { category: 'TRIP DURATION', value: `${curDays} ${curDays === 1 ? 'Day' : 'Days'}`, subtitle: 'Full arrival-to-departure programme' },
          { category: 'MAXIMUM ALTITUDE', value: curAlt ? `${curAlt.toLocaleString()} m (${Math.round(curAlt * 3.28084).toLocaleString()} ft)` : 'Moderate Altitude', subtitle: 'Highest planned elevation', altitudeM: curAlt || undefined },
          { category: 'TRIP GRADE', value: curDiff, subtitle: 'Daily walking & trail grade' },
          { category: 'TRIP STYLE', value: curType === 'TOUR' ? 'Guided Cultural Tour' : 'Teahouse Trekking', subtitle: 'Private & group joining options' },
          { category: 'ACCOMMODATION', value: 'Hotel & Teahouses', subtitle: 'Twin-sharing clean stays' },
          { category: 'MEAL PLAN', value: 'Breakfast, Lunch & Dinner', subtitle: 'On route + breakfast in KTM' },
          { category: 'DAILY ACTIVITY', value: curType === 'TOUR' ? 'Guided Sightseeing' : '4–7 Hours Walking Daily', subtitle: 'Comfortable acclimatised pace' },
          { category: 'GROUP SIZE', value: '1–12 Travellers', subtitle: 'Small groups or private departure' },
          { category: 'BEST SEASONS', value: 'Spring & Autumn', subtitle: 'Mar–May & Sep–Nov' },
          { category: 'START / END POINT', value: 'Kathmandu, Nepal', subtitle: 'With airport pickup & drop-off' },
          { category: 'TRANSPORTATION', value: 'Private Vehicle / Transfers', subtitle: 'Included per itinerary' },
          { category: 'PERMITS & DOCS', value: 'All Required Permits', subtitle: 'Arranged in Kathmandu' },
          { category: 'GUIDE & TEAM', value: 'Licensed Local Guide', subtitle: 'Experienced Himalayan crew' }
        ];
        const existingCats = new Set(Array.from(list.querySelectorAll('[data-k="category"]')).map((i) => i.value.trim().toLowerCase()));
        let added = 0;
        templateFacts.forEach((f) => {
          if (list.children.length < 14 && !existingCats.has(f.category.toLowerCase())) {
            list.insertAdjacentHTML('beforeend', renderFactRowHtml(f, list.children.length));
            added++;
          }
        });
        refreshTabBadges();
        showToast(added > 0 ? `Added ${added} missing standard trip facts!` : 'Facts list already has up to 14 items.', 'success');
      });
    }
    document.getElementById('pkg-add-fact').addEventListener('click', () => {
      const list = document.getElementById('pkg-facts-list');
      list.insertAdjacentHTML('beforeend', renderFactRowHtml({}, list.children.length));
      refreshTabBadges();
    });
    document.getElementById('pkg-add-highlight').addEventListener('click', () => {
      const list = document.getElementById('pkg-highlights-list');
      list.insertAdjacentHTML('beforeend', renderHighlightRowHtml(''));
      refreshTabBadges();
    });
    document.getElementById('pkg-add-why').addEventListener('click', () => {
      const list = document.getElementById('pkg-why-list');
      list.insertAdjacentHTML('beforeend', renderWhyCardRowHtml({}, list.children.length));
      refreshTabBadges();
    });
    document.getElementById('pkg-days-list').addEventListener('input', (e) => {
      const card = e.target.closest('.admin-itin-card');
      if (card) syncDayCardHeader(card);
    });
    syncItineraryStats();

    const addItineraryDay = (seedData = {}, shouldOpen = true) => {
      const list = document.getElementById('pkg-days-list');
      const nextNum = list.querySelectorAll('[data-day-row]').length + 1;
      list.insertAdjacentHTML('beforeend', renderDayRowHtml({ dayNumber: nextNum, ...seedData }, nextNum - 1, shouldOpen));
      mountCompactEditors(list.lastElementChild);
      refreshTabBadges();
      syncItineraryStats();
      return list.lastElementChild;
    };

    const generateDaysFromDuration = () => {
      const targetDays = Math.max(1, Math.min(60, Math.round(Number(document.getElementById('pkg-days')?.value || 1))));
      const list = document.getElementById('pkg-days-list');
      const existingCount = list.querySelectorAll('[data-day-row]').length;
      if (existingCount >= targetDays) {
        showToast(`Itinerary already has ${existingCount} day(s) (Package duration is ${targetDays} days).`, 'success');
        return;
      }
      for (let d = existingCount + 1; d <= targetDays; d++) {
        const isFirstCreated = d === existingCount + 1;
        const defaultTitle = d === 1
          ? 'Arrival in Kathmandu & Trip Briefing'
          : d === targetDays
            ? 'Final Departure from Kathmandu'
            : `Trekking Stage — Day ${d}`;
        addItineraryDay({ dayNumber: d, title: defaultTitle }, isFirstCreated && existingCount === 0);
      }
      showToast(`Added ${targetDays - existingCount} itinerary day(s) to match ${targetDays}-day duration.`, 'success');
    };

    const expandAllDaysBtn = document.getElementById('pkg-itin-expand-all');
    if (expandAllDaysBtn) {
      expandAllDaysBtn.addEventListener('click', () => {
        const cards = Array.from(document.querySelectorAll('#pkg-days-list .admin-itin-card'));
        const allOpen = cards.length > 0 && cards.every((c) => c.classList.contains('is-open'));
        cards.forEach((c) => {
          c.classList.toggle('is-open', !allOpen);
          const hdr = c.querySelector('.admin-itin-header');
          if (hdr) hdr.setAttribute('aria-expanded', !allOpen ? 'true' : 'false');
        });
        syncItineraryStats();
      });
    }
    const renumBtn = document.getElementById('pkg-itin-renumber');
    if (renumBtn) {
      renumBtn.addEventListener('click', () => {
        document.querySelectorAll('#pkg-days-list .admin-itin-card').forEach((c, idx) => {
          const numEl = c.querySelector('[data-k="dayNumber"]');
          if (numEl) numEl.value = String(idx + 1);
          syncDayCardHeader(c);
        });
        syncItineraryStats();
        showToast('Renumbered itinerary days 1..N in current visual order.', 'success');
      });
    }
    document.getElementById('pkg-itin-sync-duration')?.addEventListener('click', generateDaysFromDuration);
    document.getElementById('pkg-empty-gen-days')?.addEventListener('click', generateDaysFromDuration);
    document.getElementById('pkg-empty-add-day')?.addEventListener('click', () => {
      const added = addItineraryDay({}, true);
      if (added) added.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.getElementById('pkg-add-day').addEventListener('click', () => {
      const added = addItineraryDay({}, true);
      if (added) added.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.getElementById('pkg-add-inc').addEventListener('click', () => {
      const list = document.getElementById('pkg-inc-list');
      list.insertAdjacentHTML('beforeend', renderIncExcCardHtml('inc', {}));
      refreshTabBadges();
    });
    document.getElementById('pkg-add-exc').addEventListener('click', () => {
      const list = document.getElementById('pkg-exc-list');
      list.insertAdjacentHTML('beforeend', renderIncExcCardHtml('exc', {}));
      refreshTabBadges();
    });
    const fillStdInc = document.getElementById('pkg-fill-std-inc');
    if (fillStdInc) {
      fillStdInc.addEventListener('click', () => {
        const list = document.getElementById('pkg-inc-list');
        if (!list) return;
        const defaults = [
          { title: 'Airport Transfers', text: 'Pickup and drop-off for your arrival and departure in Kathmandu.' },
          { title: 'Kathmandu Hotel Stays', text: '3-star boutique hotel accommodation in Kathmandu with daily breakfast.' },
          { title: 'Mountain Accommodation', text: 'Comfortable twin-sharing teahouse / local lodge stays along the trail.' },
          { title: 'All Meals on Route', text: 'Freshly prepared breakfast, lunch and dinner during all trekking stages.' },
          { title: 'Licensed Guide & Porter Support', text: 'Government-certified English-speaking guide and porter assistance.' },
          { title: 'Required Permits & Entry Fees', text: 'All national park, conservation area, and local municipality permits.' }
        ];
        const existing = new Set(Array.from(list.querySelectorAll('[data-k="a"]')).map((i) => i.value.trim().toLowerCase()));
        let added = 0;
        defaults.forEach((d) => {
          if (!existing.has(d.title.toLowerCase())) {
            list.insertAdjacentHTML('beforeend', renderIncExcCardHtml('inc', d));
            added++;
          }
        });
        refreshTabBadges();
        showToast(added ? `Added ${added} standard inclusion cards.` : 'Standard inclusions already present.', 'success');
      });
    }
    const fillStdExc = document.getElementById('pkg-fill-std-exc');
    if (fillStdExc) {
      fillStdExc.addEventListener('click', () => {
        const list = document.getElementById('pkg-exc-list');
        if (!list) return;
        const defaults = [
          { title: 'International Flights & Nepal Visa', text: 'Round-trip international airfare and Nepal tourist entry visa fee.' },
          { title: 'Travel & Evacuation Insurance', text: 'Personal travel policy covering high-altitude emergency evacuation.' },
          { title: 'Personal Trekking Gear', text: 'Personal boots, clothing, toiletries and accessories beyond loaned items.' },
          { title: 'Teahouse Extras & Gratuities', text: 'Hot showers, Wi-Fi, battery charging, snacks, and guide/porter tips.' }
        ];
        const existing = new Set(Array.from(list.querySelectorAll('[data-k="a"]')).map((i) => i.value.trim().toLowerCase()));
        let added = 0;
        defaults.forEach((d) => {
          if (!existing.has(d.title.toLowerCase())) {
            list.insertAdjacentHTML('beforeend', renderIncExcCardHtml('exc', d));
            added++;
          }
        });
        refreshTabBadges();
        showToast(added ? `Added ${added} standard exclusion cards.` : 'Standard exclusions already present.', 'success');
      });
    }
    document.getElementById('pkg-tiers-list').addEventListener('input', (e) => {
      if (e.target.matches('[data-k="note"]')) {
        const card = e.target.closest('.admin-tier-card');
        if (card) card.classList.toggle('best-value', /best/i.test(e.target.value));
      }
    });
    const fill4TiersBtn = document.getElementById('pkg-fill-4-tiers');
    if (fill4TiersBtn) {
      fill4TiersBtn.addEventListener('click', () => {
        const list = document.getElementById('pkg-tiers-list');
        if (!list) return;
        const curPrice = Number(document.getElementById('pkg-price')?.value || 995);
        list.innerHTML = [
          { label: '1 Person (Solo)', price: `USD ${Math.round(curPrice * 1.15).toLocaleString()}`, note: 'Private Support' },
          { label: '2–4 People', price: `USD ${curPrice.toLocaleString()}`, note: 'Small Group' },
          { label: '5–7 People', price: `USD ${Math.round(curPrice * 0.92).toLocaleString()}`, note: 'Best Value', highlight: true },
          { label: '8+ People', price: 'Quote', note: 'Request Quote' }
        ].map((t, i) => renderTierRowHtml(t, i)).join('');
        refreshTabBadges();
        showToast('Populated 4 group size pricing cards.', 'success');
      });
    }
    document.getElementById('pkg-add-tier').addEventListener('click', () => {
      const list = document.getElementById('pkg-tiers-list');
      list.insertAdjacentHTML('beforeend', renderTierRowHtml({}, list.children.length));
      refreshTabBadges();
    });
    document.getElementById('pkg-add-trow').addEventListener('click', () => {
      const list = document.getElementById('pkg-trows-list');
      list.insertAdjacentHTML('beforeend', renderSimplePairHtml('data-trow-row', {}, list.children.length, 'Booking Category', 'Price / Quotation Status'));
    });

    document.getElementById('pkg-deps-list').addEventListener('input', (e) => {
      const row = e.target.closest('.admin-dep-row');
      if (!row) return;
      if (e.target.matches('[data-k="month"]')) {
        const m = e.target.value.trim().toUpperCase().slice(0, 3) || 'MON';
        row.setAttribute('data-month', m);
        const badgeMon = row.querySelector('[data-dep-badge-mon]');
        if (badgeMon) badgeMon.textContent = m;
      }
      if (e.target.matches('[data-k="day"]')) {
        const badgeDay = row.querySelector('[data-dep-badge-day]');
        if (badgeDay) badgeDay.textContent = e.target.value.trim().padStart(2, '0') || '--';
      }
    });
    const depMonthTabs = document.getElementById('pkg-dep-month-tabs');
    if (depMonthTabs) {
      depMonthTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-dep-filter]');
        if (!btn) return;
        const targetMonth = btn.getAttribute('data-dep-filter');
        depMonthTabs.querySelectorAll('[data-dep-filter]').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('#pkg-deps-list .admin-dep-row').forEach((row) => {
          const rm = String(row.getAttribute('data-month') || '').toUpperCase();
          row.style.display = (targetMonth === 'ALL' || rm === targetMonth) ? 'flex' : 'none';
        });
      });
    }
    const adminDatesModePills = document.getElementById('pkg-admin-dates-mode-pills');
    const adminPrivateCalInfo = document.getElementById('pkg-admin-private-cal-info');
    if (adminDatesModePills) {
      adminDatesModePills.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-admin-dates-mode]');
        if (!btn) return;
        const mode = btn.getAttribute('data-admin-dates-mode');
        adminDatesModePills.querySelectorAll('[data-admin-dates-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        if (adminPrivateCalInfo) {
          adminPrivateCalInfo.classList.toggle('hidden', mode !== 'private');
        }
      });
    }

    const fill2026DepsBtn = document.getElementById('pkg-fill-2026-deps');
    if (fill2026DepsBtn) {
      fill2026DepsBtn.addEventListener('click', () => {
        const list = document.getElementById('pkg-deps-list');
        if (!list) return;
        const curPrice = Number(document.getElementById('pkg-price')?.value || 995);
        const curDays = Number(document.getElementById('pkg-days')?.value || 10);
        const seeds = buildStandard2026Departures(curPrice, curDays);
        const existingTitles = new Set(Array.from(list.querySelectorAll('[data-k="title"]')).map((i) => i.value.trim().toLowerCase()));
        let added = 0;
        seeds.forEach((sd) => {
          if (!existingTitles.has(sd.title.toLowerCase())) {
            list.insertAdjacentHTML('beforeend', renderDepartureRowHtml(sd, list.children.length));
            added++;
          }
        });
        refreshTabBadges();
        showToast(added ? `Added ${added} 2026 seasonal departures (${curDays}-day window).` : 'Standard departures already present.', 'success');
      });
    }
    document.getElementById('pkg-add-dep').addEventListener('click', () => {
      const list = document.getElementById('pkg-deps-list');
      list.insertAdjacentHTML('beforeend', renderDepartureRowHtml({}, list.children.length));
      refreshTabBadges();
    });
    document.getElementById('pkg-add-pack-cat').addEventListener('click', () => {
      const list = document.getElementById('pkg-pack-cats-list');
      list.insertAdjacentHTML('beforeend', renderPackingCategoryHtml({ items: [{}] }, list.children.length));
      refreshTabBadges();
    });
    // --- TAB 7 Live Trackers, SVG Previews & Quick-Fill Helpers ---
    const updateReadBeforeTracker = () => {
      const cards = Array.from(bodyEl.querySelectorAll('#pkg-details-list [data-detail-row]'));
      const total = cards.length;
      let ready = 0;
      cards.forEach((card) => {
        const titleVal = card.querySelector('[data-k="title"]')?.value.trim() || '';
        const idVal = card.querySelector('[data-k="id"]')?.value.trim() || '';
        const rteHost = card.querySelector('[data-k="contentHtml"]');
        const contentText = (rteHost ? getRichEditorHtml(rteHost) : '').replace(/<[^>]+>/g, '').trim();
        const isReady = Boolean(titleVal && contentText);
        if (isReady) ready++;
        card.classList.toggle('is-ready', isReady);
        const titlePrev = card.querySelector('.admin-detail-title-preview');
        if (titlePrev) titlePrev.textContent = titleVal || 'Untitled Topic';
        const idChip = card.querySelector('.admin-detail-id-chip');
        if (idChip) idChip.textContent = idVal || 'topic';
        const iconHost = card.querySelector('[data-detail-icon]');
        if (iconHost) iconHost.innerHTML = adminDetailIconSvg(idVal || titleVal);
      });
      const countEl = document.getElementById('pkg-rb-progress-count');
      if (countEl) countEl.textContent = `${ready}/${total} briefed`;
      const ringEl = document.getElementById('pkg-rb-ring-bar');
      if (ringEl) {
        const circ = 113.1;
        const pct = total > 0 ? ready / total : 0;
        ringEl.style.strokeDashoffset = String((circ * (1 - pct)).toFixed(2));
      }
    };

    const updateAltitudeVisuals = () => {
      const rows = Array.from(bodyEl.querySelectorAll('#pkg-alt-table-list [data-alt-row]')).map((row) => {
        const day = row.querySelector('[data-k="day"]')?.value.trim() || '';
        const stop = row.querySelector('[data-k="stop"]')?.value.trim() || '';
        const altRaw = row.querySelector('[data-k="altitude"]')?.value.trim() || '';
        const meters = parseAltMeters(altRaw);
        const badge = row.querySelector('[data-alt-tier-badge]');
        if (badge) {
          const meta = getAltBadgeMeta(meters);
          badge.className = `admin-alt-val-badge ${meta.cls}`;
          badge.textContent = meta.label;
        }
        return { day, stop, meters };
      });
      const numeric = rows.filter((r) => r.meters !== null);
      const peakObj = numeric.reduce((b, c) => (!b || c.meters > b.meters ? c : b), null);
      const minObj = numeric.reduce((b, c) => (!b || c.meters < b.meters ? c : b), null);
      const firstObj = numeric[0] || null;

      const formMaxAlt = Number(document.getElementById('pkg-alt')?.value || 0);
      const formDays = Number(document.getElementById('pkg-days')?.value || 0);
      const peakM = Math.max(formMaxAlt, peakObj ? peakObj.meters : 0);
      const baseM = firstObj ? firstObj.meters : (minObj ? minObj.meters : 0);
      const spanM = peakM && minObj ? Math.max(0, peakM - minObj.meters) : Math.max(0, peakM - baseM);

      const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setText('pkg-alt-stat-peak', peakM ? `${peakM.toLocaleString()} m` : '-- m');
      setText('pkg-alt-stat-peak-sub', peakObj ? `${peakObj.stop || 'High Point'}${peakObj.day ? ` (${peakObj.day})` : ''}` : 'Highest route point');
      setText('pkg-alt-stat-base', baseM ? `${baseM.toLocaleString()} m` : '-- m');
      setText('pkg-alt-stat-base-sub', firstObj ? `${firstObj.stop || 'Trailhead'}${firstObj.day ? ` (${firstObj.day})` : ''}` : 'Starting stop');
      setText('pkg-alt-stat-span', spanM ? `+${spanM.toLocaleString()} m` : '+-- m');
      setText('pkg-alt-stat-span-sub', firstObj && peakObj ? `${firstObj.stop || 'Start'} to ${peakObj.stop || 'Peak'}` : 'Net elevation gain');
      if (formDays > 0) setText('pkg-alt-stat-days', `${formDays} ${formDays === 1 ? 'Day' : 'Days'}`);
      setText('pkg-alt-max-pill', peakM ? `Max: ${peakM.toLocaleString()} m` : 'Max: -- m');

      const previewEl = document.getElementById('pkg-alt-svg-preview');
      if (!previewEl) return;
      if (numeric.length < 2) {
        previewEl.innerHTML = '<div style="padding:22px; text-align:center; color:#64748B; font-size:0.84rem;">Add 2 or more overnight stops with metre values (or click <strong>Sync Stops from Itinerary</strong>) to preview the elevation curve.</div>';
        return;
      }
      const w = 680;
      const h = 165;
      const padL = 48;
      const padR = 22;
      const padT = 20;
      const padB = 34;
      const minV = Math.max(0, Math.min(...numeric.map((p) => p.meters)) - 300);
      const maxV = Math.max(...numeric.map((p) => p.meters)) + 300;
      const spanV = Math.max(100, maxV - minV);
      const coords = numeric.map((p, idx) => {
        const x = padL + (idx / (numeric.length - 1)) * (w - padL - padR);
        const y = padT + (1 - (p.meters - minV) / spanV) * (h - padT - padB);
        return { ...p, x, y };
      });
      const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(h - padB).toFixed(1)} L${coords[0].x.toFixed(1)},${(h - padB).toFixed(1)} Z`;
      const peakCoord = coords.reduce((b, c) => (c.meters > b.meters ? c : b), coords[0]);
      const gridSteps = [0, 0.5, 1].map((t) => {
        const val = Math.round(minV + t * spanV);
        const y = padT + (1 - t) * (h - padT - padB);
        return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3 3"/><text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748B">${val.toLocaleString()}m</text>`;
      }).join('');
      const dots = coords.map((c) => {
        const isPeak = c === peakCoord;
        return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isPeak ? 5 : 3.5}" fill="${isPeak ? '#F6851F' : '#1A96C8'}" stroke="#FFFFFF" stroke-width="1.5"><title>${escapeHtml(c.day)} — ${escapeHtml(c.stop)}: ${c.meters.toLocaleString()} m</title></circle>`;
      }).join('');
      const xLabels = coords.filter((_, idx) => idx === 0 || idx === coords.length - 1 || coords.length <= 7 || idx % Math.ceil(coords.length / 6) === 0).map((c) => (
        `<text x="${c.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" font-weight="600" fill="#475569">${escapeHtml(c.day || c.stop.slice(0, 8))}</text>`
      )).join('');

      previewEl.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;" role="img" aria-label="Elevation profile chart preview">
          <defs>
            <linearGradient id="adminAltGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1A96C8" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="#1A96C8" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          ${gridSteps}
          <path d="${areaPath}" fill="url(#adminAltGrad)"/>
          <path d="${linePath}" fill="none" stroke="#1A96C8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
          ${dots}
          <text x="${peakCoord.x.toFixed(1)}" y="${Math.max(12, peakCoord.y - 10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" fill="#B45309">${peakCoord.meters.toLocaleString()}m</text>
          ${xLabels}
        </svg>`;
    };

    const getDefaultMonthClimate = () => ([
      { name: 'Jan', min: -2, max: 14 }, { name: 'Feb', min: 0, max: 16 }, { name: 'Mar', min: 4, max: 20 },
      { name: 'Apr', min: 8, max: 23 }, { name: 'May', min: 11, max: 25 }, { name: 'Jun', min: 14, max: 26 },
      { name: 'Jul', min: 15, max: 25 }, { name: 'Aug', min: 15, max: 25 }, { name: 'Sep', min: 13, max: 24 },
      { name: 'Oct', min: 8, max: 22 }, { name: 'Nov', min: 3, max: 18 }, { name: 'Dec', min: -1, max: 15 }
    ]);

    const updateWeatherPreview = () => {
      const previewEl = document.getElementById('pkg-weather-svg-preview');
      if (!previewEl) return;
      const mData = Array.isArray(weatherObj.monthData) && weatherObj.monthData.length === 12
        ? weatherObj.monthData.map((m) => ({ name: String(m.name || m.month || '').slice(0, 3), min: Number(m.min ?? 0), max: Number(m.max ?? 15) }))
        : getDefaultMonthClimate();
      const w = 680;
      const h = 150;
      const padL = 38;
      const padR = 16;
      const padT = 18;
      const padB = 28;
      const allVals = mData.flatMap((m) => [m.min, m.max]);
      const minT = Math.min(-10, ...allVals) - 2;
      const maxT = Math.max(25, ...allVals) + 3;
      const spanT = Math.max(10, maxT - minT);
      const yFor = (val) => padT + (1 - (val - minT) / spanT) * (h - padT - padB);
      const colW = (w - padL - padR) / 12;
      const zeroY = yFor(0);
      const bars = mData.map((m, idx) => {
        const cx = padL + idx * colW + colW * 0.5;
        const yMax = yFor(m.max);
        const yMin = yFor(m.min);
        const barH = Math.max(4, yMin - yMax);
        const isPeak = idx === 2 || idx === 3 || idx === 4 || idx === 8 || idx === 9 || idx === 10;
        const fill = isPeak ? '#10B981' : '#38BDF8';
        return `
          <rect x="${(cx - 11).toFixed(1)}" y="${yMax.toFixed(1)}" width="22" height="${barH.toFixed(1)}" rx="5" fill="${fill}" fill-opacity="0.82">
            <title>${escapeHtml(m.name)}: ${m.min}°C to ${m.max}°C</title>
          </rect>
          <text x="${cx.toFixed(1)}" y="${Math.max(11, yMax - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#0E3458">${m.max}°</text>
          <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" font-weight="600" fill="#475569">${escapeHtml(m.name)}</text>`;
      }).join('');
      previewEl.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;" role="img" aria-label="Monthly temperature range preview">
          <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${w - padR}" y2="${zeroY.toFixed(1)}" stroke="#CBD5E1" stroke-dasharray="3 3"/>
          <text x="${padL - 5}" y="${(zeroY + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#64748B">0°C</text>
          ${bars}
        </svg>`;
    };

    updateReadBeforeTracker();
    updateAltitudeVisuals();
    updateWeatherPreview();
    bodyEl.addEventListener('pkg:tab7-refresh', () => {
      updateReadBeforeTracker();
      updateAltitudeVisuals();
      updateWeatherPreview();
    });

    document.getElementById('pkg-details-list')?.addEventListener('input', () => updateReadBeforeTracker());
    document.getElementById('pkg-alt-table-list')?.addEventListener('input', () => updateAltitudeVisuals());
    document.getElementById('pkg-alt')?.addEventListener('input', () => updateAltitudeVisuals());
    document.getElementById('pkg-days')?.addEventListener('input', () => updateAltitudeVisuals());

    document.getElementById('pkg-rb-expand-all')?.addEventListener('click', () => {
      document.querySelectorAll('#pkg-details-list .admin-detail-card').forEach((c) => {
        c.classList.add('is-open');
        const h = c.querySelector('.admin-detail-header');
        if (h) h.setAttribute('aria-expanded', 'true');
      });
    });
    document.getElementById('pkg-rb-collapse-all')?.addEventListener('click', () => {
      document.querySelectorAll('#pkg-details-list .admin-detail-card').forEach((c) => {
        c.classList.remove('is-open');
        const h = c.querySelector('.admin-detail-header');
        if (h) h.setAttribute('aria-expanded', 'false');
      });
    });
    document.getElementById('pkg-fill-10-details')?.addEventListener('click', () => {
      const list = document.getElementById('pkg-details-list');
      if (!list) return;
      const curAlt = Number(document.getElementById('pkg-alt')?.value || 0);
      const maxStr = curAlt ? `${curAlt.toLocaleString()} m` : 'high mountain sections';
      const stdTopics = [
        { id: 'difficulty', title: 'Trek Difficulty and Fitness', contentHtml: '<p>Consecutive daily walking stages require steady cardiovascular stamina and preparation with brisk walks or hill hikes before departure.</p>' },
        { id: 'altitude', title: `Altitude and Acclimatisation (Up to ${maxStr})`, contentHtml: '<p>Gradual elevation gain allows your body time to adjust. Hydrate regularly and report any headache, dizziness, or nausea promptly to your guide.</p>' },
        { id: 'insurance', title: 'Medical Conditions and Travel Insurance', contentHtml: `<p>Comprehensive travel insurance covering medical expenses and emergency helicopter evacuation up to ${maxStr} is mandatory prior to departure.</p>` },
        { id: 'accommodation', title: 'Accommodation and Room Facilities', contentHtml: '<p>Twin-sharing 3-star hotel stays in Kathmandu and clean locally run mountain teahouses or homestays along the trail.</p>' },
        { id: 'food', title: 'Food and Dietary Requirements', contentHtml: '<p>Freshly prepared breakfast, lunch, and dinner on trek including Dal Bhat, soups, noodles, and seasonal produce. Let us know dietary needs ahead of time.</p>' },
        { id: 'water', title: 'Drinking Water', contentHtml: '<p>Bring reusable water bottles and drink boiled or properly purified water along the route to stay well hydrated and reduce plastic waste.</p>' },
        { id: 'guides', title: 'Guide and Porter Support', contentHtml: '<p>Led by a government-licensed English-speaking guide trained in altitude first aid, with supportive porters carrying main trekking duffels.</p>' },
        { id: 'showers', title: 'Showers, Charging and Communication', contentHtml: '<p>Hot showers, Wi-Fi, and device charging may cost extra at mountain lodges. Carry a high-capacity power bank as cold weather drains batteries faster.</p>' },
        { id: 'permits', title: 'Permits and Documents', contentHtml: '<p>All required national park, conservation area, and local entry permits are arranged in Kathmandu. Carry your passport and passport photos.</p>' },
        { id: 'transport', title: 'Transport, Weather Buffers and Extra Time', contentHtml: '<p>Mountain flights and hill roads can experience weather-related delays; allow a buffer day in Kathmandu before your international return flight.</p>' }
      ];
      const existingIds = new Set(Array.from(list.querySelectorAll('[data-k="id"]')).map((i) => i.value.trim().toLowerCase()));
      let added = 0;
      stdTopics.forEach((t) => {
        if (!existingIds.has(t.id.toLowerCase())) {
          list.insertAdjacentHTML('beforeend', renderDetailTopicHtml(t, list.children.length, false));
          mountCompactEditors(list.lastElementChild);
          added++;
        }
      });
      refreshTabBadges();
      updateReadBeforeTracker();
      showToast(added ? `Added ${added} standard Read Before You Book briefing topics.` : 'All 10 standard topic IDs are already present.', 'success');
    });

    document.getElementById('pkg-add-detail').addEventListener('click', () => {
      const list = document.getElementById('pkg-details-list');
      list.insertAdjacentHTML('beforeend', renderDetailTopicHtml({}, list.children.length, true));
      mountCompactEditors(list.lastElementChild);
      refreshTabBadges();
      updateReadBeforeTracker();
    });
    document.getElementById('pkg-alt-sync-itin')?.addEventListener('click', () => {
      const dayCards = Array.from(document.querySelectorAll('#pkg-days-list [data-day-row]'));
      if (!dayCards.length) {
        showToast('No itinerary days found in Tab 4 to sync from.', 'error');
        return;
      }
      const list = document.getElementById('pkg-alt-table-list');
      list.innerHTML = dayCards.map((card, idx) => {
        const dayNum = card.querySelector('[data-k="dayNumber"]')?.value.trim() || String(idx + 1);
        const rawTitle = card.querySelector('[data-k="title"]')?.value.trim() || '';
        const cleanStop = rawTitle.replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim() || `Stage ${dayNum}`;
        const altM = card.querySelector('[data-k="altitudeM"]')?.value.trim() || '';
        return renderAltTableRowHtml({
          day: `Day ${dayNum}`,
          stop: cleanStop,
          altitude: altM ? `${Number(altM).toLocaleString()} m` : ''
        });
      }).join('');
      refreshTabBadges();
      updateAltitudeVisuals();
      showToast(`Synced ${dayCards.length} overnight stops from Itinerary.`, 'success');
    });
    document.getElementById('pkg-add-alt-row').addEventListener('click', () => {
      document.getElementById('pkg-alt-table-list').insertAdjacentHTML('beforeend', renderAltTableRowHtml({}));
      refreshTabBadges();
      updateAltitudeVisuals();
    });
    document.getElementById('pkg-add-hp').addEventListener('click', () => {
      const list = document.getElementById('pkg-hp-list');
      list.insertAdjacentHTML('beforeend', renderHigherPlaceRowHtml({}, list.children.length));
    });
    document.getElementById('pkg-add-scard').addEventListener('click', () => {
      const list = document.getElementById('pkg-scards-list');
      list.insertAdjacentHTML('beforeend', renderSeasonCardHtml({}, list.children.length));
    });
    document.getElementById('pkg-add-wrow').addEventListener('click', () => {
      const list = document.getElementById('pkg-wtable-list');
      list.insertAdjacentHTML('beforeend', renderSeasonalTableRowHtml({}, list.children.length));
      refreshTabBadges();
    });
    document.getElementById('pkg-fill-4-seasons')?.addEventListener('click', () => {
      const scList = document.getElementById('pkg-scards-list');
      if (scList && scList.children.length === 0) {
        scList.innerHTML = [
          { tag: 'Wildflowers', season: 'Spring (Mar–May)', rangeDesc: 'Rhododendron blooms & mild days' },
          { tag: 'Peak Visibility', season: 'Autumn (Sep–Nov)', rangeDesc: 'Crisp blue skies & dry trails' },
          { tag: 'Peaceful Trails', season: 'Winter (Dec–Feb)', rangeDesc: 'Quiet lodges & crisp mornings' },
          { tag: 'Lush Valleys', season: 'Monsoon (Jun–Aug)', rangeDesc: 'Emerald hills & village life' }
        ].map((sc, i) => renderSeasonCardHtml(sc, i)).join('');
      }
      const wtList = document.getElementById('pkg-wtable-list');
      if (wtList && wtList.children.length === 0) {
        wtList.innerHTML = [
          { season: 'Spring', months: 'March–May', expect: 'Days become pleasantly warm with blooming rhododendron forests and clear morning mountain views.', bestFor: 'Rhododendron blooms & mild days' },
          { season: 'Autumn', months: 'Sep–Nov', expect: 'Peak trekking window offering crisp post-monsoon air, minimal rainfall, and reliable panoramic mountain views.', bestFor: 'Peak visibility & crisp blue skies' },
          { season: 'Winter', months: 'Dec–Feb', expect: 'Clear sunny days and peaceful trails with cold mornings and nights at higher camps.', bestFor: 'Quiet homestays & solitude' },
          { season: 'Monsoon', months: 'Jun–Aug', expect: 'Lush green terraced hillsides, cascading rivers, and seasonal afternoon rain along lower valley sections.', bestFor: 'Emerald terraced valleys & flora' }
        ].map((r, i) => renderSeasonalTableRowHtml(r, i)).join('');
      }
      if (!document.getElementById('pkg-w-rctitle')?.value.trim()) document.getElementById('pkg-w-rctitle').value = 'How Weather Changes Along the Route';
      if (!document.getElementById('pkg-w-bstitle')?.value.trim()) document.getElementById('pkg-w-bstitle').value = 'Which Season Should You Choose?';
      refreshTabBadges();
      showToast('Populated 4 seasonal weather cards and comparative headings.', 'success');
    });
    document.getElementById('pkg-w-sync-daily')?.addEventListener('click', () => {
      const altRows = Array.from(bodyEl.querySelectorAll('#pkg-alt-table-list [data-alt-row]'));
      if (!altRows.length) {
        showToast('Add Overnight Altitudes first (or sync from Itinerary) to calculate daily temps.', 'error');
        return;
      }
      weatherObj.baseDailyData = altRows.map((row, idx) => {
        const dayLbl = row.querySelector('[data-k="day"]')?.value.trim() || `Day ${idx + 1}`;
        const m = parseAltMeters(row.querySelector('[data-k="altitude"]')?.value) || 1400;
        const cooling = Math.round((Math.max(0, m - 1400) / 1000) * 6);
        return {
          label: `${dayLbl} (${m.toLocaleString()} m)`,
          min: Math.max(-16, 8 - cooling),
          max: Math.max(-2, 21 - cooling)
        };
      });
      if (!Array.isArray(weatherObj.monthData) || weatherObj.monthData.length === 0) {
        weatherObj.monthData = getDefaultMonthClimate();
      }
      updateWeatherPreview();
      showToast(`Generated daily temperature curve for ${weatherObj.baseDailyData.length} stages.`, 'success');
    });
    // --- TAB 8: Categorized FAQs, You Might Also Like & Live SEO Preview ---
    let activeFaqCat = 'GENERAL';
    const faqListEl = document.getElementById('pkg-faqs-list');
    const faqCatNavEl = document.getElementById('pkg-faq-cat-nav');

    const refreshFaqUi = () => {
      if (!faqListEl) return;
      const rows = Array.from(faqListEl.querySelectorAll('[data-faq-row]'));
      const counts = { ALL: rows.length, GENERAL: 0, GEAR: 0, HEALTH: 0, BOOKING: 0 };

      rows.forEach((row) => {
        const sel = row.querySelector('[data-k="category"]');
        const catVal = sel ? sel.value : 'GENERAL';
        const catMeta = getFaqCatMeta(catVal, faqCatsState);
        if (counts[catVal] !== undefined) counts[catVal]++;
        row.setAttribute('data-faq-category', catVal);
        const chip = row.querySelector('[data-faq-chip]');
        if (chip) {
          chip.textContent = catMeta.label;
          chip.style.background = catMeta.chipBg;
          chip.style.color = catMeta.chipColor;
        }
        const visible = activeFaqCat === 'ALL' || catVal === activeFaqCat;
        row.classList.toggle('is-hidden-cat', !visible);
      });

      Object.keys(counts).forEach((k) => {
        const badge = bodyEl.querySelector(`[data-faq-count="${k}"]`);
        if (badge) badge.textContent = String(counts[k]);
      });

      const visibleRows = rows.filter((r) => !r.classList.contains('is-hidden-cat'));
      const activeTitleEl = document.getElementById('pkg-faq-active-cat-title');
      if (activeTitleEl) {
        activeTitleEl.textContent = activeFaqCat === 'ALL'
          ? 'All FAQ Categories'
          : getFaqCatMeta(activeFaqCat, faqCatsState).label;
      }
      const panelCountEl = document.getElementById('pkg-faq-panel-count');
      if (panelCountEl) {
        panelCountEl.textContent = `${visibleRows.length} ${visibleRows.length === 1 ? 'item' : 'items'}`;
      }
      const emptyEl = document.getElementById('pkg-faq-empty-state');
      if (emptyEl) emptyEl.classList.toggle('hidden', visibleRows.length > 0);

      const expandBtn = document.getElementById('pkg-faq-expand-all');
      if (expandBtn) {
        const allOpen = visibleRows.length > 0 && visibleRows.every((r) => r.classList.contains('is-open'));
        expandBtn.textContent = allOpen ? 'Collapse All' : 'Expand All';
      }

      refreshTabBadges();
    };

    const addFaqToCategory = (catKey) => {
      if (!faqListEl) return;
      const targetCat = catKey === 'ALL' ? 'GENERAL' : catKey;
      faqListEl.insertAdjacentHTML('beforeend', renderFaqRowHtml({ category: targetCat }, faqListEl.children.length, faqCatsState, true));
      const newCard = faqListEl.lastElementChild;
      mountCompactEditors(newCard);
      refreshFaqUi();
      newCard?.querySelector('[data-k="question"]')?.focus();
    };

    if (faqCatNavEl) {
      faqCatNavEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-faq-cat]');
        if (!btn) return;
        activeFaqCat = btn.getAttribute('data-faq-cat') || 'GENERAL';
        faqCatNavEl.querySelectorAll('[data-faq-cat]').forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        });
        refreshFaqUi();
      });
    }

    document.getElementById('pkg-faq-labels-toggle')?.addEventListener('click', (e) => {
      const wrap = document.getElementById('pkg-faq-cat-labels-wrap');
      if (!wrap) return;
      const isHidden = wrap.classList.toggle('hidden');
      e.currentTarget.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
    });

    document.getElementById('pkg-faq-cat-labels-wrap')?.addEventListener('input', (e) => {
      const key = e.target.getAttribute('data-faq-cat-label-input');
      if (!key) return;
      const val = e.target.value.trim() || ADMIN_FAQ_CATS.find((c) => c.enumKey === key)?.label || key;
      const target = faqCatsState.find((c) => c.enumKey === key);
      if (target) target.label = val;
      const sbLbl = bodyEl.querySelector(`[data-faq-sidebar-label="${key}"]`);
      if (sbLbl) sbLbl.textContent = val;
      faqListEl?.querySelectorAll(`select[data-k="category"] option[value="${key}"]`).forEach((opt) => {
        opt.textContent = `${val} (${key})`;
      });
      refreshFaqUi();
    });

    faqListEl?.addEventListener('input', (e) => {
      if (e.target.matches('[data-k="question"]')) {
        const card = e.target.closest('.admin-faq-item');
        const prev = card?.querySelector('.admin-faq-q-preview');
        if (prev) prev.textContent = e.target.value.trim() || 'New FAQ Question...';
      }
    });
    faqListEl?.addEventListener('change', (e) => {
      if (e.target.matches('[data-k="category"]')) {
        refreshFaqUi();
      }
    });

    document.getElementById('pkg-faq-expand-all')?.addEventListener('click', () => {
      if (!faqListEl) return;
      const visible = Array.from(faqListEl.querySelectorAll('[data-faq-row]')).filter((r) => !r.classList.contains('is-hidden-cat'));
      if (!visible.length) return;
      const allOpen = visible.every((r) => r.classList.contains('is-open'));
      visible.forEach((r) => {
        r.classList.toggle('is-open', !allOpen);
        const h = r.querySelector('.admin-faq-item-header');
        if (h) h.setAttribute('aria-expanded', !allOpen ? 'true' : 'false');
      });
      refreshFaqUi();
    });

    document.getElementById('pkg-add-faq')?.addEventListener('click', () => addFaqToCategory(activeFaqCat));
    document.getElementById('pkg-faq-add-in-cat')?.addEventListener('click', () => addFaqToCategory(activeFaqCat));
    document.getElementById('pkg-faq-empty-add')?.addEventListener('click', () => addFaqToCategory(activeFaqCat));

    document.getElementById('pkg-fill-standard-faqs')?.addEventListener('click', () => {
      if (!faqListEl) return;
      const curTitle = (document.getElementById('pkg-title')?.value || 'this trek').trim();
      const curAlt = Number(document.getElementById('pkg-alt')?.value || 0);
      const maxAltStr = curAlt ? `${curAlt.toLocaleString()} metres` : 'high-altitude passes';
      const standardFaqs = [
        { category: 'GENERAL', question: `Can I do ${curTitle} without previous trekking experience?`, answerHtml: '<p>Yes, provided you have good general fitness and prepare with regular hill walks, stair climbing, and cardio prior to departure.</p>' },
        { category: 'GENERAL', question: 'What is the highest altitude on this itinerary?', answerHtml: `<p>The highest planned point reaches approximately ${maxAltStr}, with gradual daily pacing built into the itinerary.</p>` },
        { category: 'GEAR', question: 'Do I need to carry my main trekking bag?', answerHtml: '<p>No. Porters carry your main trekking duffel bag (typically one porter shared between two trekkers). You only carry a light daypack with water, layers, and valuables.</p>' },
        { category: 'GEAR', question: 'Do you provide a sleeping bag and down jacket?', answerHtml: '<p>Yes, a warm 4-season down jacket, sleeping bag, and duffel bag are provided complimentary for the duration of the trek.</p>' },
        { category: 'HEALTH', question: 'What travel insurance coverage do I need?', answerHtml: `<p>Comprehensive travel insurance covering medical treatment and emergency helicopter evacuation up to ${maxAltStr} is required prior to departure.</p>` },
        { category: 'BOOKING', question: 'Can I book as a solo traveller or customize dates?', answerHtml: '<p>Yes! Solo travellers can book a private departure or join a small group, and dates can be adjusted flexibly before permit issuance.</p>' }
      ];
      const existingQs = new Set(Array.from(faqListEl.querySelectorAll('[data-k="question"]')).map((i) => i.value.trim().toLowerCase()));
      let added = 0;
      standardFaqs.forEach((f) => {
        if (!existingQs.has(f.question.toLowerCase())) {
          faqListEl.insertAdjacentHTML('beforeend', renderFaqRowHtml(f, faqListEl.children.length, faqCatsState, false));
          mountCompactEditors(faqListEl.lastElementChild);
          added++;
        }
      });
      refreshFaqUi();
      showToast(added ? `Added ${added} standard FAQs across categories.` : 'Standard FAQs are already present.', 'success');
    });

    // --- You Might Also Like 4-Slot Preview + Searchable Picker ---
    let ymlSearchQuery = '';
    let ymlTypeFilter = 'ALL';
    const ymlPreviewGrid = document.getElementById('pkg-yml-preview-grid');
    const ymlPickerGrid = document.getElementById('pkg-recs-grid');
    const getPkgThumb = (p) => {
      const g = p && Array.isArray(p.galleries) ? p.galleries[0] : null;
      const raw = g && g.media ? (g.media.legacyLocalPath || g.media.secureUrl) : '';
      return previewUrl(raw || 'images/hero-himalayas.webp');
    };

    const renderYmlUi = () => {
      const countPill = document.getElementById('pkg-yml-count-pill');
      if (countPill) countPill.textContent = `${selectedRecIds.length} / 4 Selected`;

      if (ymlPreviewGrid) {
        const slotsHtml = [0, 1, 2, 3].map((slotIdx) => {
          const recId = selectedRecIds[slotIdx];
          const target = recId ? availableRecPackages.find((p) => p.id === recId) : null;
          if (!target) {
            return `
              <div class="admin-yml-empty-slot">
                <span class="admin-yml-empty-num">Slot #${slotIdx + 1} &bull; Auto-Fill</span>
                <strong style="font-size:0.84rem; color:#0E3458;">No Package Pinned</strong>
                <span style="font-size:0.74rem; line-height:1.4;">Click a package below to pin it here, or leave empty for automatic published fallback.</span>
              </div>`;
          }
          const dLabel = `${target.durationDays} ${target.durationDays === 1 ? 'Day' : 'Days'}`;
          const excerpt = String(target.heroSummary || `Explore this ${dLabel} Himalayan programme with experienced local guides and complete logistics.`).slice(0, 115);
          return `
            <article class="admin-yml-card" data-yml-slot-id="${target.id}">
              <div class="admin-yml-card-img">
                <img src="${escapeHtml(getPkgThumb(target))}" alt="${escapeHtml(target.title)}" loading="lazy">
                <div class="admin-yml-card-overlay"></div>
                <span class="admin-yml-slot-badge">#${slotIdx + 1}</span>
                <span class="admin-yml-dur-badge">${escapeHtml(dLabel)}</span>
              </div>
              <div class="admin-yml-card-body">
                <h5 class="admin-yml-card-title">${escapeHtml(target.title)} &mdash; ${escapeHtml(dLabel)}</h5>
                <p class="admin-yml-card-desc">${escapeHtml(excerpt)}</p>
                <div class="admin-yml-card-footer">
                  <div style="display:flex; gap:4px;">
                    <button type="button" class="admin-itin-mini-btn admin-yml-left" data-id="${target.id}" title="Move Left" ${slotIdx === 0 ? 'disabled' : ''}>&larr;</button>
                    <button type="button" class="admin-itin-mini-btn admin-yml-right" data-id="${target.id}" title="Move Right" ${slotIdx === selectedRecIds.length - 1 ? 'disabled' : ''}>&rarr;</button>
                    <button type="button" class="admin-itin-mini-btn danger admin-yml-remove" data-id="${target.id}" title="Remove">&times;</button>
                  </div>
                  <span class="admin-yml-view-pill">View Package &rarr;</span>
                </div>
              </div>
            </article>`;
        }).join('');
        ymlPreviewGrid.innerHTML = slotsHtml;
      }

      if (ymlPickerGrid) {
        const inferPkgType = (p) => {
          if (p && p.type) return p.type;
          const titleStr = String((p && p.title) || '');
          if (/tour|safari|sightseeing/i.test(titleStr)) return 'TOUR';
          if (/peak|climb/i.test(titleStr)) return 'PEAK_CLIMB';
          return 'TREK';
        };
        const qLower = ymlSearchQuery.toLowerCase();
        const filtered = availableRecPackages.filter((p) => {
          const pkgType = inferPkgType(p);
          if (ymlTypeFilter !== 'ALL' && pkgType !== ymlTypeFilter) return false;
          if (!qLower) return true;
          const destName = p.destination && p.destination.name ? p.destination.name : '';
          return `${p.title} ${p.slug} ${destName}`.toLowerCase().includes(qLower);
        });
        if (!filtered.length) {
          ymlPickerGrid.innerHTML = '<div style="grid-column:1/-1; padding:18px; text-align:center; color:#64748B; font-size:0.85rem;">No matching packages found.</div>';
        } else {
          ymlPickerGrid.innerHTML = filtered.map((p) => {
            const isSel = selectedRecIds.includes(p.id);
            const selIdx = isSel ? selectedRecIds.indexOf(p.id) + 1 : 0;
            const pkgType = inferPkgType(p);
            const destLabel = p.destination && p.destination.name ? p.destination.name : pkgType;
            return `
              <button type="button" class="admin-yml-option ${isSel ? 'is-selected' : ''}" data-yml-pick="${p.id}">
                <img class="admin-yml-option-thumb" src="${escapeHtml(getPkgThumb(p))}" alt="" loading="lazy">
                <div class="admin-yml-option-meta">
                  <span class="admin-yml-option-title">${escapeHtml(p.title)}</span>
                  <span class="admin-yml-option-sub">${p.durationDays}d &bull; ${escapeHtml(destLabel)} &bull; ${escapeHtml(p.status || 'PUBLISHED')}</span>
                </div>
                <span class="admin-yml-option-check">${isSel ? `#${selIdx}` : '+'}</span>
              </button>`;
          }).join('');
        }
      }
    };

    ymlPreviewGrid?.addEventListener('click', (e) => {
      const remBtn = e.target.closest('.admin-yml-remove');
      if (remBtn) {
        const id = Number(remBtn.getAttribute('data-id'));
        selectedRecIds = selectedRecIds.filter((x) => x !== id);
        renderYmlUi();
        return;
      }
      const leftBtn = e.target.closest('.admin-yml-left');
      if (leftBtn) {
        const id = Number(leftBtn.getAttribute('data-id'));
        const idx = selectedRecIds.indexOf(id);
        if (idx > 0) {
          [selectedRecIds[idx - 1], selectedRecIds[idx]] = [selectedRecIds[idx], selectedRecIds[idx - 1]];
          renderYmlUi();
        }
        return;
      }
      const rightBtn = e.target.closest('.admin-yml-right');
      if (rightBtn) {
        const id = Number(rightBtn.getAttribute('data-id'));
        const idx = selectedRecIds.indexOf(id);
        if (idx >= 0 && idx < selectedRecIds.length - 1) {
          [selectedRecIds[idx], selectedRecIds[idx + 1]] = [selectedRecIds[idx + 1], selectedRecIds[idx]];
          renderYmlUi();
        }
      }
    });

    ymlPickerGrid?.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-yml-pick]');
      if (!opt) return;
      const id = Number(opt.getAttribute('data-yml-pick'));
      if (selectedRecIds.includes(id)) {
        selectedRecIds = selectedRecIds.filter((x) => x !== id);
      } else {
        if (selectedRecIds.length >= 4) {
          showToast('Maximum 4 recommended packages can be pinned. Remove one slot first.', 'error');
          return;
        }
        selectedRecIds = [...selectedRecIds, id];
      }
      renderYmlUi();
    });

    document.getElementById('pkg-yml-search')?.addEventListener('input', (e) => {
      ymlSearchQuery = e.target.value.trim();
      renderYmlUi();
    });
    document.getElementById('pkg-yml-type-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-yml-type]');
      if (!btn) return;
      ymlTypeFilter = btn.getAttribute('data-yml-type') || 'ALL';
      document.querySelectorAll('#pkg-yml-type-tabs [data-yml-type]').forEach((b) => b.classList.toggle('active', b === btn));
      renderYmlUi();
    });
    document.getElementById('pkg-yml-clear-btn')?.addEventListener('click', () => {
      selectedRecIds = [];
      renderYmlUi();
    });

    // --- Live SEO SERP Preview & Character Counters ---
    const updateSeoPreview = () => {
      const titleVal = document.getElementById('pkg-seo-title')?.value.trim() || '';
      const descVal = document.getElementById('pkg-seo-desc')?.value.trim() || '';
      const canonVal = document.getElementById('pkg-seo-canon')?.value.trim() || '';
      const slugVal = document.getElementById('pkg-slug')?.value.trim() || 'package-slug';
      const typeVal = document.getElementById('pkg-type')?.value === 'TOUR' ? 'tour' : 'trek';
      const fallbackTitle = document.getElementById('pkg-title')?.value.trim() || 'Package Title';
      const fallbackDesc = document.getElementById('pkg-summary')?.value.trim() || 'Meta description preview will appear here...';

      const tCount = document.getElementById('pkg-seo-title-count');
      if (tCount) {
        tCount.textContent = `${titleVal.length} / 60`;
        tCount.style.color = titleVal.length > 65 ? '#DC2626' : (titleVal.length >= 35 ? '#059669' : '#64748B');
      }
      const dCount = document.getElementById('pkg-seo-desc-count');
      if (dCount) {
        dCount.textContent = `${descVal.length} / 160`;
        dCount.style.color = descVal.length > 165 ? '#DC2626' : (descVal.length >= 110 ? '#059669' : '#64748B');
      }
      const serpUrl = document.getElementById('pkg-seo-serp-url');
      if (serpUrl) serpUrl.textContent = canonVal || `https://www.igloohimalayatreks.com/${typeVal}/${slugVal}/`;
      const serpTitle = document.getElementById('pkg-seo-serp-title');
      if (serpTitle) serpTitle.textContent = titleVal || fallbackTitle;
      const serpDesc = document.getElementById('pkg-seo-serp-desc');
      if (serpDesc) serpDesc.textContent = descVal || fallbackDesc;
    };

    ['pkg-seo-title', 'pkg-seo-desc', 'pkg-seo-canon', 'pkg-title', 'pkg-slug', 'pkg-type', 'pkg-summary'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateSeoPreview);
    });

    bodyEl.addEventListener('pkg:tab8-refresh', () => {
      refreshFaqUi();
      renderYmlUi();
      updateSeoPreview();
    });
    refreshFaqUi();
    renderYmlUi();
    updateSeoPreview();

    const closePkgModal = () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
      modal.classList.add('hidden');
    };
    document.getElementById('pkg-cancel-btn').addEventListener('click', closePkgModal);
    const headerClose = document.getElementById('close-phase2-modal');
    if (headerClose) headerClose.addEventListener('click', () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    }, { once: true });

    document.getElementById('pkg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('pkg-form-err');
      errEl.classList.add('hidden');

      const saveBtn = document.getElementById('pkg-save-btn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const getVal = (id) => (document.getElementById(id) ? document.getElementById(id).value : '');
        const readPairs = (selector, kA, kB) => Array.from(bodyEl.querySelectorAll(selector)).map((el) => ({
          [kA]: el.querySelector('[data-k="a"]').value.trim(),
          [kB]: el.querySelector('[data-k="b"]').value.trim()
        })).filter((item) => item[kA] || item[kB]);

        const heroGalleriesPayload = Array.from(bodyEl.querySelectorAll('[data-hero-slot]')).map((card) => ({
          slot: card.getAttribute('data-hero-slot'),
          sortOrder: Number(card.getAttribute('data-sort') || 0),
          imageUrl: card.querySelector('[data-k="imageUrl"]').value.trim(),
          altText: card.querySelector('[data-k="altText"]').value.trim() || null
        })).filter((g) => g.imageUrl);

        const extraGalleriesPayload = Array.from(bodyEl.querySelectorAll('#pkg-extra-gallery-grid [data-extra-gal-row]')).map((card, idx) => {
          const alt = card.querySelector('[data-k="altText"]')?.value.trim() || null;
          return {
            slot: 'GALLERY',
            sortOrder: heroSlots.length + idx,
            imageUrl: card.querySelector('[data-k="imageUrl"]')?.value.trim() || '',
            altText: alt,
            caption: alt
          };
        }).filter((g) => g.imageUrl);

        const galleriesPayload = [...heroGalleriesPayload, ...extraGalleriesPayload];

        const tripFactsPayload = Array.from(bodyEl.querySelectorAll('[data-fact-row]')).map((el) => {
          const altRaw = el.querySelector('[data-k="altitudeM"]')?.value;
          const item = {
            category: el.querySelector('[data-k="category"]').value.trim(),
            value: el.querySelector('[data-k="value"]').value.trim(),
            subtitle: el.querySelector('[data-k="subtitle"]').value.trim()
          };
          if (altRaw !== undefined && altRaw !== '' && Number.isFinite(Number(altRaw))) {
            item.altitudeM = Number(altRaw);
          }
          return item;
        }).filter((f) => f.category || f.value);

        const highlightsPayload = Array.from(bodyEl.querySelectorAll('[data-highlight-row]')).map((el) =>
          el.querySelector('[data-k="text"]').value.trim()
        ).filter(Boolean);

        const itineraryPayload = Array.from(bodyEl.querySelectorAll('[data-day-row]')).map((el, idx) => {
          const dNumRaw = Number(el.querySelector('[data-k="dayNumber"]').value);
          const dNum = Number.isFinite(dNumRaw) && dNumRaw >= 1 ? Math.round(dNumRaw) : idx + 1;
          const altRaw = el.querySelector('[data-k="altitudeM"]').value.trim();
          const altNum = altRaw === '' ? null : Number(altRaw);
          return {
            dayNumber: dNum,
            title: el.querySelector('[data-k="title"]').value.trim(),
            subtitle: el.querySelector('[data-k="subtitle"]').value.trim() || null,
            altitudeM: altNum !== null && Number.isFinite(altNum) ? Math.max(0, Math.round(altNum)) : null,
            routeSummary: el.querySelector('[data-k="routeSummary"]').value.trim() || null,
            activityType: el.querySelector('[data-k="activityType"]').value.trim() || null,
            durationHours: el.querySelector('[data-k="durationHours"]').value.trim() || null,
            distanceKm: el.querySelector('[data-k="distanceKm"]').value.trim() || null,
            accommodation: el.querySelector('[data-k="accommodation"]').value.trim() || null,
            meals: el.querySelector('[data-k="meals"]').value.trim() || null,
            descriptionHtml: assembleDayDescriptionHtml(el) || null
          };
        }).filter((d) => d.title);

        const inclusionsPayload = readPairs('[data-inc-row]', 'title', 'text');
        const exclusionsPayload = readPairs('[data-exc-row]', 'title', 'text');

        const sidebarTiersPayload = readPairs('[data-sidebar-tier-row]', 'label', 'price');
        const sidebarBulletsPayload = getVal('pkg-sidebar-bullets').split('\n').map((s) => s.trim()).filter(Boolean);
        const tiersPayload = Array.from(bodyEl.querySelectorAll('[data-tier-row]')).map((el) => ({
          label: el.querySelector('[data-k="label"]').value.trim(),
          price: el.querySelector('[data-k="price"]').value.trim(),
          note: el.querySelector('[data-k="note"]').value.trim()
        })).filter((t) => t.label || t.price);
        const tableRowsPayload = readPairs('[data-trow-row]', 'category', 'status').map((r) => ({ ...r, action: 'Inquire' }));

        const departuresPayload = Array.from(bodyEl.querySelectorAll('[data-dep-row]')).map((el) => ({
          month: el.querySelector('[data-k="month"]').value.trim(),
          day: el.querySelector('[data-k="day"]').value.trim(),
          title: el.querySelector('[data-k="title"]').value.trim(),
          status: el.querySelector('[data-k="status"]').value.trim() || 'AVAILABLE',
          price: el.querySelector('[data-k="price"]').value.trim()
        })).filter((d) => d.title);

        const packingCatsPayload = Array.from(bodyEl.querySelectorAll('[data-pack-cat]')).map((catEl) => ({
          title: catEl.querySelector('[data-k="title"]').value.trim(),
          items: Array.from(catEl.querySelectorAll('[data-pack-item]')).map((itEl) => ({
            label: itEl.querySelector('[data-k="label"]').value.trim(),
            desc: itEl.querySelector('[data-k="desc"]').value.trim(),
            qty: itEl.querySelector('[data-k="qty"]').value.trim()
          })).filter((it) => it.label)
        })).filter((c) => c.title || c.items.length > 0);

        const readBeforePayload = {
          title: getVal('pkg-rb-title').trim() || null,
          subtitle: getVal('pkg-rb-sub').trim() || null,
          secondarySubtitle: getVal('pkg-rb-sub2').trim() || null,
          items: Array.from(bodyEl.querySelectorAll('[data-detail-row]')).map((el, idx) => ({
            id: el.querySelector('[data-k="id"]').value.trim() || `topic-${idx + 1}`,
            title: el.querySelector('[data-k="title"]').value.trim(),
            contentHtml: getRichEditorHtml(el.querySelector('[data-k="contentHtml"]')).trim()
          })).filter((t) => t.title)
        };

        const rawTitle = getVal('pkg-title').trim();
        const daysRaw = Number(getVal('pkg-days'));
        const daysCountForAlt = Number.isFinite(daysRaw) && daysRaw >= 1 ? Math.round(daysRaw) : 1;
        const altRawForChart = getVal('pkg-alt').trim();
        const maxAltForChart = altRawForChart !== '' && Number.isFinite(Number(altRawForChart)) ? Math.max(0, Math.round(Number(altRawForChart))) : 0;

        let overnightRows = Array.from(bodyEl.querySelectorAll('[data-alt-row]')).map((el) => ({
          day: el.querySelector('[data-k="day"]').value.trim(),
          stop: el.querySelector('[data-k="stop"]').value.trim(),
          altitude: el.querySelector('[data-k="altitude"]').value.trim()
        })).filter((r) => r.day || r.stop);

        if (overnightRows.length === 0 && itineraryPayload.length >= 2) {
          const fallbackStartM = Math.min(1400, maxAltForChart || 1400);
          overnightRows = itineraryPayload.map((d) => ({
            day: `Day ${d.dayNumber}`,
            stop: d.title.replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim() || `Stage ${d.dayNumber}`,
            altitude: `${(d.altitudeM || fallbackStartM).toLocaleString()} m`
          }));
        } else if (overnightRows.length < 2) {
          const firstRow = overnightRows[0] || (itineraryPayload[0] ? {
            day: `Day ${itineraryPayload[0].dayNumber}`,
            stop: itineraryPayload[0].title.replace(/^Day\s+\d+\s*[:–—-]*\s*/i, '').trim() || 'Arrival',
            altitude: `${(itineraryPayload[0].altitudeM || Math.min(1400, maxAltForChart || 1400)).toLocaleString()} m`
          } : {
            day: 'Day 1',
            stop: 'Arrival & Orientation',
            altitude: `${Math.min(1400, maxAltForChart || 1400).toLocaleString()} m`
          });
          const startM = parseAltMeters(firstRow.altitude) || 1400;
          const peakM = Math.max(startM, maxAltForChart || startM);
          const midDay = daysCountForAlt > 2 ? `Day ${Math.ceil(daysCountForAlt / 2)}` : (daysCountForAlt === 2 ? 'Day 2' : 'High Point');
          const endDay = daysCountForAlt > 1 ? `Day ${daysCountForAlt}` : 'Finish';
          overnightRows = [
            firstRow,
            { day: midDay, stop: `${rawTitle || 'Route'} High Point`, altitude: `${peakM.toLocaleString()} m` },
            { day: endDay, stop: 'Return / Departure', altitude: `${startM.toLocaleString()} m` }
          ];
        }

        const altitudePointsFromTable = overnightRows
          .map((r) => {
            const m = parseAltMeters(r.altitude);
            return m ? { day: r.day || 'Stop', spot: String(r.stop || 'Camp').slice(0, 28), altitudeM: m, altitudeFt: Math.round(m * 3.28084) } : null;
          })
          .filter(Boolean);

        const altitudePayload = {
          ...(altObj || {}),
          sectionTitle: getVal('pkg-alt-title').trim() || null,
          intro: getVal('pkg-alt-intro').trim() || null,
          lodgingNote: getVal('pkg-alt-note').trim() || null,
          overnightTable: overnightRows,
          points: altitudePointsFromTable,
          higherPlaces: Array.from(bodyEl.querySelectorAll('[data-hp-row]')).map((el) => ({
            tag: el.querySelector('[data-k="tag"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            altitude: el.querySelector('[data-k="altitude"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            featureTag: el.querySelector('[data-k="featureTag"]').value.trim()
          })).filter((hp) => hp.title)
        };

        const weatherPayload = {
          ...(weatherObj || {}),
          sectionTitle: getVal('pkg-w-title').trim() || null,
          regionTitle: getVal('pkg-w-region-title').trim() || null,
          intro: getVal('pkg-w-intro').trim() || null,
          seasonCards: Array.from(bodyEl.querySelectorAll('[data-season-card]')).map((el) => ({
            tag: el.querySelector('[data-k="tag"]').value.trim(),
            season: el.querySelector('[data-k="season"]').value.trim(),
            rangeDesc: el.querySelector('[data-k="rangeDesc"]').value.trim()
          })).filter((sc) => sc.season),
          seasonalTable: Array.from(bodyEl.querySelectorAll('[data-wtable-row]')).map((el) => ({
            season: el.querySelector('[data-k="season"]').value.trim(),
            months: el.querySelector('[data-k="months"]').value.trim(),
            expect: el.querySelector('[data-k="expect"]').value.trim(),
            bestFor: el.querySelector('[data-k="bestFor"]')?.value.trim() || ''
          })).filter((r) => r.season),
          routeChangeTitle: getVal('pkg-w-rctitle').trim() || null,
          routeChangeText: getVal('pkg-w-rctext').trim() || null,
          routeChangeTip: getVal('pkg-w-tip1').trim() || null,
          bestSeasonTitle: getVal('pkg-w-bstitle').trim() || null,
          bestSeasonText: getVal('pkg-w-bstext').trim() || null,
          bestSeasonTip: getVal('pkg-w-tip2').trim() || null
        };

        const faqsPayload = Array.from(bodyEl.querySelectorAll('[data-faq-row]')).map((el, idx) => ({
          category: el.querySelector('[data-k="category"]').value,
          question: el.querySelector('[data-k="question"]').value.trim(),
          answerHtml: getRichEditorHtml(el.querySelector('[data-k="answerHtml"]')).trim(),
          sortOrder: idx
        })).filter((f) => f.question && f.answerHtml);

        const recIds = selectedRecIds.slice(0, 4);

        const routeMapUrlVal = getVal('pkg-map-url').trim();
        const overviewVal = overviewEditorHost ? getRichEditorHtml(overviewEditorHost).trim() : getVal('pkg-overview-html').trim();

        const sanitizeSlug = (val) => String(val || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
        const sanitizeKey = (val) => String(val || '').toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
        const cleanSlug = sanitizeSlug(getVal('pkg-slug')) || sanitizeSlug(rawTitle);
        const cleanKey = sanitizeKey(getVal('pkg-key')) || cleanSlug;

        const focusBasicField = (fieldId, message) => {
          const basicTab = bodyEl.querySelector('.pkg-tab-btn[data-tab="basic"]');
          if (basicTab) basicTab.click();
          const el = document.getElementById(fieldId);
          if (el) el.focus();
          throw new Error(message);
        };

        if (!rawTitle) focusBasicField('pkg-title', 'Package Title is required (Basic & Sidebar tab).');
        if (!cleanSlug) focusBasicField('pkg-slug', 'URL Slug is required and must contain letters or numbers (Basic & Sidebar tab).');
        if (!cleanKey) focusBasicField('pkg-key', 'Trek Key is required and must contain letters or numbers (Basic & Sidebar tab).');

        const slugEl = document.getElementById('pkg-slug');
        const keyEl = document.getElementById('pkg-key');
        if (slugEl && slugEl.value.trim() !== cleanSlug) slugEl.value = cleanSlug;
        if (keyEl && keyEl.value.trim() !== cleanKey) keyEl.value = cleanKey;

        const altRawVal = getVal('pkg-alt').trim();
        const altNumVal = altRawVal === '' ? null : Number(altRawVal);
        const priceRaw = Number(getVal('pkg-price'));

        const payload = {
          title: rawTitle,
          slug: cleanSlug,
          trekKey: cleanKey,
          type: getVal('pkg-type'),
          difficulty: getVal('pkg-diff'),
          durationDays: Number.isFinite(daysRaw) && daysRaw >= 1 ? Math.round(daysRaw) : 1,
          maxAltitudeM: altNumVal !== null && Number.isFinite(altNumVal) ? Math.max(0, Math.round(altNumVal)) : null,
          startingPriceUsd: Number.isFinite(priceRaw) && priceRaw >= 0 ? priceRaw : 0,
          destinationId: getVal('pkg-dest') ? Number(getVal('pkg-dest')) : null,
          categoryId: getVal('pkg-cat') ? Number(getVal('pkg-cat')) : null,
          status: getVal('pkg-status'),
          isFeatured: document.getElementById('pkg-featured').checked,
          heroSummary: getVal('pkg-summary').trim() || null,
          overviewHtml: overviewVal || null,
          tripFactsJson: tripFactsPayload,
          highlightsJson: highlightsPayload,
          inclusionsJson: inclusionsPayload,
          exclusionsJson: exclusionsPayload,
          groupPricingJson: {
            intro: getVal('pkg-gp-intro').trim() || null,
            tiers: tiersPayload,
            tableRows: tableRowsPayload,
            sidebarTiers: sidebarTiersPayload,
            sidebarBullets: sidebarBulletsPayload
          },
          departureDatesJson: departuresPayload,
          packingListJson: {
            intro: getVal('pkg-pack-intro').trim() || null,
            bannerTitle: getVal('pkg-pack-banner-title').trim() || null,
            bannerDesc: getVal('pkg-pack-banner-desc').trim() || null,
            concludingNote: getVal('pkg-pack-note').trim() || null,
            categories: packingCatsPayload
          },
          readBeforeBookJson: readBeforePayload,
          altitudeProfileJson: altitudePayload,
          weatherProfileJson: weatherPayload,
          routeMapUrl: routeMapUrlVal || null,
          tagsJson: {
            sidebarBadge: getVal('pkg-sidebar-badge').trim() || 'BEST SELLER',
            itineraryIntro: getVal('pkg-itin-intro').trim() || null,
            expertCta: {
              title: getVal('pkg-exp-title').trim() || null,
              subtitle: getVal('pkg-exp-sub').trim() || null,
              status: getVal('pkg-exp-status').trim() || null
            },
            whyBookTitle: getVal('pkg-why-title').trim() || null,
            whyBookIntro: getVal('pkg-why-intro').trim() || null,
            whyBookCards: readPairs('[data-why-row]', 'title', 'desc'),
            bookingBanner: {
              title: getVal('pkg-book-title').trim() || null,
              body: getVal('pkg-book-body').trim() || null
            },
            bottomCta: {
              badge: getVal('pkg-cta-badge').trim() || null,
              title: getVal('pkg-cta-title').trim() || null,
              body: getVal('pkg-cta-body').trim() || null
            },
            routeMap: {
              title: getVal('pkg-map-title').trim() || null,
              subtitle: getVal('pkg-map-sub').trim() || null,
              imageUrl: routeMapUrlVal || null
            },
            faqCategories: faqCatsState.map((c) => ({ enumKey: c.enumKey, domKey: c.domKey, label: c.label })),
            galleryManaged: true
          },
          galleries: galleriesPayload,
          itineraryDays: itineraryPayload,
          faqs: faqsPayload,
          recommendedPackageIds: recIds,
          seo: {
            metaTitle: getVal('pkg-seo-title').trim() || undefined,
            metaDescription: getVal('pkg-seo-desc').trim() || null,
            canonicalUrl: getVal('pkg-seo-canon').trim() || null,
            keywords: getVal('pkg-seo-kw').trim() || null
          }
        };

        let result;
        if (pkg) {
          result = await apiRequest(`/admin/packages/${pkg.id}`, { method: 'PATCH', body: payload });
        } else {
          result = await apiRequest('/admin/packages', { method: 'POST', body: payload });
        }

        state.optionsStale = true;
        closePkgModal();
        await draw();
        if (result.publishedRoute) {
          const toastMsg = result.staticSynced === false
            ? `Package saved & validated (${result.publishedRoute})`
            : `Saved & synced live page ${result.publishedRoute}`;
          showToast(toastMsg, 'success', { href: result.publishedRoute, label: 'View Live Page ↗' });
        } else if (result.publishWarning) {
          showToast(`Package saved, but HTML sync notice: ${result.publishWarning}`, 'error');
        } else {
          showToast('Package saved successfully', 'success');
        }
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        errEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save & Sync Package';
      }
    });

    const delBtn = document.getElementById('pkg-delete-btn');
    if (delBtn && pkg) {
      delBtn.addEventListener('click', async () => {
        if (!confirm(`Delete "${pkg.title}"?`)) return;
        await apiRequest(`/admin/packages/${pkg.id}`, { method: 'DELETE' });
        state.optionsStale = true;
        closePkgModal();
        showToast(`Deleted "${pkg.title}"`, 'success');
        await draw();
      });
    }
  }

  async function draw() {
    container.innerHTML = '<div class="panel-card">Loading trekking &amp; tour packages...</div>';
    try {
      const result = await loadPackages();
      const { packages } = result.data;
      const meta = result.meta;

      container.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <h3>Trekking &amp; Tour Packages (${meta.total})</h3>
            <div class="toolbar-row">
              <input id="pkg-search" type="search" placeholder="Search title or slug..." value="${escapeHtml(state.q)}">
              <select id="pkg-type-filter">
                <option value="">All Types</option>
                <option value="TREK" ${state.type === 'TREK' ? 'selected' : ''}>Trek</option>
                <option value="TOUR" ${state.type === 'TOUR' ? 'selected' : ''}>Tour</option>
                <option value="PEAK_CLIMB" ${state.type === 'PEAK_CLIMB' ? 'selected' : ''}>Peak Climb</option>
              </select>
              <select id="pkg-status-filter">
                <option value="">All Statuses</option>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              ${canWrite ? '<button id="pkg-new-btn" type="button" class="btn btn-primary btn-sm">+ New Package</button>' : ''}
            </div>
          </div>

          <div class="table-wrap">
            ${packages.length === 0
              ? '<p class="metric-sub">No packages found. Run <code>node backend/scripts/import_existing_content.js</code> or click "+ New Package".</p>'
              : `<table>
                  <thead><tr><th>Title / Slug</th><th>Region</th><th>Days / Alt</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${packages.map((p) => `
                      <tr>
                        <td><strong>${escapeHtml(p.title)}</strong><br><small>/${p.type === 'TOUR' ? 'tour' : 'trek'}/${escapeHtml(p.slug)} (${p._count.itineraryDays} days, ${p._count.faqs} FAQs)</small></td>
                        <td>${escapeHtml(p.destination ? p.destination.name : '-')}</td>
                        <td>${p.durationDays}d ${p.maxAltitudeM ? `&bull; ${p.maxAltitudeM}m` : ''}</td>
                        <td>$${Number(p.startingPriceUsd).toLocaleString()}</td>
                        <td><span class="status-pill ${p.status === 'PUBLISHED' ? 'status-active' : 'status-warn'}">${escapeHtml(p.status)}</span></td>
                        <td style="display:flex; gap:6px; flex-wrap:wrap;">
                          ${canWrite ? `<button type="button" class="btn btn-outline btn-sm pkg-edit-btn" data-id="${p.id}">Edit</button>` : ''}
                          ${canPublish ? `<button type="button" class="btn btn-outline btn-sm pkg-pub-btn" data-id="${p.id}">${p.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}</button>` : ''}
                          ${canPublish ? `<button type="button" class="btn btn-primary btn-sm pkg-html-btn" data-id="${p.id}">Render HTML</button>` : ''}
                          ${p.status === 'PUBLISHED' ? `<a href="/${p.type === 'TOUR' ? 'tour' : 'trek'}/${escapeHtml(p.slug)}/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View &#8599;</a>` : ''}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>`}
          </div>

          <div class="pagination-row">
            <span class="metric-sub">Page ${meta.page} of ${meta.totalPages}</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-outline btn-sm" id="pkg-prev" ${meta.page <= 1 ? 'disabled' : ''}>Previous</button>
              <button type="button" class="btn btn-outline btn-sm" id="pkg-next" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      const newBtn = document.getElementById('pkg-new-btn');
      if (newBtn) newBtn.addEventListener('click', () => openPackageModal(null));
      document.getElementById('pkg-type-filter').addEventListener('change', (e) => { state.type = e.target.value; state.page = 1; draw(); });
      document.getElementById('pkg-status-filter').addEventListener('change', (e) => { state.status = e.target.value; state.page = 1; draw(); });
      const searchEl = document.getElementById('pkg-search');
      let searchTimer = null;
      searchEl.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.q = searchEl.value.trim();
          state.page = 1;
          draw();
        }, 320);
      });
      searchEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(searchTimer); state.q = searchEl.value.trim(); state.page = 1; draw(); } });
      document.getElementById('pkg-prev').addEventListener('click', () => { if (state.page > 1) { state.page--; draw(); } });
      document.getElementById('pkg-next').addEventListener('click', () => { if (state.page < meta.totalPages) { state.page++; draw(); } });
      container.querySelectorAll('.pkg-edit-btn').forEach((b) => b.addEventListener('click', () => openPackageModal(Number(b.getAttribute('data-id')))));
      container.querySelectorAll('.pkg-pub-btn').forEach((b) => b.addEventListener('click', async () => {
        await apiRequest(`/admin/packages/${b.getAttribute('data-id')}/publish`, { method: 'POST' });
        draw();
      }));
      container.querySelectorAll('.pkg-html-btn').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        b.textContent = 'Publishing...';
        try {
          const res = await apiRequest(`/admin/publish/package/${b.getAttribute('data-id')}`, { method: 'POST' });
          const msg = res.readOnlyFs
            ? `HTML validated for ${res.route} (serverless mode: new packages render live from DB; run "npm run cms:start" locally to sync static HTML)`
            : `Published ${res.route} successfully`;
          showToast(msg, 'success', { href: res.route, label: 'View Page ↗' });
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          b.disabled = false;
          b.textContent = 'Render HTML';
        }
      }));
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  await draw();
}
