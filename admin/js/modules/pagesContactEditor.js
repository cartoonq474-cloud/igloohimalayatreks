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

function renderFaqItemRow(item = {}) {
  return `
    <div class="admin-faq-card" data-ct-faq-item>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <input type="text" data-k="question" value="${escapeHtml(item.question || '')}" placeholder="Question title..." style="flex:1; font-weight:700; padding:7px 10px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm ct-del-faq" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="answerHtml" rows="3" placeholder="Answer (HTML links supported)..." style="width:100%; padding:7px 10px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.86rem;">${escapeHtml(item.answerHtml || item.answer || '')}</textarea>
    </div>`;
}

export function openContactPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const sec = page.sectionsJson || {};
  const seo = page.seo || {};
  const hero = sec.hero || {};
  const formCard = sec.formCard || {};
  const office = sec.officeCard || {};
  const lines = sec.directLinesCard || {};
  const socials = sec.socialsCard || {};
  const mapSec = sec.mapSection || {};
  const faqs = sec.faqs || {};
  const faqCats = arr(faqs.categories);

  document.getElementById('phase2-modal-title').textContent = 'Visual Contact Page Builder — /contact-us/';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="contact-page-editor-form" class="pkg-editor-shell">
      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Quick Pills</button>
        <button type="button" class="pkg-tab-btn" data-tab="form">2. Consultation Form</button>
        <button type="button" class="pkg-tab-btn" data-tab="cards">3. Office, Lines &amp; Socials</button>
        <button type="button" class="pkg-tab-btn" data-tab="map">4. Interactive Map</button>
        <button type="button" class="pkg-tab-btn" data-tab="faqs">5. Categorized FAQs &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Quick Pills -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Contact Hero Banner Preview</h4></div>
          <div class="admin-contact-hero-preview">
            <div class="admin-contact-hero-badge-preview" id="ct-hero-badge-prev">${escapeHtml(hero.badge || '')}</div>
            <h3 id="ct-hero-title-prev" style="margin:0 0 6px; font-size:1.35rem; font-weight:800; color:#fff;">${escapeHtml(hero.title || page.title || '')}</h3>
            <p id="ct-hero-sub-prev" style="margin:0; font-size:0.86rem; color:#CBD5E1; line-height:1.5;">${escapeHtml(hero.subtitle || '')}</p>
            <div class="admin-contact-hero-pills-preview" id="ct-hero-pills-prev">
              ${arr(hero.pills).map((p) => `<span class="admin-contact-pill-preview ${p.isWhatsapp ? 'wa' : ''}">${escapeHtml(p.label || '')}</span>`).join('')}
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field"><label>Hero Pill Badge</label><input id="ct-hero-badge" type="text" value="${escapeHtml(hero.badge || '')}"></div>
            <div class="form-field"><label>Main Headline (H1) *</label><input id="ct-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Subtitle</label><textarea id="ct-hero-sub" rows="2">${escapeHtml(hero.subtitle || '')}</textarea></div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Quick Contact Action Pills (${arr(hero.pills).length})</h4></div>
          <div class="admin-about-trust-grid" style="grid-template-columns:repeat(2, minmax(0,1fr));">
            ${arr(hero.pills).map((p, idx) => `
              <div class="admin-about-trust-card" data-ct-hero-pill>
                <div style="font-size:0.72rem; font-weight:800; color:#64748B; text-transform:uppercase;">Pill #${idx + 1}${p.isWhatsapp ? ' (WhatsApp Highlight)' : ''}</div>
                <input type="text" data-k="label" value="${escapeHtml(p.label || '')}" placeholder="Button label...">
                <input type="text" data-k="href" value="${escapeHtml(p.href || '')}" placeholder="tel: / mailto: / https://...">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 2: Consultation Form Header & Settings -->
      <div class="pkg-tab-pane" data-pane="form">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Direct Consultation Form Card (Left Column)</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Kicker Eyebrow</label><input id="ct-fm-kicker" type="text" value="${escapeHtml(formCard.kicker || '')}"></div>
            <div class="form-field"><label>Form Card Title (H2)</label><input id="ct-fm-title" type="text" value="${escapeHtml(formCard.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <label>Form Description (HTML supported, e.g. &lt;strong&gt;2–4 hours&lt;/strong&gt;)</label>
            <textarea id="ct-fm-desc" rows="3">${escapeHtml(formCard.descHtml || '')}</textarea>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Submit Button Label</label><input id="ct-fm-submit" type="text" value="${escapeHtml(formCard.submitLabel || '')}"></div>
            <div class="form-field"><label>Submit Trust Subtext</label><input id="ct-fm-subtext" type="text" value="${escapeHtml(formCard.submitSubtext || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>WhatsApp Alternative Link Text</label><input id="ct-fm-walbl" type="text" value="${escapeHtml(formCard.whatsappLabel || '')}"></div>
            <div class="form-field"><label>WhatsApp Alternative URL</label><input id="ct-fm-wahref" type="text" value="${escapeHtml(formCard.whatsappHref || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;">
            <label>Fallback Email Autoresponse Message</label>
            <textarea id="ct-fm-autoresp" rows="2">${escapeHtml(formCard.autoresponse || '')}</textarea>
          </div>
        </div>
      </div>

      <!-- TAB 3: Office, Direct Lines & Socials -->
      <div class="pkg-tab-pane" data-pane="cards">
        <div class="admin-contact-cards-grid">
          <!-- Card 1: Headquarters -->
          <div class="admin-contact-info-mirror">
            <div class="pkg-section-head"><h4>Card 1: Kathmandu Headquarters</h4></div>
            <div class="form-field"><label>Card Title</label><input id="ct-of-title" type="text" value="${escapeHtml(office.title || '')}"></div>
            <div class="form-field"><label>Company Name</label><input id="ct-of-company" type="text" value="${escapeHtml(office.companyName || '')}"></div>
            <div class="form-field"><label>Street Address Line</label><input id="ct-of-street" type="text" value="${escapeHtml(office.streetAddress || '')}"></div>
            <div class="form-field"><label>City / Postal Line</label><input id="ct-of-city" type="text" value="${escapeHtml(office.cityPostal || '')}"></div>
            <div class="form-field"><label>Accreditation Badges (comma-separated)</label><input id="ct-of-badges" type="text" value="${escapeHtml(arr(office.badges).join(', '))}"></div>
            <div class="form-row-2">
              <div class="form-field"><label>Maps Link Label</label><input id="ct-of-maplbl" type="text" value="${escapeHtml(office.mapsLabel || '')}"></div>
              <div class="form-field"><label>Google Maps URL</label><input id="ct-of-mapurl" type="text" value="${escapeHtml(office.mapsUrl || '')}"></div>
            </div>
          </div>

          <!-- Card 2: Phone & Direct Lines -->
          <div class="admin-contact-info-mirror" style="border-top-color:#16A34A;">
            <div class="pkg-section-head"><h4>Card 2: Phone &amp; Direct Lines</h4></div>
            <div class="form-field"><label>Card Title</label><input id="ct-dl-title" type="text" value="${escapeHtml(lines.title || '')}"></div>
            <div class="form-row-2">
              <div class="form-field"><label>Phone Label</label><input id="ct-dl-plbl" type="text" value="${escapeHtml(lines.phoneLabel || '')}"></div>
              <div class="form-field"><label>Phone Number Display</label><input id="ct-dl-pdisp" type="text" value="${escapeHtml(lines.phoneDisplay || '')}"></div>
            </div>
            <div class="form-field"><label>Phone tel: URL</label><input id="ct-dl-phref" type="text" value="${escapeHtml(lines.phoneHref || '')}"></div>
            <div class="form-row-2">
              <div class="form-field"><label>WhatsApp Label</label><input id="ct-dl-wlbl" type="text" value="${escapeHtml(lines.whatsappLabel || '')}"></div>
              <div class="form-field"><label>WhatsApp Display</label><input id="ct-dl-wdisp" type="text" value="${escapeHtml(lines.whatsappDisplay || '')}"></div>
            </div>
            <div class="form-field"><label>WhatsApp URL</label><input id="ct-dl-whref" type="text" value="${escapeHtml(lines.whatsappHref || '')}"></div>
            <div class="form-row-2">
              <div class="form-field"><label>Primary Email</label><input id="ct-dl-email1" type="email" value="${escapeHtml(lines.primaryEmail || '')}"></div>
              <div class="form-field"><label>Secondary Email</label><input id="ct-dl-email2" type="email" value="${escapeHtml(lines.secondaryEmail || '')}"></div>
            </div>
            <div class="form-row-2">
              <div class="form-field"><label>Office Hours</label><input id="ct-dl-hours" type="text" value="${escapeHtml(lines.workingHours || '')}"></div>
              <div class="form-field"><label>Emergency Status Line</label><input id="ct-dl-emerg" type="text" value="${escapeHtml(lines.emergencyNote || '')}"></div>
            </div>
          </div>
        </div>

        <!-- Card 3: Socials -->
        <div class="admin-section-card" style="margin-top:12px;">
          <div class="pkg-section-head"><h4>Card 3: Reviews &amp; Official Social Channels (${arr(socials.links).length})</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Card Title</label><input id="ct-sc-title" type="text" value="${escapeHtml(socials.title || '')}"></div>
            <div class="form-field"><label>Intro Text</label><input id="ct-sc-intro" type="text" value="${escapeHtml(socials.intro || '')}"></div>
          </div>
          <div class="admin-about-trust-grid" style="grid-template-columns:repeat(3, minmax(0,1fr)); margin-top:10px;">
            ${arr(socials.links).map((lnk, i) => `
              <div class="admin-about-trust-card" data-ct-social>
                <div style="font-size:0.72rem; font-weight:800; color:#64748B;">Social #${i + 1}</div>
                <input type="text" data-k="label" value="${escapeHtml(lnk.label || '')}" placeholder="Platform label...">
                <input type="text" data-k="href" value="${escapeHtml(lnk.href || '')}" placeholder="https://...">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 4: Interactive Map & Floating Location Card -->
      <div class="pkg-tab-pane" data-pane="map">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Interactive Location Map &amp; Floating Visitor Card</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Section Eyebrow</label><input id="ct-mp-eyebrow" type="text" value="${escapeHtml(mapSec.eyebrow || '')}"></div>
            <div class="form-field"><label>Section Heading (H2)</label><input id="ct-mp-title" type="text" value="${escapeHtml(mapSec.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Subtitle</label><textarea id="ct-mp-sub" rows="2">${escapeHtml(mapSec.subtitle || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Google Maps Embed URL (iframe src)</label><input id="ct-mp-embed" type="url" value="${escapeHtml(mapSec.embedUrl || '')}"></div>

          <div class="admin-contact-map-preview-frame" style="margin-top:10px;">
            <iframe id="ct-mp-preview-iframe" src="${escapeHtml(mapSec.embedUrl || '')}" loading="lazy" title="Map Preview"></iframe>
          </div>

          <div class="admin-contact-floating-preview">
            <div class="pkg-section-head" style="margin-bottom:8px;"><h4>Floating Overlay Card</h4></div>
            <div class="form-row-2">
              <div class="form-field"><label>Status Badge (e.g. Open For Visitors)</label><input id="ct-mp-status" type="text" value="${escapeHtml(mapSec.cardStatus || '')}"></div>
              <div class="form-field"><label>Floating Address</label><input id="ct-mp-addr" type="text" value="${escapeHtml(mapSec.cardAddress || '')}"></div>
            </div>
            <div class="form-row-2" style="margin-top:8px;">
              <div class="form-field"><label>Directions CTA Label</label><input id="ct-mp-dirlbl" type="text" value="${escapeHtml(mapSec.directionsLabel || '')}"></div>
              <div class="form-field"><label>Directions Maps URL</label><input id="ct-mp-dirurl" type="text" value="${escapeHtml(mapSec.directionsUrl || '')}"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 5: Categorized FAQs & SEO -->
      <div class="pkg-tab-pane" data-pane="faqs">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>05. Categorized FAQs (${faqCats.length} categories)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Title Prefix</label><input id="ct-faq-prefix" type="text" value="${escapeHtml(faqs.titlePrefix || 'Frequently Asked')}"></div>
            <div class="form-field"><label>Highlighted Word</label><input id="ct-faq-hl" type="text" value="${escapeHtml(faqs.titleHighlight || 'Questions')}"></div>
            <div class="form-field"><label>FAQ Subtitle</label><input id="ct-faq-sub" type="text" value="${escapeHtml(faqs.subtitle || '')}"></div>
          </div>

          <div id="ct-faq-cats-wrap" style="display:flex; flex-direction:column; gap:12px;">
            ${faqCats.map((cat) => `
              <div class="admin-faq-shell" style="margin-bottom:0; padding:14px;" data-ct-faqcat="${escapeHtml(cat.key || '')}" data-ct-faqlabel="${escapeHtml(cat.label || '')}">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                  <input type="text" data-k="catLabel" value="${escapeHtml(cat.label || '')}" style="font-weight:800; color:#0E3458; padding:6px 10px; border:1px solid #CBD5E1; border-radius:8px; flex:1; max-width:340px;">
                  <button type="button" class="btn btn-outline btn-sm ct-add-faq">+ Add FAQ</button>
                </div>
                <div class="ct-faq-items-list" style="display:flex; flex-direction:column; gap:8px;">
                  ${arr(cat.items).map((it) => renderFaqItemRow(it)).join('')}
                </div>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>Page Status &amp; SEO Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field">
              <label>Publish Status</label>
              <select id="ct-status" ${!canPublish ? 'disabled' : ''}>
                ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((s) => `<option value="${s}" ${page.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-field"><label>Canonical URL</label><input id="ct-seo-canon" type="text" value="${escapeHtml(seo.canonicalUrl || 'https://www.igloohimalayatreks.com/contact-us')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>SEO Meta Title</label><input id="ct-seo-title" type="text" value="${escapeHtml(seo.metaTitle || page.title || '')}"></div>
            <div class="form-field"><label>SEO Meta Description</label><textarea id="ct-seo-desc" rows="2">${escapeHtml(seo.metaDescription || '')}</textarea></div>
          </div>
        </div>
      </div>

      <div id="ct-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E2E8F0;">
        <a href="/contact-us/" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View Live /contact-us/ &#8599;</a>
        <div class="btn-group-inline">
          <button type="button" id="ct-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <button type="submit" id="ct-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /contact-us/</button>
        </div>
      </div>
    </form>
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('ct-cancel-btn').addEventListener('click', closeModal);

  // Tab navigation
  bodyEl.querySelectorAll('.pkg-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      bodyEl.querySelectorAll('.pkg-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      bodyEl.querySelectorAll('.pkg-tab-pane').forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  // Live Hero & Map Previews
  const bindLiveText = (inputId, targetId) => {
    const inp = document.getElementById(inputId);
    const out = document.getElementById(targetId);
    if (inp && out) inp.addEventListener('input', () => { out.textContent = inp.value; });
  };
  bindLiveText('ct-hero-badge', 'ct-hero-badge-prev');
  bindLiveText('ct-hero-title', 'ct-hero-title-prev');
  bindLiveText('ct-hero-sub', 'ct-hero-sub-prev');

  const mpEmbed = document.getElementById('ct-mp-embed');
  const mpIframe = document.getElementById('ct-mp-preview-iframe');
  if (mpEmbed && mpIframe) {
    mpEmbed.addEventListener('change', () => { mpIframe.src = mpEmbed.value.trim(); });
  }

  // FAQ Repeater handlers
  bodyEl.querySelectorAll('.ct-add-faq').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catEl = btn.closest('[data-ct-faqcat]');
      const list = catEl && catEl.querySelector('.ct-faq-items-list');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', renderFaqItemRow({}));
      const last = list.lastElementChild;
      if (last) {
        const del = last.querySelector('.ct-del-faq');
        if (del) del.addEventListener('click', () => last.remove());
      }
    });
  });
  bodyEl.querySelectorAll('.ct-del-faq').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-ct-faq-item]')?.remove());
  });

  // Save handler
  document.getElementById('contact-page-editor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('ct-err');
    const saveBtn = document.getElementById('ct-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    const val = (id) => (document.getElementById(id)?.value || '').trim();
    const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

    try {
      const existingPills = arr(hero.pills);
      const sectionsJson = {
        hero: {
          badge: val('ct-hero-badge'),
          title: val('ct-hero-title'),
          subtitle: val('ct-hero-sub'),
          pills: readAll('[data-ct-hero-pill]', (el, idx) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim(),
            isWhatsapp: Boolean(existingPills[idx] && existingPills[idx].isWhatsapp)
          })).filter((p) => p.label)
        },
        formCard: {
          kicker: val('ct-fm-kicker'),
          title: val('ct-fm-title'),
          descHtml: val('ct-fm-desc'),
          submitLabel: val('ct-fm-submit'),
          submitSubtext: val('ct-fm-subtext'),
          whatsappLabel: val('ct-fm-walbl'),
          whatsappHref: val('ct-fm-wahref'),
          autoresponse: val('ct-fm-autoresp')
        },
        officeCard: {
          title: val('ct-of-title'),
          companyName: val('ct-of-company'),
          streetAddress: val('ct-of-street'),
          cityPostal: val('ct-of-city'),
          badges: val('ct-of-badges').split(',').map((b) => b.trim()).filter(Boolean),
          mapsLabel: val('ct-of-maplbl'),
          mapsUrl: val('ct-of-mapurl')
        },
        directLinesCard: {
          title: val('ct-dl-title'),
          phoneLabel: val('ct-dl-plbl') || 'Direct Phone & Mobile',
          phoneDisplay: val('ct-dl-pdisp'),
          phoneHref: val('ct-dl-phref'),
          whatsappLabel: val('ct-dl-wlbl') || 'WhatsApp Support (24/7/365)',
          whatsappDisplay: val('ct-dl-wdisp'),
          whatsappHref: val('ct-dl-whref'),
          emailLabel: lines.emailLabel || 'Official Emails',
          primaryEmail: val('ct-dl-email1'),
          secondaryEmail: val('ct-dl-email2'),
          workingHours: val('ct-dl-hours'),
          emergencyNote: val('ct-dl-emerg')
        },
        socialsCard: {
          title: val('ct-sc-title'),
          intro: val('ct-sc-intro'),
          links: readAll('[data-ct-social]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((l) => l.label)
        },
        mapSection: {
          eyebrow: val('ct-mp-eyebrow'),
          title: val('ct-mp-title'),
          subtitle: val('ct-mp-sub'),
          embedUrl: val('ct-mp-embed'),
          cardStatus: val('ct-mp-status'),
          cardAddress: val('ct-mp-addr'),
          directionsLabel: val('ct-mp-dirlbl'),
          directionsUrl: val('ct-mp-dirurl')
        },
        faqs: {
          titlePrefix: val('ct-faq-prefix'),
          titleHighlight: val('ct-faq-hl'),
          subtitle: val('ct-faq-sub'),
          categories: readAll('[data-ct-faqcat]', (catEl) => ({
            key: catEl.getAttribute('data-ct-faqcat'),
            label: catEl.querySelector('[data-k="catLabel"]').value.trim() || catEl.getAttribute('data-ct-faqlabel'),
            items: Array.from(catEl.querySelectorAll('[data-ct-faq-item]')).map((it) => ({
              question: it.querySelector('[data-k="question"]').value.trim(),
              answerHtml: it.querySelector('[data-k="answerHtml"]').value.trim()
            })).filter((q) => q.question && q.answerHtml)
          }))
        }
      };

      const payload = {
        title: val('ct-hero-title') || page.title,
        status: document.getElementById('ct-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('ct-seo-title') || undefined,
          metaDescription: val('ct-seo-desc') || null,
          canonicalUrl: val('ct-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('Contact Us page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /contact-us/';
    }
  });
}
