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

function renderOptionRow(opt = {}) {
  return `
    <div class="admin-custom-opt-row" data-cp-opt>
      <input type="text" data-k="value" value="${escapeHtml(opt.value || '')}" placeholder="slug/value" style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px; font-family:monospace; font-size:0.78rem;">
      <input type="text" data-k="label" value="${escapeHtml(opt.label || '')}" placeholder="Option display text..." style="padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.84rem;">
      <button type="button" class="btn btn-outline btn-sm cp-del-opt" style="color:#DC2626; border-color:#FECACA; padding:4px 8px;">&times;</button>
    </div>`;
}

function renderSelectBuilder({ groupKey, title, labelId, labelVal, options }) {
  return `
    <div class="admin-about-trust-card" data-cp-select-group="${escapeHtml(groupKey)}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
        <strong style="font-size:0.84rem; color:#0E3458;">${escapeHtml(title)}</strong>
        <button type="button" class="btn btn-outline btn-sm cp-add-opt">+ Add Option</button>
      </div>
      <div class="form-field" style="margin-bottom:6px;">
        <label style="font-size:0.72rem;">Dropdown Field Label</label>
        <input id="${escapeHtml(labelId)}" type="text" value="${escapeHtml(labelVal || '')}">
      </div>
      <div class="cp-opt-list" style="display:flex; flex-direction:column; gap:6px;">
        ${arr(options).map((o) => renderOptionRow(o)).join('')}
      </div>
    </div>`;
}

export function openCustomPlanPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const form = sec.formCard || {};
  const why = sec.whyCard || {};
  const wa = sec.whatsappCard || {};

  document.getElementById('phase2-modal-title').textContent = 'Visual Custom Trip Builder Editor — /custom-plan';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="custom-plan-editor-form" class="pkg-editor-shell">
      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Form Header</button>
        <button type="button" class="pkg-tab-btn" data-tab="steps">2. Form Steps &amp; Dropdowns</button>
        <button type="button" class="pkg-tab-btn" data-tab="sidebar">3. Why Custom &amp; WhatsApp Sidebar</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">4. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Form Header -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Custom Plan Hero Banner Preview</h4></div>
          <div class="admin-custom-hero-preview">
            <span class="admin-custom-pill-preview" id="cp-hero-pill-prev">${escapeHtml(hero.pill || '')}</span>
            <h3 id="cp-hero-title-prev" style="margin:0 0 6px; font-size:1.4rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
            <p id="cp-hero-desc-prev" style="margin:0 auto; max-width:640px; font-size:0.86rem; color:#CBD5E1; line-height:1.5;">${escapeHtml(hero.desc || '')}</p>
          </div>
          <div class="form-row-2">
            <div class="form-field"><label>Copper Eyebrow Pill</label><input id="cp-hero-pill" type="text" value="${escapeHtml(hero.pill || '')}"></div>
            <div class="form-field"><label>Main Headline (H1) *</label><input id="cp-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Subtitle Description</label><textarea id="cp-hero-desc" rows="2">${escapeHtml(hero.desc || '')}</textarea></div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Step-by-Step Form Header &amp; Submit CTA</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Alpine Badge</label><input id="cp-fm-badge" type="text" value="${escapeHtml(form.badge || '')}"></div>
            <div class="form-field"><label>Form Heading (H2)</label><input id="cp-fm-title" type="text" value="${escapeHtml(form.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Form Intro Paragraph</label><textarea id="cp-fm-desc" rows="2">${escapeHtml(form.desc || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Step 3 Heading</label><input id="cp-fm-step3" type="text" value="${escapeHtml(form.step3Heading || 'Contact Information')}"></div>
            <div class="form-field"><label>Submit Button Label</label><input id="cp-fm-submit" type="text" value="${escapeHtml(form.submitLabel || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Notes Field Label</label><input id="cp-fm-noteslbl" type="text" value="${escapeHtml(form.notesLabel || '')}"></div>
            <div class="form-field"><label>Notes Placeholder Text</label><input id="cp-fm-notesph" type="text" value="${escapeHtml(form.notesPlaceholder || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 2: Form Steps & Dropdown Options -->
      <div class="pkg-tab-pane" data-pane="steps">
        <div class="admin-custom-step-card">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <span class="admin-custom-step-badge">1</span>
            <input id="cp-fm-step1" type="text" value="${escapeHtml(form.step1Heading || 'Target Region & Route')}" style="font-weight:800; color:#0E3458; padding:6px 10px; border:1px solid #CBD5E1; border-radius:8px; min-width:260px;">
          </div>
          <div class="form-row-2">
            ${renderSelectBuilder({ groupKey: 'regions', title: 'Preferred Region Options', labelId: 'cp-lbl-region', labelVal: form.regionLabel, options: form.regions })}
            ${renderSelectBuilder({ groupKey: 'durations', title: 'Ideal Trip Length Options', labelId: 'cp-lbl-duration', labelVal: form.durationLabel, options: form.durations })}
          </div>
        </div>

        <div class="admin-custom-step-card">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <span class="admin-custom-step-badge">2</span>
            <input id="cp-fm-step2" type="text" value="${escapeHtml(form.step2Heading || 'Style & Preferences')}" style="font-weight:800; color:#0E3458; padding:6px 10px; border:1px solid #CBD5E1; border-radius:8px; min-width:260px;">
          </div>
          <div class="form-row-2" style="margin-bottom:10px;">
            ${renderSelectBuilder({ groupKey: 'accommodations', title: 'Accommodation Style Options', labelId: 'cp-lbl-acc', labelVal: form.accLabel, options: form.accommodations })}
            ${renderSelectBuilder({ groupKey: 'helicopters', title: 'Helicopter Option Choices', labelId: 'cp-lbl-heli', labelVal: form.heliLabel, options: form.helicopters })}
          </div>
          <div class="form-row-2">
            ${renderSelectBuilder({ groupKey: 'paces', title: 'Preferred Trekking Pace Options', labelId: 'cp-lbl-pace', labelVal: form.paceLabel, options: form.paces })}
            <div class="admin-about-trust-card">
              <strong style="font-size:0.84rem; color:#0E3458; margin-bottom:4px;">Group Size Input Settings</strong>
              <div class="form-field"><label>Field Label</label><input id="cp-lbl-trav" type="text" value="${escapeHtml(form.travelersLabel || 'Group Size')}"></div>
              <div class="form-row-2">
                <div class="form-field"><label>Default Travelers</label><input id="cp-trav-def" type="number" min="1" max="50" value="${escapeHtml(form.defaultTravelers || 2)}"></div>
                <div class="form-field"><label>Max Travelers</label><input id="cp-trav-max" type="number" min="1" max="100" value="${escapeHtml(form.maxTravelers || 25)}"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: Sidebar Why Custom & WhatsApp Card -->
      <div class="pkg-tab-pane" data-pane="sidebar">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>03. Sidebar Value Card ("Why Tailor-Make Your Trek?")</h4></div>
          <div class="form-field" style="margin-bottom:10px;"><label>Card Title (H3)</label><input id="cp-why-title" type="text" value="${escapeHtml(why.title || '')}"></div>
          <div class="form-row-2">
            ${arr(why.items).map((it, idx) => `
              <div class="admin-about-trust-card" data-cp-why-item>
                <div style="font-size:0.72rem; font-weight:800; color:#1A96C8; text-transform:uppercase;">Benefit #${idx + 1}</div>
                <input type="text" data-k="boldTitle" value="${escapeHtml(it.boldTitle || '')}" placeholder="Bold lead-in title..." style="font-weight:700;">
                <textarea data-k="desc" rows="2" placeholder="Description..." style="padding:6px 8px; border:1px solid #E2E8F0; border-radius:6px;">${escapeHtml(it.desc || '')}</textarea>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Direct WhatsApp Consultation Card</h4></div>
          <div class="admin-custom-wa-mirror">
            <div class="form-row-2">
              <div class="form-field"><label>Badge Label</label><input id="cp-wa-badge" type="text" value="${escapeHtml(wa.badge || '')}"></div>
              <div class="form-field"><label>Card Title (H4)</label><input id="cp-wa-title" type="text" value="${escapeHtml(wa.title || '')}"></div>
            </div>
            <div class="form-field" style="margin-top:8px;"><label>Card Description</label><textarea id="cp-wa-desc" rows="2">${escapeHtml(wa.desc || '')}</textarea></div>
            <div class="form-row-2" style="margin-top:8px;">
              <div class="form-field"><label>Button Label</label><input id="cp-wa-lbl" type="text" value="${escapeHtml(wa.buttonLabel || '')}"></div>
              <div class="form-field"><label>WhatsApp URL</label><input id="cp-wa-href" type="url" value="${escapeHtml(wa.whatsappHref || '')}"></div>
            </div>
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
              <select id="cp-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="cp-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/custom-plan')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="cp-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="cp-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="cp-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/custom-plan" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live /custom-plan &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="cp-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="cp-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /custom-plan</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('cp-cancel-btn').addEventListener('click', closeModal);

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
  bindLive('cp-hero-pill', 'cp-hero-pill-prev');
  bindLive('cp-hero-title', 'cp-hero-title-prev');
  bindLive('cp-hero-desc', 'cp-hero-desc-prev');

  // Option repeaters
  bodyEl.querySelectorAll('.cp-add-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.closest('[data-cp-select-group]');
      const list = group && group.querySelector('.cp-opt-list');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', renderOptionRow({}));
      const last = list.lastElementChild;
      if (last) {
        const del = last.querySelector('.cp-del-opt');
        if (del) del.addEventListener('click', () => last.remove());
      }
    });
  });
  bodyEl.querySelectorAll('.cp-del-opt').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-cp-opt]')?.remove());
  });

  // Submit handler
  document.getElementById('custom-plan-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('cp-err');
    const saveBtn = document.getElementById('cp-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const readOptions = (groupKey, prevList) => {
      const box = bodyEl.querySelector(`[data-cp-select-group="${groupKey}"]`);
      if (!box) return arr(prevList);
      return Array.from(box.querySelectorAll('[data-cp-opt]'))
        .map((row, idx) => ({
          value: row.querySelector('[data-k="value"]').value.trim(),
          label: row.querySelector('[data-k="label"]').value.trim(),
          selected: Boolean(arr(prevList)[idx] && arr(prevList)[idx].selected)
        }))
        .filter((o) => o.label || o.value);
    };

    try {
      const sectionsJson = {
        hero: {
          pill: val('cp-hero-pill'),
          title: val('cp-hero-title'),
          desc: val('cp-hero-desc')
        },
        formCard: {
          badge: val('cp-fm-badge'),
          title: val('cp-fm-title'),
          desc: val('cp-fm-desc'),
          step1Heading: val('cp-fm-step1'),
          step2Heading: val('cp-fm-step2'),
          step3Heading: val('cp-fm-step3'),
          regionLabel: val('cp-lbl-region'),
          regions: readOptions('regions', form.regions),
          durationLabel: val('cp-lbl-duration'),
          durations: readOptions('durations', form.durations),
          accLabel: val('cp-lbl-acc'),
          accommodations: readOptions('accommodations', form.accommodations),
          heliLabel: val('cp-lbl-heli'),
          helicopters: readOptions('helicopters', form.helicopters),
          paceLabel: val('cp-lbl-pace'),
          paces: readOptions('paces', form.paces),
          travelersLabel: val('cp-lbl-trav'),
          defaultTravelers: Number(val('cp-trav-def') || 2),
          maxTravelers: Number(val('cp-trav-max') || 25),
          notesLabel: val('cp-fm-noteslbl'),
          notesPlaceholder: val('cp-fm-notesph'),
          submitLabel: val('cp-fm-submit')
        },
        whyCard: {
          title: val('cp-why-title'),
          items: Array.from(bodyEl.querySelectorAll('[data-cp-why-item]')).map((el) => ({
            boldTitle: el.querySelector('[data-k="boldTitle"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((it) => it.boldTitle || it.desc)
        },
        whatsappCard: {
          badge: val('cp-wa-badge'),
          title: val('cp-wa-title'),
          desc: val('cp-wa-desc'),
          buttonLabel: val('cp-wa-lbl'),
          whatsappHref: val('cp-wa-href')
        }
      };

      const payload = {
        title: val('cp-hero-title') || page.title,
        status: document.getElementById('cp-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('cp-seo-title') || undefined,
          metaDescription: val('cp-seo-desc') || null,
          canonicalUrl: val('cp-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Custom Plan page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /custom-plan';
    }
  });
}
