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

function renderMatrixRow(r = {}) {
  return `
    <div class="admin-legal-matrix-row" data-lg-mxrow>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr auto; gap:8px; align-items:center;">
        <input type="text" data-k="authority" value="${escapeHtml(r.authority || '')}" placeholder="Statutory Authority" style="font-weight:700; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
        <input type="text" data-k="licenseNumber" value="${escapeHtml(r.licenseNumber || '')}" placeholder="License / Reg No." style="font-weight:700; color:#1A96C8; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
        <input type="text" data-k="status" value="${escapeHtml(r.status || 'Active & Verified')}" placeholder="Status Pill" style="padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm lg-del-mx" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <div class="form-row-3">
        <input type="text" data-k="subAuthority" value="${escapeHtml(r.subAuthority || '')}" placeholder="Ministry / Department" style="padding:5px 8px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.82rem;">
        <input type="text" data-k="scope" value="${escapeHtml(r.scope || '')}" placeholder="Authorized Scope" style="padding:5px 8px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.82rem;">
        <input type="text" data-k="validity" value="${escapeHtml(r.validity || '')}" placeholder="Term & Validity" style="padding:5px 8px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.82rem;">
      </div>
    </div>`;
}

function renderLegalFaqRow(it = {}) {
  return `
    <div class="admin-faq-card" data-lg-faq>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <input type="text" data-k="question" value="${escapeHtml(it.question || '')}" placeholder="Question..." style="flex:1; font-weight:700; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm lg-del-faq" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="answerHtml" rows="3" placeholder="Answer (HTML supported)..." style="width:100%; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.85rem;">${escapeHtml(it.answerHtml || it.answer || '')}</textarea>
    </div>`;
}

function attachLegalMediaPicker(bodyEl, targetId, previewId) {
  const host = bodyEl.querySelector('#legal-media-picker-box');
  if (!host) return;
  mountMediaPicker(host, {
    title: 'Select Certificate Scan / Photo from Media Library',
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

export function openLegalPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const matrix = sec.matrix || {};
  const gallery = sec.gallery || {};
  const protection = sec.protection || {};
  const office = sec.office || {};
  const faqs = sec.faqs || {};

  document.getElementById('phase2-modal-title').textContent = 'Visual Legal Documents & Accreditations Builder — /legal-documents';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="legal-page-editor-form" class="pkg-editor-shell">
      <div id="legal-media-picker-box" class="hidden"></div>

      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Trust Strip</button>
        <button type="button" class="pkg-tab-btn" data-tab="matrix">2. Verification Matrix</button>
        <button type="button" class="pkg-tab-btn" data-tab="gallery">3. Certificate Scans (${arr(gallery.documents).length})</button>
        <button type="button" class="pkg-tab-btn" data-tab="pillars">4. Protection &amp; Office</button>
        <button type="button" class="pkg-tab-btn" data-tab="faqs">5. Legal FAQs &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Trust Strip -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Credentials Hero Banner Preview</h4></div>
          <div class="admin-eq-hero-preview">
            <span class="admin-contact-hero-badge-preview" id="lg-hero-pill-prev">${escapeHtml(hero.pill || '')}</span>
            <h3 id="lg-hero-title-prev" style="margin:0 0 6px; font-size:1.35rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
            <p id="lg-hero-desc-prev" style="margin:0; font-size:0.86rem; color:#CBD5E1; line-height:1.5;">${escapeHtml(hero.desc || '')}</p>
          </div>

          <div class="form-row-2">
            <div class="form-field"><label>Shield Badge Pill</label><input id="lg-hero-pill" type="text" value="${escapeHtml(hero.pill || '')}"></div>
            <div class="form-field"><label>Main Headline (H1) *</label><input id="lg-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Statutory Description</label><textarea id="lg-hero-desc" rows="3">${escapeHtml(hero.desc || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Primary CTA Button Label</label><input id="lg-hero-btn1" type="text" value="${escapeHtml(hero.primaryBtnLabel || '')}"></div>
            <div class="form-field"><label>Secondary CTA Button Label</label><input id="lg-hero-btn2" type="text" value="${escapeHtml(hero.secondaryBtnLabel || '')}"></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Trust Metric Strip (${arr(hero.trustCards).length} Key Registration Numbers)</h4></div>
          <div class="form-row-2">
            ${arr(hero.trustCards).map((tc, i) => `
              <div class="admin-about-trust-card" data-lg-trust>
                <div style="font-size:0.72rem; font-weight:800; color:#64748B;">Metric #${i + 1}</div>
                <input type="text" data-k="number" value="${escapeHtml(tc.number || '')}" style="font-weight:800; color:#1A96C8;">
                <input type="text" data-k="label" value="${escapeHtml(tc.label || '')}">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 2: Verification Matrix -->
      <div class="pkg-tab-pane" data-pane="matrix">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>02. Statutory Verification Matrix Table</h4>
            <button type="button" id="lg-add-mx" class="btn btn-outline btn-sm">+ Add License Row</button>
          </div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Badge</label><input id="lg-mx-badge" type="text" value="${escapeHtml(matrix.badge || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="lg-mx-title" type="text" value="${escapeHtml(matrix.title || '')}"></div>
            <div class="form-field"><label>Intro Text</label><input id="lg-mx-desc" type="text" value="${escapeHtml(matrix.desc || '')}"></div>
          </div>
          <div id="lg-mx-list" style="display:flex; flex-direction:column; gap:8px;">
            ${arr(matrix.rows).map((r) => renderMatrixRow(r)).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 3: Document Scans Gallery -->
      <div class="pkg-tab-pane" data-pane="gallery">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>03. Official Certificate Gallery (${arr(gallery.documents).length} Scans)</h4></div>
          <div class="form-row-3" style="margin-bottom:12px;">
            <div class="form-field"><label>Copper Pill</label><input id="lg-gl-pill" type="text" value="${escapeHtml(gallery.pill || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="lg-gl-title" type="text" value="${escapeHtml(gallery.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="lg-gl-desc" type="text" value="${escapeHtml(gallery.desc || '')}"></div>
          </div>

          <div class="admin-home-cards-4">
            ${arr(gallery.documents).map((doc, idx) => `
              <div class="admin-legal-doc-card" data-lg-doc="${idx}">
                <div style="display:flex; gap:10px; align-items:flex-start;">
                  <img id="lg-doc-prev-${idx}" class="admin-legal-scan-thumb" src="${escapeHtml(previewUrl(doc.imageUrl || ''))}" alt="">
                  <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
                    <div style="display:flex; gap:6px;">
                      <input id="lg-doc-img-${idx}" type="text" data-k="imageUrl" value="${escapeHtml(doc.imageUrl || '')}" style="flex:1; padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                      <button type="button" class="btn btn-outline btn-sm lg-pick-media" data-target="lg-doc-img-${idx}" data-preview="lg-doc-prev-${idx}">Media</button>
                    </div>
                    <div class="form-row-2">
                      <input type="text" data-k="thumbBadge" value="${escapeHtml(doc.thumbBadge || '')}" placeholder="Corner badge" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                      <input type="text" data-k="authorityTag" value="${escapeHtml(doc.authorityTag || '')}" placeholder="Authority tag" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                    </div>
                    <input type="text" data-k="title" value="${escapeHtml(doc.title || '')}" placeholder="Certificate title" style="font-weight:700; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                  </div>
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  ${arr(doc.metaItems).map((m, mi) => `
                    <div data-lg-docmeta="${mi}" style="display:flex; gap:4px;">
                      <input type="text" data-k="label" value="${escapeHtml(m.label || '')}" style="width:45%; font-size:0.76rem; padding:4px 6px; border:1px solid #E2E8F0; border-radius:5px; color:#64748B;">
                      <input type="text" data-k="val" value="${escapeHtml(m.val || '')}" style="flex:1; font-size:0.78rem; font-weight:600; padding:4px 6px; border:1px solid #CBD5E1; border-radius:5px;">
                    </div>`).join('')}
                </div>

                <textarea data-k="summary" rows="2" placeholder="Card summary..." style="width:100%; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.82rem;">${escapeHtml(doc.summary || '')}</textarea>

                <details style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:6px 10px;">
                  <summary style="cursor:pointer; font-size:0.78rem; font-weight:700; color:#0E3458;">Lightbox Modal Metadata</summary>
                  <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
                    <input type="text" data-k="modalTitle" value="${escapeHtml(doc.modalTitle || '')}" placeholder="Modal Full Title" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                    <input type="text" data-k="modalAuthority" value="${escapeHtml(doc.modalAuthority || '')}" placeholder="Full Authority" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                    <div class="form-row-2">
                      <input type="text" data-k="modalNum" value="${escapeHtml(doc.modalNum || '')}" placeholder="License Number" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                      <input type="text" data-k="modalValid" value="${escapeHtml(doc.modalValid || '')}" placeholder="Validity Term" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                    </div>
                    <textarea data-k="modalDesc" rows="2" placeholder="Modal detailed description..." style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">${escapeHtml(doc.modalDesc || '')}</textarea>
                    <input type="text" data-k="buttonLabel" value="${escapeHtml(doc.buttonLabel || 'Inspect Full Certificate')}" placeholder="Inspect Button Label" style="padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
                  </div>
                </details>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 4: Consumer Protection Pillars & Office Lounge -->
      <div class="pkg-tab-pane" data-pane="pillars">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Why Legal Registration Protects Your Trek (${arr(protection.pillars).length} Pillars)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Badge</label><input id="lg-pr-badge" type="text" value="${escapeHtml(protection.badge || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="lg-pr-title" type="text" value="${escapeHtml(protection.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="lg-pr-desc" type="text" value="${escapeHtml(protection.desc || '')}"></div>
          </div>
          <div class="form-row-2">
            ${arr(protection.pillars).map((p) => `
              <div class="admin-about-trust-card" data-lg-pillar>
                <input type="text" data-k="title" value="${escapeHtml(p.title || '')}" style="font-weight:700;">
                <textarea data-k="desc" rows="3">${escapeHtml(p.desc || '')}</textarea>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>05. Physical Kathmandu Headquarters &amp; Verification Lounge</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Copper Pill</label><input id="lg-of-pill" type="text" value="${escapeHtml(office.pill || '')}"></div>
            <div class="form-field"><label>Heading (H2)</label><input id="lg-of-title" type="text" value="${escapeHtml(office.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Description</label><textarea id="lg-of-desc" rows="2">${escapeHtml(office.desc || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Registered Physical Address</label><input id="lg-of-addr" type="text" value="${escapeHtml(office.address || '')}"></div>
            <div class="form-field"><label>Direct Phone / WhatsApp</label><input id="lg-of-wadisp" type="text" value="${escapeHtml(office.whatsappDisplay || '')}"></div>
            <div class="form-field"><label>WhatsApp URL</label><input id="lg-of-waurl" type="url" value="${escapeHtml(office.whatsappUrl || '')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Office Hours</label><input id="lg-of-hours" type="text" value="${escapeHtml(office.hours || '')}"></div>
            <div class="form-field"><label>Directions Button</label><input id="lg-of-dirbtn" type="text" value="${escapeHtml(office.directionsLabel || '')}"></div>
            <div class="form-field"><label>Briefing Button</label><input id="lg-of-schbtn" type="text" value="${escapeHtml(office.scheduleLabel || '')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field">
              <label>Office Lounge Image</label>
              <div style="display:flex; gap:6px; align-items:center;">
                <img id="lg-of-prev" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(office.imageUrl || ''))}" alt="">
                <input id="lg-of-img" type="text" value="${escapeHtml(office.imageUrl || '')}" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm lg-pick-media" data-target="lg-of-img" data-preview="lg-of-prev">Media</button>
              </div>
            </div>
            <div class="form-field"><label>Image Overlay Title</label><input id="lg-of-ovtitle" type="text" value="${escapeHtml(office.overlayTitle || '')}"></div>
            <div class="form-field"><label>Image Overlay Subtitle</label><input id="lg-of-ovsub" type="text" value="${escapeHtml(office.overlaySubtitle || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 5: Legal FAQs & SEO -->
      <div class="pkg-tab-pane" data-pane="faqs">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>06. Legal Verification FAQs (${arr(faqs.items).length})</h4>
            <button type="button" id="lg-add-faq" class="btn btn-outline btn-sm">+ Add FAQ</button>
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Badge</label><input id="lg-fq-badge" type="text" value="${escapeHtml(faqs.badge || '')}"></div>
            <div class="form-field"><label>Section Heading (H2)</label><input id="lg-fq-title" type="text" value="${escapeHtml(faqs.title || '')}"></div>
          </div>
          <div id="lg-faq-list" style="display:flex; flex-direction:column; gap:8px;">
            ${arr(faqs.items).map((it) => renderLegalFaqRow(it)).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Page Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="lg-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="lg-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/legal-documents')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="lg-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="lg-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="lg-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/legal-documents" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live /legal-documents &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="lg-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="lg-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /legal-documents</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('lg-cancel-btn').addEventListener('click', closeModal);

  // Tabs
  bodyEl.querySelectorAll('.pkg-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      bodyEl.querySelectorAll('.pkg-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      bodyEl.querySelectorAll('.pkg-tab-pane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  // Live Hero preview
  const bindLive = (id, outId) => {
    const inp = document.getElementById(id);
    const out = document.getElementById(outId);
    if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
  };
  bindLive('lg-hero-pill', 'lg-hero-pill-prev');
  bindLive('lg-hero-title', 'lg-hero-title-prev');
  bindLive('lg-hero-desc', 'lg-hero-desc-prev');

  // Media Picker buttons
  bodyEl.querySelectorAll('.lg-pick-media').forEach((btn) => {
    btn.addEventListener('click', () => {
      attachLegalMediaPicker(bodyEl, btn.getAttribute('data-target'), btn.getAttribute('data-preview'));
    });
  });

  // Matrix repeater
  document.getElementById('lg-add-mx').addEventListener('click', () => {
    const list = document.getElementById('lg-mx-list');
    list.insertAdjacentHTML('beforeend', renderMatrixRow({ status: 'Active & Verified' }));
    list.lastElementChild?.querySelector('.lg-del-mx')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-lg-mxrow]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.lg-del-mx').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-lg-mxrow]')?.remove());
  });

  // FAQ repeater
  document.getElementById('lg-add-faq').addEventListener('click', () => {
    const list = document.getElementById('lg-faq-list');
    list.insertAdjacentHTML('beforeend', renderLegalFaqRow({}));
    list.lastElementChild?.querySelector('.lg-del-faq')?.addEventListener('click', (ev) => {
      ev.currentTarget.closest('[data-lg-faq]')?.remove();
    });
  });
  bodyEl.querySelectorAll('.lg-del-faq').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-lg-faq]')?.remove());
  });

  // Save handler
  document.getElementById('legal-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('lg-err');
    const saveBtn = document.getElementById('lg-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

    try {
      const sectionsJson = {
        hero: {
          pill: val('lg-hero-pill'),
          title: val('lg-hero-title'),
          desc: val('lg-hero-desc'),
          primaryBtnLabel: val('lg-hero-btn1'),
          secondaryBtnLabel: val('lg-hero-btn2'),
          trustCards: readAll('[data-lg-trust]', (el) => ({
            number: el.querySelector('[data-k="number"]').value.trim(),
            label: el.querySelector('[data-k="label"]').value.trim()
          })).filter((tc) => tc.number || tc.label)
        },
        matrix: {
          badge: val('lg-mx-badge'),
          title: val('lg-mx-title'),
          desc: val('lg-mx-desc'),
          rows: readAll('[data-lg-mxrow]', (el) => ({
            authority: el.querySelector('[data-k="authority"]').value.trim(),
            subAuthority: el.querySelector('[data-k="subAuthority"]').value.trim(),
            licenseNumber: el.querySelector('[data-k="licenseNumber"]').value.trim(),
            scope: el.querySelector('[data-k="scope"]').value.trim(),
            validity: el.querySelector('[data-k="validity"]').value.trim(),
            status: el.querySelector('[data-k="status"]').value.trim()
          })).filter((r) => r.authority)
        },
        gallery: {
          pill: val('lg-gl-pill'),
          title: val('lg-gl-title'),
          desc: val('lg-gl-desc'),
          documents: readAll('[data-lg-doc]', (card) => ({
            imageUrl: card.querySelector('[data-k="imageUrl"]').value.trim(),
            thumbBadge: card.querySelector('[data-k="thumbBadge"]').value.trim(),
            authorityTag: card.querySelector('[data-k="authorityTag"]').value.trim(),
            title: card.querySelector('[data-k="title"]').value.trim(),
            summary: card.querySelector('[data-k="summary"]').value.trim(),
            modalTitle: card.querySelector('[data-k="modalTitle"]').value.trim(),
            modalAuthority: card.querySelector('[data-k="modalAuthority"]').value.trim(),
            modalNum: card.querySelector('[data-k="modalNum"]').value.trim(),
            modalValid: card.querySelector('[data-k="modalValid"]').value.trim(),
            modalDesc: card.querySelector('[data-k="modalDesc"]').value.trim(),
            buttonLabel: card.querySelector('[data-k="buttonLabel"]').value.trim(),
            metaItems: Array.from(card.querySelectorAll('[data-lg-docmeta]')).map((m) => ({
              label: m.querySelector('[data-k="label"]').value.trim(),
              val: m.querySelector('[data-k="val"]').value.trim()
            }))
          }))
        },
        protection: {
          badge: val('lg-pr-badge'),
          title: val('lg-pr-title'),
          desc: val('lg-pr-desc'),
          pillars: readAll('[data-lg-pillar]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((p) => p.title)
        },
        office: {
          pill: val('lg-of-pill'),
          title: val('lg-of-title'),
          desc: val('lg-of-desc'),
          address: val('lg-of-addr'),
          whatsappDisplay: val('lg-of-wadisp'),
          whatsappUrl: val('lg-of-waurl'),
          hours: val('lg-of-hours'),
          directionsLabel: val('lg-of-dirbtn'),
          scheduleLabel: val('lg-of-schbtn'),
          imageUrl: val('lg-of-img'),
          overlayTitle: val('lg-of-ovtitle'),
          overlaySubtitle: val('lg-of-ovsub')
        },
        faqs: {
          badge: val('lg-fq-badge'),
          title: val('lg-fq-title'),
          items: readAll('[data-lg-faq]', (el) => ({
            question: el.querySelector('[data-k="question"]').value.trim(),
            answerHtml: el.querySelector('[data-k="answerHtml"]').value.trim()
          })).filter((f) => f.question && f.answerHtml)
        }
      };

      const payload = {
        title: val('lg-hero-title') || page.title,
        status: document.getElementById('lg-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('lg-seo-title') || undefined,
          metaDescription: val('lg-seo-desc') || null,
          canonicalUrl: val('lg-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Legal Documents page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /legal-documents';
    }
  });
}
