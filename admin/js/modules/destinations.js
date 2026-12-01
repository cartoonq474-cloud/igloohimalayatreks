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

function arr(val) {
  return Array.isArray(val) ? val : [];
}

const DEFAULT_FILTER_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22L12 2l8 20H4z"/><path d="M9 22l3-7 3 7H9z" fill="currentColor"/></svg>';

const BADGE_PRESETS = [
  { label: 'Navy (Classic)', value: 'var(--color-primary-navy)' },
  { label: 'Copper Orange (Featured)', value: 'var(--color-copper-orange)' },
  { label: 'Amber Gold (Luxury)', value: '#D97706' },
  { label: 'Coral Red (Heli)', value: '#E05A47' }
];

const LEGEND_PRESETS = [
  { label: 'Blue Route', bg: '#eff6ff', color: '#1d4ed8' },
  { label: 'Navy Route', bg: '#F2F4F6', color: '#0E3458' },
  { label: 'Amber Pass', bg: '#fffbeb', color: '#b45309' },
  { label: 'Emerald Loop', bg: '#ECFDF5', color: '#065F46' }
];

export async function renderDestinationsModule(container, { hasPerm }) {
  const canWrite = hasPerm('destinations:write');
  const canPublish = hasPerm('destinations:publish');

  function attachDestMediaPicker(targetInputId, targetPreviewId = null, onPicked = null) {
    const pickerHost = document.getElementById('dest-media-picker-box');
    if (!pickerHost) return;
    mountMediaPicker(pickerHost, {
      title: 'Pick Image from Media Library',
      onSelect: ({ url }) => {
        const inp = document.getElementById(targetInputId);
        if (inp) {
          inp.value = url;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (targetPreviewId) {
          const img = document.getElementById(targetPreviewId);
          if (img) img.src = previewUrl(url);
        }
        if (typeof onPicked === 'function') onPicked(url);
      }
    });
  }

  function renderFilterCardRow(card = {}, idx = 0) {
    return `
      <div class="admin-dest-filter-card" data-dest-filter>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="admin-dest-filter-icon">${card.iconSvg || DEFAULT_FILTER_ICON}</span>
            <strong style="font-size:0.82rem; color:#0E3458;">Filter #${idx + 1}</strong>
          </div>
          <div style="display:flex; gap:4px;">
            <button type="button" class="admin-itin-mini-btn dest-move-up" title="Move Up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn dest-move-down" title="Move Down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn danger dest-remove-card" title="Remove">&times;</button>
          </div>
        </div>
        <textarea class="hidden" data-k="iconSvg">${escapeHtml(card.iconSvg || DEFAULT_FILTER_ICON)}</textarea>
        <div class="form-field"><label>Card Title</label><input type="text" data-k="title" value="${escapeHtml(card.title || '')}" placeholder="e.g. Everest Base Camp Trek"></div>
        <div class="form-field"><label>Description</label><input type="text" data-k="desc" value="${escapeHtml(card.desc || '')}" placeholder="Short audience or style note"></div>
        <div class="form-field"><label>Link / Anchor</label><input type="text" data-k="href" value="${escapeHtml(card.href || '#best-treks')}" placeholder="#best-treks"></div>
      </div>`;
  }

  function renderTrekCardRow(card = {}, idx = 0) {
    const imgId = `dest-tc-img-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const prevId = `dest-tc-prev-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const badgeColor = card.badgeColor || 'var(--color-primary-navy)';
    const previewColor = badgeColor.includes('copper')
      ? '#F6851F'
      : (badgeColor.includes('navy') ? '#0E3458' : badgeColor);
    const matchedPreset = BADGE_PRESETS.some((p) => p.value === badgeColor) ? badgeColor : 'var(--color-primary-navy)';

    return `
      <div class="admin-dest-trek-card" data-dest-trek-card>
        <div class="admin-dest-trek-thumb">
          <img id="${prevId}" src="${escapeHtml(previewUrl(card.imageUrl || 'images/hero-himalayas.webp'))}" alt="">
          <span class="admin-dest-trek-badge-preview" data-badge-preview style="background:${escapeHtml(previewColor)};">${escapeHtml(card.badgeText || '14 DAYS • CLASSIC')}</span>
        </div>
        <div class="admin-dest-trek-body">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <strong style="font-size:0.8rem; color:#0E3458;">Package Card #${idx + 1}</strong>
            <div style="display:flex; gap:4px;">
              <button type="button" class="admin-itin-mini-btn dest-move-up" title="Move Up">&uarr;</button>
              <button type="button" class="admin-itin-mini-btn dest-move-down" title="Move Down">&darr;</button>
              <button type="button" class="admin-itin-mini-btn danger dest-remove-card" title="Remove">&times;</button>
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:end;">
            <div class="form-field" style="flex:1;"><label>Image Path</label><input id="${imgId}" type="text" data-k="imageUrl" value="${escapeHtml(card.imageUrl || '')}"></div>
            <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="${imgId}" data-preview="${prevId}">Pick</button>
          </div>
          <div class="form-row-2">
            <div class="form-field"><label>Top Pill Badge</label><input type="text" data-k="badgeText" value="${escapeHtml(card.badgeText || '')}" placeholder="14 DAYS • CLASSIC ROUTE"></div>
            <div class="form-field">
              <label>Badge Color</label>
              <select data-k="badgeColor">
                ${BADGE_PRESETS.map((p) => `<option value="${escapeHtml(p.value)}" ${matchedPreset === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-field"><label>Trek Title *</label><input type="text" data-k="title" value="${escapeHtml(card.title || '')}" placeholder="Everest Base Camp Trek – 14 Day"></div>
          <div class="form-field"><label>Summary Text</label><textarea data-k="desc" rows="2">${escapeHtml(card.desc || '')}</textarea></div>
          <div class="form-row-2">
            <div class="form-field"><label>From Price</label><input type="text" data-k="price" value="${escapeHtml(card.price || '')}" placeholder="$1,445"></div>
            <div class="form-field"><label>Package URL</label><input type="text" data-k="href" value="${escapeHtml(card.href || '')}" placeholder="../trek/everest-base-camp-trek/"></div>
          </div>
          <input type="hidden" data-k="imageAlt" value="${escapeHtml(card.imageAlt || card.title || '')}">
        </div>
      </div>`;
  }

  function renderCompareRow(row = {}) {
    return `
      <tr data-dest-compare-row>
        <td><input type="text" data-k="trek" value="${escapeHtml(row.trek || '')}" placeholder="Everest Base Camp"></td>
        <td><input type="text" data-k="experience" value="${escapeHtml(row.experience || '')}" placeholder="Classic"></td>
        <td><input type="text" data-k="terrain" value="${escapeHtml(row.terrain || '')}" placeholder="Moderate to challenging"></td>
        <td><input type="text" data-k="highlights" value="${escapeHtml(row.highlights || '')}" placeholder="EBC, Kala Patthar, Sherpa culture"></td>
        <td style="white-space:nowrap;">
          <button type="button" class="admin-itin-mini-btn dest-row-up" title="Up">&uarr;</button>
          <button type="button" class="admin-itin-mini-btn dest-row-down" title="Down">&darr;</button>
          <button type="button" class="admin-itin-mini-btn danger dest-remove-tr" title="Remove">&times;</button>
        </td>
      </tr>`;
  }

  function renderExpCardRow(card = {}, idx = 0) {
    const imgId = `dest-exp-img-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const prevId = `dest-exp-prev-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    return `
      <div class="admin-dest-trek-card" data-dest-exp-card>
        <div class="admin-dest-trek-thumb" style="height:106px;">
          <img id="${prevId}" src="${escapeHtml(previewUrl(card.imageUrl || 'images/hero-himalayas.webp'))}" alt="">
        </div>
        <div class="admin-dest-trek-body">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:0.8rem; color:#0E3458;">Style #${idx + 1}</strong>
            <div style="display:flex; gap:4px;">
              <button type="button" class="admin-itin-mini-btn dest-move-up">&uarr;</button>
              <button type="button" class="admin-itin-mini-btn dest-move-down">&darr;</button>
              <button type="button" class="admin-itin-mini-btn danger dest-remove-card">&times;</button>
            </div>
          </div>
          <div style="display:flex; gap:6px; align-items:end;">
            <div class="form-field" style="flex:1;"><label>Image Path</label><input id="${imgId}" type="text" data-k="imageUrl" value="${escapeHtml(card.imageUrl || '')}"></div>
            <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="${imgId}" data-preview="${prevId}">Pick</button>
          </div>
          <div class="form-field"><label>Audience Title</label><input type="text" data-k="title" value="${escapeHtml(card.title || '')}" placeholder="First-Time Trekkers"></div>
          <div class="form-field"><label>Description</label><textarea data-k="desc" rows="2">${escapeHtml(card.desc || '')}</textarea></div>
          <div class="form-row-2">
            <div class="form-field"><label>Link Label</label><input type="text" data-k="ctaText" value="${escapeHtml(card.ctaText || 'View Treks →')}"></div>
            <div class="form-field"><label>Target URL</label><input type="text" data-k="href" value="${escapeHtml(card.href || '')}"></div>
          </div>
          <input type="hidden" data-k="imageAlt" value="${escapeHtml(card.imageAlt || card.title || '')}">
        </div>
      </div>`;
  }

  function renderSimpleBulletRow(attrName, value = '') {
    return `
      <div class="admin-highlight-item" ${attrName}>
        <input type="text" data-k="text" value="${escapeHtml(value)}" placeholder="Enter bullet point...">
        <button type="button" class="admin-itin-mini-btn danger dest-remove-bullet" title="Remove">&times;</button>
      </div>`;
  }

  function renderTravelCardRow(card = {}, idx = 0) {
    return `
      <div class="pkg-repeater-card" data-dest-travel-card>
        <div class="pkg-repeater-head">
          <span class="pkg-repeater-title">Info Card #${idx + 1}</span>
          <button type="button" class="admin-itin-mini-btn danger dest-remove-card">Remove</button>
        </div>
        <div class="form-field"><label>Card Title</label><input type="text" data-k="title" value="${escapeHtml(card.title || '')}" placeholder="Permits & Regulations"></div>
        <div class="form-field" style="margin-top:6px;">
          <label>Bullets (one per line)</label>
          <textarea data-k="bullets" rows="3">${escapeHtml(arr(card.bullets).join('\n'))}</textarea>
        </div>
        <div class="form-row-2" style="margin-top:6px;">
          <div class="form-field"><label>Link Text</label><input type="text" data-k="ctaText" value="${escapeHtml(card.ctaText || 'Learn More →')}"></div>
          <div class="form-field"><label>Link URL</label><input type="text" data-k="href" value="${escapeHtml(card.href || '../nepal-travel-guide/')}"></div>
        </div>
      </div>`;
  }

  function renderFaqRow(faq = {}, idx = 0) {
    return `
      <div class="pkg-repeater-card" data-dest-faq-row>
        <div class="pkg-repeater-head">
          <span class="pkg-repeater-title">FAQ #${idx + 1}</span>
          <div style="display:flex; gap:4px;">
            <button type="button" class="admin-itin-mini-btn dest-move-up">&uarr;</button>
            <button type="button" class="admin-itin-mini-btn dest-move-down">&darr;</button>
            <button type="button" class="admin-itin-mini-btn danger dest-remove-card">&times;</button>
          </div>
        </div>
        <div class="form-field"><label>Question</label><input type="text" data-k="question" value="${escapeHtml(faq.question || '')}"></div>
        <div class="form-field" style="margin-top:6px;"><label>Answer</label><textarea data-k="answer" rows="3">${escapeHtml(faq.answer || '')}</textarea></div>
      </div>`;
  }

  function buildDefaultDestinationSections({ name, slug, tagline, summary }) {
    const cleanName = name || 'Himalayan Region';
    const heroSummary = summary || `Explore pristine alpine valleys, ancient monasteries, and high Himalayan passes across ${cleanName}.`;
    return {
      _schemaVersion: 1,
      seo: {
        metaTitle: `${cleanName} Treks & Expeditions 2026/2027 | Igloo Himalaya Treks`,
        metaDescription: heroSummary,
        canonicalUrl: `https://www.igloohimalayatreks.com/${slug}`,
        ogTitle: `${cleanName} Treks | Igloo Himalaya Treks`,
        ogDescription: heroSummary,
        ogImage: 'images/a-collection-of-iconic-moments-and-landscapes-experienced-during-the-langtang-valley-trek.webp'
      },
      hero: {
        title: `${cleanName} Treks & Expeditions`,
        subtitle: heroSummary,
        bgImageUrl: 'images/a-collection-of-iconic-moments-and-landscapes-experienced-during-the-langtang-valley-trek.webp',
        primaryCtaText: 'Explore Treks ↓',
        primaryCtaHref: '#best-treks',
        secondaryCtaText: 'Plan Your Trek'
      },
      filterSection: {
        heading: `Find the Right ${cleanName} Route for You`,
        intro: tagline || `Choose your ideal trekking style across ${cleanName} based on duration, fitness, and elevation goals.`,
        cards: [
          { title: `${cleanName} Classic`, desc: 'Iconic cultural villages & viewpoints', href: '#best-treks', iconSvg: DEFAULT_FILTER_ICON },
          { title: 'High Pass Circuit', desc: 'Challenging crossings over 4,500m', href: '#best-treks', iconSvg: DEFAULT_FILTER_ICON },
          { title: 'Short Scenic Trek', desc: '5–8 day panoramic trail escape', href: '#best-treks', iconSvg: DEFAULT_FILTER_ICON },
          { title: 'Luxury & Private', desc: 'Tailored lodges & private Sherpa support', href: '#best-treks', iconSvg: DEFAULT_FILTER_ICON }
        ]
      },
      treksSection: {
        heading: `Best ${cleanName} Trekking Packages`,
        subtitle: `Carefully crafted itineraries in ${cleanName} with licensed local guides, safe acclimatization pacing, and transparent pricing.`,
        cards: [
          {
            title: `${cleanName} Base Trail – 10 Days`,
            desc: `Scenic ridge walks, stone teahouses, and authentic mountain hospitality throughout ${cleanName}.`,
            badgeText: '10 DAYS • CLASSIC ROUTE',
            badgeColor: 'var(--color-primary-navy)',
            price: '$1,190',
            imageUrl: 'images/7-day-rara-lake-jeep-tour-rara-lake-tour-package.webp',
            imageAlt: `${cleanName} Base Trail`,
            href: '../treks/'
          },
          {
            title: `${cleanName} High Pass Explorer – 14 Days`,
            desc: `Traverse remote alpine pastures, high passes, and sacred gompas across ${cleanName}.`,
            badgeText: '14 DAYS • EXPEDITION PICK',
            badgeColor: 'var(--color-copper-orange)',
            price: '$1,490',
            imageUrl: 'images/a-collection-of-iconic-moments-and-landscapes-experienced-during-the-langtang-valley-trek.webp',
            imageAlt: `${cleanName} High Pass Explorer`,
            href: '../treks/'
          }
        ]
      },
      compareSection: {
        heading: `Compare ${cleanName} Routes`,
        subtitle: `Side-by-side overview of trail duration, terrain grade, and highlights across ${cleanName}.`,
        rows: [
          { trek: `${cleanName} Base Trail`, experience: 'Classic Teahouse', terrain: 'Moderate mountain trails', highlights: 'Scenic valleys, monasteries, sunrise views' },
          { trek: `${cleanName} High Pass`, experience: 'Challenging Alpine', terrain: 'Steep ridges & moraines', highlights: 'High pass crossing, glaciers, remote villages' }
        ],
        ctaText: 'Compare All Packages →',
        ctaHref: '../treks/'
      },
      mapSection: {
        heading: `${cleanName} Trail Map & Elevation Overview`,
        subtitle: 'Interactive route overview showing key valley camps, acclimatization stops, and high-altitude passes.',
        imageUrl: 'images/a-detailed-map-of-the-manaslu-tsum-valley-trek-with-a-altitude-graph.webp',
        svgHtml: '',
        legend: [
          { label: 'Main Classic Route', bg: '#eff6ff', color: '#1d4ed8' },
          { label: 'High Pass Variant', bg: '#fffbeb', color: '#b45309' },
          { label: 'Acclimatization Stop', bg: '#ECFDF5', color: '#065F46' }
        ],
        ctaText: 'Request Custom Route Map',
        ctaHref: '../custom-plan/'
      },
      experienceSection: {
        heading: `Choose Your ${cleanName} Experience`,
        subtitle: `Tailored departures designed for first-time Himalayan trekkers, photographers, and seasoned summiters.`,
        cards: [
          {
            imageUrl: 'images/7-day-rara-lake-jeep-tour-rara-lake-tour-package.webp',
            imageAlt: 'Guided Cultural Trekkers',
            title: 'Cultural & Scenic Trekkers',
            desc: `Balanced daily pacing with deep immersion in local villages and ancient temples of ${cleanName}.`,
            ctaText: 'View Treks →',
            href: '../treks/'
          },
          {
            imageUrl: 'images/a-collection-of-iconic-moments-and-landscapes-experienced-during-the-langtang-valley-trek.webp',
            imageAlt: 'High Altitude Adventure',
            title: 'High-Altitude Explorers',
            desc: `Extended routes reaching remote ridges and panoramic high passes with expert safety gear.`,
            ctaText: 'View Treks →',
            href: '../treks/'
          }
        ]
      },
      guideSection: {
        whyTitle: `Why Trek ${cleanName}?`,
        whyItems: [
          `Pristine Himalayan landscapes and dramatic amphitheaters across ${cleanName}.`,
          'Warm local teahouses along uncrowded heritage trails.',
          'Dedicated high-altitude Sherpa and regional expert guides.'
        ],
        seasonTitle: 'Best Seasons to Visit',
        seasons: [
          { season: 'Spring (Mar–May)', desc: 'Blooming rhododendrons & clear skies', badgeText: 'Excellent', badgeType: 'excellent' },
          { season: 'Autumn (Sep–Nov)', desc: 'Crisp visibility & stable trails', badgeText: 'Excellent', badgeType: 'excellent' },
          { season: 'Winter (Dec–Feb)', desc: 'Cold nights & quiet lower valleys', badgeText: 'Good', badgeType: 'good' },
          { season: 'Monsoon (Jun–Aug)', desc: 'Lush valleys with afternoon showers', badgeText: 'Rainy', badgeType: 'rainy' }
        ],
        seasonCtaText: 'Weather & Packing Guide →',
        seasonCtaHref: '../equipment-checklist/',
        altitudeTitle: 'Altitude & Safety',
        altitudeItems: [
          'Gradual ascent profiles with dedicated acclimatization rest days.',
          'Twice-daily pulse oximeter monitoring carried by every lead guide.',
          '24/7 emergency helicopter evacuation coordination from Kathmandu.'
        ],
        altitudeCtaText: 'Safety Protocols →',
        altitudeCtaHref: '../nepal-travel-guide/'
      },
      travelInfoCards: [
        { title: 'Permits & Fees', bullets: ['Conservation Area Permit & TIMS', 'Local rural municipality entry fee', 'Managed entirely before departure'], ctaText: 'Learn More →', href: '../nepal-travel-guide/' },
        { title: 'Accommodation', bullets: ['Cozy family-run stone teahouses', 'Twin rooms with warm blankets', 'Dining halls heated each evening'], ctaText: 'Learn More →', href: '../nepal-travel-guide/' },
        { title: 'Trail Meals', bullets: ['Fresh dal bhat, soups & momos', 'Garlic soup for acclimatization', 'Boiled & filtered drinking water'], ctaText: 'Learn More →', href: '../nepal-travel-guide/' },
        { title: 'Getting There', bullets: ['Scenic mountain drive or regional flight', 'Private airport transfers included', 'Flexible buffer days built in'], ctaText: 'Learn More →', href: '../contact-us/' }
      ],
      featureBanner: {
        bgImageUrl: 'images/a-collection-of-iconic-moments-and-landscapes-experienced-during-the-langtang-valley-trek.webp',
        eyebrow: `TAILORED ${cleanName.toUpperCase()} EXPEDITIONS`,
        heading: `Plan Your ${cleanName} Adventure With Local Experts`,
        body: `Design a custom ${cleanName} itinerary matching your travel dates, pace, and lodge preferences.`,
        ctaText: 'Build Custom Itinerary',
        pillars: [
          { title: '100% Custom Pacing', desc: 'Private departures tailored to your schedule.' },
          { title: 'Certified Local Guides', desc: 'Wilderness First Aid trained regional leaders.' },
          { title: 'All Permits Handled', desc: 'Zero paperwork hassle in Kathmandu.' }
        ]
      },
      faqSection: {
        heading: `${cleanName} Trekking FAQs`,
        plannerHeading: `Ready to Plan ${cleanName}?`,
        plannerBody: `Speak directly with our Kathmandu trekking specialists for custom dates and group pricing.`,
        plannerCtaText: 'Inquire Now'
      },
      faqJson: [
        {
          question: `When is the best time to trek in ${cleanName}?`,
          answer: `Autumn (September to November) and Spring (March to May) deliver the clearest mountain visibility and mildest daytime trail weather in ${cleanName}.`
        },
        {
          question: `What fitness level is needed for ${cleanName}?`,
          answer: 'Good cardiovascular stamina for 5 to 6 hours of steady daily hiking on mountain trails is ideal, supported by gradual acclimatization days.'
        },
        {
          question: `Do you arrange all permits and transfers for ${cleanName}?`,
          answer: 'Yes. Igloo Himalaya Treks handles every national park, conservation, and regional trail permit along with ground transfers and licensed guides.'
        }
      ],
      otherRegionsSection: {
        heading: 'Explore Other Himalayan Regions',
        links: [
          { name: 'Everest Region', href: '../everest-region-treks/' },
          { name: 'Annapurna Region', href: '../annapurna-region-treks/' },
          { name: 'Langtang Region', href: '../langtang-region-treks/' },
          { name: 'Manaslu Region', href: '../manaslu-region-treks/' }
        ]
      },
      inquiryModal: {
        title: `Plan Your ${cleanName} Trek`,
        subtitle: 'Tell us your preferred travel month and group size for a tailored itinerary within 2–4 hours.'
      }
    };
  }

  function openCreateDestModal() {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    if (modalPanel) modalPanel.classList.remove('modal-panel-xl');

    document.getElementById('phase2-modal-title').textContent = 'New Destination Region';
    document.getElementById('phase2-modal-body').innerHTML = `
      <form id="dest-create-form" class="stack-form">
        <div class="form-row-3">
          <div class="form-field"><label>Name *</label><input id="dest-new-name" type="text" placeholder="e.g. Ruby Valley Region" required></div>
          <div class="form-field"><label>Slug *</label><input id="dest-new-slug" type="text" placeholder="ruby-valley-region-treks" required></div>
          <div class="form-field"><label>Region Key *</label><input id="dest-new-key" type="text" placeholder="ruby-valley" required></div>
        </div>
        <div class="form-row-3">
          <div class="form-field"><label>Tagline</label><input id="dest-new-tagline" type="text" placeholder="Hidden cultural trails &amp; Ganesh vistas"></div>
          <div class="form-field"><label>Display Order</label><input id="dest-new-order" type="number" value="0"></div>
          <div class="form-field">
            <label>Status</label>
            <select id="dest-new-status" ${!canPublish ? 'disabled' : ''}>
              ${canPublish ? '<option value="PUBLISHED" selected>PUBLISHED (Create Live Page)</option>' : ''}
              <option value="DRAFT" ${!canPublish ? 'selected' : ''}>DRAFT</option>
              <option value="REVIEW">REVIEW</option>
            </select>
          </div>
        </div>
        <div class="form-field"><label>Summary</label><textarea id="dest-new-summary" rows="3" placeholder="Compelling overview of this Himalayan trekking region..."></textarea></div>
        <div id="dest-create-err" class="alert alert-error hidden"></div>
        <div class="modal-actions">
          <button type="submit" id="dest-create-submit-btn" class="btn btn-primary btn-sm">Create Destination</button>
        </div>
      </form>
    `;
    modal.classList.remove('hidden');

    const nameEl = document.getElementById('dest-new-name');
    const slugEl = document.getElementById('dest-new-slug');
    const keyEl = document.getElementById('dest-new-key');
    let slugEdited = false;
    let keyEdited = false;
    slugEl?.addEventListener('input', () => { slugEdited = true; });
    keyEl?.addEventListener('input', () => { keyEdited = true; });
    nameEl?.addEventListener('input', () => {
      const base = nameEl.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const cleanKey = base.replace(/-region(-treks)?$/, '') || base;
      if (!keyEdited && keyEl) keyEl.value = cleanKey;
      if (!slugEdited && slugEl) slugEl.value = base ? (base.endsWith('-treks') ? base : `${base}-treks`) : '';
    });

    document.getElementById('dest-create-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('dest-create-err');
      errEl.classList.add('hidden');
      const submitBtn = document.getElementById('dest-create-submit-btn');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const nameVal = document.getElementById('dest-new-name').value.trim();
        const slugVal = document.getElementById('dest-new-slug').value.trim();
        const keyVal = document.getElementById('dest-new-key').value.trim();
        const taglineVal = document.getElementById('dest-new-tagline').value.trim() || null;
        const summaryVal = document.getElementById('dest-new-summary').value.trim() || null;
        const statusVal = document.getElementById('dest-new-status')?.value || 'DRAFT';
        const starter = buildDefaultDestinationSections({
          name: nameVal,
          slug: slugVal,
          tagline: taglineVal,
          summary: summaryVal
        });
        const { faqJson, seo, ...sectionsJson } = starter;

        const res = await apiRequest('/admin/destinations', {
          method: 'POST',
          body: {
            name: nameVal,
            slug: slugVal,
            regionKey: keyVal,
            tagline: taglineVal,
            summary: summaryVal,
            displayOrder: Number(document.getElementById('dest-new-order').value) || 0,
            status: statusVal,
            permitInfoJson: sectionsJson,
            faqJson,
            seo
          }
        });
        modal.classList.add('hidden');
        if (res && res.publishedRoute) {
          showToast(`Created & published ${res.publishedRoute}`, 'success', { href: res.publishedRoute, label: 'View Live ↗' });
        } else {
          showToast('Destination region created.', 'success');
        }
        draw();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  async function openDestModal(destSummary) {
    const modal = document.getElementById('phase2-modal');
    const modalPanel = modal.querySelector('.modal-panel');
    if (modalPanel) modalPanel.classList.add('modal-panel-xl');

    document.getElementById('phase2-modal-title').textContent = `Visual Hub Builder — ${destSummary.name}`;
    document.getElementById('phase2-modal-body').innerHTML = '<div class="panel-card">Loading live region sections...</div>';
    modal.classList.remove('hidden');

    let dest = destSummary;
    try {
      const res = await apiRequest(`/admin/destinations/${destSummary.id}`);
      if (res && res.destination) dest = res.destination;
    } catch (_err) {
      // fallback to summary
    }

    const s = (dest.permitInfoJson && typeof dest.permitInfoJson === 'object' && !Array.isArray(dest.permitInfoJson))
      ? dest.permitInfoJson
      : {};
    const hero = s.hero || {};
    const filterSec = s.filterSection || {};
    const treksSec = s.treksSection || {};
    const compareSec = s.compareSection || {};
    const mapSec = s.mapSection || {};
    const expSec = s.experienceSection || {};
    const guideSec = s.guideSection || {};
    const travelCards = arr(s.travelInfoCards);
    const banner = s.featureBanner || {};
    const faqSec = s.faqSection || {};
    const faqs = arr(dest.faqJson).length ? arr(dest.faqJson) : arr(faqSec.faqs);
    const otherSec = s.otherRegionsSection || {};
    const inqModal = s.inquiryModal || {};
    const seoObj = dest.seo || s.seo || {};
    const linkedPkgs = arr(dest.packages);

    const heroBg = hero.bgImageUrl || 'images/hero-himalayas.webp';
    const bannerBg = banner.bgImageUrl || heroBg;
    const canonicalDefault = `https://www.igloohimalayatreks.com/${dest.slug}`;

    document.getElementById('phase2-modal-body').innerHTML = `
      <form id="dest-hub-form" class="stack-form">
        <div class="pkg-quickstart-bar">
          <div class="pkg-quickstart-left">
            <span class="pkg-quickstart-label">Destination Hub Builder</span>
            <span class="metric-sub">Mirrors all 9 live sections of <code>/${escapeHtml(dest.slug)}/</code> (${linkedPkgs.length} linked packages in DB)</span>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            ${dest.hasLiveHtml ? `<a href="/${escapeHtml(dest.slug)}/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live /${escapeHtml(dest.slug)}/ &#8599;</a>` : ''}
          </div>
        </div>

        <div id="dest-media-picker-box" class="hidden"></div>

        <div class="pkg-editor-tabs" role="tablist">
          <button type="button" class="pkg-tab-btn active" data-tab="hero">01. Hero &amp; Basics</button>
          <button type="button" class="pkg-tab-btn" data-tab="filters">02. Quick Filters (${arr(filterSec.cards).length})</button>
          <button type="button" class="pkg-tab-btn" data-tab="treks">03. Trek Cards (${arr(treksSec.cards).length})</button>
          <button type="button" class="pkg-tab-btn" data-tab="compare">04. Compare &amp; Map</button>
          <button type="button" class="pkg-tab-btn" data-tab="experience">05. Experience (${arr(expSec.cards).length})</button>
          <button type="button" class="pkg-tab-btn" data-tab="guides">06. Guides &amp; Info</button>
          <button type="button" class="pkg-tab-btn" data-tab="banner">07. Feature CTA &amp; Links</button>
          <button type="button" class="pkg-tab-btn" data-tab="faqseo">08. FAQs (${faqs.length}) &amp; SEO</button>
        </div>

        <!-- TAB 1: Hero & Basics -->
        <div class="pkg-tab-pane active" data-pane="hero">
          <div id="dest-hero-preview" class="admin-dest-hero-preview" style="background-image: linear-gradient(rgba(8,33,56,0.72), rgba(8,33,56,0.88)), url('${escapeHtml(previewUrl(heroBg))}');">
            <h3 id="dest-prev-h1">${escapeHtml(hero.title || dest.name)}</h3>
            <p id="dest-prev-sub">${escapeHtml(hero.subtitle || dest.summary || '')}</p>
            <div class="admin-dest-hero-ctas">
              <span class="admin-dest-cta-primary" id="dest-prev-cta1">${escapeHtml(hero.primaryCtaText || 'Explore Treks ↓')}</span>
              <span class="admin-dest-cta-secondary" id="dest-prev-cta2">${escapeHtml(hero.secondaryCtaText || 'Plan Your Trek')}</span>
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Hero Banner Section</h4></div>
              <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="dest-hero-bg" data-preview="dest-hero-bg-prev">Choose Hero Background</button>
            </div>
            <div class="pkg-media-row" style="margin-bottom:10px;">
              <img id="dest-hero-bg-prev" class="pkg-media-thumb" src="${escapeHtml(previewUrl(heroBg))}" alt="">
              <div class="form-field"><label>Hero Background Path</label><input id="dest-hero-bg" type="text" value="${escapeHtml(heroBg)}"></div>
              <div class="form-field"><label>Hero H1 Title *</label><input id="dest-hero-title" type="text" value="${escapeHtml(hero.title || dest.name)}" required></div>
            </div>
            <div class="form-field">
              <label>Hero Intro Paragraph (also stored as Destination Summary)</label>
              <textarea id="dest-hero-sub" rows="3">${escapeHtml(hero.subtitle || dest.summary || '')}</textarea>
            </div>
            <div class="form-row-3" style="margin-top:8px;">
              <div class="form-field"><label>Primary CTA Button Text</label><input id="dest-hero-cta1" type="text" value="${escapeHtml(hero.primaryCtaText || '')}"></div>
              <div class="form-field"><label>Primary CTA Anchor / Link</label><input id="dest-hero-cta1-href" type="text" value="${escapeHtml(hero.primaryCtaHref || '#best-treks')}"></div>
              <div class="form-field"><label>Secondary Inquiry Button Text</label><input id="dest-hero-cta2" type="text" value="${escapeHtml(hero.secondaryCtaText || '')}"></div>
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head"><div class="admin-itin-title-wrap"><h4>Region Directory Metadata</h4></div></div>
            <div class="form-row-3">
              <div class="form-field"><label>Region Name *</label><input id="dest-name" type="text" value="${escapeHtml(dest.name)}" required></div>
              <div class="form-field"><label>Slug *</label><input id="dest-slug" type="text" value="${escapeHtml(dest.slug)}" required></div>
              <div class="form-field"><label>Region Key *</label><input id="dest-key" type="text" value="${escapeHtml(dest.regionKey)}" required></div>
            </div>
            <div class="form-row-3" style="margin-top:8px;">
              <div class="form-field"><label>Tagline</label><input id="dest-tagline" type="text" value="${escapeHtml(dest.tagline || '')}"></div>
              <div class="form-field"><label>Best Season Summary</label><input id="dest-season" type="text" value="${escapeHtml(dest.bestSeasonSummary || '')}"></div>
              <div class="form-field">
                <label>Status</label>
                <select id="dest-status" ${!canPublish ? 'disabled' : ''}>
                  ${['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'].map((st) => `<option value="${st}" ${dest.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row-2" style="margin-top:8px;">
              <div class="form-field"><label>Display Order</label><input id="dest-order" type="number" value="${dest.displayOrder || 0}"></div>
              <div class="form-field"><label>Note</label><input type="text" value="Synced live to /${escapeHtml(dest.slug)}/ when status is PUBLISHED" disabled></div>
            </div>
          </div>
        </div>

        <!-- TAB 2: Quick Filter Cards (Section 1) -->
        <div class="pkg-tab-pane" data-pane="filters">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 1: Quick Filter Category Cards</h4></div>
              <button type="button" id="dest-add-filter" class="btn btn-outline btn-sm">+ Add Filter Card</button>
            </div>
            <div class="form-row-2" style="margin-bottom:12px;">
              <div class="form-field"><label>Section Heading (H2)</label><input id="dest-filter-heading" type="text" value="${escapeHtml(filterSec.heading || '')}"></div>
              <div class="form-field"><label>Section Intro Paragraph</label><input id="dest-filter-intro" type="text" value="${escapeHtml(filterSec.intro || '')}"></div>
            </div>
            <div id="dest-filters-list" class="admin-dest-filter-grid">
              ${arr(filterSec.cards).map((c, idx) => renderFilterCardRow(c, idx)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 3: Trek Package Cards Grid (Section 2) -->
        <div class="pkg-tab-pane" data-pane="treks">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 2: Best Treks Package Cards Grid (#best-treks)</h4></div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                ${linkedPkgs.length ? `
                  <select id="dest-import-pkg-select" style="padding:5px 9px; border:1px solid #CBD5E1; border-radius:7px; font-size:0.82rem; max-width:220px;">
                    <option value="">Import from DB packages...</option>
                    ${linkedPkgs.map((p) => `<option value="${p.id}">${escapeHtml(p.title)} (${p.durationDays}d · $${Number(p.startingPriceUsd || 0).toLocaleString()})</option>`).join('')}
                  </select>
                  <button type="button" id="dest-import-pkg-btn" class="btn btn-outline btn-sm">+ Import Card</button>
                ` : ''}
                <button type="button" id="dest-add-trek-card" class="btn btn-primary btn-sm">+ Add Trek Card</button>
              </div>
            </div>
            <div class="form-row-2" style="margin-bottom:12px;">
              <div class="form-field"><label>Section Heading (H2)</label><input id="dest-treks-heading" type="text" value="${escapeHtml(treksSec.heading || '')}"></div>
              <div class="form-field"><label>Section Subtitle</label><input id="dest-treks-sub" type="text" value="${escapeHtml(treksSec.subtitle || '')}"></div>
            </div>
            <div id="dest-trek-cards-list" class="admin-dest-cards-grid">
              ${arr(treksSec.cards).map((c, idx) => renderTrekCardRow(c, idx)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 4: Compare Table & Interactive Map (Section 3) -->
        <div class="pkg-tab-pane" data-pane="compare">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 3A: Compare Region Treks Table</h4></div>
              <div style="display:flex; gap:8px;">
                <button type="button" id="dest-add-compare" class="btn btn-outline btn-sm">+ Add Compare Row</button>
              </div>
            </div>
            <div class="form-row-2" style="margin-bottom:10px;">
              <div class="form-field"><label>Compare Heading (H2)</label><input id="dest-cmp-heading" type="text" value="${escapeHtml(compareSec.heading || '')}"></div>
              <div class="form-field"><label>Compare Subtitle</label><input id="dest-cmp-sub" type="text" value="${escapeHtml(compareSec.subtitle || '')}"></div>
            </div>
            <div class="table-wrap" style="margin-bottom:10px;">
              <table id="dest-compare-table">
                <thead><tr><th>Trek</th><th>Experience</th><th>Terrain / Challenge</th><th>Main Highlights</th><th></th></tr></thead>
                <tbody id="dest-compare-tbody">
                  ${arr(compareSec.rows).map((r) => renderCompareRow(r)).join('')}
                </tbody>
              </table>
            </div>
            <div class="form-row-2">
              <div class="form-field"><label>Bottom CTA Button Text</label><input id="dest-cmp-cta" type="text" value="${escapeHtml(compareSec.ctaText || '')}"></div>
              <div class="form-field"><label>Bottom CTA Link</label><input id="dest-cmp-href" type="text" value="${escapeHtml(compareSec.ctaHref || '')}"></div>
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 3B: Region Trekking Map Card</h4></div>
              <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="dest-map-img" data-preview="dest-map-img-prev">Upload / Pick Custom Map Image</button>
            </div>
            <div class="admin-hero-map-layout">
              <div>
                <div class="admin-dest-map-box" id="dest-map-preview-box">
                  ${mapSec.imageUrl
                    ? `<img id="dest-map-img-prev" src="${escapeHtml(previewUrl(mapSec.imageUrl))}" alt="">`
                    : (mapSec.svgHtml || '<span class="metric-sub">Interactive SVG route map active</span>')}
                </div>
                <p class="metric-sub" style="margin-top:6px;">Leave Custom Map Image blank to keep the built-in interactive SVG route schematic.</p>
              </div>
              <div class="stack-form">
                <div class="form-row-2">
                  <div class="form-field"><label>Map Card Heading</label><input id="dest-map-heading" type="text" value="${escapeHtml(mapSec.heading || '')}"></div>
                  <div class="form-field"><label>Map Card Subtitle</label><input id="dest-map-sub" type="text" value="${escapeHtml(mapSec.subtitle || '')}"></div>
                </div>
                <div style="display:flex; gap:8px; align-items:end;">
                  <div class="form-field" style="flex:1;"><label>Custom Map Image Path (Optional)</label><input id="dest-map-img" type="text" value="${escapeHtml(mapSec.imageUrl || '')}" placeholder="Leave blank to keep SVG diagram"></div>
                  <button type="button" id="dest-map-clear" class="btn btn-outline btn-sm">Use SVG</button>
                </div>
                <div class="form-field">
                  <label>Map Route Legend Pills</label>
                  <div id="dest-map-legend-list" class="pkg-repeater-list">
                    ${arr(mapSec.legend).map((lg) => `
                      <div class="form-row-2" data-dest-legend style="align-items:center;">
                        <input type="text" data-k="label" value="${escapeHtml(lg.label || '')}" placeholder="● Classic EBC Route">
                        <select data-k="theme">
                          ${LEGEND_PRESETS.map((p) => `<option value="${escapeHtml(p.bg)}|${escapeHtml(p.color)}" ${lg.color === p.color ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
                        </select>
                      </div>
                    `).join('')}
                  </div>
                </div>
                <div class="form-row-2">
                  <div class="form-field"><label>Map CTA Button Text</label><input id="dest-map-cta" type="text" value="${escapeHtml(mapSec.ctaText || '')}"></div>
                  <div class="form-field"><label>Map CTA Link</label><input id="dest-map-href" type="text" value="${escapeHtml(mapSec.ctaHref || '')}"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 5: Experience Grid (Section 4) -->
        <div class="pkg-tab-pane" data-pane="experience">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 4: Choose Your Trek by Experience</h4></div>
              <button type="button" id="dest-add-exp" class="btn btn-outline btn-sm">+ Add Experience Card</button>
            </div>
            <div class="form-row-2" style="margin-bottom:12px;">
              <div class="form-field"><label>Section Heading (H2)</label><input id="dest-exp-heading" type="text" value="${escapeHtml(expSec.heading || '')}"></div>
              <div class="form-field"><label>Section Subtitle</label><input id="dest-exp-sub" type="text" value="${escapeHtml(expSec.subtitle || '')}"></div>
            </div>
            <div id="dest-exp-list" class="admin-dest-cards-grid">
              ${arr(expSec.cards).map((c, idx) => renderExpCardRow(c, idx)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 6: 3-Col Regional Guide & 4-Col Travel Info (Sections 5 & 6) -->
        <div class="pkg-tab-pane" data-pane="guides">
          <div class="admin-section-card">
            <div class="pkg-section-head"><div class="admin-itin-title-wrap"><h4>Section 5: 3-Column Regional Guide (Why Trek, Best Time, Altitude)</h4></div></div>
            <div class="admin-dest-3col-grid">
              <!-- Col 1: Why Trek -->
              <div class="pkg-repeater-card">
                <div class="pkg-section-head">
                  <strong style="color:#0E3458;">Col 1: Why Trek</strong>
                  <button type="button" id="dest-add-why" class="btn btn-outline btn-sm">+ Add</button>
                </div>
                <div class="form-field" style="margin-bottom:8px;"><label>Column Heading</label><input id="dest-why-title" type="text" value="${escapeHtml(guideSec.whyTitle || '')}"></div>
                <div id="dest-why-list" class="pkg-repeater-list">
                  ${arr(guideSec.whyItems).map((txt) => renderSimpleBulletRow('data-dest-why-item', txt)).join('')}
                </div>
              </div>

              <!-- Col 2: Best Time -->
              <div class="pkg-repeater-card">
                <div class="pkg-section-head"><strong style="color:#0E3458;">Col 2: Best Time to Trek</strong></div>
                <div class="form-field" style="margin-bottom:8px;"><label>Column Heading</label><input id="dest-season-title" type="text" value="${escapeHtml(guideSec.seasonTitle || '')}"></div>
                <div id="dest-seasons-list" class="pkg-repeater-list">
                  ${arr(guideSec.seasons).map((sc) => `
                    <div class="pkg-section-box" data-dest-season-row style="padding:8px;">
                      <div class="form-row-2">
                        <input type="text" data-k="season" value="${escapeHtml(sc.season || '')}" placeholder="Spring (Mar–May)">
                        <select data-k="badgeType">
                          <option value="excellent" ${sc.badgeType === 'excellent' ? 'selected' : ''}>Excellent (Green)</option>
                          <option value="good" ${sc.badgeType === 'good' ? 'selected' : ''}>Good / Caution (Amber)</option>
                          <option value="rainy" ${sc.badgeType === 'rainy' ? 'selected' : ''}>Rainy / Off-Season (Red)</option>
                        </select>
                      </div>
                      <div class="form-row-2" style="margin-top:6px;">
                        <input type="text" data-k="desc" value="${escapeHtml(sc.desc || '')}" placeholder="Warm days, blooming...">
                        <input type="text" data-k="badgeText" value="${escapeHtml(sc.badgeText || '')}" placeholder="Excellent">
                      </div>
                    </div>
                  `).join('')}
                </div>
                <div class="form-row-2" style="margin-top:8px;">
                  <div class="form-field"><label>Link Text</label><input id="dest-season-cta" type="text" value="${escapeHtml(guideSec.seasonCtaText || '')}"></div>
                  <div class="form-field"><label>Link URL</label><input id="dest-season-href" type="text" value="${escapeHtml(guideSec.seasonCtaHref || '')}"></div>
                </div>
              </div>

              <!-- Col 3: Altitude & Acclimatization -->
              <div class="pkg-repeater-card">
                <div class="pkg-section-head">
                  <strong style="color:#0E3458;">Col 3: Altitude &amp; Safety</strong>
                  <button type="button" id="dest-add-alt" class="btn btn-outline btn-sm">+ Add</button>
                </div>
                <div class="form-field" style="margin-bottom:8px;"><label>Column Heading</label><input id="dest-alt-title" type="text" value="${escapeHtml(guideSec.altitudeTitle || '')}"></div>
                <div id="dest-alt-list" class="pkg-repeater-list">
                  ${arr(guideSec.altitudeItems).map((txt) => renderSimpleBulletRow('data-dest-alt-item', txt)).join('')}
                </div>
                <div class="form-row-2" style="margin-top:8px;">
                  <div class="form-field"><label>Link Text</label><input id="dest-alt-cta" type="text" value="${escapeHtml(guideSec.altitudeCtaText || '')}"></div>
                  <div class="form-field"><label>Link URL</label><input id="dest-alt-href" type="text" value="${escapeHtml(guideSec.altitudeCtaHref || '')}"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 6: 4-Column Travel Information Grid</h4></div>
              <button type="button" id="dest-add-travel" class="btn btn-outline btn-sm">+ Add Info Card</button>
            </div>
            <div id="dest-travel-list" class="admin-dest-4col-grid">
              ${travelCards.map((c, idx) => renderTravelCardRow(c, idx)).join('')}
            </div>
          </div>
        </div>

        <!-- TAB 7: Feature Hero CTA Banner & Other Regions (Sections 7 & 9) -->
        <div class="pkg-tab-pane" data-pane="banner">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 7: Full-Width Feature Hero CTA Banner</h4></div>
              <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="dest-banner-bg" data-preview="dest-banner-bg-prev">Choose Banner Background</button>
            </div>
            <div class="pkg-media-row" style="margin-bottom:10px;">
              <img id="dest-banner-bg-prev" class="pkg-media-thumb" src="${escapeHtml(previewUrl(bannerBg))}" alt="">
              <div class="form-field"><label>Banner Background Path</label><input id="dest-banner-bg" type="text" value="${escapeHtml(bannerBg)}"></div>
              <div class="form-field"><label>Eyebrow Kicker</label><input id="dest-banner-eyebrow" type="text" value="${escapeHtml(banner.eyebrow || '')}"></div>
            </div>
            <div class="form-row-2">
              <div class="form-field"><label>Banner Heading (H2)</label><input id="dest-banner-heading" type="text" value="${escapeHtml(banner.heading || '')}"></div>
              <div class="form-field"><label>CTA Button Label</label><input id="dest-banner-cta" type="text" value="${escapeHtml(banner.ctaText || '')}"></div>
            </div>
            <div class="form-field" style="margin-top:8px;"><label>Banner Body Text</label><textarea id="dest-banner-body" rows="2">${escapeHtml(banner.body || '')}</textarea></div>
            <div class="form-row-2" style="margin-top:10px;">
              ${arr(banner.pillars).map((pl, idx) => `
                <div class="pkg-repeater-card" data-dest-pillar>
                  <div class="form-field"><label>Trust Pillar #${idx + 1} Title</label><input type="text" data-k="title" value="${escapeHtml(pl.title || '')}"></div>
                  <div class="form-field" style="margin-top:6px;"><label>Description</label><input type="text" data-k="desc" value="${escapeHtml(pl.desc || '')}"></div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 9: Explore Other Regions &amp; Inquiry Modal</h4></div>
              <button type="button" id="dest-add-other-reg" class="btn btn-outline btn-sm">+ Add Region Link</button>
            </div>
            <div class="form-field" style="margin-bottom:10px;"><label>Other Regions Banner Heading</label><input id="dest-other-heading" type="text" value="${escapeHtml(otherSec.heading || '')}"></div>
            <div id="dest-other-list" class="admin-facts-grid" style="margin-bottom:12px;">
              ${arr(otherSec.links).map((lnk) => `
                <div class="pkg-repeater-card" data-dest-other-link>
                  <div class="pkg-repeater-head">
                    <span class="pkg-repeater-title">Region Pill</span>
                    <button type="button" class="admin-itin-mini-btn danger dest-remove-card">&times;</button>
                  </div>
                  <div class="form-row-2">
                    <input type="text" data-k="name" value="${escapeHtml(lnk.name || '')}" placeholder="Annapurna Region">
                    <input type="text" data-k="href" value="${escapeHtml(lnk.href || '')}" placeholder="../annapurna-region-treks/">
                  </div>
                </div>
              `).join('')}
            </div>
            <div class="form-row-2">
              <div class="form-field"><label>Inquiry Modal Title</label><input id="dest-modal-title" type="text" value="${escapeHtml(inqModal.title || '')}"></div>
              <div class="form-field"><label>Inquiry Modal Subtitle</label><input id="dest-modal-sub" type="text" value="${escapeHtml(inqModal.subtitle || '')}"></div>
            </div>
          </div>
        </div>

        <!-- TAB 8: FAQs, Ready-to-Plan Card & SEO (Section 8) -->
        <div class="pkg-tab-pane" data-pane="faqseo">
          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>Section 8: Frequently Asked Questions &amp; Sticky Planner Card</h4></div>
              <button type="button" id="dest-add-faq" class="btn btn-outline btn-sm">+ Add FAQ</button>
            </div>
            <div class="form-field" style="margin-bottom:10px;"><label>FAQ Section Heading (H2)</label><input id="dest-faq-heading" type="text" value="${escapeHtml(faqSec.heading || 'Frequently Asked Questions')}"></div>
            <div id="dest-faqs-list" class="pkg-repeater-list" style="margin-bottom:12px;">
              ${faqs.map((f, idx) => renderFaqRow(f, idx)).join('')}
            </div>
            <div class="pkg-section-box">
              <h4 style="margin-bottom:8px;">Right Sticky "Ready to Plan" Callout Card</h4>
              <div class="form-row-3">
                <div class="form-field"><label>Card Heading</label><input id="dest-plan-heading" type="text" value="${escapeHtml(faqSec.plannerHeading || '')}"></div>
                <div class="form-field"><label>Card Body Copy</label><input id="dest-plan-body" type="text" value="${escapeHtml(faqSec.plannerBody || '')}"></div>
                <div class="form-field"><label>Button Text</label><input id="dest-plan-cta" type="text" value="${escapeHtml(faqSec.plannerCtaText || '')}"></div>
              </div>
            </div>
          </div>

          <div class="admin-section-card">
            <div class="pkg-section-head">
              <div class="admin-itin-title-wrap"><h4>SEO, OpenGraph &amp; JSON-LD Metadata</h4></div>
              <button type="button" class="btn btn-outline btn-sm dest-pick-media" data-target="dest-seo-ogimg" data-preview="dest-seo-ogimg-prev">Choose OG Image</button>
            </div>
            <div class="form-row-2">
              <div class="form-field"><label>SEO Meta Title</label><input id="dest-seo-title" type="text" value="${escapeHtml(seoObj.metaTitle || '')}"></div>
              <div class="form-field"><label>Canonical URL</label><input id="dest-seo-canon" type="text" value="${escapeHtml(seoObj.canonicalUrl || canonicalDefault)}"></div>
            </div>
            <div class="form-field" style="margin-top:8px;"><label>SEO Meta Description</label><textarea id="dest-seo-desc" rows="2">${escapeHtml(seoObj.metaDescription || '')}</textarea></div>
            <div class="form-row-2" style="margin-top:8px;">
              <div class="form-field"><label>OpenGraph Title</label><input id="dest-seo-ogtitle" type="text" value="${escapeHtml(seoObj.ogTitle || '')}"></div>
              <div class="form-field"><label>OpenGraph Description</label><input id="dest-seo-ogdesc" type="text" value="${escapeHtml(seoObj.ogDescription || '')}"></div>
            </div>
            <div class="pkg-media-row" style="margin-top:8px;">
              <img id="dest-seo-ogimg-prev" class="pkg-media-thumb" src="${escapeHtml(previewUrl(seoObj.ogImage || heroBg))}" alt="">
              <div class="form-field"><label>OpenGraph / Twitter Image</label><input id="dest-seo-ogimg" type="text" value="${escapeHtml(seoObj.ogImage || heroBg)}"></div>
            </div>
          </div>
        </div>

        <div id="dest-err" class="alert alert-error hidden"></div>
        <div class="modal-actions" style="justify-content:space-between;">
          <button type="button" id="dest-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="submit" id="dest-save-btn" class="btn btn-primary">Save Changes</button>
            ${canPublish && dest.hasLiveHtml ? `<button type="button" id="dest-save-publish-btn" class="btn btn-outline" style="border-color:#10B981; color:#065F46;">Save &amp; Sync /${escapeHtml(dest.slug)}/</button>` : ''}
          </div>
        </div>
      </form>
    `;

    const formEl = document.getElementById('dest-hub-form');
    const tabs = modal.querySelectorAll('.pkg-tab-btn');
    const panes = modal.querySelectorAll('.pkg-tab-pane');
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        tabs.forEach((b) => b.classList.toggle('active', b === btn));
        panes.forEach((p) => p.classList.toggle('active', p.getAttribute('data-pane') === target));
      });
    });

    const syncHeroPreview = () => {
      const h1 = document.getElementById('dest-prev-h1');
      const sub = document.getElementById('dest-prev-sub');
      const c1 = document.getElementById('dest-prev-cta1');
      const c2 = document.getElementById('dest-prev-cta2');
      const box = document.getElementById('dest-hero-preview');
      const bg = document.getElementById('dest-hero-bg')?.value.trim();
      if (h1) h1.textContent = document.getElementById('dest-hero-title')?.value || '';
      if (sub) sub.textContent = document.getElementById('dest-hero-sub')?.value || '';
      if (c1) c1.textContent = document.getElementById('dest-hero-cta1')?.value || 'Explore Treks ↓';
      if (c2) c2.textContent = document.getElementById('dest-hero-cta2')?.value || 'Plan Your Trek';
      if (box && bg) {
        box.style.backgroundImage = `linear-gradient(rgba(8,33,56,0.72), rgba(8,33,56,0.88)), url('${previewUrl(bg)}')`;
      }
    };
    formEl.addEventListener('input', syncHeroPreview);

    {
      const nameInp = document.getElementById('dest-name');
      const heroTitleInp = document.getElementById('dest-hero-title');
      const seoTitleInp = document.getElementById('dest-seo-title');
      const initialName = String(dest.name || '').trim();
      const initialHeroTitle = String(hero.title || dest.name || '').trim();
      const initialSeoTitle = seoTitleInp ? seoTitleInp.value.trim() : '';
      let seoManual = false;
      let heroTitleManual = false;
      seoTitleInp?.addEventListener('input', () => { seoManual = true; });
      heroTitleInp?.addEventListener('input', () => {
        heroTitleManual = true;
        const newHero = heroTitleInp.value.trim();
        if (!seoManual && seoTitleInp && newHero && initialHeroTitle && initialSeoTitle.includes(initialHeroTitle)) {
          seoTitleInp.value = initialSeoTitle.replace(initialHeroTitle, newHero);
        }
      });
      nameInp?.addEventListener('input', () => {
        const newName = nameInp.value.trim();
        if (!heroTitleManual && heroTitleInp && newName && initialName === initialHeroTitle) {
          heroTitleInp.value = newName;
          syncHeroPreview();
        }
        if (!seoManual && seoTitleInp && newName && initialName && initialSeoTitle.includes(initialName)) {
          seoTitleInp.value = initialSeoTitle.replace(initialName, newName);
        }
      });
    }

    formEl.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-dest-trek-card] select[data-k="badgeColor"]');
      if (sel) {
        const card = sel.closest('[data-dest-trek-card]');
        const badgePrev = card?.querySelector('[data-badge-preview]');
        if (badgePrev) {
          const v = sel.value;
          badgePrev.style.background = v.includes('copper') ? '#F6851F' : (v.includes('navy') ? '#0E3458' : v);
        }
      }
    });

    formEl.addEventListener('input', (e) => {
      const badgeInp = e.target.closest('[data-dest-trek-card] input[data-k="badgeText"]');
      if (badgeInp) {
        const badgePrev = badgeInp.closest('[data-dest-trek-card]')?.querySelector('[data-badge-preview]');
        if (badgePrev) badgePrev.textContent = badgeInp.value;
      }
    });

    formEl.addEventListener('click', (e) => {
      const pick = e.target.closest('.dest-pick-media');
      if (pick) {
        const targetId = pick.getAttribute('data-target');
        const prevId = pick.getAttribute('data-preview');
        attachDestMediaPicker(targetId, prevId, (url) => {
          if (targetId === 'dest-map-img') {
            const box = document.getElementById('dest-map-preview-box');
            if (box) box.innerHTML = `<img id="dest-map-img-prev" src="${escapeHtml(previewUrl(url))}" alt="">`;
          }
          syncHeroPreview();
        });
        return;
      }
      const remCard = e.target.closest('.dest-remove-card');
      if (remCard) {
        remCard.closest('[data-dest-filter], [data-dest-trek-card], [data-dest-exp-card], [data-dest-travel-card], [data-dest-faq-row], [data-dest-other-link]')?.remove();
        return;
      }
      const remBullet = e.target.closest('.dest-remove-bullet');
      if (remBullet) {
        remBullet.closest('.admin-highlight-item')?.remove();
        return;
      }
      const remTr = e.target.closest('.dest-remove-tr');
      if (remTr) {
        remTr.closest('tr')?.remove();
        return;
      }
      const moveUp = e.target.closest('.dest-move-up');
      if (moveUp) {
        const card = moveUp.closest('[data-dest-filter], [data-dest-trek-card], [data-dest-exp-card], [data-dest-faq-row]');
        if (card && card.previousElementSibling) card.parentNode.insertBefore(card, card.previousElementSibling);
        return;
      }
      const moveDown = e.target.closest('.dest-move-down');
      if (moveDown) {
        const card = moveDown.closest('[data-dest-filter], [data-dest-trek-card], [data-dest-exp-card], [data-dest-faq-row]');
        if (card && card.nextElementSibling) card.parentNode.insertBefore(card.nextElementSibling, card);
        return;
      }
      const rowUp = e.target.closest('.dest-row-up');
      if (rowUp) {
        const tr = rowUp.closest('tr');
        if (tr && tr.previousElementSibling) tr.parentNode.insertBefore(tr, tr.previousElementSibling);
        return;
      }
      const rowDown = e.target.closest('.dest-row-down');
      if (rowDown) {
        const tr = rowDown.closest('tr');
        if (tr && tr.nextElementSibling) tr.parentNode.insertBefore(tr.nextElementSibling, tr);
      }
    });

    document.getElementById('dest-add-filter')?.addEventListener('click', () => {
      const list = document.getElementById('dest-filters-list');
      if (list) list.insertAdjacentHTML('beforeend', renderFilterCardRow({}, list.children.length));
    });
    document.getElementById('dest-add-trek-card')?.addEventListener('click', () => {
      const list = document.getElementById('dest-trek-cards-list');
      if (list) list.insertAdjacentHTML('beforeend', renderTrekCardRow({}, list.children.length));
    });
    document.getElementById('dest-import-pkg-btn')?.addEventListener('click', () => {
      const sel = document.getElementById('dest-import-pkg-select');
      const pkgId = Number(sel?.value);
      const pkg = linkedPkgs.find((p) => p.id === pkgId);
      if (!pkg) return;
      const g = pkg.galleries && pkg.galleries[0];
      const imgPath = (g && g.media && (g.media.legacyLocalPath || g.media.secureUrl)) || 'images/hero-himalayas.webp';
      const folder = pkg.type === 'TOUR' ? 'tour' : 'trek';
      const list = document.getElementById('dest-trek-cards-list');
      if (list) {
        list.insertAdjacentHTML('beforeend', renderTrekCardRow({
          title: pkg.title,
          desc: (pkg.heroSummary || '').slice(0, 150),
          badgeText: `${pkg.durationDays} DAYS • ${pkg.difficulty || 'TREK'}`,
          badgeColor: 'var(--color-primary-navy)',
          price: `$${Number(pkg.startingPriceUsd || 0).toLocaleString()}`,
          imageUrl: imgPath,
          imageAlt: pkg.title,
          href: `../${folder}/${pkg.slug}/`
        }, list.children.length));
      }
    });
    document.getElementById('dest-add-compare')?.addEventListener('click', () => {
      document.getElementById('dest-compare-tbody')?.insertAdjacentHTML('beforeend', renderCompareRow({}));
    });
    document.getElementById('dest-map-clear')?.addEventListener('click', () => {
      const inp = document.getElementById('dest-map-img');
      if (inp) inp.value = '';
      const box = document.getElementById('dest-map-preview-box');
      if (box) box.innerHTML = mapSec.svgHtml || '<span class="metric-sub">Interactive SVG route map active</span>';
    });
    document.getElementById('dest-add-exp')?.addEventListener('click', () => {
      const list = document.getElementById('dest-exp-list');
      if (list) list.insertAdjacentHTML('beforeend', renderExpCardRow({}, list.children.length));
    });
    document.getElementById('dest-add-why')?.addEventListener('click', () => {
      document.getElementById('dest-why-list')?.insertAdjacentHTML('beforeend', renderSimpleBulletRow('data-dest-why-item', ''));
    });
    document.getElementById('dest-add-alt')?.addEventListener('click', () => {
      document.getElementById('dest-alt-list')?.insertAdjacentHTML('beforeend', renderSimpleBulletRow('data-dest-alt-item', ''));
    });
    document.getElementById('dest-add-travel')?.addEventListener('click', () => {
      const list = document.getElementById('dest-travel-list');
      if (list) list.insertAdjacentHTML('beforeend', renderTravelCardRow({}, list.children.length));
    });
    document.getElementById('dest-add-other-reg')?.addEventListener('click', () => {
      const list = document.getElementById('dest-other-list');
      if (list) {
        list.insertAdjacentHTML('beforeend', `
          <div class="pkg-repeater-card" data-dest-other-link>
            <div class="pkg-repeater-head">
              <span class="pkg-repeater-title">Region Pill</span>
              <button type="button" class="admin-itin-mini-btn danger dest-remove-card">&times;</button>
            </div>
            <div class="form-row-2">
              <input type="text" data-k="name" placeholder="Region Name">
              <input type="text" data-k="href" placeholder="../region-slug/">
            </div>
          </div>`);
      }
    });
    document.getElementById('dest-add-faq')?.addEventListener('click', () => {
      const list = document.getElementById('dest-faqs-list');
      if (list) list.insertAdjacentHTML('beforeend', renderFaqRow({}, list.children.length));
    });

    const closeModal = () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
      modal.classList.add('hidden');
    };
    document.getElementById('dest-cancel-btn')?.addEventListener('click', closeModal);
    document.getElementById('close-phase2-modal')?.addEventListener('click', () => {
      if (modalPanel) modalPanel.classList.remove('modal-panel-xl');
    }, { once: true });

    function collectPayload(forcePublish = false) {
      const val = (id) => (document.getElementById(id) ? document.getElementById(id).value.trim() : '');
      const faqsCollected = Array.from(formEl.querySelectorAll('[data-dest-faq-row]')).map((el) => ({
        question: el.querySelector('[data-k="question"]').value.trim(),
        answer: el.querySelector('[data-k="answer"]').value.trim()
      })).filter((f) => f.question);

      const sectionsPayload = {
        _schemaVersion: 1,
        seo: {
          metaTitle: val('dest-seo-title'),
          metaDescription: val('dest-seo-desc'),
          canonicalUrl: val('dest-seo-canon'),
          ogTitle: val('dest-seo-ogtitle'),
          ogDescription: val('dest-seo-ogdesc'),
          ogImage: val('dest-seo-ogimg')
        },
        hero: {
          title: val('dest-hero-title'),
          subtitle: val('dest-hero-sub'),
          bgImageUrl: val('dest-hero-bg'),
          primaryCtaText: val('dest-hero-cta1'),
          primaryCtaHref: val('dest-hero-cta1-href') || '#best-treks',
          secondaryCtaText: val('dest-hero-cta2')
        },
        filterSection: {
          heading: val('dest-filter-heading'),
          intro: val('dest-filter-intro'),
          cards: Array.from(formEl.querySelectorAll('[data-dest-filter]')).map((el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim() || '#best-treks',
            iconSvg: el.querySelector('[data-k="iconSvg"]')?.value || DEFAULT_FILTER_ICON
          })).filter((c) => c.title)
        },
        treksSection: {
          heading: val('dest-treks-heading'),
          subtitle: val('dest-treks-sub'),
          cards: Array.from(formEl.querySelectorAll('[data-dest-trek-card]')).map((el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            imageAlt: el.querySelector('[data-k="imageAlt"]').value.trim() || el.querySelector('[data-k="title"]').value.trim(),
            badgeText: el.querySelector('[data-k="badgeText"]').value.trim(),
            badgeColor: el.querySelector('[data-k="badgeColor"]').value,
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            price: el.querySelector('[data-k="price"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim() || '#'
          })).filter((c) => c.title)
        },
        compareSection: {
          heading: val('dest-cmp-heading'),
          subtitle: val('dest-cmp-sub'),
          rows: Array.from(formEl.querySelectorAll('[data-dest-compare-row]')).map((tr) => ({
            trek: tr.querySelector('[data-k="trek"]').value.trim(),
            experience: tr.querySelector('[data-k="experience"]').value.trim(),
            terrain: tr.querySelector('[data-k="terrain"]').value.trim(),
            highlights: tr.querySelector('[data-k="highlights"]').value.trim()
          })).filter((r) => r.trek),
          ctaText: val('dest-cmp-cta'),
          ctaHref: val('dest-cmp-href')
        },
        mapSection: {
          heading: val('dest-map-heading'),
          subtitle: val('dest-map-sub'),
          imageUrl: val('dest-map-img'),
          svgHtml: mapSec.svgHtml || '',
          legend: Array.from(formEl.querySelectorAll('[data-dest-legend]')).map((el) => {
            const [bg, color] = (el.querySelector('[data-k="theme"]').value || '#eff6ff|#1d4ed8').split('|');
            return {
              label: el.querySelector('[data-k="label"]').value.trim(),
              bg,
              color
            };
          }).filter((l) => l.label),
          ctaText: val('dest-map-cta'),
          ctaHref: val('dest-map-href')
        },
        experienceSection: {
          heading: val('dest-exp-heading'),
          subtitle: val('dest-exp-sub'),
          cards: Array.from(formEl.querySelectorAll('[data-dest-exp-card]')).map((el) => ({
            imageUrl: el.querySelector('[data-k="imageUrl"]').value.trim(),
            imageAlt: el.querySelector('[data-k="imageAlt"]').value.trim() || el.querySelector('[data-k="title"]').value.trim(),
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            ctaText: el.querySelector('[data-k="ctaText"]').value.trim() || 'View Treks →',
            href: el.querySelector('[data-k="href"]').value.trim() || '#'
          })).filter((c) => c.title)
        },
        guideSection: {
          whyTitle: val('dest-why-title'),
          whyItems: Array.from(formEl.querySelectorAll('[data-dest-why-item] input[data-k="text"]')).map((i) => i.value.trim()).filter(Boolean),
          seasonTitle: val('dest-season-title'),
          seasons: Array.from(formEl.querySelectorAll('[data-dest-season-row]')).map((el) => ({
            season: el.querySelector('[data-k="season"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim(),
            badgeText: el.querySelector('[data-k="badgeText"]').value.trim(),
            badgeType: el.querySelector('[data-k="badgeType"]').value
          })).filter((sc) => sc.season),
          seasonCtaText: val('dest-season-cta'),
          seasonCtaHref: val('dest-season-href'),
          altitudeTitle: val('dest-alt-title'),
          altitudeItems: Array.from(formEl.querySelectorAll('[data-dest-alt-item] input[data-k="text"]')).map((i) => i.value.trim()).filter(Boolean),
          altitudeCtaText: val('dest-alt-cta'),
          altitudeCtaHref: val('dest-alt-href')
        },
        travelInfoCards: Array.from(formEl.querySelectorAll('[data-dest-travel-card]')).map((el) => ({
          title: el.querySelector('[data-k="title"]').value.trim(),
          bullets: el.querySelector('[data-k="bullets"]').value.split('\n').map((l) => l.trim()).filter(Boolean),
          ctaText: el.querySelector('[data-k="ctaText"]').value.trim(),
          href: el.querySelector('[data-k="href"]').value.trim()
        })).filter((c) => c.title),
        featureBanner: {
          bgImageUrl: val('dest-banner-bg'),
          eyebrow: val('dest-banner-eyebrow'),
          heading: val('dest-banner-heading'),
          body: val('dest-banner-body'),
          ctaText: val('dest-banner-cta'),
          pillars: Array.from(formEl.querySelectorAll('[data-dest-pillar]')).map((el) => ({
            title: el.querySelector('[data-k="title"]').value.trim(),
            desc: el.querySelector('[data-k="desc"]').value.trim()
          })).filter((p) => p.title)
        },
        faqSection: {
          heading: val('dest-faq-heading'),
          faqs: faqsCollected,
          plannerHeading: val('dest-plan-heading'),
          plannerBody: val('dest-plan-body'),
          plannerCtaText: val('dest-plan-cta')
        },
        otherRegionsSection: {
          heading: val('dest-other-heading'),
          links: Array.from(formEl.querySelectorAll('[data-dest-other-link]')).map((el) => ({
            name: el.querySelector('[data-k="name"]').value.trim(),
            href: el.querySelector('[data-k="href"]').value.trim() || '#'
          })).filter((l) => l.name)
        },
        inquiryModal: {
          title: val('dest-modal-title'),
          subtitle: val('dest-modal-sub')
        }
      };

      const seoTitle = val('dest-seo-title');
      return {
        name: val('dest-name'),
        slug: val('dest-slug'),
        regionKey: val('dest-key'),
        tagline: val('dest-tagline') || null,
        summary: val('dest-hero-sub') || null,
        bestSeasonSummary: val('dest-season') || null,
        displayOrder: Number(val('dest-order')) || 0,
        status: forcePublish ? 'PUBLISHED' : val('dest-status'),
        permitInfoJson: sectionsPayload,
        faqJson: faqsCollected,
        ...(seoTitle ? {
          seo: {
            metaTitle: seoTitle,
            metaDescription: val('dest-seo-desc') || null,
            canonicalUrl: val('dest-seo-canon') || null,
            ogTitle: val('dest-seo-ogtitle') || null,
            ogDescription: val('dest-seo-ogdesc') || null
          }
        } : {})
      };
    }

    async function handleSave(publishExplicit = false) {
      const errEl = document.getElementById('dest-err');
      errEl.classList.add('hidden');
      const saveBtn = document.getElementById('dest-save-btn');
      const pubBtn = document.getElementById('dest-save-publish-btn');
      if (saveBtn) saveBtn.disabled = true;
      if (pubBtn) pubBtn.disabled = true;

      try {
        const payload = collectPayload(publishExplicit);
        const res = await apiRequest(`/admin/destinations/${dest.id}`, { method: 'PATCH', body: payload });
        let route = res && res.publishedRoute;
        if (publishExplicit) {
          const pubRes = await apiRequest(`/admin/publish/destination/${dest.id}`, { method: 'POST' });
          route = (pubRes && pubRes.route) || route;
        }
        closeModal();
        showToast(route ? `Saved & synced live to ${route}` : 'Destination hub updated in database.', 'success', route ? { href: route, label: 'View Live ↗' } : null);
        draw();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      } finally {
        if (saveBtn) saveBtn.disabled = false;
        if (pubBtn) pubBtn.disabled = false;
      }
    }

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSave(false);
    });
    document.getElementById('dest-save-publish-btn')?.addEventListener('click', () => handleSave(true));
  }

  async function draw() {
    container.innerHTML = '<div class="panel-card">Loading destinations...</div>';
    try {
      const data = await apiRequest('/admin/destinations');
      const destinations = data.destinations || [];

      container.innerHTML = `
        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3>Himalayan Destinations (${destinations.length})</h3>
              <p class="metric-sub" style="margin:2px 0 0 0;">Visual Hub Builder mirrors all sections of <code>/everest-region-treks</code> (Hero, Quick Filters, Trek Grid, Compare &amp; Map, Experience Cards, Regional Guides, Feature CTA, FAQs &amp; SEO).</p>
            </div>
            ${canWrite ? '<button id="dest-new-btn" type="button" class="btn btn-primary btn-sm">+ New Destination</button>' : ''}
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Region</th><th>Key / Slug</th><th>Packages</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${destinations.map((d) => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(d.name)}</strong>
                      ${d.hasLiveHtml ? '<span class="admin-itin-count-pill" style="margin-left:6px;">Visual Hub Builder</span>' : ''}
                      <br><small>${escapeHtml(d.tagline || '')}</small>
                    </td>
                    <td><code>${escapeHtml(d.regionKey)}</code><br><small>/${escapeHtml(d.slug)}/</small></td>
                    <td>${d._count ? d._count.packages : 0}</td>
                    <td><span class="status-pill ${d.status === 'PUBLISHED' ? 'status-active' : 'status-warn'}">${escapeHtml(d.status)}</span></td>
                    <td style="display:flex; gap:6px; flex-wrap:wrap;">
                      ${canWrite ? `<button type="button" class="btn btn-outline btn-sm dest-edit-btn" data-id="${d.id}">Edit Hub</button>` : ''}
                      ${canPublish ? `<button type="button" class="btn btn-outline btn-sm dest-sync-btn" data-id="${d.id}">Sync HTML</button>` : ''}
                      ${d.hasLiveHtml ? `<a href="/${escapeHtml(d.slug)}/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View &#8599;</a>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const newBtn = document.getElementById('dest-new-btn');
      if (newBtn) newBtn.addEventListener('click', () => openCreateDestModal());
      container.querySelectorAll('.dest-edit-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const found = destinations.find((d) => d.id === Number(b.getAttribute('data-id')));
          if (found) openDestModal(found);
        });
      });
      container.querySelectorAll('.dest-sync-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          const id = Number(b.getAttribute('data-id'));
          b.disabled = true;
          b.textContent = 'Syncing...';
          try {
            const res = await apiRequest(`/admin/publish/destination/${id}`, { method: 'POST' });
            showToast(`Synced live HTML to ${res.route}`, 'success', { href: res.route, label: 'View Live ↗' });
            draw();
          } catch (err) {
            showToast(err.message, 'error');
          } finally {
            b.disabled = false;
            b.textContent = 'Sync HTML';
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  await draw();
}
