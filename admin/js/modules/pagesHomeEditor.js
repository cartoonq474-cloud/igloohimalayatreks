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
    <div class="admin-faq-card" data-hm-faq-item>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <input type="text" data-k="question" value="${escapeHtml(it.question || '')}" placeholder="FAQ question..." style="flex:1; font-weight:700; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px;">
        <button type="button" class="btn btn-outline btn-sm hm-del-faq" style="color:#DC2626; border-color:#FECACA;">Remove</button>
      </div>
      <textarea data-k="answer" rows="2" placeholder="Answer..." style="width:100%; padding:6px 9px; border:1px solid #CBD5E1; border-radius:6px; font-size:0.85rem;">${escapeHtml(it.answer || '')}</textarea>
    </div>`;
}

function attachHomeMediaPicker(bodyEl, targetId, previewId, onPicked) {
  const host = bodyEl.querySelector('#home-media-picker-box');
  if (!host) return;
  mountMediaPicker(host, {
    title: 'Select Image from Media Library',
    onSelect: ({ url }) => {
      const inp = document.getElementById(targetId);
      if (inp) inp.value = url;
      if (previewId) {
        const pv = document.getElementById(previewId);
        if (pv) {
          if (pv.tagName === 'IMG') pv.src = previewUrl(url);
          else pv.style.backgroundImage = `url('${previewUrl(url)}')`;
        }
      }
      if (typeof onPicked === 'function') onPicked(url);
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
  const mil = sec.milestones || {};
  const reg = sec.regions || {};
  const show = sec.showcases || {};
  const how = sec.howItWorks || {};
  const rev = sec.reviews || {};
  const gal = sec.gallery || {};
  const why = sec.whyUs || {};
  const fnd = sec.founder || {};
  const tm = sec.team || {};
  const resSec = sec.resources || {};
  const nw = sec.newsletter || {};
  const faqs = sec.faqs || {};
  const bc = sec.bottomCta || {};
  const assoc = sec.associated || {};

  document.getElementById('phase2-modal-title').textContent = 'Visual Homepage Builder — / (index.html)';
  const bodyEl = document.getElementById('phase2-modal-body');

  bodyEl.innerHTML = `
    <form id="home-page-editor-form" class="pkg-editor-shell">
      <div id="home-media-picker-box" class="hidden"></div>

      <div class="pkg-tabs-nav">
        <button type="button" class="pkg-tab-btn active" data-tab="hero">1. Hero &amp; Ticker</button>
        <button type="button" class="pkg-tab-btn" data-tab="milestones">2. Milestones &amp; Regions</button>
        <button type="button" class="pkg-tab-btn" data-tab="showcases">3. Showcases &amp; Steps</button>
        <button type="button" class="pkg-tab-btn" data-tab="why">4. Why Us &amp; Gallery</button>
        <button type="button" class="pkg-tab-btn" data-tab="founder">5. Founder &amp; Team</button>
        <button type="button" class="pkg-tab-btn" data-tab="reviews">6. Reviews &amp; Newsletter</button>
        <button type="button" class="pkg-tab-btn" data-tab="faqs">7. FAQs, CTA &amp; Partners</button>
        <button type="button" class="pkg-tab-btn" data-tab="seo">8. Status &amp; SEO</button>
      </div>

      <!-- TAB 1: Hero & Ticker -->
      <div class="pkg-tab-pane active" data-pane="hero">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>01. Flagship Video/Poster Hero Banner</h4></div>
          <div id="hm-hero-bg-prev" class="admin-home-hero-preview" style="background-image:url('${escapeHtml(previewUrl(hero.posterUrl || 'images/hero-himalayas.webp'))}');">
            <span style="background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.28); padding:3px 10px; border-radius:999px; font-size:0.74rem; width:fit-content;">Google Rating: <strong id="hm-hero-rating-prev">${escapeHtml(hero.ratingText || '4.9')}</strong> / 5</span>
            <h3 style="margin:0; font-size:1.35rem; font-weight:800; color:#fff;"><span style="background:#10B981; padding:2px 8px; border-radius:6px;" id="hm-hero-pill-prev">${escapeHtml(hero.pillHighlight || '')}</span> <span id="hm-hero-title-prev">${escapeHtml(hero.titleMain || '')}</span></h3>
            <p id="hm-hero-intro-prev" style="margin:0; font-size:0.84rem; color:#E2E8F0;">${escapeHtml(hero.introText || '')}</p>
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label>Hero Poster Fallback Image</label>
              <div style="display:flex; gap:6px;">
                <input id="hm-hero-poster" type="text" value="${escapeHtml(hero.posterUrl || 'images/hero-himalayas.webp')}" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-hero-poster" data-preview="hm-hero-bg-prev">Media</button>
              </div>
            </div>
            <div class="form-field"><label>Google Rating Score (e.g. 4.9)</label><input id="hm-hero-rating" type="text" value="${escapeHtml(hero.ratingText || '4.9')}"></div>
          </div>

          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>H1 Green Highlight Pill</label><input id="hm-hero-pill" type="text" value="${escapeHtml(hero.pillHighlight || '')}"></div>
            <div class="form-field"><label>H1 Main Headline *</label><input id="hm-hero-title" type="text" value="${escapeHtml(hero.titleMain || '')}" required></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Visible Subheading Paragraph</label><textarea id="hm-hero-intro" rows="2">${escapeHtml(hero.introText || '')}</textarea></div>
          <div class="form-field" style="margin-top:8px;"><label>Expandable "Learn more" Copy</label><textarea id="hm-hero-extra" rows="2">${escapeHtml(hero.extraText || '')}</textarea></div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field"><label>Expand Link Label</label><input id="hm-hero-learn" type="text" value="${escapeHtml(hero.learnMoreLabel || 'Learn more')}"></div>
            <div class="form-field"><label>Proof Pill Text</label><input id="hm-hero-trusted" type="text" value="${escapeHtml(hero.trustedLabel || '')}"></div>
            <div class="form-field"><label>Primary CTA Button</label><input id="hm-hero-cta" type="text" value="${escapeHtml(hero.ctaButtonLabel || '')}"></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>02. Horizontal Trust Ticker Features (${arr(hero.tickerItems).length})</h4></div>
          <div class="admin-home-cards-3">
            ${arr(hero.tickerItems).map((t) => `
              <div class="admin-about-trust-card" data-hm-ticker>
                <input type="text" data-k="label" value="${escapeHtml(t.label || '')}" placeholder="Feature label..." style="font-weight:700;">
                <input type="text" data-k="tooltip" value="${escapeHtml(t.tooltip || '')}" placeholder="Hover tooltip...">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 2: Milestones & Regions -->
      <div class="pkg-tab-pane" data-pane="milestones">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>03. Verified Summit Milestones Gallery (${arr(mil.cards).length})</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="hm-mil-pill" type="text" value="${escapeHtml(mil.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="hm-mil-title" type="text" value="${escapeHtml(mil.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-mil-desc" type="text" value="${escapeHtml(mil.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(mil.cards).map((c, i) => `
              <div class="admin-about-trust-card" data-hm-milestone>
                <div style="display:flex; gap:8px; align-items:center;">
                  <img id="hm-mil-imgprev-${i}" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(c.imageUrl || ''))}" alt="">
                  <input id="hm-mil-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(c.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-mil-img-${i}" data-preview="hm-mil-imgprev-${i}">Media</button>
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Summit Title" style="font-weight:700;">
                  <input type="text" data-k="altitude" value="${escapeHtml(c.altitude || '')}" placeholder="5,364 m">
                </div>
                <div class="form-row-3">
                  <input type="text" data-k="tag" value="${escapeHtml(c.tag || '')}" placeholder="Tag">
                  <input type="text" data-k="subtitle" value="${escapeHtml(c.subtitle || '')}" placeholder="Subtitle">
                  <input type="text" data-k="href" value="${escapeHtml(c.href || '')}" placeholder="trek/...">
                </div>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>04. Explore Nepal by Trekking Region (${arr(reg.cards).length})</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="hm-reg-pill" type="text" value="${escapeHtml(reg.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="hm-reg-title" type="text" value="${escapeHtml(reg.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-reg-desc" type="text" value="${escapeHtml(reg.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(reg.cards).map((c, i) => `
              <div class="admin-about-trust-card" data-hm-region>
                <div style="display:flex; gap:8px; align-items:center;">
                  <img id="hm-reg-imgprev-${i}" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(c.imageUrl || ''))}" alt="">
                  <input id="hm-reg-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(c.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-reg-img-${i}" data-preview="hm-reg-imgprev-${i}">Media</button>
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Region Title" style="font-weight:700;">
                  <input type="text" data-k="badge" value="${escapeHtml(c.badge || '')}" placeholder="KHUMBU VALLEY">
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="subregion" value="${escapeHtml(c.subregion || '')}" placeholder="District / Location">
                  <input type="text" data-k="href" value="${escapeHtml(c.href || '')}" placeholder="everest-region-treks/">
                </div>
                <input type="text" data-k="summary" value="${escapeHtml(c.summary || '')}" placeholder="Hover summary...">
                <input type="text" data-k="ctaLabel" value="${escapeHtml(c.ctaLabel || '')}" placeholder="Explore Region →">
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 3: Showcases & How It Works -->
      <div class="pkg-tab-pane" data-pane="showcases">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>05–08. Package &amp; Tour Showcase Headings (Cards managed in Packages CMS)</h4></div>
          <div class="admin-home-cards-4">
            <div class="admin-about-trust-card">
              <strong style="color:#0E3458;">Section 1.5 — Activity Services Header</strong>
              <input id="hm-sw-act-title" type="text" value="${escapeHtml(show.activityTitleHtml || '')}" placeholder="Title HTML">
              <textarea id="hm-sw-act-sub" rows="2">${escapeHtml(show.activitySubtitle || '')}</textarea>
            </div>
            <div class="admin-about-trust-card">
              <strong style="color:#0E3458;">Popular Treks Header</strong>
              <input id="hm-sw-pop-title" type="text" value="${escapeHtml(show.popularTitle || '')}">
              <textarea id="hm-sw-pop-desc" rows="2">${escapeHtml(show.popularDesc || '')}</textarea>
            </div>
            <div class="admin-about-trust-card">
              <strong style="color:#0E3458;">Peak Climbing Section Header</strong>
              <input id="hm-sw-pk-pill" type="text" value="${escapeHtml(show.peakPill || '')}" placeholder="Pill">
              <input id="hm-sw-pk-title" type="text" value="${escapeHtml(show.peakTitleHtml || '')}" placeholder="Title HTML">
              <textarea id="hm-sw-pk-desc" rows="2">${escapeHtml(show.peakDesc || '')}</textarea>
            </div>
            <div class="admin-about-trust-card">
              <strong style="color:#0E3458;">Tour Packages Section Header</strong>
              <input id="hm-sw-tr-pill" type="text" value="${escapeHtml(show.tourPill || '')}" placeholder="Pill">
              <input id="hm-sw-tr-title" type="text" value="${escapeHtml(show.tourTitleHtml || '')}" placeholder="Title HTML">
              <textarea id="hm-sw-tr-desc" rows="2">${escapeHtml(show.tourDesc || '')}</textarea>
            </div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>09. How Does Igloo Himalaya Treks Work? (${arr(how.steps).length} Steps)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="hm-hw-pill" type="text" value="${escapeHtml(how.pill || '')}"></div>
            <div class="form-field"><label>Title (HTML)</label><input id="hm-hw-title" type="text" value="${escapeHtml(how.titleHtml || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-hw-desc" type="text" value="${escapeHtml(how.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-3">
            ${arr(how.steps).map((st) => `
              <div class="admin-home-step-card" data-hm-howstep>
                <input type="text" data-k="badge" value="${escapeHtml(st.badge || '')}" style="background:rgba(255,255,255,0.12); color:#fff; border:1px solid rgba(255,255,255,0.25); border-radius:6px; padding:4px 8px; font-weight:700;">
                <input type="text" data-k="title" value="${escapeHtml(st.title || '')}" style="background:#fff; color:#0E3458; border:1px solid #CBD5E1; border-radius:6px; padding:5px 8px; font-weight:700;">
                <textarea data-k="desc" rows="2" style="background:#fff; color:#334155; border:1px solid #CBD5E1; border-radius:6px; padding:5px 8px; font-size:0.82rem;">${escapeHtml(st.desc || '')}</textarea>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 4: Why Choose Us & Experience Gallery -->
      <div class="pkg-tab-pane" data-pane="why">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>10. Why Igloo Himalaya Treks? (${arr(why.cards).length} Pillars)</h4></div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Heading</label><input id="hm-why-title" type="text" value="${escapeHtml(why.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-why-desc" type="text" value="${escapeHtml(why.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-4">
            ${arr(why.cards).map((c) => `
              <div class="admin-about-trust-card" data-hm-whycard>
                <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" style="font-weight:700;">
                <textarea data-k="desc" rows="2">${escapeHtml(c.desc || '')}</textarea>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>11. Experience Collage Gallery (${arr(gal.cards).length} Tiles)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Pill</label><input id="hm-gl-pill" type="text" value="${escapeHtml(gal.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="hm-gl-title" type="text" value="${escapeHtml(gal.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-gl-desc" type="text" value="${escapeHtml(gal.desc || '')}"></div>
          </div>
          <div class="admin-home-cards-3">
            ${arr(gal.cards).map((c, i) => `
              <div class="admin-about-trust-card" data-hm-galcard>
                <div style="display:flex; gap:6px; align-items:center;">
                  <img id="hm-gl-imgprev-${i}" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(c.imageUrl || ''))}" alt="">
                  <input id="hm-gl-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(c.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-gl-img-${i}" data-preview="hm-gl-imgprev-${i}">Media</button>
                </div>
                <input type="text" data-k="badge" value="${escapeHtml(c.badge || '')}" placeholder="BADGE">
                <input type="text" data-k="title" value="${escapeHtml(c.title || '')}" placeholder="Card title" style="font-weight:700;">
                <textarea data-k="desc" rows="2">${escapeHtml(c.desc || '')}</textarea>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- TAB 5: Founder & Team Specialists -->
      <div class="pkg-tab-pane" data-pane="founder">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>12. Message from Our Founder</h4></div>
          <div class="form-row-3">
            <div class="form-field"><label>Pill</label><input id="hm-fn-pill" type="text" value="${escapeHtml(fnd.pill || '')}"></div>
            <div class="form-field"><label>Title (HTML)</label><input id="hm-fn-title" type="text" value="${escapeHtml(fnd.titleHtml || '')}"></div>
            <div class="form-field"><label>Left Subtitle</label><input id="hm-fn-sub" type="text" value="${escapeHtml(fnd.subDesc || '')}"></div>
          </div>
          <div class="form-row-3" style="margin-top:8px;">
            <div class="form-field">
              <label>Founder Avatar</label>
              <div style="display:flex; gap:6px; align-items:center;">
                <img id="hm-fn-avprev" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(fnd.avatarUrl || ''))}" alt="">
                <input id="hm-fn-av" type="text" value="${escapeHtml(fnd.avatarUrl || '')}" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-fn-av" data-preview="hm-fn-avprev">Media</button>
              </div>
            </div>
            <div class="form-field"><label>Name</label><input id="hm-fn-name" type="text" value="${escapeHtml(fnd.name || '')}"></div>
            <div class="form-field"><label>Role &amp; Experience</label><input id="hm-fn-role" type="text" value="${escapeHtml(fnd.role || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Promise Callout Box</label><input id="hm-fn-promise" type="text" value="${escapeHtml(fnd.promiseText || '')}"></div>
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

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>13. Team Specialists Grid (${arr(tm.cards).length} Featured Leaders)</h4></div>
          <div class="form-row-2" style="margin-bottom:10px;">
            <div class="form-field"><label>Title (HTML)</label><input id="hm-tm-title" type="text" value="${escapeHtml(tm.titleHtml || '')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="hm-tm-sub" type="text" value="${escapeHtml(tm.subtitle || '')}"></div>
          </div>
          <div class="admin-home-cards-3">
            ${arr(tm.cards).map((c, i) => `
              <div class="admin-about-trust-card" data-hm-teamcard>
                <div style="display:flex; gap:6px; align-items:center;">
                  <img id="hm-tm-imgprev-${i}" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(c.imageUrl || ''))}" alt="">
                  <input id="hm-tm-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(c.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-tm-img-${i}" data-preview="hm-tm-imgprev-${i}">Media</button>
                </div>
                <input type="text" data-k="name" value="${escapeHtml(c.name || '')}" style="font-weight:700;">
                <input type="text" data-k="role" value="${escapeHtml(c.role || '')}">
                <textarea data-k="bio" rows="2">${escapeHtml(c.bio || '')}</textarea>
                <input type="text" data-k="profileHref" value="${escapeHtml(c.profileHref || '')}" placeholder="team/...">
              </div>`).join('')}
          </div>
          <div class="form-row-3" style="margin-top:10px;">
            <div class="form-field"><label>Meet All Team CTA Label</label><input id="hm-tm-all" type="text" value="${escapeHtml(tm.allTeamLabel || '')}"></div>
            <div class="form-field"><label>Floating Support Name</label><input id="hm-tm-supname" type="text" value="${escapeHtml(tm.supportName || '')}"></div>
            <div class="form-field"><label>Floating Support Subtext</label><input id="hm-tm-supsub" type="text" value="${escapeHtml(tm.supportSubtitle || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field">
              <label>Support Rep Avatar</label>
              <div style="display:flex; gap:6px;">
                <img id="hm-tm-supavprev" class="admin-about-guide-avatar" src="${escapeHtml(previewUrl(tm.supportAvatar || ''))}" alt="">
                <input id="hm-tm-supav" type="text" value="${escapeHtml(tm.supportAvatar || '')}" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-tm-supav" data-preview="hm-tm-supavprev">Media</button>
              </div>
            </div>
            <div class="form-field"><label>Support Button Label</label><input id="hm-tm-supbtn" type="text" value="${escapeHtml(tm.supportBtnLabel || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 6: Reviews Header, Resources & Newsletter -->
      <div class="pkg-tab-pane" data-pane="reviews">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>14. Reviews Section Header &amp; Platform Score</h4></div>
          <div class="form-row-3">
            <div class="form-field"><label>Pill</label><input id="hm-rv-pill" type="text" value="${escapeHtml(rev.pill || '')}"></div>
            <div class="form-field"><label>Heading</label><input id="hm-rv-title" type="text" value="${escapeHtml(rev.title || '')}"></div>
            <div class="form-field"><label>Description</label><input id="hm-rv-desc" type="text" value="${escapeHtml(rev.desc || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Platform Score (e.g. 4.9)</label><input id="hm-rv-score" type="text" value="${escapeHtml(rev.platformScore || '')}"></div>
            <div class="form-field"><label>Review Count Text</label><input id="hm-rv-count" type="text" value="${escapeHtml(rev.platformCountText || '')}"></div>
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>15. Resources &amp; Newsletter CTA</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Resources Pill</label><input id="hm-rs-badge" type="text" value="${escapeHtml(resSec.badge || '')}"></div>
            <div class="form-field"><label>Resources Heading (HTML)</label><input id="hm-rs-title" type="text" value="${escapeHtml(resSec.titleHtml || '')}"></div>
          </div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Resources View All Label</label><input id="hm-rs-lbl" type="text" value="${escapeHtml(resSec.viewAllLabel || '')}"></div>
            <div class="form-field"><label>Resources View All URL</label><input id="hm-rs-href" type="text" value="${escapeHtml(resSec.viewAllHref || 'blog/')}"></div>
          </div>
          <hr style="border:none; border-top:1px solid #E2E8F0; margin:12px 0;">
          <div class="form-row-2">
            <div class="form-field"><label>Newsletter Title</label><input id="hm-nw-title" type="text" value="${escapeHtml(nw.title || '')}"></div>
            <div class="form-field">
              <label>Laptop Screen Image</label>
              <div style="display:flex; gap:6px;">
                <img id="hm-nw-imgprev" class="admin-home-thumb-mini" src="${escapeHtml(previewUrl(nw.screenImageUrl || ''))}" alt="">
                <input id="hm-nw-img" type="text" value="${escapeHtml(nw.screenImageUrl || '')}" style="flex:1;">
                <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-nw-img" data-preview="hm-nw-imgprev">Media</button>
              </div>
            </div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Newsletter Description</label><textarea id="hm-nw-desc" rows="2">${escapeHtml(nw.desc || '')}</textarea></div>
          <div class="form-row-2" style="margin-top:8px;">
            <div class="form-field"><label>Email Placeholder</label><input id="hm-nw-ph" type="text" value="${escapeHtml(nw.placeholder || '')}"></div>
            <div class="form-field"><label>Button Label</label><input id="hm-nw-btn" type="text" value="${escapeHtml(nw.buttonLabel || '')}"></div>
          </div>
        </div>
      </div>

      <!-- TAB 7: FAQs, Bottom CTA & Associated Partners -->
      <div class="pkg-tab-pane" data-pane="faqs">
        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>16. Categorized Homepage FAQs (${arr(faqs.categories).length} Categories)</h4></div>
          <div class="form-row-3" style="margin-bottom:10px;">
            <div class="form-field"><label>Title Prefix</label><input id="hm-faq-prefix" type="text" value="${escapeHtml(faqs.titlePrefix || 'Frequently Asked')}"></div>
            <div class="form-field"><label>Highlighted Word</label><input id="hm-faq-hl" type="text" value="${escapeHtml(faqs.titleHighlight || 'Questions')}"></div>
            <div class="form-field"><label>Subtitle</label><input id="hm-faq-sub" type="text" value="${escapeHtml(faqs.subtitle || '')}"></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${arr(faqs.categories).map((cat) => `
              <div class="admin-faq-shell" style="margin-bottom:0; padding:12px;" data-hm-faqcat="${escapeHtml(cat.key || '')}">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                  <input type="text" data-k="catLabel" value="${escapeHtml(cat.label || '')}" style="font-weight:800; color:#0E3458; padding:5px 9px; border:1px solid #CBD5E1; border-radius:7px;">
                  <button type="button" class="btn btn-outline btn-sm hm-add-faq">+ Add FAQ</button>
                </div>
                <div class="hm-faq-items" style="display:flex; flex-direction:column; gap:8px;">
                  ${arr(cat.items).map((it) => renderFaqRow(it)).join('')}
                </div>
              </div>`).join('')}
          </div>
        </div>

        <div class="admin-section-card">
          <div class="pkg-section-head"><h4>17. Rounded Bottom Adventure CTA &amp; 18. Associated Partners (${arr(assoc.logos).length})</h4></div>
          <div class="form-row-2">
            <div class="form-field"><label>Bottom CTA Title</label><input id="hm-bc-title" type="text" value="${escapeHtml(bc.title || '')}"></div>
            <div class="form-field"><label>Bottom CTA Button Label</label><input id="hm-bc-btn" type="text" value="${escapeHtml(bc.buttonLabel || '')}"></div>
          </div>
          <div class="form-field" style="margin-top:8px;"><label>Bottom CTA Description</label><textarea id="hm-bc-desc" rows="2">${escapeHtml(bc.desc || '')}</textarea></div>
          <div class="form-field" style="margin-top:10px;"><label>Associated Section Title</label><input id="hm-as-title" type="text" value="${escapeHtml(assoc.title || '')}"></div>
          <div class="admin-home-cards-4" style="margin-top:8px;">
            ${arr(assoc.logos).map((lg, i) => `
              <div class="admin-about-trust-card" data-hm-assoc>
                <div style="display:flex; gap:6px; align-items:center;">
                  <img id="hm-as-prev-${i}" class="admin-home-thumb-mini" style="object-fit:contain; padding:3px;" src="${escapeHtml(previewUrl(lg.imageUrl || ''))}" alt="">
                  <input id="hm-as-img-${i}" type="text" data-k="imageUrl" value="${escapeHtml(lg.imageUrl || '')}" style="flex:1;">
                  <button type="button" class="btn btn-outline btn-sm hm-pick-media" data-target="hm-as-img-${i}" data-preview="hm-as-prev-${i}">Media</button>
                </div>
                <div class="form-row-2">
                  <input type="text" data-k="title" value="${escapeHtml(lg.title || '')}" placeholder="Organization title">
                  <input type="text" data-k="href" value="${escapeHtml(lg.href || '')}" placeholder="https://...">
                </div>
              </div>`).join('')}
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
          <div class="form-field" style="margin-top:8px;"><label>Meta Keywords</label><input id="hm-seo-kw" type="text" value="${escapeHtml(sec.seoKeywords || '')}"></div>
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
  `;

  modal.classList.remove('hidden');

  const closeModal = () => {
    modal.classList.add('hidden');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
  };
  document.getElementById('hm-cancel-btn').addEventListener('click', closeModal);

  // Tabs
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
  bindLive('hm-hero-rating', 'hm-hero-rating-prev');
  bindLive('hm-hero-pill', 'hm-hero-pill-prev');
  bindLive('hm-hero-title', 'hm-hero-title-prev');
  bindLive('hm-hero-intro', 'hm-hero-intro-prev');

  // Media picker triggers
  bodyEl.querySelectorAll('.hm-pick-media').forEach((btn) => {
    btn.addEventListener('click', () => {
      attachHomeMediaPicker(bodyEl, btn.getAttribute('data-target'), btn.getAttribute('data-preview'));
    });
  });

  // FAQ repeaters
  bodyEl.querySelectorAll('.hm-add-faq').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = btn.closest('[data-hm-faqcat]')?.querySelector('.hm-faq-items');
      if (!list) return;
      list.insertAdjacentHTML('beforeend', renderFaqRow({}));
      list.lastElementChild?.querySelector('.hm-del-faq')?.addEventListener('click', (ev) => {
        ev.currentTarget.closest('[data-hm-faq-item]')?.remove();
      });
    });
  });
  bodyEl.querySelectorAll('.hm-del-faq').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-hm-faq-item]')?.remove());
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
    const readAll = (sel, mapper) => Array.from(bodyEl.querySelectorAll(sel)).map(mapper);

    try {
      const sectionsJson = {
        hero: {
          posterUrl: val('hm-hero-poster'),
          ratingText: val('hm-hero-rating') || '4.9',
          pillHighlight: val('hm-hero-pill'),
          titleMain: val('hm-hero-title'),
          introText: val('hm-hero-intro'),
          extraText: val('hm-hero-extra'),
          learnMoreLabel: val('hm-hero-learn') || 'Learn more',
          trustedLabel: val('hm-hero-trusted'),
          ctaButtonLabel: val('hm-hero-cta'),
          tickerItems: readAll('[data-hm-ticker]', (el) => ({
            label: el.querySelector('[data-k="label"]').value.trim(),
            tooltip: el.querySelector('[data-k="tooltip"]').value.trim()
          })).filter((t) => t.label)
        },
        milestones: {
          pill: val('hm-mil-pill'),
          title: val('hm-mil-title'),
          desc: val('hm-mil-desc'),
          cards: readAll('[data-hm-milestone]', (el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            altitude: el.querySelector('[data-k="altitude"]').value.trim(),
            tag: el.querySelector('[data-k="tag"]').value.trim(),
            subtitle: el.querySelector('[data-k="subtitle"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim()
          })).filter((c) => c.title)
        },
        regions: {
          pill: val('hm-reg-pill'),
          title: val('hm-reg-title'),
          desc: val('hm-reg-desc'),
          cards: readAll('[data-hm-region]', (el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            badge: el.querySelector('[data-k="badge"]').value.trim(),
            subregion: el.querySelector('[data-k="subregion"]').value.trim(),
            summary: el.querySelector('[data-k="summary"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim(),
            ctaLabel: el.querySelector('[data-k="ctaLabel"]').value.trim()
          })).filter((c) => c.title)
        },
        showcases: {
          activityTitleHtml: val('hm-sw-act-title'),
          activitySubtitle: val('hm-sw-act-sub'),
          popularTitle: val('hm-sw-pop-title'),
          popularDesc: val('hm-sw-pop-desc'),
          peakPill: val('hm-sw-pk-pill'),
          peakTitleHtml: val('hm-sw-pk-title'),
          peakDesc: val('hm-sw-pk-desc'),
          tourPill: val('hm-sw-tr-pill'),
          tourTitleHtml: val('hm-sw-tr-title'),
          tourDesc: val('hm-sw-tr-desc')
        },
        howItWorks: {
          pill: val('hm-hw-pill'),
          titleHtml: val('hm-hw-title'),
          desc: val('hm-hw-desc'),
          steps: readAll('[data-hm-howstep]', (el) => ({
            badge: el.querySelector('[data-k="badge"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((s) => s.title)
        },
        reviews: {
          pill: val('hm-rv-pill'),
          title: val('hm-rv-title'),
          desc: val('hm-rv-desc'),
          platformScore: val('hm-rv-score'),
          platformCountText: val('hm-rv-count')
        },
        gallery: {
          pill: val('hm-gl-pill'),
          title: val('hm-gl-title'),
          desc: val('hm-gl-desc'),
          cards: readAll('[data-hm-galcard]', (el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            badge: el.querySelector('[data-k="badge"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((c) => c.title)
        },
        whyUs: {
          title: val('hm-why-title'),
          desc: val('hm-why-desc'),
          cards: readAll('[data-hm-whycard]', (el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((c) => c.title)
        },
        founder: {
          pill: val('hm-fn-pill'),
          titleHtml: val('hm-fn-title'),
          subDesc: val('hm-fn-sub'),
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
        team: {
          titleHtml: val('hm-tm-title'),
          subtitle: val('hm-tm-sub'),
          cards: readAll('[data-hm-teamcard]', (el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            name: el.querySelector('[data-k="name"]').value.trim(),
            role: el.querySelector('[data-k="role"]').value.trim(),
            bio: el.querySelector('[data-k="bio"]').value.trim(),
            profileHref: el.querySelector('[data-k="profileHref"]').value.trim()
          })).filter((c) => c.name),
          allTeamLabel: val('hm-tm-all'),
          supportAvatar: val('hm-tm-supav'),
          supportName: val('hm-tm-supname'),
          supportSubtitle: val('hm-tm-supsub'),
          supportBtnLabel: val('hm-tm-supbtn')
        },
        resources: {
          badge: val('hm-rs-badge'),
          titleHtml: val('hm-rs-title'),
          viewAllLabel: val('hm-rs-lbl'),
          viewAllHref: val('hm-rs-href')
        },
        newsletter: {
          title: val('hm-nw-title'),
          desc: val('hm-nw-desc'),
          placeholder: val('hm-nw-ph'),
          buttonLabel: val('hm-nw-btn'),
          screenImageUrl: val('hm-nw-img')
        },
        faqs: {
          titlePrefix: val('hm-faq-prefix'),
          titleHighlight: val('hm-faq-hl'),
          subtitle: val('hm-faq-sub'),
          categories: readAll('[data-hm-faqcat]', (catEl) => ({
            key: catEl.getAttribute('data-hm-faqcat'),
            label: catEl.querySelector('[data-k="catLabel"]').value.trim(),
            items: Array.from(catEl.querySelectorAll('[data-hm-faq-item]')).map((it) => ({
              question: it.querySelector('[data-k="question"]').value.trim(),
              answer: it.querySelector('[data-k="answer"]').value.trim()
            })).filter((q) => q.question && q.answer)
          }))
        },
        bottomCta: {
          title: val('hm-bc-title'),
          desc: val('hm-bc-desc'),
          buttonLabel: val('hm-bc-btn')
        },
        associated: {
          title: val('hm-as-title'),
          logos: readAll('[data-hm-assoc]', (el, i) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim(),
            alt: arr(assoc.logos)[i]?.alt || el.querySelector('[data-k="title"]').value.trim()
          })).filter((l) => l.imageUrl)
        },
        seoKeywords: val('hm-seo-kw')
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
