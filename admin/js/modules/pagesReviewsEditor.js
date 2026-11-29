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
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
}

function arr(v) {
  return Array.isArray(v) ? v : [];
}

function renderFaqRow(it = {}) {
  return `
    <div class="admin-faq-card" data-rv-faq>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <input type="text" data-k="question" value="${escapeHtml(it.question || '')}" placeholder="FAQ question..." style="flex:1; font-weight:700; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm rv-del-faq" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="answerHtml" rows="2" placeholder="Answer..." style="width:100%; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.85rem;">${escapeHtml(it.answerHtml || it.answer || '')}</textarea>
    </div>`;
}

function attachReviewsMediaPicker(bodyEl, targetId, previewId) {
  const host = bodyEl.querySelector('#reviews-media-picker-box');
  if (!host) return;
  mountMediaPicker(host, {
    title: 'Select Image from Media Library',
    onSelect: ({ url }) => {
      const inp = document.getElementById(targetId);
      if (inp) inp.value = url;
      if (previewId) {
        const img = document.getElementById(previewId);
        if (img) img.src = previewUrl(url);
      }
    }
  });
}

export function openReviewsPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const plat = sec.platformsSection || {};
  const vid = sec.videoSection || {};
  const brw = sec.browseSection || {};
  const lb = sec.leaderboard || {};
  const faqs = sec.faqs || {};

  document.getElementById('phase2-modal-title').textContent = 'Visual Reviews Showcase Builder — /reviews';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="reviews-page-editor-form" class="pkg-editor-shell">
      <div id="reviews-media-picker-box" class="hidden"></div>

      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Scorecard</button>
        <button type="button" class="pkg-tab-btn" data-tab="platforms">2. Platform Seals &amp; Browser</button>
        <button type="button" class="pkg-tab-btn" data-tab="videos">3. Video Stories (${arr(vid.videos).length})</button>
        <button type="button" class="pkg-tab-btn" data-tab="guides">4. Guide Leaderboard &amp; FAQs</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">5. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Scorecard -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Reviews Hero &amp; Scorecard Preview</h4></div>
          <div class="admin-eq-hero-preview" style="display:grid; grid-template-columns:1.5fr 1fr; gap:14px; align-items:center;">
            <div>
              <span class="admin-contact-hero-badge-preview" id="rv-hero-pill-prev">${escapeHtml(hero.pill || '')}</span>
              <h3 id="rv-hero-title-prev" style="margin:0 0 6px; font-size:1.35rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
              <p id="rv-hero-desc-prev" style="margin:0; font-size:0.84rem; color:#CBD5E1; line-height:1.5;">${escapeHtml(hero.desc || '')}</p>
            </div>
            <div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.18); border-radius:12px; padding:12px; text-align:center;">
              <div id="rv-score-prev" style="font-size:2rem; font-weight:900; color:#FBBF24; line-height:1;">${escapeHtml(hero.bigRating || '5.0')}</div>
              <div id="rv-stat-prev" style="font-size:0.85rem; font-weight:700; color:#fff; margin-top:4px;">${escapeHtml(hero.statHeadline || '')}</div>
              <div style="font-size:0.74rem; color:#94A3B8; margin-top:2px;">${escapeHtml(hero.statSub || '')}</div>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field"><label>Hero Pill Badge</label><input id="rv-hero-pill" type="text" value="${escapeHtml(hero.pill || '')}"></div>
            <div class="form-field"><label>Main Headline (H1) *</label><input id="rv-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Description</label><textarea id="rv-hero-desc" rows="2">${escapeHtml(hero.desc || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Scorecard Big Number</label><input id="rv-hero-big" type="text" value="${escapeHtml(hero.bigRating || '5.0')}"></div>
            <div class="form-field"><label>Scorecard Headline</label><input id="rv-hero-stat" type="text" value="${escapeHtml(hero.statHeadline || '')}"></div>
            <div class="form-field"><label>Scorecard Sub-text</label><input id="rv-hero-sub" type="text" value="${escapeHtml(hero.statSub || '')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            ${arr(hero.bars).map((b) => `
              <div class="admin-about-trust-card" data-rv-bar>
                <input type="text" data-k="label" value="${escapeHtml(b.label || '')}" style="font-weight:700;">
                <div class="form-row-2">
                  <input type="text" data-k="width" value="${escapeHtml(b.width || '0%')}" placeholder="100%">
                  <input type="text" data-k="percentText" value="${escapeHtml(b.percentText || '')}" placeholder="100% (62)">
                </div>
              </div>`).join('')}
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Primary CTA Button</label><input id="rv-hero-btn1" type="text" value="${escapeHtml(hero.primaryBtnLabel || '')}"></div>
            <div class="form-field"><label>Write a Review Button</label><input id="rv-hero-btn2" type="text" value="${escapeHtml(hero.secondaryBtnLabel || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 2: Platform Seals & Reviews Browser -->
      <div class="pkg-tab-pane" data-pane="platforms">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Official Platform Ratings (${arr(plat.cards).length} Badges)</h4></div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Badge</label><input id="rv-pl-badge" type="text" value="${escapeHtml(plat.badge || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="rv-pl-title" type="text" value="${escapeHtml(plat.title || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(plat.cards).map((c) => `
              <div class="admin-about-trust-card" data-rv-plat>
                <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" style="font-weight:700;">
                <div class="form-row-2">
                  <input type="text" data-k="ratingText" value="${escapeHtml(c.ratingText || '')}" placeholder="5.0 / 5.0 Rating">
                  <input type="text" data-k="countText" value="${escapeHtml(c.countText || '')}" placeholder="37 Verified Reviews">
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="ctaLabel" value="${escapeHtml(c.ctaLabel || '')}" placeholder="Verify ↗">
                  <input type="text" data-k="ctaHref" value="${escapeHtml(c.ctaHref || '')}" placeholder="https://...">
                </div>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Verified Reviews Browser Section Header</h4></div>
          <p class="metric-sub" style="margin-bottom:8px;">Note: Individual client review cards are managed in the <strong>Reviews</strong> module. Here you customize the search &amp; filter bar headings.</p>
          <div class="form-row-2">
            <div class="form-field"><label>Badge</label><input id="rv-br-badge" type="text" value="${escapeHtml(brw.badge || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="rv-br-title" type="text" value="${escapeHtml(brw.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Description</label><textarea id="rv-br-desc" rows="2">${escapeHtml(brw.desc || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Search Input Placeholder</label><input id="rv-br-ph" type="text" value="${escapeHtml(brw.searchPlaceholder || '')}"></div>
            <div class="form-field"><label>Initial Counter Label</label><input id="rv-br-cnt" type="text" value="${escapeHtml(brw.countStatus || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 3: Video Stories Showcase -->
      <div class="pkg-tab-pane" data-pane="videos">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>03. Trailside Video Stories (${arr(vid.videos).length})</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="rv-vd-pill" type="text" value="${escapeHtml(vid.pill || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="rv-vd-title" type="text" value="${escapeHtml(vid.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="rv-vd-desc" type="text" value="${escapeHtml(vid.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(vid.videos).map((v, i) => `
              <div class="admin-about-trust-card" data-rv-video>
                <div style="display:flex; gap:8px; align-items:center;">
                  <img id="rv-vd-prev-${i}" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(v.thumbUrl || ''))}" alt="">
                  <input id="rv-vd-img-${i}" type="text" data-k="thumbUrl" value="${escapeHtml(v.thumbUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm rv-pick-media" data-target="rv-vd-img-${i}" data-preview="rv-vd-prev-${i}">Media</button>
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="name" value="${escapeHtml(v.name || '')}" placeholder="Trekker Name" style="font-weight:700;">
                  <input type="text" data-k="country" value="${escapeHtml(v.country || '')}" placeholder="Country">
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="pill" value="${escapeHtml(v.pill || '')}" placeholder="Route pill">
                  <input type="text" data-k="videoSrc" value="${escapeHtml(v.videoSrc || '')}" placeholder="video/reviews/...">
                </div>
                <input type="text" data-k="quote" value="${escapeHtml(v.quote || '')}" placeholder="Short quote...">
                <div class="form-row-2">
                  <input type="text" data-k="videoTitle" value="${escapeHtml(v.videoTitle || '')}" placeholder="Modal title">
                  <input type="text" data-k="ctaLabel" value="${escapeHtml(v.ctaLabel || 'Watch Story')}" placeholder="CTA label">
                </div>
                <input type="hidden" data-k="videoSub" value="${escapeHtml(v.videoSub || '')}">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 4: Guide Leaderboard & FAQs -->
      <div class="pkg-tab-pane" data-pane="guides">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>05. Top-Rated Mountain Guides Leaderboard (${arr(lb.guides).length})</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="rv-lb-pill" type="text" value="${escapeHtml(lb.pill || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="rv-lb-title" type="text" value="${escapeHtml(lb.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="rv-lb-desc" type="text" value="${escapeHtml(lb.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(lb.guides).map((g, i) => `
              <div class="admin-about-trust-card" data-rv-guide>
                <div style="display:flex; gap:8px; align-items:center;">
                  <img id="rv-lb-prev-${i}" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(g.imageUrl || ''))}" alt="">
                  <input id="rv-lb-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(g.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm rv-pick-media" data-target="rv-lb-img-${i}" data-preview="rv-lb-prev-${i}">Media</button>
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="name" value="${escapeHtml(g.name || '')}" style="font-weight:700;">
                  <input type="text" data-k="role" value="${escapeHtml(g.role || '')}">
                </div>
                <input type="text" data-k="ratingMeta" value="${escapeHtml(g.ratingMeta || '')}" placeholder="5.0 / 5.0 (Mentioned in 20+ Reviews)">
                <textarea data-k="quote" rows="2">${escapeHtml(g.quote || '')}</textarea>
                <div class="form-row-2">
                  <input type="text" data-k="ctaLabel" value="${escapeHtml(g.ctaLabel || '')}">
                  <input type="text" data-k="ctaHref" value="${escapeHtml(g.ctaHref || '')}">
                </div>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>06. Reviews Transparency FAQs (${arr(faqs.items).length})</h4>
            <button type="button" id="rv-add-faq" class="btn btn-outline btn-sm">+ Add FAQ</button>
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Badge</label><input id="rv-fq-badge" type="text" value="${escapeHtml(faqs.badge || '')}"></div>
            <div class="form-field"><label>Section Heading (H2)</label><input id="rv-fq-title" type="text" value="${escapeHtml(faqs.title || '')}"></div>
          </div>
          <div id="rv-faq-list" style="display:flex; flex-direction:column; gap:8px;">
            ${arr(faqs.items).map((it) => renderFaqRow(it)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 5: Status & SEO -->
      <div class="pkg-tab-pane" data-pane="seo">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Page Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="rv-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="rv-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/reviews')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="rv-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="rv-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="rv-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/reviews" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live /reviews &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="rv-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="rv-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /reviews</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('rv-cancel-btn').addEventListener('click', closeModal);

  bodyEl.querySelectorAll('.pkg-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      bodyEl.querySelectorAll('.pkg-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      bodyEl.querySelectorAll('.pkg-tab-pane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  const bindLive = (id, outId) => {
    const inp = document.getElementById(id);
    const out = document.getElementById(outId);
    if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
  };
  bindLive('rv-hero-pill', 'rv-hero-pill-prev');
  bindLive('rv-hero-title', 'rv-hero-title-prev');
  bindLive('rv-hero-desc', 'rv-hero-desc-prev');
  bindLive('rv-hero-big', 'rv-score-prev');
  bindLive('rv-hero-stat', 'rv-stat-prev');

  bodyEl.querySelectorAll('.rv-pick-media').forEach((btn) => {
    btn.addEventListener('click', () => {
      attachReviewsMediaPicker(bodyEl, btn.getAttribute('data-target'), btn.getAttribute('data-preview'));
    });
  });

  document.getElementById('rv-add-faq').addEventListener('click', () => {
    const list = document.getElementById('rv-faq-list');
    list.insertAdjacentHTML('beforeend', renderFaqRow({}));
    list.lastElementChild?.querySelector('.rv-del-faq')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-rv-faq]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.rv-del-faq').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-rv-faq]')?.remove());
  });

  document.getElementById('reviews-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('rv-err');
    const saveBtn = document.getElementById('rv-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

    try {
      const sectionsJson = {
        hero: {
          pill: val('rv-hero-pill'),
          title: val('rv-hero-title'),
          desc: val('rv-hero-desc'),
          bigRating: val('rv-hero-big'),
          statHeadline: val('rv-hero-stat'),
          statSub: val('rv-hero-sub'),
          bars: readAll('[data-rv-bar]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            width: el.querySelector('[data-k="width"]').value.trim(),
            percentText: el.querySelector('[data-k="percentText"]').value.trim()
          })),
          primaryBtnLabel: val('rv-hero-btn1'),
          secondaryBtnLabel: val('rv-hero-btn2')
        },
        platformsSection: {
          badge: val('rv-pl-badge'),
          title: val('rv-pl-title'),
          cards: readAll('[data-rv-plat]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            ratingText: el.querySelector('[data-k="ratingText"]').value.trim(),
            countText: el.querySelector('[data-k="countText"]').value.trim(),
            ctaLabel: el.querySelector('[data-k="ctaLabel"]').value.trim(),
            ctaHref: el.querySelector('[data-k="ctaHref"]').value.trim()
          })).filter((c) => c.title)
        },
        videoSection: {
          pill: val('rv-vd-pill'),
          title: val('rv-vd-title'),
          desc: val('rv-vd-desc'),
          videos: readAll('[data-rv-video]', (el) => ({
            thumbUrl: el.querySelector('[data-k="thumbUrl"]').value.trim(),
            name: el.querySelector('[data-k="name"]').value.trim(),
            country: el.querySelector('[data-k="country"]').value.trim(),
            pill: el.querySelector('[data-k="pill"]').value.trim(),
            videoSrc: el.querySelector('[data-k="videoSrc"]').value.trim(),
            quote: el.querySelector('[data-k="quote"]').value.trim(),
            videoTitle: el.querySelector('[data-k="videoTitle"]').value.trim(),
            videoSub: el.querySelector('[data-k="videoSub"]').value.trim(),
            ctaLabel: el.querySelector('[data-k="ctaLabel"]').value.trim()
          })).filter((v) => v.name)
        },
        browseSection: {
          badge: val('rv-br-badge'),
          title: val('rv-br-title'),
          desc: val('rv-br-desc'),
          searchPlaceholder: val('rv-br-ph'),
          countStatus: val('rv-br-cnt')
        },
        leaderboard: {
          pill: val('rv-lb-pill'),
          title: val('rv-lb-title'),
          desc: val('rv-lb-desc'),
          guides: readAll('[data-rv-guide]', (el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            name: el.querySelector('[data-k="name"]').value.trim(),
            role: el.querySelector('[data-k="role"]').value.trim(),
            ratingMeta: el.querySelector('[data-k="ratingMeta"]').value.trim(),
            quote: el.querySelector('[data-k="quote"]').value.trim(),
            ctaLabel: el.querySelector('[data-k="ctaLabel"]').value.trim(),
            ctaHref: el.querySelector('[data-k="ctaHref"]').value.trim()
          })).filter((g) => g.name)
        },
        faqs: {
          badge: val('rv-fq-badge'),
          title: val('rv-fq-title'),
          items: readAll('[data-rv-faq]', (el) => ({
            question: el.querySelector('[data-k="question"]').value.trim(),
            answerHtml: el.querySelector('[data-k="answerHtml"]').value.trim()
          })).filter((f) => f.question && f.answerHtml)
        }
      };

      const payload = {
        title: val('rv-hero-title') || page.title,
        status: document.getElementById('rv-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('rv-seo-title') || undefined,
          metaDescription: val('rv-seo-desc') || null,
          canonicalUrl: val('rv-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Reviews page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /reviews';
    }
  });
}
