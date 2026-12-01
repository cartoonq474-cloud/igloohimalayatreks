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

function attachMediaPicker(bodyEl, targetId, previewId) {
  const host = bodyEl.querySelector('#about-media-picker-box');
  if (!host) return;
  mountMediaPicker(host, {
    title: 'Pick Image from Media Library',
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

function renderTimelineRow(it = {}, idx = 0) {
  return `
    <div class="pkg-repeater-card" data-ab-timeline>
      <div class="pkg-repeater-head">
        <span class="pkg-repeater-title">Milestone #${idx + 1}</span>
        <button type="button" class="admin-itin-mini-btn danger ab-remove-card">&times;</button>
      </div>
      <div class="form-row-2">
        <div class="form-field"><label>Year / Phase Badge</label><input type="text" data-k="year" value="${escapeHtml(it.year || '')}"></div>
        <div class="form-field"><label>Milestone Title</label><input type="text" data-k="title" value="${escapeHtml(it.title || '')}"></div>
      </div>
      <div class="form-field" style="margin-top:8px;"><label>Description (HTML supported)</label><textarea data-k="bodyHtml" rows="2">${escapeHtml(it.bodyHtml || '')}</textarea></div>
    </div>`;
}

function renderGuideCard(g = {}, idx = 0) {
  const imgId = `ab-guide-img-${idx}`;
  const prevId = `ab-guide-prev-${idx}`;
  return `
    <div class="admin-about-guide-card" data-ab-guide>
      <div class="admin-about-guide-head">
        <img id="${prevId}" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(g.avatarUrl || 'images/surya-lama.webp'))}" alt="">
        <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">
          <input type="text" data-k="name" value="${escapeHtml(g.name || '')}" placeholder="Guide Name" style="font-weight:700; color:#0E3458; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
          <input type="text" data-k="role" value="${escapeHtml(g.role || '')}" placeholder="Senior Lead Guide" style="font-size:0.78rem; font-weight:700; color:#1A96C8; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
        </div>
        <button type="button" class="admin-itin-mini-btn danger ab-remove-card">&times;</button>
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        <input id="${imgId}" type="text" data-k="avatarUrl" value="${escapeHtml(g.avatarUrl || '')}" placeholder="images/..." style="flex:1; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.8rem;">
        <button type="button" class="btn btn-outline btn-sm ab-pick-media" data-target="${imgId}" data-preview="${prevId}">Media</button>
      </div>
      <div class="form-row-2">
        <div class="form-field"><label>Home</label><input type="text" data-k="home" value="${escapeHtml(g.home || '')}"></div>
        <div class="form-field"><label>Experience</label><input type="text" data-k="experience" value="${escapeHtml(g.experience || '')}"></div>
      </div>
      <div class="form-row-2">
        <div class="form-field"><label>Specialties</label><input type="text" data-k="specialties" value="${escapeHtml(g.specialties || '')}"></div>
        <div class="form-field"><label>Languages</label><input type="text" data-k="languages" value="${escapeHtml(g.languages || '')}"></div>
      </div>
      <div class="form-field"><label>Motto Quote</label><input type="text" data-k="quote" value="${escapeHtml(g.quote || '')}"></div>
    </div>`;
}

function renderFaqCatBlock(cat = {}) {
  return `
    <div class="pkg-section-box" data-ab-faqcat="${escapeHtml(cat.key)}" data-ab-faqlabel="${escapeHtml(cat.label)}">
      <div class="pkg-section-head">
        <h4>${escapeHtml(cat.label)} (${arr(cat.items).length})</h4>
        <button type="button" class="btn btn-outline btn-sm ab-add-faq-item">+ Add Question</button>
      </div>
      <div class="pkg-repeater-list" data-ab-faq-list>
        ${arr(cat.items).map((it) => `
          <div class="pkg-repeater-card" data-ab-faq-item>
            <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px;">
              <input type="text" data-k="question" value="${escapeHtml(it.question || '')}" placeholder="Question..." style="flex:1; padding:7px 9px; border:1px solid #CBD5E1; border-radius:6px; font-weight:600;">
              <button type="button" class="admin-itin-mini-btn danger ab-remove-card">&times;</button>
            </div>
            <textarea data-k="answer" rows="2" placeholder="Answer..." style="width:100%; padding:7px 9px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.84rem;">${escapeHtml(it.answer || '')}</textarea>
          </div>
        `).join('')}
      </div>
    </div>`;
}

export function openAboutPageModal(page, { canPublish, onSaved }) {
  const modal = document.getElementById('phase2-modal');
  const modalPanel = modal.querySelector('.modal-panel');
  const titleEl = document.getElementById('phase2-modal-title');
  const bodyEl = document.getElementById('phase2-modal-body');
  if (modalPanel) modalPanel.classList.add('modal-panel-xl');

  const s = (page && page.sectionsJson && typeof page.sectionsJson === 'object') ? page.sectionsJson : {};
  const hero = s.hero || {};
  const trustBar = arr(s.trustBar);
  const story = s.story || {};
  const timeline = s.timeline || {};
  const op = s.operationalChain || {};
  const founder = s.founder || {};
  const guides = s.guides || {};
  const fieldDay = s.fieldAndDay || {};
  const safety = s.safety || {};
  const welfare = s.welfareAndSustainability || {};
  const money = s.moneyBreakdown || {};
  const proof = s.proofWall || {};
  const office = s.officeAndPromises || {};
  const stories = s.storiesAndJournal || {};
  const regions = s.regions || {};
  const faqs = s.faqs || {};
  const cta = s.bottomCta || {};

  titleEl.textContent = 'Edit Page — /about-us (All 26 Sections)';
  bodyEl.innerHTML = `
    <form id="about-page-form" class="stack-form">
      <div class="pkg-quickstart-bar">
        <div class="pkg-quickstart-left">
          <span class="pkg-quickstart-label">Phase 1 · /about-us Visual Editor</span>
          <span class="metric-sub">Sections 01–26 mapped directly to live page layout</span>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <select id="ab-status" ${!canPublish ? 'disabled' : ''} style="padding:6px 10px; border:1px solid #CBD5E1; border-radius:7px; font-weight:600;">
            ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((st) => `<option value="${st}" ${page && page.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <a href="/about-us/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live /about-us/ &#8599;</a>
        </div>
      </div>

      <div id="about-media-picker-box" class="hidden"></div>

      <div class="pkg-editor-tabs" role="tablist">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">Hero &amp; Trust (01–02)</button>
        <button type="button" class="pkg-tab-btn" data-tab="story">Story &amp; Timeline (03–05)</button>
        <button type="button" class="pkg-tab-btn" data-tab="founder">Chain &amp; Founder (06–07)</button>
        <button type="button" class="pkg-tab-btn" data-tab="guides">Guides &amp; Field (08–10)</button>
        <button type="button" class="pkg-tab-btn" data-tab="safety">Safety, Ethics &amp; Money (11–15)</button>
        <button type="button" class="pkg-tab-btn" data-tab="proof">Proof, Office &amp; No (16–19)</button>
        <button type="button" class="pkg-tab-btn" data-tab="social">Stories, Regions &amp; FAQs (21–24)</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">Bottom CTA &amp; SEO (25–26)</button>
      </div>

      <!-- TAB 1: Hero & Trust Bar -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-about-hero-preview" id="ab-hero-live-prev">
          <span class="admin-about-hero-pill" id="ab-prev-pill">${escapeHtml(hero.pill || 'The Local Team Behind Your Himalayan Journey')}</span>
          <h3 id="ab-prev-h1">${escapeHtml(hero.title || page.title || '')}</h3>
          <p id="ab-prev-sub">${escapeHtml(hero.subtitle || '')}</p>
          <div class="admin-about-hero-metrics" id="ab-prev-metrics">
            ${arr(hero.metrics).map((m) => `<div><div class="admin-about-hero-metric-val">${escapeHtml(m.value)}</div><div class="admin-about-hero-metric-lbl">${escapeHtml(m.label)}</div></div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Hero Banner Content</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Kicker Pill</label><input id="ab-hero-pill" type="text" value="${escapeHtml(hero.pill || '')}"></div>
            <div class="form-field"><label>Page H1 Title *</label><input id="ab-hero-title" type="text" value="${escapeHtml(hero.title || page.title || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Hero Intro Paragraph</label><textarea id="ab-hero-sub" rows="3">${escapeHtml(hero.subtitle || '')}</textarea></div>
          <div class="pkg-section-head" style="margin-top:12px;"><h4>3 Core Highlight Metrics</h4></div>
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px;">
            ${[0, 1, 2].map((i) => {
              const m = arr(hero.metrics)[i] || {};
              return `<div class="admin-about-trust-card" data-ab-hero-metric><input type="text" data-k="value" value="${escapeHtml(m.value || '')}" placeholder="20+ Years"><input type="text" data-k="label" value="${escapeHtml(m.label || '')}" placeholder="Founder Experience"></div>`;
            }).join('')}
          </div>
          <div class="pkg-section-head" style="margin-top:12px;"><h4>Quick Anchor Buttons</h4></div>
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px;">
            ${[0, 1, 2].map((i) => {
              const c = arr(hero.ctas)[i] || {};
              return `<div class="admin-about-trust-card" data-ab-hero-cta><input type="text" data-k="label" value="${escapeHtml(c.label || '')}" placeholder="Button Label"><input type="text" data-k="href" value="${escapeHtml(c.href || '')}" placeholder="#our-story"></div>`;
            }).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Trust Snapshot Bar (6 Columns)</h4></div>
          <div class="admin-about-trust-grid">
            ${(trustBar.length ? trustBar : Array.from({ length: 6 }, () => ({}))).map((t) => `
              <div class="admin-about-trust-card" data-ab-trust>
                <input type="text" data-k="value" value="${escapeHtml(t.value || '')}" placeholder="2025">
                <input type="text" data-k="label" value="${escapeHtml(t.label || '')}" placeholder="Established">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 2: Our Story & Timeline -->
      <div class="pkg-tab-pane" data-pane="story">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>03 &amp; 04. Our Story &amp; Why We Founded</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Section Pill</label><input id="ab-story-pill" type="text" value="${escapeHtml(story.pill || '')}"></div>
            <div class="form-field"><label>Section Heading</label><input id="ab-story-title" type="text" value="${escapeHtml(story.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Paragraph 1</label><textarea id="ab-story-p1" rows="3">${escapeHtml(arr(story.paragraphs)[0] || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Paragraph 2</label><textarea id="ab-story-p2" rows="3">${escapeHtml(arr(story.paragraphs)[1] || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Copper Callout Heading</label><input id="ab-story-ctitle" type="text" value="${escapeHtml(story.calloutTitle || '')}"></div>
            <div class="form-field"><label>Feature Image Alt</label><input id="ab-story-alt" type="text" value="${escapeHtml(story.imageAlt || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Copper Callout Copy</label><textarea id="ab-story-ctext" rows="2">${escapeHtml(story.calloutText || '')}</textarea></div>
          <div class="pkg-media-row" style="margin-top:10px;">
            <img id="ab-story-prev" class="pkg-media-thumb" src="${escapeHtml(previewUrl(story.imageUrl || ''))}" alt="">
            <div class="form-field" style="flex:1;"><label>Story Feature Image</label><input id="ab-story-img" type="text" value="${escapeHtml(story.imageUrl || '')}"></div>
            <button type="button" class="btn btn-outline btn-sm ab-pick-media" data-target="ab-story-img" data-preview="ab-story-prev">Choose Media</button>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>05. Visual Company Timeline (${arr(timeline.items).length} Milestones)</h4>
            <button type="button" id="ab-add-timeline" class="btn btn-outline btn-sm">+ Add Milestone</button>
          </div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-tl-pill" type="text" value="${escapeHtml(timeline.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-tl-title" type="text" value="${escapeHtml(timeline.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-tl-sub" type="text" value="${escapeHtml(timeline.subtitle || '')}"></div>
          </div>
          <div id="ab-timeline-list" class="pkg-repeater-list">${arr(timeline.items).map((it, i) => renderTimelineRow(it, i)).join('')}</div>
        </div>
      </div>

      <!-- TAB 3: Operational Chain & Founder -->
      <div class="pkg-tab-pane" data-pane="founder">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>06. Direct Operational Chain &amp; NTB Regulation</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-op-pill" type="text" value="${escapeHtml(op.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-op-title" type="text" value="${escapeHtml(op.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-op-sub" type="text" value="${escapeHtml(op.subtitle || '')}"></div>
          </div>
          <div class="admin-about-opchain-grid">
            ${arr(op.steps).map((st) => `
              <div class="admin-about-opchain-card" data-ab-opstep>
                <input type="text" data-k="step" value="${escapeHtml(st.step || '')}" style="font-size:0.74rem; font-weight:800; color:#1A96C8; border:0; background:transparent;">
                <input type="text" data-k="title" value="${escapeHtml(st.title || '')}" style="font-weight:700; color:#0E3458; padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px;">
                <textarea data-k="desc" rows="2" style="font-size:0.8rem; padding:5px 7px; border:1px solid #E2E8F0; border-radius:6px;">${escapeHtml(st.desc || '')}</textarea>
              </div>`).join('')}
          </div>
          <div class="form-row-2" style="margin-top:12px;">
            <div class="form-field"><label>NTB Regulation Box Title</label><input id="ab-ntb-title" type="text" value="${escapeHtml(op.ntbTitle || '')}"></div>
            <div class="form-field"><label>NTB Regulation Copy</label><textarea id="ab-ntb-body" rows="2">${escapeHtml(op.ntbBody || '')}</textarea></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>07. Meet Our Founder Spotlight</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Section Pill</label><input id="ab-f-pill" type="text" value="${escapeHtml(founder.pill || '')}"></div>
            <div class="form-field"><label>Section Heading</label><input id="ab-f-title" type="text" value="${escapeHtml(founder.title || '')}"></div>
          </div>
          <div class="pkg-media-row" style="margin:10px 0;">
            <img id="ab-f-prev" class="pkg-media-thumb" src="${escapeHtml(previewUrl(founder.imageUrl || ''))}" alt="">
            <div class="form-field"><label>Founder Portrait</label><input id="ab-f-img" type="text" value="${escapeHtml(founder.imageUrl || '')}"></div>
            <div class="form-field"><label>Name</label><input id="ab-f-name" type="text" value="${escapeHtml(founder.name || '')}"></div>
            <div class="form-field"><label>Role Badge</label><input id="ab-f-role" type="text" value="${escapeHtml(founder.role || '')}"></div>
            <button type="button" class="btn btn-outline btn-sm ab-pick-media" data-target="ab-f-img" data-preview="ab-f-prev">Media</button>
          </div>
          <div class="form-row-2">
            <div class="form-field"><label>Kicker</label><input id="ab-f-kicker" type="text" value="${escapeHtml(founder.kicker || '')}"></div>
            <div class="form-field"><label>Quote Headline</label><input id="ab-f-headline" type="text" value="${escapeHtml(founder.headline || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Highlighted Founder Quote</label><textarea id="ab-f-quote" rows="2">${escapeHtml(founder.quote || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Founder Story / Bio</label><textarea id="ab-f-bio" rows="3">${escapeHtml(founder.bio || '')}</textarea></div>
          <div style="display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; margin-top:10px;">
            ${[0, 1, 2].map((i) => {
              const st = arr(founder.stats)[i] || {};
              return `<div class="admin-about-trust-card" data-ab-fstat><input type="text" data-k="value" value="${escapeHtml(st.value || '')}"><input type="text" data-k="label" value="${escapeHtml(st.label || '')}"></div>`;
            }).join('')}
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Profile Button Label</label><input id="ab-f-ctalbl" type="text" value="${escapeHtml(founder.ctaLabel || '')}"></div>
            <div class="form-field"><label>Profile Button Link</label><input id="ab-f-ctahref" type="text" value="${escapeHtml(founder.ctaHref || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 4: Guides & Field Life -->
      <div class="pkg-tab-pane" data-pane="guides">
        <div class="admin-section-card">
          <div class="pkg-section-head">
            <h4>08. Licensed Sherpa Mountain Guides (${arr(guides.items).length})</h4>
            <button type="button" id="ab-add-guide" class="btn btn-outline btn-sm">+ Add Guide</button>
          </div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-g-pill" type="text" value="${escapeHtml(guides.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-g-title" type="text" value="${escapeHtml(guides.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-g-sub" type="text" value="${escapeHtml(guides.subtitle || '')}"></div>
          </div>
          <div id="ab-guides-list" class="admin-about-guides-grid">${arr(guides.items).map((g, i) => renderGuideCard(g, i)).join('')}</div>
          <div class="form-row-2" style="margin-top:10px;">
            <div class="form-field"><label>Bottom CTA Label</label><input id="ab-g-ctalbl" type="text" value="${escapeHtml(guides.ctaLabel || '')}"></div>
            <div class="form-field"><label>Bottom CTA Link</label><input id="ab-g-ctahref" type="text" value="${escapeHtml(guides.ctaHref || '')}"></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>09 &amp; 10. Field Team Ecosystem &amp; Day in the Life</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Field Team Pill</label><input id="ab-fd-fpill" type="text" value="${escapeHtml(fieldDay.fieldPill || '')}"></div>
            <div class="form-field"><label>Field Team Heading</label><input id="ab-fd-ftitle" type="text" value="${escapeHtml(fieldDay.fieldTitle || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Field Team Intro</label><textarea id="ab-fd-fintro" rows="2">${escapeHtml(fieldDay.fieldIntro || '')}</textarea></div>
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; margin:10px 0;">
            ${arr(fieldDay.fieldCards).map((fc) => `<div class="admin-about-trust-card" data-ab-fcard><input type="text" data-k="title" value="${escapeHtml(fc.title || '')}" style="font-weight:700;"><input type="text" data-k="desc" value="${escapeHtml(fc.desc || '')}"></div>`).join('')}
          </div>
          <div class="form-row-2" style="margin-top:10px;">
            <div class="form-field"><label>Day in Life Pill</label><input id="ab-fd-dpill" type="text" value="${escapeHtml(fieldDay.dayPill || '')}"></div>
            <div class="form-field"><label>Day in Life Heading</label><input id="ab-fd-dtitle" type="text" value="${escapeHtml(fieldDay.dayTitle || '')}"></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px; margin-top:10px;">
            ${arr(fieldDay.daySteps).map((ds) => `
              <div class="admin-about-daylife-row" data-ab-daystep>
                <input type="text" data-k="time" value="${escapeHtml(ds.time || '')}">
                <input type="text" data-k="title" value="${escapeHtml(ds.title || '')}" style="font-weight:700; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                <input type="text" data-k="desc" value="${escapeHtml(ds.desc || '')}" style="padding:6px 8px; border:1px solid #E2E8F0; border-radius:6px;">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 5: Safety, Ethics & Money -->
      <div class="pkg-tab-pane" data-pane="safety">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>11 &amp; 12. Mountain Safety Framework &amp; Honest Risk Statement</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-sf-pill" type="text" value="${escapeHtml(safety.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-sf-title" type="text" value="${escapeHtml(safety.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-sf-sub" type="text" value="${escapeHtml(safety.subtitle || '')}"></div>
          </div>
          <div class="admin-about-safety-grid">
            ${arr(safety.phases).map((ph, idx) => `
              <div class="admin-about-safety-card" data-ab-safety-phase>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="admin-about-safety-num">${idx + 1}</span>
                  <input type="text" data-k="title" value="${escapeHtml(ph.title || '')}" style="flex:1; font-weight:700; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                </div>
                <textarea data-k="items" rows="4" placeholder="One protocol bullet per line...">${escapeHtml(arr(ph.items).join('\n'))}</textarea>
              </div>`).join('')}
          </div>
          <div class="admin-about-risk-box">
            <div class="form-field"><label>Risk Transparency Heading</label><input id="ab-sf-rtitle" type="text" value="${escapeHtml(safety.riskTitle || '')}"></div>
            <div class="form-field" style="margin-top:6px;"><label>Risk Transparency Statement</label><textarea id="ab-sf-rbody" rows="2">${escapeHtml(safety.riskBody || '')}</textarea></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>13 &amp; 14. Porter Welfare &amp; 4 Pillars of Responsibility</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Welfare Pill</label><input id="ab-wf-pill" type="text" value="${escapeHtml(welfare.welfarePill || '')}"></div>
            <div class="form-field"><label>Welfare Heading</label><input id="ab-wf-title" type="text" value="${escapeHtml(welfare.welfareTitle || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Welfare Intro</label><input id="ab-wf-intro" type="text" value="${escapeHtml(welfare.welfareIntro || '')}"></div>
          <div style="display:flex; flex-direction:column; gap:6px; margin:10px 0;">
            ${arr(welfare.welfareBullets).map((b) => `
              <div data-ab-wbullet style="display:grid; grid-template-columns:210px minmax(0,1fr); gap:8px;">
                <input type="text" data-k="label" value="${escapeHtml(b.label || '')}" style="font-weight:700; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                <input type="text" data-k="text" value="${escapeHtml(b.text || '')}" style="padding:6px 8px; border:1px solid #E2E8F0; border-radius:6px;">
              </div>`).join('')}
          </div>
          <div class="form-row-2" style="margin-top:10px;">
            <div class="form-field"><label>Sustainability Pill</label><input id="ab-wf-spill" type="text" value="${escapeHtml(welfare.sustPill || '')}"></div>
            <div class="form-field"><label>Sustainability Heading</label><input id="ab-wf-stitle" type="text" value="${escapeHtml(welfare.sustTitle || '')}"></div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; margin-top:8px;">
            ${arr(welfare.sustPillars).map((sp) => `<div class="admin-about-trust-card" data-ab-sust><input type="text" data-k="title" value="${escapeHtml(sp.title || '')}" style="font-weight:700;"><input type="text" data-k="desc" value="${escapeHtml(sp.desc || '')}"></div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>15. Where Your Trekking Money Goes (Economic Transparency)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-mn-pill" type="text" value="${escapeHtml(money.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-mn-title" type="text" value="${escapeHtml(money.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-mn-sub" type="text" value="${escapeHtml(money.subtitle || '')}"></div>
          </div>
          <div class="admin-about-money-grid">
            ${arr(money.items).map((mi) => `
              <div class="admin-about-money-card" data-ab-money>
                <input type="text" data-k="percent" value="${escapeHtml(mi.percent || '')}" placeholder="35%">
                <input type="text" data-k="title" value="${escapeHtml(mi.title || '')}" style="font-weight:700; padding:5px 7px; border:1px solid #CBD5E1; border-radius:6px;">
                <input type="text" data-k="desc" value="${escapeHtml(mi.desc || '')}" style="font-size:0.78rem; padding:5px 7px; border:1px solid #E2E8F0; border-radius:6px;">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 6: Proof Wall, Office & Promises -->
      <div class="pkg-tab-pane" data-pane="proof">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>16 &amp; 17. Proof Wall &amp; Government Licenses (${arr(proof.items).length})</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-pr-pill" type="text" value="${escapeHtml(proof.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-pr-title" type="text" value="${escapeHtml(proof.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-pr-sub" type="text" value="${escapeHtml(proof.subtitle || '')}"></div>
          </div>
          <div class="admin-about-proof-grid">
            ${arr(proof.items).map((pi) => `
              <div class="admin-about-proof-card" data-ab-proof>
                <input type="text" data-k="title" value="${escapeHtml(pi.title || '')}" style="font-weight:700; color:#0E3458; padding:6px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                <input type="text" data-k="authority" value="${escapeHtml(pi.authority || '')}" style="font-weight:700; color:#1A96C8; font-size:0.82rem; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                <textarea data-k="desc" rows="2" placeholder="Card description...">${escapeHtml(pi.desc || '')}</textarea>
                <input type="text" data-k="modalDesc" value="${escapeHtml(pi.modalDesc || '')}" placeholder="Modal verification text..." style="font-size:0.78rem; padding:5px 8px; border:1px solid #E2E8F0; border-radius:6px;">
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>18 &amp; 19. Kathmandu Office &amp; What We Will Never Promise</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Office Pill</label><input id="ab-of-pill" type="text" value="${escapeHtml(office.officePill || '')}"></div>
            <div class="form-field"><label>Office Heading</label><input id="ab-of-title" type="text" value="${escapeHtml(office.officeTitle || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Office Intro</label><input id="ab-of-intro" type="text" value="${escapeHtml(office.officeIntro || '')}"></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Physical Address</label><input id="ab-of-addr" type="text" value="${escapeHtml(office.address || '')}"></div>
            <div class="form-field"><label>Opening Hours (HTML)</label><input id="ab-of-hours" type="text" value="${escapeHtml(office.hoursHtml || '')}"></div>
            <div class="form-field"><label>Emergency Hotline</label><input id="ab-of-hotline" type="text" value="${escapeHtml(office.hotline || '')}"></div>
          </div>

          <div class="form-row-2" style="margin-top:12px;">
            <div class="form-field"><label>Promises Pill</label><input id="ab-pm-pill" type="text" value="${escapeHtml(office.promisePill || '')}"></div>
            <div class="form-field"><label>Promises Heading</label><input id="ab-pm-title" type="text" value="${escapeHtml(office.promiseTitle || '')}"></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px; margin-top:10px;">
            ${arr(office.promises).map((pr) => `
              <div class="admin-about-promise-card" data-ab-promise>
                <input type="text" data-k="title" value="${escapeHtml(pr.title || '')}" style="font-weight:700; color:#9F1239; padding:5px 8px; border:1px solid #FECDD3; border-radius:6px; background:#fff;">
                <input type="text" data-k="desc" value="${escapeHtml(pr.desc || '')}" style="color:#881337; font-size:0.84rem; padding:5px 8px; border:1px solid #FECDD3; border-radius:6px; background:#fff;">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 7: Stories, Regions & FAQs -->
      <div class="pkg-tab-pane" data-pane="social">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>21 &amp; 22. Real Trekker Story &amp; Expedition Journal</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-sj-pill" type="text" value="${escapeHtml(stories.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-sj-title" type="text" value="${escapeHtml(stories.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-sj-sub" type="text" value="${escapeHtml(stories.subtitle || '')}"></div>
          </div>
          <div class="form-row-2">
            <div class="admin-about-trust-card">
              <div class="pkg-media-row">
                <img id="ab-sj-prev" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(stories.storyAvatar || ''))}" alt="">
                <input id="ab-sj-avatar" type="text" value="${escapeHtml(stories.storyAvatar || '')}" style="flex:1; padding:5px 8px; border:1px solid #CBD5E1; border-radius:6px;">
                <button type="button" class="btn btn-outline btn-sm ab-pick-media" data-target="ab-sj-avatar" data-preview="ab-sj-prev">Media</button>
              </div>
              <input id="ab-sj-name" type="text" value="${escapeHtml(stories.storyName || '')}" placeholder="Trekker Name">
              <input id="ab-sj-meta" type="text" value="${escapeHtml(stories.storyMeta || '')}" placeholder="Verified EBC Trekker">
              <textarea id="ab-sj-quote" rows="3">${escapeHtml(stories.storyQuote || '')}</textarea>
            </div>
            <div class="admin-about-trust-card">
              <input id="ab-sj-jtitle" type="text" value="${escapeHtml(stories.journalTitle || '')}" placeholder="Expedition Journal Note">
              <input id="ab-sj-jmeta" type="text" value="${escapeHtml(stories.journalMeta || '')}" placeholder="Cho La Pass Safety Check">
              <textarea id="ab-sj-jbody" rows="4">${escapeHtml(stories.journalBody || '')}</textarea>
            </div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>23. Where Our Sherpa Team Operates</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="ab-rg-pill" type="text" value="${escapeHtml(regions.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="ab-rg-title" type="text" value="${escapeHtml(regions.title || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="ab-rg-sub" type="text" value="${escapeHtml(regions.subtitle || '')}"></div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:8px;">
            ${arr(regions.items).map((ri) => `<div class="admin-about-trust-card" data-ab-region><input type="text" data-k="label" value="${escapeHtml(ri.label || '')}" style="font-weight:700;"><input type="text" data-k="href" value="${escapeHtml(ri.href || '')}"></div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>24. Categorized Tabbed FAQs</h4></div>
          <div class="form-field" style="margin-bottom:10px;"><label>FAQ Subtitle</label><input id="ab-faq-sub" type="text" value="${escapeHtml(faqs.subtitle || '')}"></div>
          <div id="ab-faq-cats">${arr(faqs.categories).map((cat) => renderFaqCatBlock(cat)).join('')}</div>
        </div>
      </div>

      <!-- TAB 8: Bottom CTA & SEO -->
      <div class="pkg-tab-pane" data-pane="seo">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>25 &amp; 26. Final Founder CTA Banner</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>CTA Pill</label><input id="ab-cta-pill" type="text" value="${escapeHtml(cta.pill || '')}"></div>
            <div class="form-field"><label>CTA Heading</label><input id="ab-cta-title" type="text" value="${escapeHtml(cta.title || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>CTA Body Copy</label><textarea id="ab-cta-body" rows="2">${escapeHtml(cta.body || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Primary Button Label</label><input id="ab-cta-primary" type="text" value="${escapeHtml(cta.primaryLabel || '')}"></div>
            <div class="form-field"><label>WhatsApp Button Label</label><input id="ab-cta-walbl" type="text" value="${escapeHtml(cta.whatsappLabel || '')}"></div>
            <div class="form-field"><label>WhatsApp URL</label><input id="ab-cta-waurl" type="text" value="${escapeHtml(cta.whatsappUrl || '')}"></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>SEO &amp; OpenGraph Metadata</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>SEO Meta Title</label><input id="ab-seo-title" type="text" value="${escapeHtml(page && page.seo ? page.seo.metaTitle : '')}"></div>
            <div class="form-field"><label>Canonical URL</label><input id="ab-seo-canon" type="text" value="${escapeHtml(page && page.seo ? (page.seo.canonicalUrl || '') : '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>SEO Meta Description</label><textarea id="ab-seo-desc" rows="2">${escapeHtml(page && page.seo ? (page.seo.metaDescription || '') : '')}</textarea></div>
        </div>
      </div>

      <div id="pg-err" class="alert alert-error hidden"></div>
      <div class="modal-actions" style="justify-content:flex-end; gap:10px;">
        <button type="button" id="ab-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
        <button type="submit" id="ab-save-btn" class="btn btn-primary btn-sm">Save &amp; Sync /about-us/</button>
      </div>
    </form>`;

  modal.classList.remove('hidden');

  // Tab switching
  const tabs = bodyEl.querySelectorAll('.pkg-tab-btn');
  const panes = bodyEl.querySelectorAll('.pkg-tab-pane');
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      tabs.forEach((b) => b.classList.toggle('active', b === btn));
      panes.forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
    });
  });

  // Live Hero preview sync
  const syncHeroPrev = () => {
    const pEl = document.getElementById('ab-prev-pill');
    const hEl = document.getElementById('ab-prev-h1');
    const sEl = document.getElementById('ab-prev-sub');
    const mHost = document.getElementById('ab-prev-metrics');
    if (pEl) pEl.textContent = document.getElementById('ab-hero-pill')?.value || '';
    if (hEl) hEl.textContent = document.getElementById('ab-hero-title')?.value || '';
    if (sEl) sEl.textContent = document.getElementById('ab-hero-sub')?.value || '';
    if (mHost) {
      mHost.innerHTML = Array.from(bodyEl.querySelectorAll('[data-ab-hero-metric]')).map((el) => (
        `<div><div class="admin-about-hero-metric-val">${escapeHtml(el.querySelector('[data-k="value"]')?.value || '')}</div><div class="admin-about-hero-metric-lbl">${escapeHtml(el.querySelector('[data-k="label"]')?.value || '')}</div></div>`
      )).join('');
    }
  };
  bodyEl.querySelector('[data-pane="hero"]')?.addEventListener('input', syncHeroPrev);

  // Delegated clicks
  bodyEl.addEventListener('click', (e) => {
    const pickBtn = e.target.closest('.ab-pick-media');
    if (pickBtn) {
      attachMediaPicker(bodyEl, pickBtn.getAttribute('data-target'), pickBtn.getAttribute('data-preview'));
      return;
    }
    const rem = e.target.closest('.ab-remove-card');
    if (rem) {
      rem.closest('.pkg-repeater-card, .admin-about-guide-card')?.remove();
      return;
    }
    const addFaq = e.target.closest('.ab-add-faq-item');
    if (addFaq) {
      const list = addFaq.closest('[data-ab-faqcat]')?.querySelector('[data-ab-faq-list]');
      if (list) {
        list.insertAdjacentHTML('beforeend', `
          <div class="pkg-repeater-card" data-ab-faq-item>
            <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px;">
              <input type="text" data-k="question" value="" placeholder="Question..." style="flex:1; padding:7px 9px; border:1px solid #CBD5E1; border-radius:6px; font-weight:600;">
              <button type="button" class="admin-itin-mini-btn danger ab-remove-card">&times;</button>
            </div>
            <textarea data-k="answer" rows="2" placeholder="Answer..." style="width:100%; padding:7px 9px; border:1px solid #E2E8F0; border-radius:6px; font-size:0.84rem;"></textarea>
          </div>`);
      }
    }
  });

  document.getElementById('ab-add-timeline')?.addEventListener('click', () => {
    const list = document.getElementById('ab-timeline-list');
    if (list) list.insertAdjacentHTML('beforeend', renderTimelineRow({}, list.children.length));
  });
  document.getElementById('ab-add-guide')?.addEventListener('click', () => {
    const list = document.getElementById('ab-guides-list');
    if (list) list.insertAdjacentHTML('beforeend', renderGuideCard({}, list.children.length));
  });

  const closeModal = () => {
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    modal.classList.add('hidden');
  };
  document.getElementById('ab-cancel-btn')?.addEventListener('click', closeModal);
  const closeHeader = document.getElementById('close-phase2-modal');
  if (closeHeader) closeHeader.addEventListener('click', () => {
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  }, { once: true });

  document.getElementById('about-page-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('pg-err');
    const saveBtn = document.getElementById('ab-save-btn');
    errEl.classList.add('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving & Syncing...';

    try {
      const val = (id) => document.getElementById(id)?.value.trim() || '';
      const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

      const sectionsJson = {
        hero: {
          pill: val('ab-hero-pill'),
          title: val('ab-hero-title'),
          subtitle: val('ab-hero-sub'),
          bgImageUrl: hero.bgImageUrl || 'images/hero-himalayas.webp',
          metrics: readAll('[data-ab-hero-metric]', (el) => ({
            value: el.querySelector('[data-k="value"]').value.trim(),
            label: el.querySelector('[data-k="label"]').value.trim()
          })).filter((m) => m.value || m.label),
          ctas: readAll('[data-ab-hero-cta]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((c) => c.label)
        },
        trustBar: readAll('[data-ab-trust]', (el) => ({
          value: el.querySelector('[data-k="value"]').value.trim(),
          label: el.querySelector('[data-k="label"]').value.trim()
        })).filter((t) => t.value || t.label),
        story: {
          pill: val('ab-story-pill'),
          title: val('ab-story-title'),
          paragraphs: [val('ab-story-p1'), val('ab-story-p2')].filter(Boolean),
          calloutTitle: val('ab-story-ctitle'),
          calloutText: val('ab-story-ctext'),
          imageUrl: val('ab-story-img'),
          imageAlt: val('ab-story-alt')
        },
        timeline: {
          pill: val('ab-tl-pill'),
          title: val('ab-tl-title'),
          subtitle: val('ab-tl-sub'),
          items: readAll('[data-ab-timeline]', (el) => ({
            year: el.querySelector('[data-k="year"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            bodyHtml: el.querySelector('[data-k="bodyHtml"]').value.trim()
          })).filter((it) => it.title)
        },
        operationalChain: {
          pill: val('ab-op-pill'),
          title: val('ab-op-title'),
          subtitle: val('ab-op-sub'),
          steps: readAll('[data-ab-opstep]', (el) => ({
            step: el.querySelector('[data-k="step"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((st) => st.title),
          ntbTitle: val('ab-ntb-title'),
          ntbBody: val('ab-ntb-body')
        },
        founder: {
          pill: val('ab-f-pill'),
          title: val('ab-f-title'),
          imageUrl: val('ab-f-img'),
          name: val('ab-f-name'),
          role: val('ab-f-role'),
          kicker: val('ab-f-kicker'),
          headline: val('ab-f-headline'),
          quote: val('ab-f-quote'),
          bio: val('ab-f-bio'),
          stats: readAll('[data-ab-fstat]', (el) => ({
            value: el.querySelector('[data-k="value"]').value.trim(),
            label: el.querySelector('[data-k="label"]').value.trim()
          })).filter((st) => st.value),
          ctaLabel: val('ab-f-ctalbl'),
          ctaHref: val('ab-f-ctahref')
        },
        guides: {
          pill: val('ab-g-pill'),
          title: val('ab-g-title'),
          subtitle: val('ab-g-sub'),
          items: readAll('[data-ab-guide]', (el) => ({
            avatarUrl: el.querySelector('[data-k="avatarUrl"]').value.trim(),
            name: el.querySelector('[data-k="name"]').value.trim(),
            role: el.querySelector('[data-k="role"]').value.trim(),
            home: el.querySelector('[data-k="home"]').value.trim(),
            experience: el.querySelector('[data-k="experience"]').value.trim(),
            specialties: el.querySelector('[data-k="specialties"]').value.trim(),
            languages: el.querySelector('[data-k="languages"]').value.trim(),
            quote: el.querySelector('[data-k="quote"]').value.trim()
          })).filter((g) => g.name),
          ctaLabel: val('ab-g-ctalbl'),
          ctaHref: val('ab-g-ctahref')
        },
        fieldAndDay: {
          fieldPill: val('ab-fd-fpill'),
          fieldTitle: val('ab-fd-ftitle'),
          fieldIntro: val('ab-fd-fintro'),
          fieldCards: readAll('[data-ab-fcard]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((fc) => fc.title),
          dayPill: val('ab-fd-dpill'),
          dayTitle: val('ab-fd-dtitle'),
          daySteps: readAll('[data-ab-daystep]', (el) => ({
            time: el.querySelector('[data-k="time"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((ds) => ds.title)
        },
        safety: {
          pill: val('ab-sf-pill'),
          title: val('ab-sf-title'),
          subtitle: val('ab-sf-sub'),
          phases: readAll('[data-ab-safety-phase]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            items: el.querySelector('[data-k="items"]').value.split('\n').map((x) => x.trim()).filter(Boolean)
          })).filter((ph) => ph.title),
          riskTitle: val('ab-sf-rtitle'),
          riskBody: val('ab-sf-rbody')
        },
        welfareAndSustainability: {
          welfarePill: val('ab-wf-pill'),
          welfareTitle: val('ab-wf-title'),
          welfareIntro: val('ab-wf-intro'),
          welfareBullets: readAll('[data-ab-wbullet]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            text: el.querySelector('[data-k="text"]').value.trim()
          })).filter((b) => b.label),
          sustPill: val('ab-wf-spill'),
          sustTitle: val('ab-wf-stitle'),
          sustPillars: readAll('[data-ab-sust]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((sp) => sp.title)
        },
        moneyBreakdown: {
          pill: val('ab-mn-pill'),
          title: val('ab-mn-title'),
          subtitle: val('ab-mn-sub'),
          items: readAll('[data-ab-money]', (el) => ({
            percent: el.querySelector('[data-k="percent"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((mi) => mi.title)
        },
        proofWall: {
          pill: val('ab-pr-pill'),
          title: val('ab-pr-title'),
          subtitle: val('ab-pr-sub'),
          items: readAll('[data-ab-proof]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            authority: el.querySelector('[data-k="authority"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            modalDesc: el.querySelector('[data-k="modalDesc"]').value.trim()
          })).filter((pi) => pi.title)
        },
        officeAndPromises: {
          officePill: val('ab-of-pill'),
          officeTitle: val('ab-of-title'),
          officeIntro: val('ab-of-intro'),
          address: val('ab-of-addr'),
          hoursHtml: val('ab-of-hours'),
          hotline: val('ab-of-hotline'),
          promisePill: val('ab-pm-pill'),
          promiseTitle: val('ab-pm-title'),
          promises: readAll('[data-ab-promise]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((pr) => pr.title)
        },
        storiesAndJournal: {
          pill: val('ab-sj-pill'),
          title: val('ab-sj-title'),
          subtitle: val('ab-sj-sub'),
          storyAvatar: val('ab-sj-avatar'),
          storyName: val('ab-sj-name'),
          storyMeta: val('ab-sj-meta'),
          storyQuote: val('ab-sj-quote'),
          journalTitle: val('ab-sj-jtitle'),
          journalMeta: val('ab-sj-jmeta'),
          journalBody: val('ab-sj-jbody')
        },
        regions: {
          pill: val('ab-rg-pill'),
          title: val('ab-rg-title'),
          subtitle: val('ab-rg-sub'),
          items: readAll('[data-ab-region]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((ri) => ri.label)
        },
        faqs: {
          subtitle: val('ab-faq-sub'),
          categories: readAll('[data-ab-faqcat]', (catEl) => ({
            key: catEl.getAttribute('data-ab-faqcat'),
            label: catEl.getAttribute('data-ab-faqlabel'),
            items: Array.from(catEl.querySelectorAll('[data-ab-faq-item]')).map((it) => ({
              question: it.querySelector('[data-k="question"]').value.trim(),
              answer: it.querySelector('[data-k="answer"]').value.trim()
            })).filter((q) => q.question && q.answer)
          }))
        },
        bottomCta: {
          pill: val('ab-cta-pill'),
          title: val('ab-cta-title'),
          body: val('ab-cta-body'),
          primaryLabel: val('ab-cta-primary'),
          whatsappLabel: val('ab-cta-walbl'),
          whatsappUrl: val('ab-cta-waurl')
        }
      };

      const payload = {
        title: val('ab-hero-title') || page.title,
        status: document.getElementById('ab-status').value,
        sectionsJson,
        seo: {
          metaTitle: val('ab-seo-title') || undefined,
          metaDescription: val('ab-seo-desc') || null,
          canonicalUrl: val('ab-seo-canon') || null
        }
      };

      const res = await apiRequest(`/admin/pages/${page.slug}`, { method: 'PATCH', body: payload });
      closeModal();
      if (res && res.publishedRoute) {
        showToast(`Saved & synced live page ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
      } else {
        showToast('About Us page saved successfully.', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save & Sync /about-us/';
    }
  });
}
