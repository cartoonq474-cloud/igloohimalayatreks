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

function renderGearItemRow(it = {}) {
  const badgeVal = it.badgeLabel || 'Essential';
  const presets = ['Essential', 'Recommended', 'Optional', 'Provided by Us!'];
  const opts = presets.includes(badgeVal) ? presets : [...presets, badgeVal];
  return `
    <div class="admin-eq-item-row" data-eq-item>
      <div style="display:grid; grid-template-columns:minmax(0,1fr) 170px auto; gap:8px; align-items:center;">
        <input type="text" data-k="title" value="${escapeHtml(it.title || '')}" placeholder="Gear item name..." style="font-weight:700; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px;">
        <select data-k="badgeLabel" style="padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem; font-weight:600;">
          ${opts.map((o) => `<option value="${escapeHtml(o)}" ${o === badgeVal ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-outline btn-sm eq-del-item" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="descHtml" rows="2" placeholder="Description & Sherpa packing advice (HTML supported)..." style="width:100%; padding:6px 9px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.83rem;">${escapeHtml(it.descHtml || '')}</textarea>
    </div>`;
}

function renderRentalRow(r = {}) {
  return `
    <div class="admin-eq-rental-row" data-eq-rental>
      <input type="text" data-k="item" value="${escapeHtml(r.item || '')}" placeholder="Gear item..." style="font-weight:700; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <input type="text" data-k="action" value="${escapeHtml(r.action || 'Rent')}" placeholder="Rent / Buy" style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <select data-k="actionColor" style="padding:5px 6px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.78rem;">
        <option value="#1A96C8" ${(r.actionColor || '#1A96C8').toUpperCase() === '#1A96C8' ? 'selected' : ''}>Blue (Rent)</option>
        <option value="#2C82C9" ${(r.actionColor || '').toUpperCase() === '#2C82C9' ? 'selected' : ''}>Teal (Either)</option>
        <option value="#EF4444" ${(r.actionColor || '').toUpperCase() === '#EF4444' ? 'selected' : ''}>Red (Home)</option>
      </select>
      <input type="text" data-k="rentalRate" value="${escapeHtml(r.rentalRate || '')}" placeholder="NPR 150 - 250..." style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <input type="text" data-k="purchasePrice" value="${escapeHtml(r.purchasePrice || '')}" placeholder="Thamel price..." style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <button type="button" class="btn btn-outline btn-sm eq-del-rental" style="color:#DC2626; border-color:#FECACA; padding:4px 8px;">&times;</button>
    </div>`;
}

function renderRelatedRow(r = {}) {
  return `
    <div style="display:grid; grid-template-columns:1fr 1fr auto; gap:8px; align-items:center;" data-eq-related>
      <input type="text" data-k="label" value="${escapeHtml(r.label || '')}" placeholder="→ Guide Name" style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <input type="text" data-k="href" value="${escapeHtml(r.href || '')}" placeholder="../recommended-medical-kit/" style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
      <button type="button" class="btn btn-outline btn-sm eq-del-related" style="color:#DC2626; border-color:#FECACA; padding:4px 8px;">&times;</button>
    </div>`;
}

export function openEquipmentPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const prog = sec.progress || {};
  const cats = arr(sec.categories);
  const rg = sec.rentalGuide || {};
  const sb = sec.sidebar || {};

  const totalItems = cats.reduce((acc, c) => acc + arr(c.items).length, 0);

  document.getElementById('phase2-modal-title').textContent = 'Visual Equipment Checklist Builder — /equipment-checklist/';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="equipment-page-editor-form" class="pkg-editor-shell">
      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Progress Tracker</button>
        <button type="button" class="pkg-tab-btn" data-tab="gear">2. Gear Categories (${totalItems} Items)</button>
        <button type="button" class="pkg-tab-btn" data-tab="rental">3. Rental Table &amp; Sidebar</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">4. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Progress Bar -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Guide Hero Banner Preview</h4></div>
          <div class="admin-eq-hero-preview">
            <span class="badge badge-alpine" id="eq-hero-badge-prev" style="display:inline-block; margin-bottom:6px; background:rgba(255,255,255,0.16); color:#fff; padding:3px 10px; border-radius:999px; font-size:0.72rem; font-weight:700;">${escapeHtml(hero.badge || '')}</span>
            <h3 id="eq-hero-title-prev" style="margin:0 0 6px; font-size:1.35rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
            <p id="eq-hero-desc-prev" style="margin:0 0 10px; font-size:0.86rem; color:#CBD5E1; line-height:1.5;">${escapeHtml(hero.desc || '')}</p>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              ${arr(hero.chips).map((c) => `<span class="admin-contact-pill-preview">${escapeHtml(c.label || '')}</span>`).join('')}
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field"><label>Alpine Badge</label><input id="eq-hero-badge" type="text" value="${escapeHtml(hero.badge || '')}"></div>
            <div class="form-field"><label>Main Headline (H1) *</label><input id="eq-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Description</label><textarea id="eq-hero-desc" rows="2">${escapeHtml(hero.desc || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            ${arr(hero.chips).map((c, idx) => `
              <div class="form-field" data-eq-chip>
                <label>Meta Chip #${idx + 1}</label>
                <input type="text" data-k="label" value="${escapeHtml(c.label || '')}">
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Packing Progress Bar Header</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Tracker Heading</label><input id="eq-prog-title" type="text" value="${escapeHtml(prog.title || 'Your Packing Progress')}"></div>
            <div class="form-field"><label>Reset Button Label</label><input id="eq-prog-reset" type="text" value="${escapeHtml(prog.resetLabel || 'Reset All')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 2: Gear Categories & Items -->
      <div class="pkg-tab-pane" data-pane="gear">
        <div id="eq-cats-wrap">
          ${cats.map((cat) => `
            <div class="admin-eq-cat-card" data-eq-cat="${escapeHtml(cat.id || '')}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                <input type="text" data-k="catTitle" value="${escapeHtml(cat.title || '')}" style="font-weight:800; color:#0E3458; font-size:0.95rem; padding:6px 10px; border:1px solid #CBD5E1; border-radius:8px; flex:1; min-width:240px;">
                <input type="text" data-k="catBadge" value="${escapeHtml(cat.badgeLabel || 'Essential')}" style="width:130px; padding:6px 9px; border:1px solid #CBD5E1; border-radius:8px; font-size:0.82rem; font-weight:700;">
                <button type="button" class="btn btn-outline btn-sm eq-add-item">+ Add Gear Item</button>
              </div>
              <div class="form-field" style="margin-bottom:8px;">
                <label style="font-size:0.72rem;">Category Intro Note (optional)</label>
                <input type="text" data-k="catIntro" value="${escapeHtml(cat.intro || '')}" placeholder="Optional intro paragraph above checklist items...">
              </div>
              <div class="eq-items-list" style="display:flex; flex-direction:column; gap:8px;">
                ${arr(cat.items).map((it) => renderGearItemRow(it)).join('')}
              </div>
            </div>`).join('')}
        </div>
      </div>

      <!-- TAB 3: Thamel Rental Guide & Sidebar -->
      <div class="pkg-tab-pane" data-pane="rental">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>03. Buying vs Renting Gear in Thamel</h4>
            <button type="button" id="eq-add-rental" class="btn btn-outline btn-sm">+ Add Row</button>
          </div>
          <div class="form-field"><label>Section Heading (H3)</label><input id="eq-rg-title" type="text" value="${escapeHtml(rg.title || '')}"></div>
          <div class="form-field" style="margin-top:8px;"><label>Intro Paragraph</label><textarea id="eq-rg-intro" rows="2">${escapeHtml(rg.intro || '')}</textarea></div>
          <div id="eq-rental-list" style="display:flex; flex-direction:column; gap:8px; margin:10px 0;">
            ${arr(rg.rows).map((r) => renderRentalRow(r)).join('')}
          </div>
          <div class="form-field"><label>Guide Inspection Tip (bottom italicized note)</label><textarea id="eq-rg-tip" rows="2">${escapeHtml(rg.tip || '')}</textarea></div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Sticky Sidebar Navigator &amp; Related Guides</h4></div>
          <div class="form-field" style="margin-bottom:8px;"><label>Sidebar Heading</label><input id="eq-sb-title" type="text" value="${escapeHtml(sb.navTitle || 'Checklist Categories')}"></div>
          <div class="admin-about-trust-grid" style="grid-template-columns:repeat(3, minmax(0,1fr)); margin-bottom:12px;">
            ${arr(sb.navLinks).map((lnk) => `
              <div class="admin-about-trust-card" data-eq-sblink>
                <input type="text" data-k="label" value="${escapeHtml(lnk.label || '')}" placeholder="Nav label">
                <input type="text" data-k="href" value="${escapeHtml(lnk.href || '')}" placeholder="#anchor">
              </div>`).join('')}
          </div>
          <div class="pkg-section-head">
            <h4>Related Guides Links</h4>
            <button type="button" id="eq-add-related" class="btn btn-outline btn-sm">+ Add Link</button>
          </div>
          <div class="form-field" style="margin-bottom:8px;"><label>Related Guides Heading</label><input id="eq-sb-reltitle" type="text" value="${escapeHtml(sb.relatedTitle || 'Related Guides')}"></div>
          <div id="eq-related-list" style="display:flex; flex-direction:column; gap:6px;">
            ${arr(sb.relatedLinks).map((r) => renderRelatedRow(r)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 4: Status & SEO -->
      <div class="pkg-tab-pane" data-pane="seo">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Page Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="eq-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="eq-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/equipment-checklist')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="eq-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="eq-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="eq-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/equipment-checklist/" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live /equipment-checklist/ &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="eq-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="eq-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /equipment-checklist/</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('eq-cancel-btn').addEventListener('click', closeModal);

  // Tabs
  bodyEl.querySelectorAll('.pkg-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      bodyEl.querySelectorAll('.pkg-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      bodyEl.querySelectorAll('.pkg-tab-pane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  // Live Hero preview
  const bindLive = (id, targetId) => {
    const inp = document.getElementById(id);
    const out = document.getElementById(targetId);
    if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
  };
  bindLive('eq-hero-badge', 'eq-hero-badge-prev');
  bindLive('eq-hero-title', 'eq-hero-title-prev');
  bindLive('eq-hero-desc', 'eq-hero-desc-prev');

  // Wire Repeaters
  bodyEl.querySelectorAll('.eq-add-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('[data-eq-cat]');
      const list = card && card.querySelector('.eq-items-list');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', renderGearItemRow({ badgeLabel: 'Essential' }));
      list.lastElementChild?.querySelector('.eq-del-item')?.addEventListener('click', (ev) => {
        ev.currentTarget.closest('[data-eq-item]')?.remove();
      });
    });
  });
  bodyEl.querySelectorAll('.eq-del-item').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-eq-item]')?.remove());
  });

  document.getElementById('eq-add-rental').addEventListener('click', () => {
    const list = document.getElementById('eq-rental-list');
    list.insertAdjacentHTML('beforeend', renderRentalRow({}));
    list.lastElementChild?.querySelector('.eq-del-rental')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-eq-rental]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.eq-del-rental').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-eq-rental]')?.remove());
  });

  document.getElementById('eq-add-related').addEventListener('click', () => {
    const list = document.getElementById('eq-related-list');
    list.insertAdjacentHTML('beforeend', renderRelatedRow({}));
    list.lastElementChild?.querySelector('.eq-del-related')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-eq-related]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.eq-del-related').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-eq-related]')?.remove());
  });

  // Save handler
  document.getElementById('equipment-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('eq-err');
    const saveBtn = document.getElementById('eq-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const badgeClassFor = (lbl) => {
      const s = String(lbl || '').toLowerCase();
      if (s.includes('recommended')) return 'badge-recommended';
      if (s.includes('optional')) return 'badge-optional';
      return 'badge-essential';
    };

    try {
      const sectionsJson = {
        hero: {
          badge: val('eq-hero-badge'),
          title: val('eq-hero-title'),
          desc: val('eq-hero-desc'),
          chips: Array.from(bodyEl.querySelectorAll('[data-eq-chip]')).map((el) => ({
            label: el.querySelector('[data-k="label"]').value.trim()
          })).filter((c) => c.label)
        },
        progress: {
          title: val('eq-prog-title'),
          resetLabel: val('eq-prog-reset')
        },
        categories: Array.from(bodyEl.querySelectorAll('[data-eq-cat]')).map((catEl) => ({
          id: catEl.getAttribute('data-eq-cat'),
          title: catEl.querySelector('[data-k="catTitle"]').value.trim(),
          badgeLabel: catEl.querySelector('[data-k="catBadge"]').value.trim() || 'Essential',
          intro: catEl.querySelector('[data-k="catIntro"]').value.trim(),
          items: Array.from(catEl.querySelectorAll('[data-eq-item]')).map((itEl) => {
            const badgeLabel = itEl.querySelector('[data-k="badgeLabel"]').value.trim();
            return {
              title: itEl.querySelector('[data-k="title"]').value.trim(),
              badgeLabel,
              badgeClass: badgeClassFor(badgeLabel),
              descHtml: itEl.querySelector('[data-k="descHtml"]').value.trim()
            };
          }).filter((it) => it.title)
        })),
        rentalGuide: {
          title: val('eq-rg-title'),
          intro: val('eq-rg-intro'),
          rows: Array.from(bodyEl.querySelectorAll('[data-eq-rental]')).map((row) => ({
            item: row.querySelector('[data-k="item"]').value.trim(),
            action: row.querySelector('[data-k="action"]').value.trim(),
            actionColor: row.querySelector('[data-k="actionColor"]').value,
            rentalRate: row.querySelector('[data-k="rentalRate"]').value.trim(),
            purchasePrice: row.querySelector('[data-k="purchasePrice"]').value.trim()
          })).filter((r) => r.item),
          tip: val('eq-rg-tip')
        },
        sidebar: {
          navTitle: val('eq-sb-title'),
          navLinks: Array.from(bodyEl.querySelectorAll('[data-eq-sblink]')).map((el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((l) => l.label),
          relatedTitle: val('eq-sb-reltitle'),
          relatedLinks: Array.from(bodyEl.querySelectorAll('[data-eq-related]')).map((el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((l) => l.label)
        }
      };

      const payload = {
        title: val('eq-hero-title') || page.title,
        status: document.getElementById('eq-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('eq-seo-title') || undefined,
          metaDescription: val('eq-seo-desc') || null,
          canonicalUrl: val('eq-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Equipment Checklist page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /equipment-checklist/';
    }
  });
}
