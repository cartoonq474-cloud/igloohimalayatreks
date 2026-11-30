/**
 * Interactive Trek Finder & Search Filter (Pixel-Perfect Reference Card Design)
 */

export const sampleTreks = [
  {
    id: "ebc-trek",
    slug: "everest-base-camp-trek",
    title: "Everest Base Camp Trek",
    region: "everest",
    subregion: "Solukhumbu, Everest Region",
    durationDays: 14,
    difficulty: "challenging",
    maxAltitudeM: 5545,
    basePriceUSD: 1445,
    summary: "Full teahouse trek to Everest Base Camp (5,364m) and Kala Patthar (5,545m) via Namche Bazaar & Tengboche monastery.",
    bestSeason: ["spring", "autumn"],
    image: "images/a-memorable-moment-captured-at-everest-base-camp-after-completing-the-challenging-trek.webp",
    tags: ["CLASSIC", "HIGH ALTITUDE", "TEAHOUSE"],
    reviews: 142
  },
  {
    id: "abc-trek",
    slug: "annapurna-base-camp-trek",
    title: "Annapurna Base Camp Trek",
    region: "annapurna",
    subregion: "Gandaki, Annapurna Region",
    durationDays: 11,
    difficulty: "moderate",
    maxAltitudeM: 4130,
    basePriceUSD: 980,
    summary: "Spectacular journey through rhododendron forests into the heart of Annapurna Sanctuary and natural Jhinu hot springs.",
    bestSeason: ["spring", "autumn", "winter"],
    image: "images/trekker-hiking-on-the-annapurna-base-camp-trek-trail-with-breathtaking-himalayan-mountain.webp",
    tags: ["HOT SPRINGS", "SANCTUARY", "POPULAR"],
    reviews: 98
  },
  {
    id: "manaslu-circuit",
    slug: "manaslu-circuit-trek",
    title: "Manaslu Circuit Trek",
    region: "manaslu",
    subregion: "Gorkha, Manaslu Region",
    durationDays: 15,
    difficulty: "challenging",
    maxAltitudeM: 5106,
    basePriceUSD: 1250,
    summary: "Pristine restricted circuit around Mount Manaslu (8,163m) crossing snow-covered Larke La Pass.",
    bestSeason: ["spring", "autumn"],
    image: "images/manaslu-circuit-trek.webp",
    tags: ["RESTRICTED AREA", "CULTURE", "REMOTE"],
    reviews: 64
  },
  {
    id: "mardi-himal",
    slug: "mardi-himal-trek",
    title: "Mardi Himal Ridge Trek",
    region: "annapurna",
    subregion: "Kaski, Annapurna Region",
    durationDays: 7,
    difficulty: "moderate",
    maxAltitudeM: 4500,
    basePriceUSD: 650,
    summary: "Hidden gem ridge trail offering face-to-face vistas of Mount Fishtail (Machhapuchhre) and Annapurna South.",
    bestSeason: ["spring", "autumn", "winter"],
    image: "images/mardi-himal-trek.webp",
    tags: ["SHORT TREK", "RIDGE VIEW", "BEGINNER"],
    reviews: 48
  },
  {
    id: "gokyo-lakes",
    slug: "ebc-chola-pass-gokyo-trek",
    title: "EBC Chola Pass Gokyo Trek",
    region: "everest",
    subregion: "Solukhumbu, Everest Region",
    durationDays: 17,
    difficulty: "challenging",
    maxAltitudeM: 5360,
    basePriceUSD: 1785,
    summary: "Breathtaking turquoise high-altitude lakes, Ngozumpa glacier, and technical Cho La pass crossing.",
    bestSeason: ["spring", "autumn"],
    image: "images/gokyo-Lake-trek.webp",
    tags: ["TURQUOISE LAKES", "HIGH PASS", "GLACIER"],
    reviews: 76
  },
  {
    id: "langtang-valley",
    slug: "langtang-valley-trek",
    title: "Langtang Valley Trek",
    region: "langtang",
    subregion: "Rasuwa, Langtang Region",
    durationDays: 9,
    difficulty: "moderate",
    maxAltitudeM: 3870,
    basePriceUSD: 750,
    summary: "Valley of glaciers close to Kathmandu featuring rich Tamang heritage, yak cheese factories, and Kyanjin Gompa.",
    bestSeason: ["spring", "autumn"],
    image: "images/trekkers-posing-with-panoramic-himalayan-views-during-the-langtang-valley-trek-in-nepal.webp",
    tags: ["TAMANG CULTURE", "VALLEY", "SCENIC"],
    reviews: 84
  },
  {
    id: "gosaikunda-trek",
    slug: "gosaikunda-trek",
    title: "Gosaikunda Trek",
    region: "langtang",
    subregion: "Rasuwa, Langtang Region",
    durationDays: 6,
    difficulty: "moderate",
    maxAltitudeM: 4380,
    basePriceUSD: 315,
    summary: "Walk from Dhunche via Chandanbari and Lauribina to sacred alpine Gosaikunda Lake (4,380m) with sweeping Ganesh Himal views.",
    bestSeason: ["spring", "autumn"],
    image: "images/gosaikunda-trek.webp",
    tags: ["SACRED LAKE", "SHORT TREK", "ALPINE"],
    reviews: 54
  },
  {
    id: "tsum-valley-trek",
    slug: "tsum-valley-trek",
    title: "Tsum Valley Trek",
    region: "manaslu",
    subregion: "Gorkha, Manaslu Region",
    durationDays: 14,
    difficulty: "moderate",
    maxAltitudeM: 3700,
    basePriceUSD: 795,
    summary: "Explore the sacred hidden Himalayan valley of Tsum via Lokpa, Chumling, and Nile to ancient Mu Gompa monastery (3,700m).",
    bestSeason: ["spring", "autumn"],
    image: "images/tsum-valley-trek.webp",
    tags: ["HIDDEN VALLEY", "MONASTERIES", "CULTURAL"],
    reviews: 52
  },
  {
    id: "everest-three-passes",
    slug: "everest-three-passes-trek",
    title: "Everest Three Passes Trek",
    region: "everest",
    subregion: "Solukhumbu, Everest Region",
    durationDays: 21,
    difficulty: "challenging",
    maxAltitudeM: 5550,
    basePriceUSD: 2145,
    summary: "Cross Kongma La, Cho La, and Renjo La passes on the ultimate 21-day Khumbu circuit including EBC, Kala Patthar, and Gokyo Lakes.",
    bestSeason: ["spring", "autumn"],
    image: "images/gallery/everest-three-passes-trek/everest-three-passes-trek-gallery-01.webp",
    tags: ["3 HIGH PASSES", "KHUMBU CIRCUIT", "EXPEDITION"],
    reviews: 61
  },
  {
    id: "annapurna-circuit",
    slug: "annapurna-circuit-trek",
    title: "Annapurna Circuit Trek",
    region: "annapurna",
    subregion: "Manang & Mustang, Annapurna",
    durationDays: 14,
    difficulty: "challenging",
    maxAltitudeM: 5416,
    basePriceUSD: 1000,
    summary: "Follow the Marsyangdi Valley through Manang and cross iconic Thorong La Pass (5,416m) before descending to sacred Muktinath and Jomsom.",
    bestSeason: ["spring", "autumn"],
    image: "images/act-14-gallery-thorong-la-summit-sign.webp",
    tags: ["THORONG LA", "CLASSIC CIRCUIT", "HIGH PASS"],
    reviews: 112
  },
  {
    id: "tamang-heritage-trail",
    slug: "tamang-heritage-trail-trek",
    title: "Tamang Heritage Trail",
    region: "langtang",
    subregion: "Rasuwa, Langtang Region",
    durationDays: 10,
    difficulty: "moderate",
    maxAltitudeM: 3165,
    basePriceUSD: 655,
    summary: "Explore authentic Tamang stone villages from Syabrubesi through Gatlang, Tatopani hot springs, Thuman, and Briddim.",
    bestSeason: ["spring", "autumn", "winter"],
    image: "images/tamang-heritage-trail.webp",
    tags: ["TAMANG HERITAGE", "HOT SPRINGS", "CULTURAL"],
    reviews: 45
  },
  {
    id: "manaslu-tsum-valley",
    slug: "manaslu-tsum-valley-trek",
    title: "Manaslu Tsum Valley Trek",
    region: "manaslu",
    subregion: "Gorkha, Manaslu Region",
    durationDays: 20,
    difficulty: "challenging",
    maxAltitudeM: 5160,
    basePriceUSD: 1395,
    summary: "Combine sacred Tsum Valley monasteries including Mu Gompa with the full Manaslu Circuit crossing Larkya La Pass (5,160m).",
    bestSeason: ["spring", "autumn"],
    image: "images/manaslu-tsum-valley-trek-igloo-himalaya-treks.webp",
    tags: ["RESTRICTED AREA", "LARKYA LA", "MU GOMPA"],
    reviews: 49
  }
];

export function initTrekFinder(containerId, treks = sampleTreks) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Ensure isTreksPage matches only the treks packages hub, not the repository name "/igloohimalayatreks/"
  const isTreksPage = /nepal-trekking-packages|treks\.html/i.test(window.location.pathname);
  const linkPrefix = window.location.pathname.includes('/nepal-trekking-packages/') ? '../' : '';

  const renderCards = (filtered) => {
    if (filtered.length === 0) {
      container.innerHTML = `<div class="exotic-trek-card" style="padding: 40px; text-align: center; grid-column: 1 / -1;"><p style="color:#64748B;">No treks matched your selected destination. Please try selecting another category!</p></div>`;
      return;
    }

    container.innerHTML = filtered.map(t => `
      <div class="exotic-trek-card" data-trek-id="${t.id}" data-region="${t.region}">
        
        <!-- Image Banner with Duration Badge & Glassmorphism Hover Info Overlay -->
        <div class="exotic-img-wrapper">
          <img src="${t.image}" alt="${t.title}" loading="lazy" decoding="async">
          <span class="duration-badge-top">${t.durationDays} DAYS</span>

          <!-- Glassmorphism Hover Overlay -->
          <div class="exotic-img-hover-overlay">
            <div class="exotic-hover-tags">
              ${t.tags.map(tag => `<span class="exotic-hover-tag-pill">${tag}</span>`).join('')}
            </div>
            <div class="exotic-hover-meta">
              <div class="exotic-hover-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>Max: <strong>${t.maxAltitudeM} m</strong></span>
              </div>
              <div class="exotic-hover-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                <span>${t.difficulty}</span>
              </div>
            </div>
            <p class="exotic-hover-summary">${t.summary || 'Unforgettable mountain journey through high Himalayan passes, Sherpa settlements, and sacred alpine lakes.'}</p>
            <div class="exotic-hover-hint">Hovered for details</div>
          </div>
        </div>

        <!-- Clean Uncluttered Card Body -->
        <div class="exotic-card-content">
          <div>
            <div class="peak-stars-row">
              <span class="stars-gold"><svg class="icon-svg icon-star" width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><svg class="icon-svg icon-star" width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><svg class="icon-svg icon-star" width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><svg class="icon-svg icon-star" width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><svg class="icon-svg icon-star" width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span>
              <span class="rating-count-text">(${t.reviews} Reviews)</span>
            </div>
            <h3 class="exotic-card-title"><a href="${linkPrefix}trek/${t.slug}/">${t.title}</a></h3>
            <div class="exotic-card-subregion">${t.subregion || t.region.toUpperCase() + ' REGION'}</div>
          </div>

          <!-- Footer Row: Price & Inquire Button -->
          <div class="exotic-card-footer">
            <div class="price-group">
              <span class="price-label">Starting From</span>
              <strong class="price-amount">$${t.basePriceUSD}</strong>
            </div>
            <button class="btn-inquire-orange open-inquiry-btn" data-trek-title="${t.title}" onclick="document.getElementById('inquiry-modal').classList.add('active'); document.body.style.overflow='hidden';">
              Inquire Now
            </button>
            ${isTreksPage && t.slug ? `<a href="${linkPrefix}trek/${t.slug}/" class="btn-inquire-orange" style="text-decoration:none; text-align:center;">View Itinerary</a>` : ''}
          </div>

        </div>
      </div>
    `).join('');
  };

  renderCards(treks);

  // Bind Destination Pill Bar Buttons
  const pillBtns = document.querySelectorAll('.dest-pill-btn');
  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const region = btn.getAttribute('data-region');
      
      // Update Active State
      pillBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Filter Treks
      if (!region || region === 'all') {
        renderCards(treks);
      } else {
        renderCards(treks.filter(t => t.region === region));
      }
    });
  });

  // Bind Dropdown Filters & Search Treks Button
  const filterRegion = document.getElementById('filter-region');
  const filterDuration = document.getElementById('filter-duration');
  const filterDifficulty = document.getElementById('filter-difficulty');
  const filterSeason = document.getElementById('filter-season');
  const searchBtn = document.getElementById('reset-filters-btn');

  const applyFilters = () => {
    let result = [...treks];

    if (filterRegion && filterRegion.value !== 'all') {
      result = result.filter(t => t.region === filterRegion.value);
    }
    if (filterDuration && filterDuration.value !== 'all') {
      const dur = filterDuration.value;
      if (dur === 'short') result = result.filter(t => t.durationDays <= 7);
      else if (dur === 'medium') result = result.filter(t => t.durationDays >= 8 && t.durationDays <= 12);
      else if (dur === 'long') result = result.filter(t => t.durationDays >= 13);
    }
    if (filterDifficulty && filterDifficulty.value !== 'all') {
      result = result.filter(t => t.difficulty === filterDifficulty.value);
    }
    if (filterSeason && filterSeason.value !== 'all') {
      result = result.filter(t => t.bestSeason.includes(filterSeason.value));
    }

    renderCards(result);
  };

  if (searchBtn) searchBtn.addEventListener('click', applyFilters);
  if (filterRegion) filterRegion.addEventListener('change', applyFilters);
  if (filterDuration) filterDuration.addEventListener('change', applyFilters);
  if (filterDifficulty) filterDifficulty.addEventListener('change', applyFilters);
  if (filterSeason) filterSeason.addEventListener('change', applyFilters);
}

document.addEventListener('DOMContentLoaded', () => {
  initTrekFinder('treks-grid-container');
});
