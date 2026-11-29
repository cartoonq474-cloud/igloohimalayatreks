import { apiRequest, showToast } from '../api.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function arr(v) {
  return Array.isArray(v) ? v : [];
}

function renderPolicyCard(c = {}, idx = 0, highlightClass = 'privacy-highlight-box') {
  return `
    <div class="admin-legal-doc-card" data-pv-card>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <span style="background:#EEF6FF; color:#0E3458; font-weight:800; font-size:0.75rem; padding:3px 9px; border-radius:999px;">Card #${idx + 1}</span>
        <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Section Heading..." style="flex:1; font-weight:700; color:#0E3458; padding:6px 10px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm pv-del-card" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="bodyHtml" rows="6" placeholder="HTML body (&lt;p&gt;, &lt;ul&gt;&lt;li&gt;..., .${escapeHtml(highlightClass)})..." style="width:100%; font-family:monospace; font-size:0.81rem; line-height:1.5; padding:8px 10px; border:1px solid #CBD5E1; border-radius:8px; background:#F8FAFC;">${escapeHtml(c.bodyHtml || '')}</textarea>
    </div>`;
}

/**
 * Shared visual modal builder for card-based policy documents (/privacy-policy & /terms-and-conditions).
 */
export function openPolicyDocumentModal(page, { canPublish, onSaved }, cfg) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const cards = arr(sec.cards);

  document.getElementById('phase2-modal-title').textContent = `${cfg.modalTitle} — ${cfg.routePath}`;
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="privacy-page-editor-form" class="pkg-editor-shell">
      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero Header</button>
        <button type="button" class="pkg-tab-btn" data-tab="cards">2. ${escapeHtml(cfg.cardsTabLabel)} (${cards.length})</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">3. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. ${escapeHtml(cfg.heroSectionTitle)}</h4></div>
          <div class="admin-home-hero-preview" style="background-image:url('/images/hero-himalayas.webp'); text-align:center; align-items:center;">
            <h3 id="pv-hero-title-prev" style="margin:0; font-size:1.5rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
            <p id="pv-hero-sub-prev" style="margin:0; max-width:600px; font-size:0.88rem; color:#E2E8F0;">${escapeHtml(hero.subtitle || '')}</p>
            <span id="pv-hero-upd-prev" style="font-size:0.8rem; font-weight:700; color:#38BDF8;">${escapeHtml(hero.lastUpdated || '')}</span>
          </div>

          <div class="form-row-2">
            <div class="form-field"><label>Main Headline (H1) *</label><input id="pv-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
            <div class="form-field"><label>Last Updated Badge</label><input id="pv-hero-upd" type="text" value="${escapeHtml(hero.lastUpdated || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Subtitle</label><textarea id="pv-hero-sub" rows="2">${escapeHtml(hero.subtitle || '')}</textarea></div>
        </div>
      </div>

      <!-- TAB 2: Document Section Cards -->
      <div class="pkg-tab-pane" data-pane="cards">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>02. ${escapeHtml(cfg.cardsSectionTitle)} (${cards.length})</h4>
            <button type="button" id="pv-add-card" class="btn btn-outline btn-sm">+ Add Section Card</button>
          </div>
          <p class="metric-sub" style="margin-bottom:10px;">Each card renders cleanly inside <code>.${escapeHtml(cfg.cardClass)}</code> with its semantic SVG icon and supports <code>&lt;p&gt;</code>, <code>&lt;ul&gt;&lt;li&gt;</code>, and <code>&lt;div class="${escapeHtml(cfg.highlightClass)}"&gt;</code>.</p>
          <div id="pv-cards-list" style="display:flex; flex-direction:column; gap:12px;">
            ${cards.map((c, idx) => renderPolicyCard(c, idx, cfg.highlightClass)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 3: Status & SEO -->
      <div class="pkg-tab-pane" data-pane="seo">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Page Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="pv-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="pv-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || cfg.defaultCanonical)}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="pv-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="pv-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="pv-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="${escapeHtml(cfg.routePath)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live ${escapeHtml(cfg.routePath)} &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="pv-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="pv-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync ${escapeHtml(cfg.routePath)}</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('pv-cancel-btn').addEventListener('click', closeModal);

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
  bindLive('pv-hero-title', 'pv-hero-title-prev');
  bindLive('pv-hero-sub', 'pv-hero-sub-prev');
  bindLive('pv-hero-upd', 'pv-hero-upd-prev');

  document.getElementById('pv-add-card').addEventListener('click', () => {
    const list = document.getElementById('pv-cards-list');
    const count = list.querySelectorAll('[data-pv-card]').length;
    list.insertAdjacentHTML('beforeend', renderPolicyCard({}, count, cfg.highlightClass));
    list.lastElementChild?.querySelector('.pv-del-card')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-pv-card]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.pv-del-card').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-pv-card]')?.remove());
  });

  document.getElementById('privacy-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('pv-err');
    const saveBtn = document.getElementById('pv-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();

    try {
      const sectionsJson = {
        hero: {
          title: val('pv-hero-title'),
          subtitle: val('pv-hero-sub'),
          lastUpdated: val('pv-hero-upd')
        },
        cards: Array.from(bodyEl.querySelectorAll('[data-pv-card]')).map((el) => ({
          title: el.querySelector('[data-k="title"]').value.trim(),
          bodyHtml: el.querySelector('[data-k="bodyHtml"]').value.trim()
        })).filter((c) => c.title)
      };

      const payload = {
        title: val('pv-hero-title') || page.title,
        status: document.getElementById('pv-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('pv-seo-title') || undefined,
          metaDescription: val('pv-seo-desc') || null,
          canonicalUrl: val('pv-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast(`${cfg.saveLabel} page saved successfully.`, 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = `Save & Sync ${cfg.routePath}`;
    }
  });
}

export function openPrivacyPageModal(page, opts) {
  return openPolicyDocumentModal(page, opts, {
    modalTitle: 'Visual Privacy Policy Builder',
    routePath: '/privacy-policy',
    defaultCanonical: 'https://www.igloohimalayatreks.com/privacy-policy',
    heroSectionTitle: 'Privacy Policy Hero Banner Preview',
    cardsTabLabel: 'Policy Cards',
    cardsSectionTitle: 'Privacy Policy Cards',
    cardClass: 'privacy-card',
    highlightClass: 'privacy-highlight-box',
    saveLabel: 'Privacy Policy'
  });
}

export function openTermsPageModal(page, opts) {
  return openPolicyDocumentModal(page, opts, {
    modalTitle: 'Visual Terms & Conditions Builder',
    routePath: '/terms-and-conditions',
    defaultCanonical: 'https://www.igloohimalayatreks.com/terms-and-conditions',
    heroSectionTitle: 'Terms & Conditions Hero Banner Preview',
    cardsTabLabel: 'Clause Cards',
    cardsSectionTitle: 'Terms & Conditions Clauses',
    cardClass: 'terms-card',
    highlightClass: 'terms-highlight-box',
    saveLabel: 'Terms & Conditions'
  });
}
