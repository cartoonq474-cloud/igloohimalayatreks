/**
 * Nepal Tour Packages - Interactive Filter, Search & Sort Controller
 * Igloo Himalaya Treks
 */

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('tours-container');
  if (!container) return;

  let cards = Array.from(container.querySelectorAll('.card.tour-item'));
  const countDisplay = document.getElementById('tours-count-display');
  const emptyState = document.getElementById('tours-empty-state');

  const filterSearch = document.getElementById('filter-search');
  const filterCategory = document.getElementById('filter-category');
  const filterDuration = document.getElementById('filter-duration');
  const filterSort = document.getElementById('filter-sort');
  const resetBtn = document.getElementById('reset-filters-btn');
  const quickPills = document.querySelectorAll('.category-quick-pill');
  const pillsHint = document.querySelector('.category-pills-hint');

  // Keep original order of cards for default sort
  let originalCardsOrder = [...cards];

  const TOUR_BADGE_GRADIENTS = {
    cultural: 'linear-gradient(135deg, #D97706, #B45309)',
    nature: 'linear-gradient(135deg, #059669, #047857)',
    heli: 'linear-gradient(135deg, #0E3458, #1A96C8)',
    overland: 'linear-gradient(135deg, #0284C7, #0369A1)',
    hikes: 'linear-gradient(135deg, #2563EB, #1D4ED8)'
  };

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function extractCardSlug(card) {
    const dataSlug = card.getAttribute('data-slug');
    if (dataSlug) return dataSlug.trim().toLowerCase();
    const link = card.querySelector('a.tour-action-btn, a[href]');
    const href = link ? (link.getAttribute('href') || '') : '';
    const cleaned = href.split('?')[0].split('#')[0].replace(/\/+$/, '');
    return cleaned ? cleaned.split('/').pop().toLowerCase() : '';
  }

  function resolveClientImgSrc(raw) {
    if (!raw) return '/images/hero-himalayas.webp';
    const s = String(raw).trim();
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return '/' + s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  }

  function buildCmsTourCardElement(pkg) {
    const el = document.createElement('div');
    const filterCategoryVal = pkg.filterCategory || 'cultural';
    const catName = pkg.catName || (pkg.category && pkg.category.name) || 'Guided Tour';
    el.className = 'card tour-item';
    el.setAttribute('data-cms-package-id', String(pkg.id));
    el.setAttribute('data-slug', pkg.slug || '');
    el.setAttribute('data-category', filterCategoryVal);
    el.setAttribute('data-duration', pkg.durationBucket || 'short');
    el.setAttribute('data-price', String(pkg.priceNum ?? Math.round(Number(pkg.startingPriceUsd || 0))));
    el.setAttribute('data-days', String(pkg.daysNum ?? pkg.durationDays ?? 1));
    el.setAttribute('data-title', String(pkg.title || '').toLowerCase());
    el.setAttribute('data-tags', `${catName} ${pkg.slug || ''}`.toLowerCase());

    const imgSrc = resolveClientImgSrc(pkg.imagePath);
    const dayLabel = pkg.dayLabel || `${pkg.durationDays || 1} ${(pkg.durationDays || 1) === 1 ? 'Day' : 'Days'}`;
    const priceFormatted = pkg.priceFormatted || Math.round(Number(pkg.startingPriceUsd || 0)).toLocaleString('en-US');
    const detailPath = pkg.detailPath || `/${pkg.type === 'TOUR' ? 'tour' : 'trek'}/${pkg.slug}/`;
    const badgeText = pkg.badgeText || catName;
    const summaryText = pkg.summaryText || pkg.heroSummary || '';
    const destName = pkg.destName || (pkg.destination && pkg.destination.name) || 'Nepal Himalayas';
    const gradient = TOUR_BADGE_GRADIENTS[filterCategoryVal] || 'linear-gradient(135deg, #0E3458, #1A96C8)';

    el.innerHTML = `
      <div class="tour-item-media">
        <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(pkg.title)}" loading="lazy" width="400" height="220" decoding="async">
        <span class="tour-badge-pill" style="background: ${gradient};">${escapeHtml(badgeText)}</span>
        <span class="tour-duration-pill"><svg class="icon-svg icon-clock" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> ${escapeHtml(dayLabel)}</span>
      </div>
      <div class="tour-item-body">
        <div class="tour-item-top">
          <h3 class="tour-item-title">${escapeHtml(pkg.title)}</h3>
          <p class="tour-item-desc">${escapeHtml(summaryText)}</p>
        </div>
        <div class="tour-item-meta">
          <span class="tour-meta-chip"><svg class="icon-svg icon-clock" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> ${escapeHtml(dayLabel)}</span>
          <span class="tour-meta-chip"><svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> ${escapeHtml(destName)}</span>
          <span class="tour-meta-chip"><svg class="icon-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> Certified Guide</span>
        </div>
        <div class="tour-item-footer">
          <div class="tour-price-wrap">
            <span class="tour-price-label">Starting from</span>
            <span class="tour-price-value">$${escapeHtml(priceFormatted)}</span>
          </div>
          <a href="${escapeHtml(detailPath)}" class="tour-action-btn">View Itinerary →</a>
        </div>
      </div>`;
    return el;
  }

  function updateTourCategoryCounts() {
    const counts = { all: cards.length };
    cards.forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    });

    if (pillsHint) {
      pillsHint.textContent = `Select a travel style to instant filter ${cards.length} tour packages`;
    }
    quickPills.forEach((pill) => {
      const cat = pill.getAttribute('data-category') || 'all';
      const num = counts[cat] || 0;
      const svg = pill.querySelector('svg');
      const label = pill.textContent.replace(/\(\d+\)\s*$/, '').trim();
      const svgHtml = svg ? svg.outerHTML + ' ' : '';
      pill.innerHTML = `${svgHtml}${escapeHtml(label)} (${num})`;
    });
    if (filterCategory) {
      Array.from(filterCategory.options).forEach((opt) => {
        const num = counts[opt.value] || 0;
        opt.textContent = opt.textContent.replace(/\(\d+\)\s*$/, `(${num})`);
      });
    }
  }
  updateTourCategoryCounts();

  function applyFilters() {
    const searchVal = filterSearch ? filterSearch.value.trim().toLowerCase() : '';
    const categoryVal = filterCategory ? filterCategory.value : 'all';
    const durationVal = filterDuration ? filterDuration.value : 'all';
    const sortVal = filterSort ? filterSort.value : 'default';

    let visibleCount = 0;

    // Filter cards
    cards.forEach(card => {
      const category = card.getAttribute('data-category') || '';
      const duration = card.getAttribute('data-duration') || '';
      const title = (card.getAttribute('data-title') || '').toLowerCase();
      const desc = (card.querySelector('.tour-item-desc')?.textContent || '').toLowerCase();
      const tags = (card.getAttribute('data-tags') || '').toLowerCase();

      // Search match
      let matchesSearch = true;
      if (searchVal) {
        matchesSearch = title.includes(searchVal) || desc.includes(searchVal) || tags.includes(searchVal);
      }

      // Category match
      let matchesCategory = true;
      if (categoryVal !== 'all') {
        matchesCategory = category === categoryVal;
      }

      // Duration match
      let matchesDuration = true;
      if (durationVal !== 'all') {
        matchesDuration = duration === durationVal;
      }

      if (matchesSearch && matchesCategory && matchesDuration) {
        card.classList.remove('is-hidden');
        card.style.setProperty('display', 'flex', 'important');
        visibleCount++;
      } else {
        card.classList.add('is-hidden');
        card.style.setProperty('display', 'none', 'important');
      }
    });

    // Sorting
    let sortedCards = [...cards];
    if (sortVal === 'price-low') {
      sortedCards.sort((a, b) => parseInt(a.getAttribute('data-price') || '0', 10) - parseInt(b.getAttribute('data-price') || '0', 10));
    } else if (sortVal === 'price-high') {
      sortedCards.sort((a, b) => parseInt(b.getAttribute('data-price') || '0', 10) - parseInt(a.getAttribute('data-price') || '0', 10));
    } else if (sortVal === 'duration-short') {
      sortedCards.sort((a, b) => parseInt(a.getAttribute('data-days') || '0', 10) - parseInt(b.getAttribute('data-days') || '0', 10));
    } else if (sortVal === 'duration-long') {
      sortedCards.sort((a, b) => parseInt(b.getAttribute('data-days') || '0', 10) - parseInt(a.getAttribute('data-days') || '0', 10));
    } else {
      sortedCards = [...originalCardsOrder];
    }

    // Re-append sorted cards
    sortedCards.forEach(c => container.appendChild(c));

    // Update Counter Display
    if (countDisplay) {
      if (visibleCount === cards.length) {
        countDisplay.textContent = `Showing All ${cards.length} Available Tour Packages`;
      } else {
        countDisplay.textContent = `Showing ${visibleCount} of ${cards.length} Available Tour Packages`;
      }
    }

    // Empty state
    if (emptyState) {
      if (visibleCount === 0) {
        emptyState.classList.remove('is-hidden');
        emptyState.style.setProperty('display', 'block', 'important');
      } else {
        emptyState.classList.add('is-hidden');
        emptyState.style.setProperty('display', 'none', 'important');
      }
    }

    // Sync quick pills active class
    quickPills.forEach(pill => {
      const pCategory = pill.getAttribute('data-category');
      if (pCategory === categoryVal) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });
  }

  // Event Listeners for Filters
  if (filterSearch) filterSearch.addEventListener('input', applyFilters);
  if (filterCategory) filterCategory.addEventListener('change', applyFilters);
  if (filterDuration) filterDuration.addEventListener('change', applyFilters);
  if (filterSort) filterSort.addEventListener('change', applyFilters);

  // Quick Category Pills
  quickPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      const category = pill.getAttribute('data-category') || 'all';
      if (filterCategory) {
        filterCategory.value = category;
      }
      applyFilters();
    });
  });

  // Reset Button
  if (resetBtn) {
    resetBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (filterSearch) filterSearch.value = '';
      if (filterCategory) filterCategory.value = 'all';
      if (filterDuration) filterDuration.value = 'all';
      if (filterSort) filterSort.value = 'default';
      applyFilters();
    });
  }

  // Check URL Hash for Deep Linking on Page Load (e.g. #cultural, #heli, #nature, #overland, #hikes)
  if (window.location.hash) {
    const rawHash = window.location.hash.replace('#', '').toLowerCase();
    const validCats = ['cultural', 'nature', 'heli', 'overland', 'hikes'];
    if (validCats.includes(rawHash) && filterCategory) {
      filterCategory.value = rawHash;
    }
  }

  // Run initial filter check
  applyFilters();

  // Live CMS Catalog Sync (supports serverless/read-only deploys & instant category moves)
  async function syncCatalogFromApi() {
    try {
      const res = await fetch('/api/v1/public/packages', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      if (!json || !json.success || !json.data || !Array.isArray(json.data.packages)) return;

      const apiPackages = json.data.packages;
      const bySlug = new Map(apiPackages.map((p) => [String(p.slug || '').toLowerCase(), p]));
      const existingBySlug = new Map();
      let mutated = false;

      Array.from(container.querySelectorAll('.card.tour-item')).forEach((card) => {
        const slug = extractCardSlug(card);
        if (!slug) return;
        const apiPkg = bySlug.get(slug);
        if (card.hasAttribute('data-cms-package-id') && !apiPkg) {
          card.remove();
          mutated = true;
          return;
        }
        if (apiPkg && apiPkg.listingPage !== 'tour') {
          card.remove();
          mutated = true;
          return;
        }
        if (apiPkg && card.hasAttribute('data-cms-package-id')) {
          const fresh = buildCmsTourCardElement(apiPkg);
          card.replaceWith(fresh);
          existingBySlug.set(slug, fresh);
          mutated = true;
          return;
        }
        if (apiPkg) {
          const nextTitle = String(apiPkg.title || '').trim();
          const titleEl = card.querySelector('.tour-item-title');
          if (nextTitle && titleEl && titleEl.textContent.trim() !== nextTitle) {
            titleEl.textContent = nextTitle;
            card.setAttribute('data-title', nextTitle.toLowerCase());
            const imgEl = card.querySelector('img');
            if (imgEl) imgEl.setAttribute('alt', nextTitle);
            mutated = true;
          }
          const nextPriceNum = Math.round(Number(apiPkg.priceNum ?? apiPkg.startingPriceUsd ?? 0));
          const priceEl = card.querySelector('.tour-price-value');
          if (nextPriceNum > 0 && priceEl) {
            const nextPriceTxt = `$${nextPriceNum.toLocaleString('en-US')}`;
            if (priceEl.textContent.trim() !== nextPriceTxt) {
              priceEl.textContent = nextPriceTxt;
              card.setAttribute('data-price', String(nextPriceNum));
              mutated = true;
            }
          }
          const nextDays = Number(apiPkg.daysNum ?? apiPkg.durationDays ?? 0);
          if (nextDays > 0) {
            card.setAttribute('data-days', String(nextDays));
          }
        }
        existingBySlug.set(slug, card);
      });

      const toPrepend = apiPackages.filter((p) => p.listingPage === 'tour' && !existingBySlug.has(String(p.slug || '').toLowerCase()));
      if (toPrepend.length > 0) {
        for (let i = toPrepend.length - 1; i >= 0; i--) {
          const cardEl = buildCmsTourCardElement(toPrepend[i]);
          container.insertBefore(cardEl, container.firstChild);
        }
        mutated = true;
      }

      if (mutated) {
        cards = Array.from(container.querySelectorAll('.card.tour-item'));
        originalCardsOrder = [...cards];
        updateTourCategoryCounts();
        applyFilters();
      }
    } catch (_err) {
      // Static-only server or offline mode: keep static DOM intact
    }
  }

  syncCatalogFromApi();
});
