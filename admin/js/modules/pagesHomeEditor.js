import { apiRequest, showToast } from '../api.js';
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
  if (/^https?:\/\//i.test(s) || s.startsWith('/') || s.startsWith('data:')) return s;
  return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
}

function arr(v) {
  return Array.isArray(v) ? v : [];
}

let rowUid = 1;
function nextUid(prefix = 'hm-u') {
  rowUid += 1;
  return `${prefix}-${rowUid}`;
}

function cardActionBtns({ allowMove = true, label = '' } = {}) {
  return `
    <div class="admin-home-card-head">
      <strong style="font-size:0.78rem; color:#475569;">${escapeHtml(label)}</strong>
      <div class="admin-home-card-actions">
        ${allowMove ? '<button type="button" class="btn btn-outline btn-sm hm-move-up" title="Move Up">&#8593;</button><button type="button" class="btn btn-outline btn-sm hm-move-down" title="Move Down">&#8595;</button>' : ''}
        <button type="button" class="btn btn-outline btn-sm hm-del-row" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
    </div>`;
}

function renderMediaFieldRow({ inputId, previewId, dataKey, value, placeholder = 'images/...', previewClass = 'admin-home-thumb-mini', isAvatar = false, resourceType = 'IMAGE', allowPreview = true }) {
  const cls = isAvatar ? 'admin-about-guide-avatar' : previewClass;
  const pvHtml = allowPreview
    ? `<img id="${previewId}" class="${cls}" src="${escapeHtml(previewUrl(value || ''))}" alt="">`
    : '';
  return `
    <div style="display:flex; gap:6px; align-items:center;">
      ${pvHtml}
      <input id="${inputId}" type="text" ${dataKey ? `data-k="${dataKey}"` : ''} value="${escapeHtml(value || '')}" placeholder="${escapeHtml(placeholder)}" style="flex:1;">
      <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="${inputId}" ${allowPreview ? `data-preview="${previewId}"` : ''} data-resource-type="${resourceType}">${resourceType === 'VIDEO' ? 'Video' : 'Media'}</button>
    </div>`;
}

function renderTickerRow(t = {}) {
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-ticker>
      ${cardActionBtns({ allowMove: true, label: 'Ticker Item' })}
      <input type="text" data-k="label" value="${escapeHtml(t.label || '')}" placeholder="Feature label..." style="font-weight:700;">
      <input type="text" data-k="tooltip" value="${escapeHtml(t.tooltip || '')}" placeholder="Hover tooltip...">
    </div>`;
}

function renderProofAvatarRow(av = {}) {
  const uid = nextUid('hm-av');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-proof-av>
      ${cardActionBtns({ allowMove: false, label: 'Proof Avatar' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-inp`,
        previewId: `${uid}-prev`,
        dataKey: 'src',
        value: av.src || '',
        placeholder: 'images/clients-home-1.webp',
        isAvatar: true
      })}
      <input type="text" data-k="alt" value="${escapeHtml(av.alt || 'Trekker')}" placeholder="Alt text">
    </div>`;
}

function renderMilestoneRow(c = {}) {
  const uid = nextUid('hm-mil');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-milestone>
      ${cardActionBtns({ allowMove: true, label: c.title || 'Summit Milestone' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-img`,
        previewId: `${uid}-prev`,
        dataKey: 'imageUrl',
        value: c.imageUrl || ''
      })}
      <div class="form-row-2">
        <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Summit Title" style="font-weight:700;">
        <input type="text" data-k="altitude" value="${escapeHtml(c.altitude || '')}" placeholder="5,364 m">
      </div>
      <div class="form-row-3">
        <input type="text" data-k="tag" value="${escapeHtml(c.tag || '')}" placeholder="Region Tag">
        <input type="text" data-k="subtitle" value="${escapeHtml(c.subtitle || '')}" placeholder="Route Subtitle">
        <input type="text" data-k="href" value="${escapeHtml(c.href || '')}" placeholder="trek/...">
      </div>
      <input type="text" data-k="imageAlt" value="${escapeHtml(c.imageAlt || '')}" placeholder="Image alt text...">
    </div>`;
}

function renderCarouselCardRow(c = {}, defaultBadge = 'BEST SELLER') {
  const uid = nextUid('hm-car');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-carousel-card>
      ${cardActionBtns({ allowMove: true, label: c.title || 'Package Card' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-img`,
        previewId: `${uid}-prev`,
        dataKey: 'imageUrl',
        value: c.imageUrl || '',
        placeholder: 'images/...'
      })}
      <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Package Title - X Days" style="font-weight:700;">
      <div class="form-row-2">
        <input type="text" data-k="href" value="${escapeHtml(c.href || '')}" placeholder="trek/everest-base-camp-trek/">
        <input type="text" data-k="badgeText" value="${escapeHtml(c.badgeText || defaultBadge)}" placeholder="Badge (e.g. BEST SELLER)">
      </div>
      <div class="form-row-3">
        <input type="text" data-k="oldPrice" value="${escapeHtml(c.oldPrice || '')}" placeholder="Old price (US $1690)">
        <input type="text" data-k="price" value="${escapeHtml(c.price || '')}" placeholder="Price (US$ 1445)">
        <input type="text" data-k="priceSuffix" value="${escapeHtml(c.priceSuffix || 'PP')}" placeholder="Suffix (PP)">
      </div>
      <div class="form-row-2">
        <input type="text" data-k="ratingText" value="${escapeHtml(c.ratingText || '5.0 (50 reviews)')}" placeholder="5.0 (210 reviews)">
        <input type="text" data-k="imageAlt" value="${escapeHtml(c.imageAlt || '')}" placeholder="Image alt text">
      </div>
    </div>`;
}

function renderCarouselEditorPane({ key, label, selectorHint, defaultBadge, data = {}, isActive = false }) {
  const cards = arr(data.cards);
  return `
    <div class="admin-home-subpane ${isActive ? 'active' : ''}" data-subpane="${key}" data-hm-carousel="${key}" data-default-badge="${escapeHtml(defaultBadge)}">
      <div class="admin-section-card" style="margin-bottom:0;">
        <div class="pkg-section-head">
          <h4>${escapeHtml(label)} (${cards.length} Cards) <small style="font-weight:500; color:#64748B;">${escapeHtml(selectorHint)}</small></h4>
          <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="carousel" data-default-badge="${escapeHtml(defaultBadge)}">+ Add Card</button>
        </div>
        <div class="form-row-2" style="margin-bottom:10px;">
          <div class="form-field"><label>Section Heading</label><input type="text" data-carousel-k="title" value="${escapeHtml(data.title || '')}"></div>
          <div class="form-field"><label>Section Description</label><input type="text" data-carousel-k="desc" value="${escapeHtml(data.desc || '')}"></div>
        </div>
        <div class="admin-home-import-bar">
          <strong style="font-size:0.8rem; color:#0369A1;">Quick Import from Published Packages:</strong>
          <select class="hm-pkg-import-select" data-hm-pkg-select>
            <option value="">Loading published packages...</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm hm-pkg-import-btn">+ Add to Carousel</button>
        </div>
        <div class="admin-home-cards-4 hm-list-host">
          ${cards.map((c) => renderCarouselCardRow(c, defaultBadge)).join('')}
        </div>
      </div>
    </div>`;
}

function renderVideoReviewRow(v = {}) {
  const uid = nextUid('hm-vid');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-videorev>
      ${cardActionBtns({ allowMove: true, label: v.name || 'Video Story' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-thumb`,
        previewId: `${uid}-prev`,
        dataKey: 'thumbUrl',
        value: v.thumbUrl || '',
        placeholder: 'images/video-thumb-review-1.webp'
      })}
      ${renderMediaFieldRow({
        inputId: `${uid}-vid`,
        previewId: '',
        dataKey: 'videoSrc',
        value: v.videoSrc || '',
        placeholder: 'video/reviews/...mp4',
        resourceType: 'VIDEO',
        allowPreview: false
      })}
      <div class="form-row-3">
        <input type="text" data-k="name" value="${escapeHtml(v.name || '')}" placeholder="Reviewer Name" style="font-weight:700;">
        <input type="text" data-k="country" value="${escapeHtml(v.country || '')}" placeholder="Country">
        <input type="text" data-k="rating" value="${escapeHtml(v.rating || '5.0')}" placeholder="5.0">
      </div>
      <div class="form-row-2">
        <input type="text" data-k="tripLabel" value="${escapeHtml(v.tripLabel || '')}" placeholder="Card trip subtitle">
        <input type="text" data-k="videoTitle" value="${escapeHtml(v.videoTitle || '')}" placeholder="Lightbox video title">
      </div>
      <input type="text" data-k="videoSub" value="${escapeHtml(v.videoSub || '')}" placeholder="Lightbox subtitle">
    </div>`;
}

function renderCustomerReviewRow(c = {}) {
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-custrev>
      ${cardActionBtns({ allowMove: true, label: c.authorName || 'Customer Review' })}
      <div class="form-row-3">
        <input type="text" data-k="authorName" value="${escapeHtml(c.authorName || '')}" placeholder="Author Name" style="font-weight:700;">
        <input type="text" data-k="initials" value="${escapeHtml(c.initials || '')}" placeholder="Initials (CC)">
        <select data-k="theme">
          <option value="brown" ${c.theme !== 'green' ? 'selected' : ''}>Warm Copper Card</option>
          <option value="green" ${c.theme === 'green' ? 'selected' : ''}>Deep Alpine Green Card</option>
        </select>
      </div>
      <div class="form-row-3">
        <input type="text" data-k="rating" value="${escapeHtml(c.rating || '5.0')}" placeholder="5.0">
        <input type="text" data-k="dateLabel" value="${escapeHtml(c.dateLabel || '')}" placeholder="23 Sep 2026">
        <input type="text" data-k="tripLabel" value="${escapeHtml(c.tripLabel || '')}" placeholder="Annapurna Circuit (13 Days)">
      </div>
      <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Review Headline" style="font-weight:700;">
      <textarea data-k="quote" rows="2" placeholder="Review quote...">${escapeHtml(c.quote || '')}</textarea>
    </div>`;
}

function renderPlatformCardRow(c = {}, defaultPlatform = 'TripAdvisor') {
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-platcard>
      ${cardActionBtns({ allowMove: true, label: c.authorName || 'Platform Review' })}
      <div class="form-row-3">
        <input type="text" data-k="authorName" value="${escapeHtml(c.authorName || '')}" placeholder="Author Name" style="font-weight:700;">
        <input type="text" data-k="initials" value="${escapeHtml(c.initials || '')}" placeholder="Initials">
        <select data-k="platformBadge">
          <option value="TripAdvisor" ${!/google/i.test(c.platformBadge || defaultPlatform) ? 'selected' : ''}>TripAdvisor</option>
          <option value="Google" ${/google/i.test(c.platformBadge || defaultPlatform) ? 'selected' : ''}>Google</option>
        </select>
      </div>
      <div class="form-row-2">
        <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Review Title" style="font-weight:700;">
        <input type="text" data-k="meta" value="${escapeHtml(c.meta || '')}" placeholder="Trek &bull; Date">
      </div>
      <textarea data-k="quote" rows="2" placeholder="Review snippet...">${escapeHtml(c.quote || '')}</textarea>
    </div>`;
}

function renderPlatformGroupEditor(key, title, tabLabel, panelData = {}, defaultPlatform = 'TripAdvisor') {
  const cards = arr(panelData.cards);
  return `
    <div class="admin-faq-shell" style="padding:12px; margin-bottom:10px;" data-hm-plat-group="${key}">
      <div class="pkg-section-head" style="margin-bottom:8px;">
        <h4>${escapeHtml(title)} (${cards.length} Cards)</h4>
        <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="platcard" data-default-platform="${defaultPlatform}">+ Add ${escapeHtml(defaultPlatform)} Card</button>
      </div>
      <div class="form-row-3" style="margin-bottom:8px;">
        <div class="form-field"><label>Subtab Pill Text</label><input type="text" data-plat-k="tabLabel" value="${escapeHtml(tabLabel || '')}"></div>
        <div class="form-field"><label>Score</label><input type="text" data-plat-k="score" value="${escapeHtml(panelData.score || '5.0')}"></div>
        <div class="form-field"><label>Summary Banner Text</label><input type="text" data-plat-k="summaryText" value="${escapeHtml(panelData.summaryText || '')}"></div>
      </div>
      <div class="form-row-2" style="margin-bottom:10px;">
        <div class="form-field"><label>Banner CTA Label</label><input type="text" data-plat-k="ctaLabel" value="${escapeHtml(panelData.ctaLabel || '')}"></div>
        <div class="form-field"><label>Banner CTA URL</label><input type="text" data-plat-k="ctaHref" value="${escapeHtml(panelData.ctaHref || '')}"></div>
      </div>
      <div class="admin-home-cards-4 hm-list-host">
        ${cards.map((c) => renderPlatformCardRow(c, defaultPlatform)).join('')}
      </div>
    </div>`;
}

function renderWhyCardRow(c = {}) {
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-whycard>
      ${cardActionBtns({ allowMove: true, label: c.title || 'Trust Pillar' })}
      <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Pillar Title" style="font-weight:700;">
      <textarea data-k="desc" rows="2" placeholder="Description...">${escapeHtml(c.desc || '')}</textarea>
      <input type="text" data-k="inquiryTitle" value="${escapeHtml(c.inquiryTitle || c.title || '')}" placeholder="Inquiry Modal Subject">
    </div>`;
}

function renderWebinarRow(w = {}) {
  const uid = nextUid('hm-web');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-webinar>
      ${cardActionBtns({ allowMove: true, label: w.title || 'Webinar' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-thumb`,
        previewId: `${uid}-prev`,
        dataKey: 'thumbUrl',
        value: w.thumbUrl || '',
        placeholder: 'https://i.ytimg.com/vi/.../hqdefault.jpg'
      })}
      <input type="text" data-k="videoSrc" value="${escapeHtml(w.videoSrc || '')}" placeholder="https://www.youtube.com/watch?v=...">
      <input type="text" data-k="title" value="${escapeHtml(w.title || '')}" placeholder="Card Display Title" style="font-weight:700;">
      <div class="form-row-2">
        <input type="text" data-k="videoTitle" value="${escapeHtml(w.videoTitle || '')}" placeholder="Modal Title">
        <input type="text" data-k="videoSub" value="${escapeHtml(w.videoSub || 'Igloo Himalaya Treks · YouTube')}" placeholder="Modal Subtitle">
      </div>
    </div>`;
}

function renderBlogBentoRow(b = {}) {
  const uid = nextUid('hm-blg');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-blogitem>
      ${cardActionBtns({ allowMove: true, label: b.title || 'Blog Item' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-img`,
        previewId: `${uid}-prev`,
        dataKey: 'imageUrl',
        value: b.imageUrl || ''
      })}
      <input type="text" data-k="title" value="${escapeHtml(b.title || '')}" placeholder="Article Title" style="font-weight:700;">
      <div class="form-row-2">
        <input type="text" data-k="href" value="${escapeHtml(b.href || '')}" placeholder="blog/...">
        <input type="text" data-k="meta" value="${escapeHtml(b.meta || '')}" placeholder="Topic | Date">
      </div>
      <input type="text" data-k="imageAlt" value="${escapeHtml(b.imageAlt || '')}" placeholder="Image alt text">
    </div>`;
}

function renderTeamCardRow(c = {}) {
  const uid = nextUid('hm-tm');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-teamcard>
      ${cardActionBtns({ allowMove: true, label: c.name || 'Specialist' })}
      ${renderMediaFieldRow({
        inputId: `${uid}-img`,
        previewId: `${uid}-prev`,
        dataKey: 'imageUrl',
        value: c.imageUrl || '',
        isAvatar: true
      })}
      <div class="form-row-2">
        <input type="text" data-k="name" value="${escapeHtml(c.name || '')}" placeholder="Full Name" style="font-weight:700;">
        <input type="text" data-k="role" value="${escapeHtml(c.role || '')}" placeholder="Role / Title">
      </div>
      <textarea data-k="bio" rows="2" placeholder="Bio summary...">${escapeHtml(c.bio || '')}</textarea>
      <div class="form-row-3">
        <input type="text" data-k="profileHref" value="${escapeHtml(c.profileHref || '')}" placeholder="team/...">
        <input type="text" data-k="email" value="${escapeHtml(c.email || 'info@igloohimalayatreks.com')}" placeholder="Email">
        <input type="text" data-k="linkedinHref" value="${escapeHtml(c.linkedinHref || '')}" placeholder="LinkedIn URL">
      </div>
    </div>`;
}

function renderFaqRow(it = {}) {
  return `
    <div class="admin-faq-card" data-hm-row data-hm-faq-item>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <input type="text" data-k="question" value="${escapeHtml(it.question || '')}" placeholder="FAQ question..." style="flex:1; font-weight:700; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm hm-del-row" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="answer" rows="2" placeholder="Answer..." style="width:100%; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.85rem;">${escapeHtml(it.answer || '')}</textarea>
    </div>`;
}

function renderFaqCategoryBlock(cat = {}) {
  const safeKey = cat.key || nextUid('cat');
  return `
    <div class="admin-faq-shell" style="margin-bottom:0; padding:12px;" data-hm-row data-hm-faqcat="${escapeHtml(safeKey)}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
        <div style="display:flex; gap:8px; align-items:center; flex:1; min-width:220px;">
          <input type="text" data-k="catLabel" value="${escapeHtml(cat.label || '')}" placeholder="Category Label" style="font-weight:800; color:#0E3458; padding:5px 9px; border:1px solid #CBD5E1; border-radius:7px; flex:1;">
          <input type="text" data-k="catKey" value="${escapeHtml(safeKey)}" placeholder="slug-key" style="width:120px; font-size:0.8rem; padding:5px 8px; border:1px solid #CBD5E1; border-radius:7px;">
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="faq-item">+ Add FAQ</button>
          <button type="button" class="btn btn-outline btn-sm hm-del-row" style="color:#DC2626; border-color:#FECACA;">Remove Cat</button>
        </div>
      </div>
      <div class="hm-faq-items hm-list-host" style="display:flex; flex-direction:column; gap:8px;">
        ${arr(cat.items).map((it) => renderFaqRow(it)).join('')}
      </div>
    </div>`;
}

function renderAssocLogoRow(lg = {}) {
  const uid = nextUid('hm-as');
  return `
    <div class="admin-about-trust-card" data-hm-row data-hm-assoc>
      ${cardActionBtns({ allowMove: true, label: lg.title || 'Partner Logo' })}
      <div style="display:flex; gap:6px; align-items:center;">
        <img id="${uid}-prev" class="admin-home-thumb-mini" style="object-fit:contain; padding:3px;" src="${escapeHtml(previewUrl(lg.imageUrl || ''))}" alt="">
        <input id="${uid}-img" type="text" data-k="imageUrl" value="${escapeHtml(lg.imageUrl || '')}" style="flex:1;" placeholder="images/associated/...">
        <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="${uid}-img" data-preview="${uid}-prev">Media</button>
      </div>
      <div class="form-row-2">
        <input type="text" data-k="title" value="${escapeHtml(lg.title || '')}" placeholder="Organization title">
        <input type="text" data-k="href" value="${escapeHtml(lg.href || '')}" placeholder="https://...">
      </div>
      <input type="text" data-k="alt" value="${escapeHtml(lg.alt || lg.title || '')}" placeholder="Alt text">
    </div>`;
}

function attachHomeMediaPicker(bodyEl, targetId, previewId, resourceType = 'IMAGE') {
  const host = bodyEl.querySelector('#home-media-picker-box');
  if (!host) return;

  if (host._onEsc) {
    document.removeEventListener('keydown', host._onEsc);
    host._onEsc = null;
  }

  const closeOverlay = () => {
    host.classList.add('hidden');
    host.innerHTML = '';
    if (host._onEsc) {
      document.removeEventListener('keydown', host._onEsc);
      host._onEsc = null;
    }
  };

  const onEsc = (ev) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      closeOverlay();
    }
  };
  host._onEsc = onEsc;
  document.addEventListener('keydown', onEsc);

  host.onclick = (ev) => {
    if (ev.target === host) closeOverlay();
  };

  mountMediaPicker(host, {
    title: resourceType === 'VIDEO' ? 'Select Video from Media Library' : 'Select Image from Media Library',
    resourceType,
    onClose: () => {
      if (host._onEsc) {
        document.removeEventListener('keydown', host._onEsc);
        host._onEsc = null;
      }
    },
    onSelect: ({ url }) => {
      const inp = document.getElementById(targetId);
      if (inp) {
        inp.value = url;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (previewId) {
        const pv = document.getElementById(previewId);
        if (pv) {
          if (pv.tagName === 'IMG') pv.src = previewUrl(url);
          else pv.style.backgroundImage = `url('${previewUrl(url)}')`;
        }
      }
      if (host._onEsc) {
        document.removeEventListener('keydown', host._onEsc);
        host._onEsc = null;
      }
    }
  });
}

export function openHomePageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const heroVideoVal = hero.videoUrl !== undefined ? hero.videoUrl : 'video/hero-himalayas-scenic.mp4';
  const heroBgMode = hero.bgMode || (String(heroVideoVal).trim() === '' ? 'image' : 'video');
  const mil = sec.milestones || {};
  const bestSelling = sec.bestSelling || {};
  const shortTreks = sec.shortTreks || {};
  const peakClimbing = sec.peakClimbing || {};
  const tourPackages = sec.tourPackages || {};
  const rev = sec.reviews || {};
  const platLabels = rev.platformTabLabels || {};
  const platPanels = rev.platformPanels || {};
  const how = sec.howItWorks || {};
  const why = sec.whyUs || {};
  const fnd = sec.founder || {};
  const resSec = sec.resources || {};
  const featBlog = resSec.featuredBlog || {};
  const tm = sec.team || {};
  const faqs = sec.faqs || {};
  const assoc = sec.associated || {};

  document.getElementById('phase2-modal-title').textContent = 'Visual Homepage Builder — / (index.html)';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="home-page-editor-form" class="pkg-editor-shell">

      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Ticker</button>
        <button type="button" class="pkg-tab-btn" data-tab="milestones">2. Milestones &amp; Steps</button>
        <button type="button" class="pkg-tab-btn" data-tab="carousels">3. Package Carousels (4)</button>
        <button type="button" class="pkg-tab-btn" data-tab="reviews">4. Reviews Showcase</button>
        <button type="button" class="pkg-tab-btn" data-tab="why">5. Why Us &amp; Founder</button>
        <button type="button" class="pkg-tab-btn" data-tab="resources">6. Resources &amp; Team</button>
        <button type="button" class="pkg-tab-btn" data-tab="faqs">7. FAQs &amp; Partners</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">8. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Ticker -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>01. Flagship Video/Poster Hero Banner</h4>
            <span id="hm-hero-mode-prev" style="font-size:0.75rem; font-weight:700; padding:3px 10px; border-radius:999px; background:${heroBgMode === 'image' ? '#ECFDF5' : '#EFF6FF'}; color:${heroBgMode === 'image' ? '#047857' : '#1D4ED8'}; border:1px solid ${heroBgMode === 'image' ? '#A7F3D0' : '#BFDBFE'};">${heroBgMode === 'image' ? 'Static Photo Background Active' : 'Looping Video + Poster Active'}</span>
          </div>
          <div id="hm-hero-bg-prev" class="admin-home-hero-preview" style="background-image:url('${escapeHtml(previewUrl(hero.posterUrl || 'images/hero-himalayas.webp'))}');">
            <span style="background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.28); padding:3px 10px; border-radius:999px; font-size:0.74rem; width:fit-content;">Google <span id="hm-hero-brand-prev">${escapeHtml(hero.ratingBrand || 'Reviews')}</span>: <strong id="hm-hero-rating-prev">${escapeHtml(hero.ratingText || '4.9')}</strong> / 5</span>
            <h3 style="margin:0; font-size:1.35rem; font-weight:800; color:#fff;"><span style="background:#F6851F; padding:2px 8px; border-radius:6px;" id="hm-hero-pill-prev">${escapeHtml(hero.pillHighlight || '')}</span> <span id="hm-hero-title-prev">${escapeHtml(hero.titleMain || '')}</span></h3>
            <p id="hm-hero-intro-prev" style="margin:0; font-size:0.84rem; color:#E2E8F0;">${escapeHtml(hero.introText || '')}</p>
          </div>

          <div class="form-row-2" style="margin-bottom:10px; align-items:end;">
            <div class="form-field">
              <label>Hero Background Mode</label>
              <select id="hm-hero-bg-mode">
                <option value="video" ${heroBgMode !== 'image' ? 'selected' : ''}>Looping Video + Poster Image Fallback</option>
                <option value="image" ${heroBgMode === 'image' ? 'selected' : ''}>Static Poster Image Only (Disable Video)</option>
              </select>
            </div>
            <div style="font-size:0.78rem; color:#475569; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:8px 10px; line-height:1.4;">
              To show your <strong>Desktop Hero Poster</strong> photo instead of the looping video on desktop, switch mode to <strong>Static Poster Image Only</strong> (or clear the video field).
            </div>
          </div>

          <div class="form-row-3">
            <div class="form-field">
              <label>Desktop Hero Poster</label>
              ${renderMediaFieldRow({ inputId: 'hm-hero-poster', previewId: 'hm-hero-poster-prev', value: hero.posterUrl || 'images/hero-himalayas.webp', allowPreview: true })}
            </div>
            <div class="form-field">
              <label>Mobile Hero Poster</label>
              ${renderMediaFieldRow({ inputId: 'hm-hero-mobile-poster', previewId: 'hm-hero-mob-prev', value: hero.mobilePosterUrl || 'images/hero-himalayas-mobile.webp', allowPreview: true })}
            </div>
            <div class="form-field" id="hm-hero-video-field" style="${heroBgMode === 'image' ? 'opacity:0.6;' : ''}">
              <label>Background Video (MP4)</label>
              <div style="display:flex; gap:6px; align-items:center;">
                <input id="hm-hero-video" type="text" value="${escapeHtml(heroVideoVal)}" placeholder="Leave blank for photo only" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-hero-video" data-resource-type="VIDEO">Video</button>
                <button type="button" id="hm-hero-video-clear" class="btn btn-outline btn-sm" title="Clear video &amp; use poster image">Clear</button>
              </div>
            </div>
          </div>

          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Google Badge Brand Label</label><input id="hm-hero-brand" type="text" value="${escapeHtml(hero.ratingBrand || 'Reviews')}"></div>
            <div class="form-field"><label>Google Rating Score (e.g. 4.9)</label><input id="hm-hero-rating" type="text" value="${escapeHtml(hero.ratingText || '4.9')}"></div>
          </div>

          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>H1 Orange Highlight Pill</label><input id="hm-hero-pill" type="text" value="${escapeHtml(hero.pillHighlight || '')}"></div>
            <div class="form-field"><label>H1 Main Headline *</label><input id="hm-hero-title" type="text" value="${escapeHtml(hero.titleMain || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Visible Subheading Paragraph</label><textarea id="hm-hero-intro" rows="2">${escapeHtml(hero.introText || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Expandable &ldquo;Learn more&rdquo; Copy</label><textarea id="hm-hero-extra" rows="2">${escapeHtml(hero.extraText || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Expand Link Label</label><input id="hm-hero-learn" type="text" value="${escapeHtml(hero.learnMoreLabel || 'Learn more')}"></div>
            <div class="form-field"><label>Proof Pill Text</label><input id="hm-hero-trusted" type="text" value="${escapeHtml(hero.trustedLabel || '')}"></div>
            <div class="form-field"><label>Primary CTA Button</label><input id="hm-hero-cta" type="text" value="${escapeHtml(hero.ctaButtonLabel || '')}"></div>
          </div>

          <div style="margin-top:12px;">
            <div class="pkg-section-head" style="margin-bottom:8px;">
              <h4>Proof Pill Trekker Avatars (${arr(hero.proofAvatars).length})</h4>
              <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="proof-av">+ Add Avatar</button>
            </div>
            <div class="admin-home-cards-4 hm-list-host" id="hm-proof-avatars-host">
              ${arr(hero.proofAvatars).map((av) => renderProofAvatarRow(av)).join('')}
            </div>
          </div>
        </div>

        <div class="admin-section-card" data-hm-ticker-section>
          <div class="pkg-section-head">
            <h4>02. Horizontal Trust Ticker Features (${arr(hero.tickerItems).length})</h4>
            <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="ticker">+ Add Ticker Feature</button>
          </div>
          <div class="admin-home-cards-3 hm-list-host" id="hm-ticker-host">
            ${arr(hero.tickerItems).map((t) => renderTickerRow(t)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 2: Milestones & How It Works -->
      <div class="pkg-tab-pane" data-pane="milestones">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>03. Verified Summit Milestones Gallery (${arr(mil.cards).length})</h4>
            <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="milestone">+ Add Milestone</button>
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Section Heading</label><input id="hm-mil-title" type="text" value="${escapeHtml(mil.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-mil-desc" type="text" value="${escapeHtml(mil.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4 hm-list-host" id="hm-milestones-host">
            ${arr(mil.cards).map((c) => renderMilestoneRow(c)).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. How Does Igloo Himalaya Treks Work? (${arr(how.steps).length} Interactive Steps)</h4></div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Section Title</label><input id="hm-hw-title" type="text" value="${escapeHtml(how.title || '')}"></div>
            <div class="form-field"><label>Section Description</label><input id="hm-hw-desc" type="text" value="${escapeHtml(how.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(how.steps).map((st, idx) => {
              const uid = nextUid(`hm-hw-${idx}`);
              return `
                <div class="admin-home-step-card" data-hm-howstep>
                  <div style="display:flex; gap:8px; align-items:center;">
                    <img id="${uid}-prev" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(st.imageUrl || ''))}" alt="">
                    <input id="${uid}-img" type="text" data-k="imageUrl" value="${escapeHtml(st.imageUrl || '')}" style="flex:1; background:#fff; color:#0E3458; border-radius:6px; padding:5px 8px; border:0;" placeholder="images/...">
                    <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="${uid}-img" data-preview="${uid}-prev">Media</button>
                  </div>
                  <div class="form-row-3">
                    <input type="text" data-k="badge" value="${escapeHtml(st.badge || `Step 0${idx + 1}`)}" style="background:rgba(255,255,255,0.14); color:#fff; border:1px solid rgba(255,255,255,0.28); border-radius:6px; padding:4px 8px; font-weight:700;">
                    <input type="text" data-k="pill" value="${escapeHtml(st.pill || st.title || '')}" placeholder="Floating Pill" style="background:#fff; color:#0E3458; border:0; border-radius:6px; padding:5px 8px;">
                    <select data-k="fitMode" style="background:#fff; color:#0E3458; border:0; border-radius:6px; padding:5px 8px;">
                      <option value="cover" ${st.fitMode !== 'contain' ? 'selected' : ''}>Cover Photo</option>
                      <option value="contain" ${st.fitMode === 'contain' ? 'selected' : ''}>Contain UI Preview</option>
                    </select>
                  </div>
                  <input type="text" data-k="title" value="${escapeHtml(st.title || '')}" style="background:#fff; color:#0E3458; border:0; border-radius:6px; padding:5px 8px; font-weight:700;" placeholder="Step Title">
                  <textarea data-k="desc" rows="2" style="background:#fff; color:#334155; border:0; border-radius:6px; padding:5px 8px; font-size:0.82rem;" placeholder="Step description...">${escapeHtml(st.desc || '')}</textarea>
                  <input type="text" data-k="imageAlt" value="${escapeHtml(st.imageAlt || '')}" style="background:rgba(255,255,255,0.12); color:#E2E8F0; border:1px solid rgba(255,255,255,0.2); border-radius:6px; padding:4px 8px; font-size:0.78rem;" placeholder="Showcase image alt text">
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 3: Package Carousels (4) -->
      <div class="pkg-tab-pane admin-home-subtabs-scope" data-pane="carousels">
        <div class="admin-home-subtabs">
          <button type="button" class="admin-home-subtab-btn active" data-subtab="bestSelling">Best Selling (${arr(bestSelling.cards).length})</button>
          <button type="button" class="admin-home-subtab-btn" data-subtab="shortTreks">Short Treks (${arr(shortTreks.cards).length})</button>
          <button type="button" class="admin-home-subtab-btn" data-subtab="peakClimbing">Peak Climbing (${arr(peakClimbing.cards).length})</button>
          <button type="button" class="admin-home-subtab-btn" data-subtab="tourPackages">Tour Packages (${arr(tourPackages.cards).length})</button>
        </div>

        ${renderCarouselEditorPane({
          key: 'bestSelling',
          label: 'Best Selling Packages',
          selectorHint: '#best-selling-packages',
          defaultBadge: 'BEST SELLER',
          data: bestSelling,
          isActive: true
        })}
        ${renderCarouselEditorPane({
          key: 'shortTreks',
          label: 'Short Treks Packages',
          selectorHint: '#short-treks-packages',
          defaultBadge: 'SHORT TREK',
          data: shortTreks,
          isActive: false
        })}
        ${renderCarouselEditorPane({
          key: 'peakClimbing',
          label: 'Best Himalayan Peak Climbing Packages',
          selectorHint: '#peak-climbing',
          defaultBadge: 'PEAK CLIMBING',
          data: peakClimbing,
          isActive: false
        })}
        ${renderCarouselEditorPane({
          key: 'tourPackages',
          label: 'Best Tour Packages in Nepal',
          selectorHint: '#tour-packages',
          defaultBadge: 'TOUR PACKAGE',
          data: tourPackages,
          isActive: false
        })}
      </div>

      <!-- TAB 4: Reviews Showcase -->
      <div class="pkg-tab-pane admin-home-subtabs-scope" data-pane="reviews">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>05. Reviews Showcase Header &amp; Bottom Link</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Section Heading</label><input id="hm-rv-title" type="text" value="${escapeHtml(rev.title || '')}"></div>
            <div class="form-field"><label>Section Description</label><input id="hm-rv-desc" type="text" value="${escapeHtml(rev.desc || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Bottom CTA Button Label</label><input id="hm-rv-ctalbl" type="text" value="${escapeHtml(rev.ctaLabel || '')}"></div>
            <div class="form-field"><label>Bottom CTA URL</label><input id="hm-rv-ctahref" type="text" value="${escapeHtml(rev.ctaHref || 'reviews.html')}"></div>
          </div>
        </div>

        <div class="admin-home-subtabs">
          <button type="button" class="admin-home-subtab-btn active" data-subtab="rv-video">Video Reviews (${arr(rev.videoReviews).length})</button>
          <button type="button" class="admin-home-subtab-btn" data-subtab="rv-customer">Customer Reviews (${arr(rev.customerReviews).length})</button>
          <button type="button" class="admin-home-subtab-btn" data-subtab="rv-platform">Platform Reviews (All / TripAdvisor / Google)</button>
        </div>

        <div class="admin-home-subpane active" data-subpane="rv-video">
          <div class="admin-section-card" style="margin-bottom:0;">
            <div class="pkg-section-head">
              <h4>Video Review Marquee Cards</h4>
              <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="videorev">+ Add Video Review</button>
            </div>
            <div class="admin-home-cards-4 hm-list-host" id="hm-videorev-host">
              ${arr(rev.videoReviews).map((v) => renderVideoReviewRow(v)).join('')}
            </div>
          </div>
        </div>

        <div class="admin-home-subpane" data-subpane="rv-customer">
          <div class="admin-section-card" style="margin-bottom:0;">
            <div class="pkg-section-head">
              <h4>Customer Review Marquee Cards</h4>
              <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="custrev">+ Add Customer Review</button>
            </div>
            <div class="admin-home-cards-4 hm-list-host" id="hm-custrev-host">
              ${arr(rev.customerReviews).map((c) => renderCustomerReviewRow(c)).join('')}
            </div>
          </div>
        </div>

        <div class="admin-home-subpane" data-subpane="rv-platform">
          ${renderPlatformGroupEditor('all', 'All Verified Subtab', platLabels.all || 'All Verified (62)', platPanels.all || {}, 'TripAdvisor')}
          ${renderPlatformGroupEditor('tripadvisor', 'TripAdvisor Subtab', platLabels.tripadvisor || 'TripAdvisor (37)', platPanels.tripadvisor || {}, 'TripAdvisor')}
          ${renderPlatformGroupEditor('google', 'Google Reviews Subtab', platLabels.google || 'Google Reviews (25)', platPanels.google || {}, 'Google')}
        </div>
      </div>

      <!-- TAB 5: Why Us & Founder -->
      <div class="pkg-tab-pane" data-pane="why">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>06. Why Igloo Himalaya Treks? (${arr(why.cards).length} Pillars)</h4>
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Heading</label><input id="hm-why-title" type="text" value="${escapeHtml(why.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-why-desc" type="text" value="${escapeHtml(why.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4 hm-list-host" id="hm-why-host">
            ${arr(why.cards).map((c) => renderWhyCardRow(c)).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>07. Message from Our Founder</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Title (HTML supported)</label><input id="hm-fn-title" type="text" value="${escapeHtml(fnd.titleHtml || '')}"></div>
            <div class="form-field"><label>Left Subtitle</label><input id="hm-fn-sub" type="text" value="${escapeHtml(fnd.subDesc || '')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field">
              <label>Founder Avatar</label>
              ${renderMediaFieldRow({ inputId: 'hm-fn-av', previewId: 'hm-fn-avprev', value: fnd.avatarUrl || '', isAvatar: true })}
            </div>
            <div class="form-field"><label>Name</label><input id="hm-fn-name" type="text" value="${escapeHtml(fnd.name || '')}"></div>
            <div class="form-field"><label>Role &amp; Experience</label><input id="hm-fn-role" type="text" value="${escapeHtml(fnd.role || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Promise Callout Box</label><input id="hm-fn-promise" type="text" value="${escapeHtml(fnd.promiseText || '')}"></div>
            <div class="form-field"><label>Profile Badge Link URL</label><input id="hm-fn-profhref" type="text" value="${escapeHtml(fnd.profileHref || 'team/surya-lama.html')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Letter Greeting</label><input id="hm-fn-greet" type="text" value="${escapeHtml(fnd.greeting || '')}"></div>
            <div class="form-field"><label>Middle Subheading</label><input id="hm-fn-midh" type="text" value="${escapeHtml(fnd.midHeading || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Letter Paragraph 1 (HTML)</label><textarea id="hm-fn-p1" rows="3">${escapeHtml(fnd.para1Html || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Letter Paragraph 2 (HTML)</label><textarea id="hm-fn-p2" rows="3">${escapeHtml(fnd.para2Html || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Closing Quote</label><input id="hm-fn-quote" type="text" value="${escapeHtml(fnd.closingQuote || '')}"></div>
            <div class="form-field"><label>Bio Link Label</label><input id="hm-fn-ctalbl" type="text" value="${escapeHtml(fnd.ctaLabel || '')}"></div>
            <div class="form-field"><label>Bio Link URL</label><input id="hm-fn-ctahref" type="text" value="${escapeHtml(fnd.ctaHref || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 6: Resources & Team -->
      <div class="pkg-tab-pane" data-pane="resources">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>08. Resources Related to Himalayan Trekking</h4></div>
          <div class="form-row-3">
            <div class="form-field"><label>Section Heading</label><input id="hm-rs-title" type="text" value="${escapeHtml(resSec.title || '')}"></div>
            <div class="form-field"><label>Webinars Tab Label</label><input id="hm-rs-wtab" type="text" value="${escapeHtml(resSec.webinarsTabLabel || 'Webinars')}"></div>
            <div class="form-field"><label>Blogs Tab Label</label><input id="hm-rs-btab" type="text" value="${escapeHtml(resSec.blogsTabLabel || 'Blogs')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Bottom View All Label</label><input id="hm-rs-lbl" type="text" value="${escapeHtml(resSec.viewAllLabel || '')}"></div>
            <div class="form-field"><label>Bottom View All URL</label><input id="hm-rs-href" type="text" value="${escapeHtml(resSec.viewAllHref || 'blog/')}"></div>
          </div>

          <div style="margin-top:14px;">
            <div class="pkg-section-head" style="margin-bottom:8px;">
              <h4>Webinar Video Cards (${arr(resSec.webinars).length})</h4>
              <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="webinar">+ Add Webinar</button>
            </div>
            <div class="admin-home-cards-3 hm-list-host" id="hm-webinars-host">
              ${arr(resSec.webinars).map((w) => renderWebinarRow(w)).join('')}
            </div>
          </div>

          <div style="margin-top:14px;">
            <div class="pkg-section-head" style="margin-bottom:8px;">
              <h4>Featured Blog Bento Card (Left Spotlight)</h4>
            </div>
            <div class="admin-about-trust-card">
              <div class="form-row-2">
                <div class="form-field">
                  <label>Featured Blog Thumbnail</label>
                  ${renderMediaFieldRow({ inputId: 'hm-rs-fblog-img', previewId: 'hm-rs-fblog-prev', value: featBlog.imageUrl || '' })}
                </div>
                <div class="form-field"><label>Article URL</label><input id="hm-rs-fblog-href" type="text" value="${escapeHtml(featBlog.href || '')}"></div>
              </div>
              <div class="form-row-3" style="margin-top:6px;">
                <div class="form-field"><label>Title</label><input id="hm-rs-fblog-title" type="text" value="${escapeHtml(featBlog.title || '')}" style="font-weight:700;"></div>
                <div class="form-field"><label>Meta Tag &amp; Date</label><input id="hm-rs-fblog-meta" type="text" value="${escapeHtml(featBlog.meta || '')}"></div>
                <div class="form-field"><label>Image Alt</label><input id="hm-rs-fblog-alt" type="text" value="${escapeHtml(featBlog.imageAlt || '')}"></div>
              </div>
            </div>
          </div>

          <div style="margin-top:14px;">
            <div class="pkg-section-head" style="margin-bottom:8px;">
              <h4>Stacked Blog Cards (Right List — ${arr(resSec.blogItems).length})</h4>
              <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="blogitem">+ Add Blog Item</button>
            </div>
            <div class="admin-home-cards-3 hm-list-host" id="hm-blogitems-host">
              ${arr(resSec.blogItems).map((b) => renderBlogBentoRow(b)).join('')}
            </div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>09. Expedition &amp; Trekking Specialists (${arr(tm.cards).length} Featured Leaders)</h4>
            <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="teamcard">+ Add Specialist</button>
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Section Heading</label><input id="hm-tm-title" type="text" value="${escapeHtml(tm.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="hm-tm-sub" type="text" value="${escapeHtml(tm.subtitle || '')}"></div>
          </div>
          <div class="admin-home-cards-3 hm-list-host" id="hm-team-host">
            ${arr(tm.cards).map((c) => renderTeamCardRow(c)).join('')}
          </div>
          <div class="form-row-2" style="margin-top:10px;">
            <div class="form-field"><label>Meet All Team CTA Label</label><input id="hm-tm-all" type="text" value="${escapeHtml(tm.allTeamLabel || '')}"></div>
            <div class="form-field"><label>Meet All Team URL</label><input id="hm-tm-allhref" type="text" value="${escapeHtml(tm.allTeamHref || 'team.html')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field">
              <label>Support Rep Avatar</label>
              ${renderMediaFieldRow({ inputId: 'hm-tm-supav', previewId: 'hm-tm-supavprev', value: tm.supportAvatar || '', isAvatar: true })}
            </div>
            <div class="form-field"><label>Floating Support Name</label><input id="hm-tm-supname" type="text" value="${escapeHtml(tm.supportName || '')}"></div>
            <div class="form-field"><label>Support Rep Profile URL</label><input id="hm-tm-suphref" type="text" value="${escapeHtml(tm.supportProfileHref || 'team/elise-yuan.html')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Floating Support Subtext</label><input id="hm-tm-supsub" type="text" value="${escapeHtml(tm.supportSubtitle || '')}"></div>
            <div class="form-field"><label>Support Button Label</label><input id="hm-tm-supbtn" type="text" value="${escapeHtml(tm.supportBtnLabel || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 7: FAQs & Partners -->
      <div class="pkg-tab-pane" data-pane="faqs">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>10. Categorized Homepage FAQs (${arr(faqs.categories).length} Categories)</h4>
            <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="faq-cat">+ Add Category</button>
          </div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Heading Prefix</label><input id="hm-faq-prefix" type="text" value="${escapeHtml(faqs.titlePrefix || 'Frequently Asked Questions')}"></div>
            <div class="form-field"><label>Optional Highlight Word</label><input id="hm-faq-hl" type="text" value="${escapeHtml(faqs.titleHighlight || '')}" placeholder="Leave blank for plain heading"></div>
            <div class="form-field"><label>Subtitle</label><input id="hm-faq-sub" type="text" value="${escapeHtml(faqs.subtitle || '')}"></div>
          </div>
          <div id="hm-faqcats-host" class="hm-list-host" style="display:flex; flex-direction:column; gap:10px;">
            ${arr(faqs.categories).map((cat) => renderFaqCategoryBlock(cat)).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>11. Associated Partners (${arr(assoc.logos).length})</h4>
            <button type="button" class="btn btn-outline btn-sm hm-add-btn" data-add-type="assoc">+ Add Partner</button>
          </div>
          <div class="form-field" style="margin-bottom:10px;"><label>Associated Section Title</label><input id="hm-as-title" type="text" value="${escapeHtml(assoc.title || '')}"></div>
          <div class="admin-home-cards-4 hm-list-host" id="hm-assoc-host">
            ${arr(assoc.logos).map((lg) => renderAssocLogoRow(lg)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 8: Status & SEO -->
      <div class="pkg-tab-pane" data-pane="seo">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Homepage Publish Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="hm-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="hm-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>SEO Meta Title</label><input id="hm-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
          <div class="form-field" style="margin-top:8px;"><label>SEO Meta Description</label><textarea id="hm-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Meta Keywords</label><input id="hm-seo-kw" type="text" value="${escapeHtml(sec.seoKeywords || '')}"></div>
            <div class="form-field">
              <label>OpenGraph / Twitter Share Image</label>
              ${renderMediaFieldRow({ inputId: 'hm-seo-ogimg', previewId: 'hm-seo-ogprev', value: sec.ogImageUrl || 'https://www.igloohimalayatreks.com/images/hero-himalayas.webp' })}
            </div>
          </div>
        </div>
      </div>

      <div id="hm-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live Homepage (/) &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="hm-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="hm-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync Homepage</button>
        </div>
      </div>
    </form>
    <div id="home-media-picker-box" class="hidden admin-home-mp-overlay" role="dialog" aria-modal="true" aria-label="Media Library Picker"></div>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    const mpHost = bodyEl.querySelector('#home-media-picker-box');
    if (mpHost && mpHost._onEsc) {
      document.removeEventListener('keydown', mpHost._onEsc);
      mpHost._onEsc = null;
    }
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('hm-cancel-btn').addEventListener('click', closeModal);

  // Main Tabs
  bodyEl.querySelectorAll('.pkg-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      bodyEl.querySelectorAll('.pkg-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      bodyEl.querySelectorAll('.pkg-tab-pane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  // Live hero preview bindings
  const bindLive = (id, outId) => {
    const inp = document.getElementById(id);
    const out = document.getElementById(outId);
    if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
  };
  bindLive('hm-hero-brand', 'hm-hero-brand-prev');
  bindLive('hm-hero-rating', 'hm-hero-rating-prev');
  bindLive('hm-hero-pill', 'hm-hero-pill-prev');
  bindLive('hm-hero-title', 'hm-hero-title-prev');
  bindLive('hm-hero-intro', 'hm-hero-intro-prev');

  const posterInp = document.getElementById('hm-hero-poster');
  const posterMiniPrev = document.getElementById('hm-hero-poster-prev');
  const heroBgPrev = document.getElementById('hm-hero-bg-prev');
  if (posterInp) {
    posterInp.addEventListener('input', () => {
      const nextPv = previewUrl(posterInp.value.trim() || 'images/hero-himalayas.webp');
      if (posterMiniPrev) posterMiniPrev.src = nextPv;
      if (heroBgPrev) heroBgPrev.style.backgroundImage = `url('${nextPv}')`;
    });
  }
  const mobPosterInp = document.getElementById('hm-hero-mobile-poster');
  const mobPosterPrev = document.getElementById('hm-hero-mob-prev');
  if (mobPosterInp && mobPosterPrev) {
    mobPosterInp.addEventListener('input', () => {
      mobPosterPrev.src = previewUrl(mobPosterInp.value.trim() || 'images/hero-himalayas-mobile.webp');
    });
  }

  const bgModeSel = document.getElementById('hm-hero-bg-mode');
  const videoInp = document.getElementById('hm-hero-video');
  const videoFieldWrap = document.getElementById('hm-hero-video-field');
  const modePrevBadge = document.getElementById('hm-hero-mode-prev');
  const syncHeroBgModeUi = () => {
    if (!bgModeSel || !videoInp) return;
    const isImageOnly = bgModeSel.value === 'image' || !videoInp.value.trim();
    if (videoFieldWrap) videoFieldWrap.style.opacity = isImageOnly ? '0.6' : '1';
    if (modePrevBadge) {
      modePrevBadge.textContent = isImageOnly ? 'Static Photo Background Active' : 'Looping Video + Poster Active';
      modePrevBadge.style.background = isImageOnly ? '#ECFDF5' : '#EFF6FF';
      modePrevBadge.style.color = isImageOnly ? '#047857' : '#1D4ED8';
      modePrevBadge.style.borderColor = isImageOnly ? '#A7F3D0' : '#BFDBFE';
    }
  };
  if (bgModeSel) bgModeSel.addEventListener('change', syncHeroBgModeUi);
  if (videoInp) {
    videoInp.addEventListener('input', () => {
      if (bgModeSel) {
        bgModeSel.value = videoInp.value.trim() ? 'video' : 'image';
      }
      syncHeroBgModeUi();
    });
  }
  const clearVideoBtn = document.getElementById('hm-hero-video-clear');
  if (clearVideoBtn && videoInp) {
    clearVideoBtn.addEventListener('click', () => {
      videoInp.value = '';
      if (bgModeSel) bgModeSel.value = 'image';
      syncHeroBgModeUi();
    });
  }

  // Delegated handlers inside modal body (handles Subtabs, Media Picker, Repeaters, Move Up/Down, Package Importer)
  let catalogPackagesCache = null;
  async function loadPublishedPackagesIntoSelects() {
    if (catalogPackagesCache) return catalogPackagesCache;
    try {
      const res = await apiRequest('/public/packages');
      catalogPackagesCache = arr(res.packages);
    } catch (_err) {
      catalogPackagesCache = [];
    }
    bodyEl.querySelectorAll('[data-hm-pkg-select]').forEach((sel) => {
      if (!catalogPackagesCache.length) {
        sel.innerHTML = '<option value="">No published packages found</option>';
        return;
      }
      sel.innerHTML = '<option value="">— Select a published trek or tour to add —</option>' +
        catalogPackagesCache.map((p) =>
          `<option value="${escapeHtml(p.slug)}">${escapeHtml(p.title)} (${p.durationDays} Days · $${p.priceNum || p.startingPriceUsd || 0})</option>`
        ).join('');
    });
    return catalogPackagesCache;
  }
  loadPublishedPackagesIntoSelects();

  const formEl = document.getElementById('home-page-editor-form');
  formEl.addEventListener('click', (e) => {
    const subBtn = e.target.closest('.admin-home-subtab-btn');
    if (subBtn) {
      const scope = subBtn.closest('.admin-home-subtabs-scope');
      const target = subBtn.getAttribute('data-subtab');
      scope?.querySelectorAll('.admin-home-subtab-btn').forEach((b) => b.classList.toggle('active', b === subBtn));
      scope?.querySelectorAll('.admin-home-subpane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-subpane') === target));
      return;
    }

    const pickBtn = e.target.closest('.hm-pick-media');
    if (pickBtn) {
      attachHomeMediaPicker(
        bodyEl,
        pickBtn.getAttribute('data-target'),
        pickBtn.getAttribute('data-preview'),
        pickBtn.getAttribute('data-resource-type') || 'IMAGE'
      );
      return;
    }

    const delBtn = e.target.closest('.hm-del-row');
    if (delBtn) {
      delBtn.closest('[data-hm-row]')?.remove();
      return;
    }

    const moveUpBtn = e.target.closest('.hm-move-up');
    if (moveUpBtn) {
      const row = moveUpBtn.closest('[data-hm-row]');
      if (row && row.previousElementSibling) {
        row.parentNode.insertBefore(row, row.previousElementSibling);
      }
      return;
    }

    const moveDownBtn = e.target.closest('.hm-move-down');
    if (moveDownBtn) {
      const row = moveDownBtn.closest('[data-hm-row]');
      if (row && row.nextElementSibling) {
        row.parentNode.insertBefore(row.nextElementSibling, row);
      }
      return;
    }

    const importBtn = e.target.closest('.hm-pkg-import-btn');
    if (importBtn) {
      const subpane = importBtn.closest('[data-hm-carousel]');
      const sel = subpane?.querySelector('[data-hm-pkg-select]');
      const listHost = subpane?.querySelector('.hm-list-host');
      const slug = sel?.value;
      if (!slug || !listHost || !catalogPackagesCache) return;
      const pkg = catalogPackagesCache.find((p) => p.slug === slug);
      if (!pkg) return;
      const defaultBadge = subpane.getAttribute('data-default-badge') || 'BEST SELLER';
      const priceVal = pkg.priceNum || Math.round(Number(pkg.startingPriceUsd || 0));
      const newCardHtml = renderCarouselCardRow({
        href: (pkg.detailPath || `/trek/${pkg.slug}/`).replace(/^\/+/, ''),
        badgeText: defaultBadge,
        imageUrl: pkg.imagePath || 'images/hero-himalayas.webp',
        imageAlt: pkg.title,
        ratingText: '5.0 (48 reviews)',
        oldPrice: '',
        price: `US$ ${priceVal}`,
        priceSuffix: 'PP',
        title: `${pkg.title} - ${pkg.durationDays} ${pkg.durationDays === 1 ? 'Day' : 'Days'}`
      }, defaultBadge);
      listHost.insertAdjacentHTML('beforeend', newCardHtml);
      showToast(`Added "${pkg.title}" to carousel`, 'success');
      return;
    }

    const addBtn = e.target.closest('.hm-add-btn');
    if (addBtn) {
      const addType = addBtn.getAttribute('data-add-type');
      let listHost = null;
      let html = '';
      if (addType === 'ticker') {
        listHost = document.getElementById('hm-ticker-host');
        html = renderTickerRow({});
      } else if (addType === 'proof-av') {
        listHost = document.getElementById('hm-proof-avatars-host');
        html = renderProofAvatarRow({ src: 'images/clients-home-1.webp', alt: 'Trekker' });
      } else if (addType === 'milestone') {
        listHost = document.getElementById('hm-milestones-host');
        html = renderMilestoneRow({});
      } else if (addType === 'carousel') {
        listHost = addBtn.closest('[data-hm-carousel]')?.querySelector('.hm-list-host');
        html = renderCarouselCardRow({}, addBtn.getAttribute('data-default-badge') || 'BEST SELLER');
      } else if (addType === 'videorev') {
        listHost = document.getElementById('hm-videorev-host');
        html = renderVideoReviewRow({ rating: '5.0' });
      } else if (addType === 'custrev') {
        listHost = document.getElementById('hm-custrev-host');
        html = renderCustomerReviewRow({ rating: '5.0', theme: 'brown' });
      } else if (addType === 'platcard') {
        listHost = addBtn.closest('[data-hm-plat-group]')?.querySelector('.hm-list-host');
        html = renderPlatformCardRow({}, addBtn.getAttribute('data-default-platform') || 'TripAdvisor');
      } else if (addType === 'webinar') {
        listHost = document.getElementById('hm-webinars-host');
        html = renderWebinarRow({ videoSub: 'Igloo Himalaya Treks · YouTube' });
      } else if (addType === 'blogitem') {
        listHost = document.getElementById('hm-blogitems-host');
        html = renderBlogBentoRow({});
      } else if (addType === 'teamcard') {
        listHost = document.getElementById('hm-team-host');
        html = renderTeamCardRow({ email: 'info@igloohimalayatreks.com' });
      } else if (addType === 'faq-cat') {
        listHost = document.getElementById('hm-faqcats-host');
        html = renderFaqCategoryBlock({ key: nextUid('cat'), label: 'New Category', items: [{}] });
      } else if (addType === 'faq-item') {
        listHost = addBtn.closest('[data-hm-faqcat]')?.querySelector('.hm-faq-items');
        html = renderFaqRow({});
      } else if (addType === 'assoc') {
        listHost = document.getElementById('hm-assoc-host');
        html = renderAssocLogoRow({});
      }
      if (listHost && html) {
        listHost.insertAdjacentHTML('beforeend', html);
      }
    }
  });

  // Save handler
  document.getElementById('home-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('hm-err');
    const saveBtn = document.getElementById('hm-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const kVal = (root, key) => (root.querySelector(`[data-k="${key}"]`)?.value || '').trim();
    const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

    const readCarousel = (key) => {
      const root = bodyEl.querySelector(`[data-hm-carousel="${key}"]`);
      if (!root) return {};
      return {
        title: (root.querySelector('[data-carousel-k="title"]')?.value || '').trim(),
        desc: (root.querySelector('[data-carousel-k="desc"]')?.value || '').trim(),
        cards: Array.from(root.querySelectorAll('[data-hm-carousel-card]')).map((el) => ({
          imageUrl: kVal(el, 'imageUrl'),
          imageAlt: kVal(el, 'imageAlt'),
          title: kVal(el, 'title'),
          href: kVal(el, 'href'),
          badgeText: kVal(el, 'badgeText'),
          oldPrice: kVal(el, 'oldPrice'),
          price: kVal(el, 'price'),
          priceSuffix: kVal(el, 'priceSuffix') || 'PP',
          ratingText: kVal(el, 'ratingText')
        })).filter((c) => c.title)
      };
    };

    const readPlatGroup = (key) => {
      const root = bodyEl.querySelector(`[data-hm-plat-group="${key}"]`);
      if (!root) return { tabLabel: '', panel: {} };
      const pk = (k) => (root.querySelector(`[data-plat-k="${k}"]`)?.value || '').trim();
      return {
        tabLabel: pk('tabLabel'),
        panel: {
          score: pk('score') || '5.0',
          summaryText: pk('summaryText'),
          ctaLabel: pk('ctaLabel'),
          ctaHref: pk('ctaHref'),
          cards: Array.from(root.querySelectorAll('[data-hm-platcard]')).map((el) => ({
            authorName: kVal(el, 'authorName'),
            initials: kVal(el, 'initials'),
            platformBadge: kVal(el, 'platformBadge'),
            title: kVal(el, 'title'),
            meta: kVal(el, 'meta'),
            quote: kVal(el, 'quote')
          })).filter((c) => c.authorName || c.title)
        }
      };
    };

    try {
      const platAll = readPlatGroup('all');
      const platTrip = readPlatGroup('tripadvisor');
      const platGoogle = readPlatGroup('google');

      const rawHeroVideo = val('hm-hero-video');
      const heroBgModeNext = val('hm-hero-bg-mode') === 'image' || !rawHeroVideo ? 'image' : 'video';

      const sectionsJson = {
        hero: {
          bgMode: heroBgModeNext,
          posterUrl: val('hm-hero-poster'),
          mobilePosterUrl: val('hm-hero-mobile-poster'),
          videoUrl: heroBgModeNext === 'image' ? '' : rawHeroVideo,
          ratingBrand: val('hm-hero-brand') || 'Reviews',
          ratingText: val('hm-hero-rating') || '4.9',
          pillHighlight: val('hm-hero-pill'),
          titleMain: val('hm-hero-title'),
          introText: val('hm-hero-intro'),
          extraText: val('hm-hero-extra'),
          learnMoreLabel: val('hm-hero-learn') || 'Learn more',
          proofAvatars: readAll('[data-hm-proof-av]', (el) => ({
            src: kVal(el, 'src'),
            alt: kVal(el, 'alt') || 'Trekker'
          })).filter((a) => a.src),
          trustedLabel: val('hm-hero-trusted'),
          ctaButtonLabel: val('hm-hero-cta'),
          tickerItems: readAll('[data-hm-ticker]', (el) => ({
            label: kVal(el, 'label'),
            tooltip: kVal(el, 'tooltip')
          })).filter((t) => t.label)
        },
        milestones: {
          title: val('hm-mil-title'),
          desc: val('hm-mil-desc'),
          cards: readAll('[data-hm-milestone]', (el) => ({
            imageUrl: kVal(el, 'imageUrl'),
            imageAlt: kVal(el, 'imageAlt'),
            title: kVal(el, 'title'),
            altitude: kVal(el, 'altitude'),
            tag: kVal(el, 'tag'),
            subtitle: kVal(el, 'subtitle'),
            href: kVal(el, 'href')
          })).filter((c) => c.title)
        },
        bestSelling: readCarousel('bestSelling'),
        shortTreks: readCarousel('shortTreks'),
        peakClimbing: readCarousel('peakClimbing'),
        tourPackages: readCarousel('tourPackages'),
        reviews: {
          title: val('hm-rv-title'),
          desc: val('hm-rv-desc'),
          ctaLabel: val('hm-rv-ctalbl'),
          ctaHref: val('hm-rv-ctahref'),
          videoReviews: readAll('[data-hm-videorev]', (el) => ({
            thumbUrl: kVal(el, 'thumbUrl'),
            videoSrc: kVal(el, 'videoSrc'),
            name: kVal(el, 'name'),
            country: kVal(el, 'country'),
            rating: kVal(el, 'rating') || '5.0',
            tripLabel: kVal(el, 'tripLabel'),
            videoTitle: kVal(el, 'videoTitle'),
            videoSub: kVal(el, 'videoSub')
          })).filter((v) => v.name),
          customerReviews: readAll('[data-hm-custrev]', (el) => ({
            authorName: kVal(el, 'authorName'),
            initials: kVal(el, 'initials'),
            theme: kVal(el, 'theme') || 'brown',
            rating: kVal(el, 'rating') || '5.0',
            dateLabel: kVal(el, 'dateLabel'),
            tripLabel: kVal(el, 'tripLabel'),
            title: kVal(el, 'title'),
            quote: kVal(el, 'quote')
          })).filter((c) => c.authorName || c.title),
          platformTabLabels: {
            all: platAll.tabLabel,
            tripadvisor: platTrip.tabLabel,
            google: platGoogle.tabLabel
          },
          platformPanels: {
            all: platAll.panel,
            tripadvisor: platTrip.panel,
            google: platGoogle.panel
          }
        },
        howItWorks: {
          title: val('hm-hw-title'),
          desc: val('hm-hw-desc'),
          steps: readAll('[data-hm-howstep]', (el, idx) => ({
            step: String(idx + 1),
            imageUrl: kVal(el, 'imageUrl'),
            imageAlt: kVal(el, 'imageAlt'),
            badge: kVal(el, 'badge'),
            pill: kVal(el, 'pill'),
            fitMode: kVal(el, 'fitMode') || 'cover',
            title: kVal(el, 'title'),
            desc: kVal(el, 'desc')
          })).filter((s) => s.title)
        },
        whyUs: {
          title: val('hm-why-title'),
          desc: val('hm-why-desc'),
          cards: readAll('[data-hm-whycard]', (el) => ({
            title: kVal(el, 'title'),
            desc: kVal(el, 'desc'),
            inquiryTitle: kVal(el, 'inquiryTitle') || kVal(el, 'title')
          })).filter((c) => c.title)
        },
        founder: {
          titleHtml: val('hm-fn-title'),
          subDesc: val('hm-fn-sub'),
          profileHref: val('hm-fn-profhref'),
          avatarUrl: val('hm-fn-av'),
          name: val('hm-fn-name'),
          role: val('hm-fn-role'),
          promiseText: val('hm-fn-promise'),
          greeting: val('hm-fn-greet'),
          para1Html: val('hm-fn-p1'),
          midHeading: val('hm-fn-midh'),
          para2Html: val('hm-fn-p2'),
          closingQuote: val('hm-fn-quote'),
          ctaLabel: val('hm-fn-ctalbl'),
          ctaHref: val('hm-fn-ctahref')
        },
        resources: {
          title: val('hm-rs-title'),
          webinarsTabLabel: val('hm-rs-wtab') || 'Webinars',
          blogsTabLabel: val('hm-rs-btab') || 'Blogs',
          viewAllLabel: val('hm-rs-lbl'),
          viewAllHref: val('hm-rs-href'),
          webinars: readAll('[data-hm-webinar]', (el) => ({
            thumbUrl: kVal(el, 'thumbUrl'),
            videoSrc: kVal(el, 'videoSrc'),
            title: kVal(el, 'title'),
            videoTitle: kVal(el, 'videoTitle') || kVal(el, 'title'),
            videoSub: kVal(el, 'videoSub')
          })).filter((w) => w.title),
          featuredBlog: {
            imageUrl: val('hm-rs-fblog-img'),
            href: val('hm-rs-fblog-href'),
            title: val('hm-rs-fblog-title'),
            meta: val('hm-rs-fblog-meta'),
            imageAlt: val('hm-rs-fblog-alt')
          },
          blogItems: readAll('[data-hm-blogitem]', (el) => ({
            imageUrl: kVal(el, 'imageUrl'),
            href: kVal(el, 'href'),
            title: kVal(el, 'title'),
            meta: kVal(el, 'meta'),
            imageAlt: kVal(el, 'imageAlt')
          })).filter((b) => b.title)
        },
        team: {
          title: val('hm-tm-title'),
          subtitle: val('hm-tm-sub'),
          cards: readAll('[data-hm-teamcard]', (el) => ({
            imageUrl: kVal(el, 'imageUrl'),
            name: kVal(el, 'name'),
            role: kVal(el, 'role'),
            bio: kVal(el, 'bio'),
            profileHref: kVal(el, 'profileHref'),
            email: kVal(el, 'email'),
            linkedinHref: kVal(el, 'linkedinHref')
          })).filter((c) => c.name),
          allTeamLabel: val('hm-tm-all'),
          allTeamHref: val('hm-tm-allhref'),
          supportAvatar: val('hm-tm-supav'),
          supportProfileHref: val('hm-tm-suphref'),
          supportName: val('hm-tm-supname'),
          supportSubtitle: val('hm-tm-supsub'),
          supportBtnLabel: val('hm-tm-supbtn')
        },
        faqs: {
          titlePrefix: val('hm-faq-prefix') || 'Frequently Asked Questions',
          titleHighlight: val('hm-faq-hl'),
          subtitle: val('hm-faq-sub'),
          categories: readAll('[data-hm-faqcat]', (catEl) => {
            const rawKey = kVal(catEl, 'catKey') || catEl.getAttribute('data-hm-faqcat') || 'cat';
            return {
              key: rawKey.replace(/[^a-z0-9_-]/gi, '') || 'cat',
              label: kVal(catEl, 'catLabel') || rawKey,
              items: Array.from(catEl.querySelectorAll('[data-hm-faq-item]')).map((it) => ({
                question: kVal(it, 'question'),
                answer: kVal(it, 'answer')
              })).filter((q) => q.question && q.answer)
            };
          }).filter((c) => c.label)
        },
        associated: {
          title: val('hm-as-title'),
          logos: readAll('[data-hm-assoc]', (el) => ({
            imageUrl: kVal(el, 'imageUrl'),
            title: kVal(el, 'title'),
            href: kVal(el, 'href'),
            alt: kVal(el, 'alt') || kVal(el, 'title')
          })).filter((l) => l.imageUrl)
        },
        seoKeywords: val('hm-seo-kw'),
        ogImageUrl: val('hm-seo-ogimg')
      };

      const fullH1 = `${sectionsJson.hero.pillHighlight} ${sectionsJson.hero.titleMain}`.trim();
      const payload = {
        title: fullH1 || page.title,
        status: document.getElementById('hm-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('hm-seo-title') || undefined,
          metaDescription: val('hm-seo-desc') || null,
          canonicalUrl: val('hm-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Homepage saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync Homepage';
    }
  });
}
