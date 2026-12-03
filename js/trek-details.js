/**
 * Reusable Trek Details Page Interactive Controller
 * Handles: Scroll-Spy navigation, Smooth anchor scrolling, Collapsible itinerary, Gear checklist, Booking calculator
 */

// Universal media URL resolver for trek details and gallery lightboxes
function resolveTrekMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const clean = url.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
  let safePath = clean;
  try {
    safePath = encodeURI(decodeURI(clean));
  } catch (e) {
    safePath = clean;
  }
  if (window.location.protocol.startsWith('http')) {
    return window.location.origin + '/' + safePath;
  }
  return safePath;
}

// Setup Anchor Scroll & Zero-Jank Scroll Spy (IntersectionObserver)
function setupSubNavScrollSpy() {
  const subNavButtons = document.querySelectorAll('.trek-sub-nav-btn, .subnav-tab');
  const sections = document.querySelectorAll('.trek-detail-section');

  if (!subNavButtons.length || !sections.length) return;

  const headerHeight = 80;
  const subNavHeight = 58;
  const offset = headerHeight + subNavHeight + 15; // Offset compensation for sticky navigation bars

  let isManualScrolling = false;
  let manualScrollTimeout = null;

  function setActiveButton(tabId) {
    if (!tabId) return;
    subNavButtons.forEach(btn => {
      if (btn.getAttribute('data-tab') === tabId) {
        btn.classList.add('active');
        // Smoothly bring active pill into view in the horizontally scrollable track on mobile/narrow screens
        const track = btn.closest('.trek-sub-nav-track, .trek-sub-nav-list, .trek-subnav-sticky > div, .trek-subnav-sticky');
        if (track && track.scrollWidth > track.clientWidth) {
          const btnLeft = btn.offsetLeft;
          const btnWidth = btn.offsetWidth;
          const trackScroll = track.scrollLeft;
          const trackWidth = track.clientWidth;
          if (btnLeft < trackScroll || (btnLeft + btnWidth) > (trackScroll + trackWidth)) {
            track.scrollTo({ left: Math.max(0, btnLeft - 20), behavior: 'smooth' });
          }
        }
      } else {
        btn.classList.remove('active');
      }
    });
  }

  // Smooth scroll to section on button click
  subNavButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = btn.getAttribute('data-tab');
      let targetSection = document.getElementById(`section-${tabId}`);
      if (!targetSection && tabId === 'includes') targetSection = document.getElementById('section-inclusions');
      if (!targetSection && tabId === 'inclusions') targetSection = document.getElementById('section-includes');

      if (targetSection) {
        isManualScrolling = true;
        clearTimeout(manualScrollTimeout);

        subNavButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const elementPosition = targetSection.getBoundingClientRect().top + window.pageYOffset;
        const offsetPosition = elementPosition - offset + 5;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });

        manualScrollTimeout = setTimeout(() => {
          isManualScrolling = false;
        }, 850);
      }
    });
  });

  // High-performance IntersectionObserver eliminates synchronous layout reflows
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (isManualScrolling) return;

      entries.forEach(entry => {
        if (entry.isIntersecting) {
          let tabId = entry.target.id.replace('section-', '');
          if (tabId === 'inclusions' && !document.querySelector('.trek-sub-nav-btn[data-tab="inclusions"], .subnav-tab[data-tab="inclusions"]')) {
            tabId = 'includes';
          }
          setActiveButton(tabId);
        }
      });
    }, {
      rootMargin: `-${offset}px 0px -55% 0px`,
      threshold: [0, 0.1, 0.4]
    });

    sections.forEach(sec => observer.observe(sec));
  } else {
    // Passive throttled fallback
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (isManualScrolling || ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        let activeTabId = '';
        const scrollPos = window.scrollY || document.documentElement.scrollTop;
        sections.forEach(sec => {
          const secTop = sec.offsetTop - offset;
          const secHeight = sec.offsetHeight;
          if (scrollPos >= secTop - 10 && scrollPos < secTop + secHeight) {
            activeTabId = sec.id.replace('section-', '');
          }
        });
        if (activeTabId) setActiveButton(activeTabId);
        ticking = false;
      });
    }, { passive: true });
  }
}

// Setup Itinerary & Accordions
function setupAccordions() {
  const accordionHeaders = document.querySelectorAll('.itinerary-header, .itinerary-card-header');
  const toggleAllBtns = document.querySelectorAll('#toggle-all-itinerary, .itinerary-toggle-all-btn');
  const itineraryCards = document.querySelectorAll('.itinerary-card');

  function expandCard(card) {
    card.classList.add('active');
    const content = card.querySelector('.itinerary-content, .itinerary-card-body, .itinerary-body, .itinerary-card-content');
    if (content) {
      if (content.style.display === 'none') {
        content.style.display = 'block';
      }
      content.style.maxHeight = (content.scrollHeight + 500) + 'px';
      setTimeout(() => {
        if (card.classList.contains('active')) {
          content.style.maxHeight = 'none';
        }
      }, 350);
    }
  }

  function collapseCard(card) {
    const content = card.querySelector('.itinerary-content, .itinerary-card-body, .itinerary-body, .itinerary-card-content');
    if (content) {
      if (content.style.maxHeight === 'none' || !content.style.maxHeight) {
        content.style.maxHeight = content.scrollHeight + 'px';
        content.offsetHeight;
      }
      setTimeout(() => {
        content.style.maxHeight = '';
      }, 10);
    }
    card.classList.remove('active');
  }

  function updateToggleAllBtnState() {
    toggleAllBtns.forEach(btn => {
      const activeCards = document.querySelectorAll('.itinerary-card.active');
      const allExpanded = itineraryCards.length > 0 && activeCards.length === itineraryCards.length;
      btn.setAttribute('aria-expanded', String(allExpanded));
      if (allExpanded) {
        btn.classList.add('is-expanded');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="18 15 12 9 6 15"></polyline>
          </svg>
          <span>Collapse All Days</span>
        `;
      } else {
        btn.classList.remove('is-expanded');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
          <span>Expand All Days</span>
        `;
      }
    });
  }

  // Header click handler
  accordionHeaders.forEach(header => {
    header.addEventListener('click', () => {
      const card = header.closest('.itinerary-card');
      if (!card) return;
      const isExpanded = card.classList.contains('active');

      if (isExpanded) {
        collapseCard(card);
      } else {
        expandCard(card);
      }
      updateToggleAllBtnState();
    });
  });

  // Global Toggle All button handler
  toggleAllBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const activeCards = document.querySelectorAll('.itinerary-card.active');
      const allExpanded = itineraryCards.length > 0 && activeCards.length === itineraryCards.length;

      itineraryCards.forEach(card => {
        if (allExpanded) {
          collapseCard(card);
        } else {
          expandCard(card);
        }
      });

      updateToggleAllBtnState();
    });
  });

  // Set initial heights for active items on page load without clipping
  const activeCards = document.querySelectorAll('.itinerary-card.active');
  activeCards.forEach(card => {
    const content = card.querySelector('.itinerary-content, .itinerary-card-body, .itinerary-body, .itinerary-card-content');
    if (content) {
      content.style.maxHeight = 'none';
    }
  });
  updateToggleAllBtnState();
}

// Setup Interactive Gear Checklist
function setupGearChecklist(trekKey) {
  const checkboxes = document.querySelectorAll('#section-packing .gear-item-checkbox, #section-packing .gear-checkbox');
  const countDisplay = document.querySelector('.gear-checked-count');
  const totalDisplay = document.querySelector('.gear-total-count');
  const percentDisplay = document.querySelector('.gear-progress-percent');
  const progressBar = document.querySelector('.gear-progress-bar-fill');

  if (!checkboxes.length) return;

  const storageKey = `igloo-gear-${trekKey || 'default'}`;

  // Load saved checklist states
  let savedStates = {};
  try {
    const data = localStorage.getItem(storageKey);
    if (data) savedStates = JSON.parse(data);
  } catch (e) {
    console.error("Error reading gear states:", e);
  }

  // Initialize checks
  checkboxes.forEach(cb => {
    const id = cb.getAttribute('id');
    if (id && savedStates[id]) {
      cb.checked = true;
      const row = cb.closest('.gear-item-row');
      if (row) row.classList.add('packed');
    }

    cb.addEventListener('change', () => {
      const parentRow = cb.closest('.gear-item-row');
      if (parentRow) {
        if (cb.checked) {
          parentRow.classList.add('packed');
          if (id) savedStates[id] = true;
        } else {
          parentRow.classList.remove('packed');
          if (id) delete savedStates[id];
        }
      }

      // Save to localStorage
      try {
        localStorage.setItem(storageKey, JSON.stringify(savedStates));
      } catch (e) {
        console.error("Error saving gear states:", e);
      }

      updatePackedCount();
    });
  });

  function updatePackedCount() {
    const packedCheckboxes = document.querySelectorAll('#section-packing .gear-item-checkbox:checked, #section-packing .gear-checkbox:checked');
    const packedCount = packedCheckboxes.length;
    const total = checkboxes.length;

    if (countDisplay) countDisplay.textContent = packedCount;
    if (totalDisplay) totalDisplay.textContent = total;
    if (percentDisplay) {
      const pct = total > 0 ? Math.round((packedCount / total) * 100) : 0;
      percentDisplay.textContent = `${pct}%`;
    }
    if (progressBar) {
      const pct = total > 0 ? (packedCount / total) * 100 : 0;
      progressBar.style.width = `${pct}%`;
    }

    // Update category-specific count badges if present
    document.querySelectorAll('.gear-section, .packing-category-card').forEach(sec => {
      const catCheckboxes = sec.querySelectorAll('.gear-item-checkbox, .gear-checkbox');
      const catChecked = sec.querySelectorAll('.gear-item-checkbox:checked, .gear-checkbox:checked').length;
      const catBadge = sec.querySelector('.gear-cat-count-badge, .category-count-badge');
      if (catBadge && catCheckboxes.length > 0) {
        catBadge.textContent = `${catChecked} / ${catCheckboxes.length} Packed`;
        if (catChecked === catCheckboxes.length) {
          catBadge.style.background = '#ECFDF5';
          catBadge.style.color = '#059669';
          catBadge.style.borderColor = '#A7F3D0';
        } else {
          catBadge.style.background = '#F1F5F9';
          catBadge.style.color = '#475569';
          catBadge.style.borderColor = '#E2E8F0';
        }
      }
    });
  }

  // Quick Action: Reset Checklist
  const resetBtn = document.querySelector('#btn-reset-gear, .btn-reset-gear');
  if (resetBtn) {
    resetBtn.addEventListener('click', (e) => {
      e.preventDefault();
      checkboxes.forEach(cb => {
        cb.checked = false;
        const row = cb.closest('.gear-item-row');
        if (row) row.classList.remove('packed');
      });
      savedStates = {};
      try {
        localStorage.removeItem(storageKey);
      } catch (err) { }
      updatePackedCount();
    });
  }

  // Quick Action: Check All
  const checkAllBtn = document.querySelector('#btn-check-all-gear, .btn-check-all-gear');
  if (checkAllBtn) {
    checkAllBtn.addEventListener('click', (e) => {
      e.preventDefault();
      checkboxes.forEach(cb => {
        cb.checked = true;
        const id = cb.getAttribute('id');
        if (id) savedStates[id] = true;
        const row = cb.closest('.gear-item-row');
        if (row) row.classList.add('packed');
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(savedStates));
      } catch (err) { }
      updatePackedCount();
    });
  }

  // Category Filter Tabs
  const tabBtns = document.querySelectorAll('.packing-tab-btn');
  const catSections = document.querySelectorAll('.gear-section, .packing-category-card');
  if (tabBtns.length && catSections.length) {
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-category');
        tabBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        catSections.forEach(sec => {
          const secCat = sec.getAttribute('data-category');
          if (cat === 'all' || secCat === cat) {
            sec.style.display = '';
          } else {
            sec.style.display = 'none';
          }
        });
      });
    });
  }

  updatePackedCount();
}

// Setup Sticky Booking Live Calculator
function setupBookingCalculator() {
  const calcContainer = document.getElementById('booking-calculator');
  if (!calcContainer) return;

  const groupSizeInput = document.getElementById('calc-group-size');
  if (!groupSizeInput) return; // Exit early if we are not displaying the calculator inputs
  const heliCheckbox = document.getElementById('calc-upgrade-heli');
  const singleCheckbox = document.getElementById('calc-upgrade-single');

  const basePricePerPersonDisplay = document.getElementById('calc-display-base');
  const discountRateDisplay = document.getElementById('calc-display-discount');
  const heliPriceDisplay = document.getElementById('calc-display-heli');
  const singlePriceDisplay = document.getElementById('calc-display-single');
  const totalPerPersonDisplay = document.getElementById('calc-display-per-person');
  const totalPriceDisplay = document.getElementById('calc-display-total');

  // Load configuration from dataset values (default to EBC pricing if missing)
  const basePriceVal = parseFloat(calcContainer.getAttribute('data-base-price') || '1299');
  const heliPriceVal = parseFloat(calcContainer.getAttribute('data-heli-price') || '800');
  const singlePriceVal = parseFloat(calcContainer.getAttribute('data-single-price') || '250');

  function formatPrice(val) {
    if (typeof window.formatCurrencyPrice === 'function') {
      return window.formatCurrencyPrice(val);
    }
    const currencyPrefixes = {
      USD: "$", AUD: "A$", EUR: "€", CHF: "CHf ", GBP: "£",
      CAD: "C$", SGD: "S$", SEK: "kr ", DKK: "Kr. ", AED: "AED ", NPR: "Rs."
    };
    const activeCurr = typeof getCurrentCurrency === 'function' ? getCurrentCurrency() : 'USD';
    const prefix = currencyPrefixes[activeCurr] || "$";
    const rate = (window.fxRates && window.fxRates[activeCurr]) || 1;
    const converted = Math.round(val * rate);
    return `${prefix}${converted.toLocaleString('en-US')}`;
  }

  function calculate() {
    const groupSize = parseInt(groupSizeInput.value) || 1;
    const isHeliChecked = heliCheckbox ? heliCheckbox.checked : false;
    const isSingleChecked = singleCheckbox ? singleCheckbox.checked : false;

    // Custom group discount model based on design:
    // 1 pax = $1,499
    // 2-7 pax = $1,299
    // 8-29 pax = $1,199
    let currentBasePrice = basePriceVal;

    const row1 = document.getElementById('discount-row-1');
    const row2 = document.getElementById('discount-row-2');
    const row3 = document.getElementById('discount-row-3');

    if (basePriceVal === 1299) { // New EBC pricing model
      if (row1) row1.classList.remove('active');
      if (row2) row2.classList.remove('active');
      if (row3) row3.classList.remove('active');

      if (groupSize === 1) {
        currentBasePrice = 1499;
        if (row1) row1.classList.add('active');
      } else if (groupSize >= 2 && groupSize <= 7) {
        currentBasePrice = 1299;
        if (row2) row2.classList.add('active');
      } else if (groupSize >= 8) {
        currentBasePrice = 1199;
        if (row3) row3.classList.add('active');
      }
    } else {
      // Standard progressive group discount percentages
      let discountPercent = 0;
      if (groupSize >= 2 && groupSize <= 4) {
        discountPercent = 0.05;
      } else if (groupSize >= 5 && groupSize <= 9) {
        discountPercent = 0.10;
      } else if (groupSize >= 10) {
        discountPercent = 0.15;
      }
      currentBasePrice = basePriceVal * (1 - discountPercent);
    }

    const addonsPerPerson = (isHeliChecked ? heliPriceVal : 0) + (isSingleChecked ? singlePriceVal : 0);
    const finalPerPerson = currentBasePrice + addonsPerPerson;

    // Set attributes for dynamic currency updates
    if (basePricePerPersonDisplay) {
      basePricePerPersonDisplay.setAttribute('data-price-usd', currentBasePrice);
      basePricePerPersonDisplay.textContent = formatPrice(currentBasePrice);
    }
    if (discountRateDisplay) {
      discountRateDisplay.textContent = `0%`; // Standard EBC uses direct price tiers instead of discount percent
    }
    if (heliPriceDisplay) {
      heliPriceDisplay.setAttribute('data-price-usd', heliPriceVal);
      heliPriceDisplay.textContent = `+${formatPrice(heliPriceVal)}`;
    }
    if (singlePriceDisplay) {
      singlePriceDisplay.setAttribute('data-price-usd', singlePriceVal);
      singlePriceDisplay.textContent = `+${formatPrice(singlePriceVal)}`;
    }

    const perPersonFormatted = formatPrice(finalPerPerson);
    if (totalPerPersonDisplay) {
      totalPerPersonDisplay.setAttribute('data-price-usd', finalPerPerson);
      totalPerPersonDisplay.textContent = perPersonFormatted;
    }

    if (totalPriceDisplay) {
      // Calculate total based on the displayed per person price to prevent rounding visual discrepancies
      const cleanNum = parseInt(perPersonFormatted.replace(/[^0-9]/g, '')) || 0;
      const finalTotalConverted = cleanNum * groupSize;

      const currencyPrefixes = {
        USD: "$", AUD: "A$", EUR: "€", CHF: "CHf ", GBP: "£",
        CAD: "C$", SGD: "S$", SEK: "kr ", DKK: "Kr. ", AED: "AED ", NPR: "Rs."
      };
      const activeCurr = typeof getCurrentCurrency === 'function' ? getCurrentCurrency() : 'USD';
      const prefix = currencyPrefixes[activeCurr] || "$";

      totalPriceDisplay.removeAttribute('data-price-usd');
      totalPriceDisplay.textContent = `${prefix}${finalTotalConverted.toLocaleString('en-US')}`;
    }
  }

  // Attach change listeners
  if (groupSizeInput) groupSizeInput.addEventListener('input', calculate);
  if (heliCheckbox) heliCheckbox.addEventListener('change', calculate);
  if (singleCheckbox) singleCheckbox.addEventListener('change', calculate);

  // Listen to external currency switcher events to re-render local prices
  window.addEventListener('currencychange', calculate);

  // Initial render
  calculate();
}

// Setup Interactive Read Tracker (Trip Details)
function setupReadTracker(trekKey) {
  const cards = document.querySelectorAll('.detail-accordion-card');
  const bar = document.querySelector('.details-progress-ring-bar');
  const countText = document.querySelector('.details-progress-count');
  const statusText = document.querySelector('.details-progress-status');
  const toggleAllDetailsBtns = document.querySelectorAll('#toggle-all-details');
  const expandAllDetailsBtns = document.querySelectorAll('#expand-all-details, .details-expand-all-btn');
  const collapseAllDetailsBtns = document.querySelectorAll('#collapse-all-details, .details-collapse-all-btn');

  if (!cards.length) return;

  const storageKey = `igloo-read-${trekKey || 'default'}`;

  // Load read states
  let readStates = {};
  try {
    const data = localStorage.getItem(storageKey);
    if (data) readStates = JSON.parse(data);
  } catch (e) {
    console.error("Error reading read states:", e);
  }

  // Initial setup of classes
  cards.forEach(card => {
    const id = card.getAttribute('data-detail-id');
    if (readStates[id]) {
      card.classList.add('read');
    }
  });

  function updateProgress() {
    const totalCount = cards.length;
    const readCount = document.querySelectorAll('.detail-accordion-card.read').length;

    // Update count display
    if (countText) {
      countText.textContent = `${readCount}/${totalCount} read`;
    }

    // Update status subtext
    if (statusText) {
      if (readCount === 0) {
        statusText.textContent = 'Click topics below to explore essential briefings';
      } else if (readCount <= Math.floor(totalCount / 3)) {
        statusText.textContent = 'Doing great — learning more';
      } else if (readCount < totalCount) {
        statusText.textContent = 'Almost there — well prepared!';
      } else {
        statusText.textContent = 'All read — you are ready to trek!';
      }
    }

    // Update progress ring SVG
    if (bar) {
      const radius = 18;
      const circumference = 2 * Math.PI * radius; // 113.1
      const percent = (readCount / totalCount) * 100;
      const offset = circumference - (percent / 100) * circumference;
      bar.style.strokeDashoffset = offset;
    }
  }

  function expandCard(card) {
    card.classList.add('active');
    const content = card.querySelector('.detail-accordion-content');
    if (content) {
      if (content.style.display === 'none') {
        content.style.display = 'block';
      }
      content.style.maxHeight = content.scrollHeight + 'px';
    }
    const id = card.getAttribute('data-detail-id');
    if (id && !card.classList.contains('read')) {
      card.classList.add('read');
      readStates[id] = true;
      try {
        localStorage.setItem(storageKey, JSON.stringify(readStates));
      } catch (e) {
        console.error("Error saving read states:", e);
      }
      updateProgress();
    }
  }

  function collapseCard(card) {
    card.classList.remove('active');
    const content = card.querySelector('.detail-accordion-content');
    if (content) {
      content.style.maxHeight = '';
    }
  }

  function updateToggleAllBtnState() {
    toggleAllDetailsBtns.forEach(btn => {
      const activeCards = document.querySelectorAll('.detail-accordion-card.active');
      const allExpanded = cards.length > 0 && activeCards.length === cards.length;
      if (allExpanded) {
        btn.classList.add('is-expanded');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="18 15 12 9 6 15"></polyline>
          </svg>
          <span>Collapse All Topics</span>
        `;
      } else {
        btn.classList.remove('is-expanded');
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
          <span>Expand All Topics</span>
        `;
      }
    });
  }

  // Click handler to expand/collapse and mark as read
  cards.forEach(card => {
    const header = card.querySelector('.detail-accordion-header');
    const content = card.querySelector('.detail-accordion-content');

    if (!header || !content) return;

    header.addEventListener('click', () => {
      const isExpanded = card.classList.contains('active');
      if (isExpanded) {
        collapseCard(card);
      } else {
        expandCard(card);
      }
      updateToggleAllBtnState();
    });

    // Make sure initial active content is sized properly (if any starts expanded)
    if (card.classList.contains('active')) {
      if (content.style.display === 'none') {
        content.style.display = 'block';
      }
      content.style.maxHeight = content.scrollHeight + 'px';
    }
  });

  // Expand All Topics handler
  expandAllDetailsBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      cards.forEach(card => expandCard(card));
      updateToggleAllBtnState();
    });
  });

  // Collapse All Topics handler
  collapseAllDetailsBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      cards.forEach(card => collapseCard(card));
      updateToggleAllBtnState();
    });
  });

  // Global Toggle All handler
  toggleAllDetailsBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const activeCards = document.querySelectorAll('.detail-accordion-card.active');
      const allExpanded = cards.length > 0 && activeCards.length === cards.length;

      cards.forEach(card => {
        if (allExpanded) {
          collapseCard(card);
        } else {
          expandCard(card);
        }
      });

      updateToggleAllBtnState();
    });
  });

  // Run initial progress calculation on load
  updateProgress();
  updateToggleAllBtnState();
}

// Setup Collapsible Group Discount Accordion
function setupDiscountAccordion() {
  const toggles = document.querySelectorAll('.group-discount-toggle, #booking-discount-toggle');
  toggles.forEach(toggleBtn => {
    if (toggleBtn.dataset.accordionBound === 'true') return;
    toggleBtn.dataset.accordionBound = 'true';

    // Ensure accessibility semantics
    if (toggleBtn.tagName !== 'BUTTON' && !toggleBtn.hasAttribute('role')) {
      toggleBtn.setAttribute('role', 'button');
      toggleBtn.setAttribute('tabindex', '0');
    }
    if (!toggleBtn.hasAttribute('aria-expanded')) {
      toggleBtn.setAttribute('aria-expanded', 'false');
    }

    function toggleDiscount(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const card = toggleBtn.closest('.sidebar-booking-card') || toggleBtn.parentElement;
      const content = (card && card.querySelector('.group-discount-content, #booking-discount-content, .booking-discount-content'))
                   || document.getElementById('booking-discount-content')
                   || toggleBtn.nextElementSibling;
      const chevron = toggleBtn.querySelector('.gd-arrow, .booking-discount-chevron, #booking-discount-chevron')
                   || document.getElementById('booking-discount-chevron')
                   || (card && card.querySelector('.booking-discount-chevron, .gd-arrow'));

      if (!content) return;

      const isHidden = window.getComputedStyle(content).display === 'none' || content.style.display === 'none' || !content.classList.contains('open');

      if (isHidden) {
        content.style.display = 'block';
        content.classList.add('open');
        toggleBtn.setAttribute('aria-expanded', 'true');
        if (chevron) {
          chevron.style.transform = 'rotate(180deg)';
          chevron.classList.add('open');
        }
      } else {
        content.style.display = 'none';
        content.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
        if (chevron) {
          chevron.style.transform = 'rotate(0deg)';
          chevron.classList.remove('open');
        }
      }
    }

    toggleBtn.addEventListener('click', toggleDiscount);
    toggleBtn.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleDiscount(e);
      }
    });
  });
}

// Setup Interactive Booking Dates & Availability Section
function setupDatesAndAvailability() {
  const modeBtns = document.querySelectorAll('.dates-mode-btn');
  const groupView = document.getElementById('dates-group-view');
  const privateView = document.getElementById('dates-private-view');

  if (!groupView || !privateView) return;

  // 1. Toggle between Group Joining & Private Date mode
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const mode = btn.getAttribute('data-mode');
      if (mode === 'group') {
        groupView.style.display = 'block';
        privateView.style.display = 'none';
      } else {
        groupView.style.display = 'none';
        privateView.style.display = 'block';
      }
    });
  });

  // 2. Group Joining Month Tabs Filter & Load More Visibility
  const monthTabs = document.querySelectorAll('.dates-month-tab');
  const departureRows = document.querySelectorAll('.departure-item-row');
  const loadMoreBtn = document.getElementById('btn-load-more-dates');
  let expanded = false;

  function syncLoadMoreVisibility(activeMonth) {
    if (!loadMoreBtn) return;
    const extraRows = document.querySelectorAll(`.departure-item-row.extra-date[data-month="${activeMonth}"]`);
    const wrapper = loadMoreBtn.closest('.dates-load-more-wrapper');
    const hasExtra = extraRows.length > 0;
    if (wrapper) {
      wrapper.style.display = hasExtra ? '' : 'none';
    } else {
      loadMoreBtn.style.display = hasExtra ? '' : 'none';
    }
    loadMoreBtn.textContent = expanded ? 'Show fewer dates' : 'Load more dates';
  }

  const initialTab = document.querySelector('.dates-month-tab.active');
  if (initialTab) {
    syncLoadMoreVisibility(initialTab.getAttribute('data-month') || 'AUG');
  }

  monthTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      monthTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      expanded = false;

      const targetMonth = tab.getAttribute('data-month');
      departureRows.forEach(row => {
        const rowMonth = row.getAttribute('data-month');
        if (rowMonth === targetMonth) {
          if (row.classList.contains('extra-date')) {
            row.style.display = 'none'; // Keep extra dates hidden until load more is clicked
          } else {
            row.style.display = 'flex';
          }
        } else {
          row.style.display = 'none';
        }
      });

      syncLoadMoreVisibility(targetMonth);
    });
  });

  // 3. Load More Dates Expander
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      expanded = !expanded;
      const activeMonthTab = document.querySelector('.dates-month-tab.active');
      const activeMonth = activeMonthTab ? activeMonthTab.getAttribute('data-month') : 'AUG';

      const extraRows = document.querySelectorAll(`.departure-item-row.extra-date[data-month="${activeMonth}"]`);
      extraRows.forEach(row => {
        row.style.display = expanded ? 'flex' : 'none';
      });

      loadMoreBtn.textContent = expanded ? 'Show fewer dates' : 'Load more dates';
    });
  }

  // 4. Private Date Interactive Dual Calendar Widget
  const calendarMount = document.getElementById('dual-calendar-mount');
  const selectedText = document.getElementById('private-selected-date-text');
  const selectBtn = document.getElementById('btn-select-private-date');

  if (!calendarMount) return;

  const baseTrekTitle = selectBtn ? (selectBtn.getAttribute('data-trek-title') || document.querySelector('h1')?.textContent?.trim() || 'Himalayan Trek') : 'Himalayan Trek';
  const durationMatch = baseTrekTitle.match(/(\d+)\s*Days?/i);
  const trekDays = durationMatch ? parseInt(durationMatch[1], 10) : 12;
  const trekOffsetMs = (trekDays - 1) * 86400000;

  let currentYear = 2026;
  let currentMonth = 7; // August (0-indexed: 7 = Aug)
  let selectedStartDate = null;

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Specific sold out dates for demonstration matching mockup
  const soldOutDates = [
    '2026-08-01', '2026-08-10', '2026-08-11', '2026-08-12', '2026-08-14',
    '2026-08-15', '2026-08-16', '2026-09-01', '2026-09-18'
  ];

  function renderCalendar() {
    let html = '';

    // Render 2 side-by-side consecutive months
    for (let i = 0; i < 2; i++) {
      const mDate = new Date(currentYear, currentMonth + i, 1);
      const year = mDate.getFullYear();
      const month = mDate.getMonth();
      const monthName = monthNames[month];

      const firstDayIndex = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      const prevNavBtn = (i === 0) ? `
        <button type="button" class="calendar-nav-btn prev-month-btn" aria-label="Previous month">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>` : '<span class="calendar-nav-desktop-only"></span>';

      const nextNavBtn = (i === 0) ? `
        <button type="button" class="calendar-nav-btn next-month-btn calendar-nav-mobile-only" aria-label="Next month">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
        <span class="calendar-nav-desktop-only"></span>` : `
        <button type="button" class="calendar-nav-btn next-month-btn calendar-nav-desktop-only" aria-label="Next month">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>`;

      html += `
        <div class="calendar-month-block">
          <div class="calendar-header-nav">
            ${prevNavBtn}
            <div class="calendar-month-title">
              ${monthName} <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
              ${year} <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </div>
            ${nextNavBtn}
          </div>
          <div class="calendar-weekdays-grid">
            <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
          </div>
          <div class="calendar-days-grid">
      `;

      // Empty lead cells
      for (let e = 0; e < firstDayIndex; e++) {
        html += `<div class="cal-day-cell empty"></div>`;
      }

      // Day numbers
      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSoldOut = soldOutDates.includes(dateStr);
        const thisDate = new Date(year, month, day);

        let cellClasses = ['cal-day-cell'];
        if (isSoldOut) {
          cellClasses.push('disabled');
        }

        if (selectedStartDate) {
          const startTime = selectedStartDate.getTime();
          const endTime = startTime + trekOffsetMs;
          const thisTime = thisDate.getTime();

          if (thisTime === startTime) {
            cellClasses.push('selected');
          } else if (thisTime > startTime && thisTime <= endTime) {
            cellClasses.push('in-range');
          }
        }

        html += `
          <div class="${cellClasses.join(' ')}" data-date="${dateStr}" ${isSoldOut ? 'title="Sold out date"' : ''}>
            ${day}
          </div>
        `;
      }

      html += `
          </div>
        </div>
      `;
    }

    calendarMount.innerHTML = html;

    // Attach month navigation event listeners
    const prevBtns = calendarMount.querySelectorAll('.prev-month-btn');
    const nextBtns = calendarMount.querySelectorAll('.next-month-btn');

    prevBtns.forEach(prevBtn => {
      prevBtn.addEventListener('click', () => {
        currentMonth--;
        renderCalendar();
      });
    });

    nextBtns.forEach(nextBtn => {
      nextBtn.addEventListener('click', () => {
        currentMonth++;
        renderCalendar();
      });
    });

    // Attach day cell click listeners
    const dayCells = calendarMount.querySelectorAll('.cal-day-cell:not(.disabled):not(.empty)');
    dayCells.forEach(cell => {
      cell.addEventListener('click', () => {
        const dateVal = cell.getAttribute('data-date');
        const [y, m, d] = dateVal.split('-').map(Number);
        selectedStartDate = new Date(y, m - 1, d);

        const endDate = new Date(selectedStartDate);
        endDate.setDate(endDate.getDate() + (trekDays - 1));

        const startTxt = `${monthNames[selectedStartDate.getMonth()].slice(0, 3)} ${selectedStartDate.getDate()}`;
        const endTxt = `${monthNames[endDate.getMonth()].slice(0, 3)} ${endDate.getDate()}, ${endDate.getFullYear()}`;
        const rangeString = `${startTxt} – ${endTxt}`;

        if (selectedText) {
          selectedText.innerHTML = `<strong>Selected Date:</strong> ${rangeString} (${trekDays} Days)`;
        }

        if (selectBtn) {
          selectBtn.removeAttribute('disabled');
          selectBtn.setAttribute('data-trek-title', `${baseTrekTitle} (${rangeString})`);
        }

        renderCalendar();
      });
    });
  }

  renderCalendar();
}

// Setup Best Himalayan Trekking Reviews Section
function setupHimalayanReviews() {
  const tabBtns = document.querySelectorAll('.review-tab-btn');
  const panes = document.querySelectorAll('.review-pane-content');

  // 1. Tab Switcher
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetId = btn.getAttribute('data-target');
      panes.forEach(pane => {
        if (pane.id === targetId) {
          pane.style.display = 'block';
          pane.classList.add('active');
        } else {
          pane.style.display = 'none';
          pane.classList.remove('active');
        }
      });
    });
  });

  // 2. Video Player Modal Lightbox
  const videoCards = document.querySelectorAll('.video-review-card');
  const modal = document.getElementById('video-review-modal');
  const closeBtn = document.getElementById('video-modal-close');
  const modalTitle = document.getElementById('video-modal-title');
  const modalSub = document.getElementById('video-modal-sub');
  const player = document.getElementById('video-modal-player');
  const playerWrapper = modal ? modal.querySelector('.video-modal-player-wrapper') : null;

  function resolveTrekMediaUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const clean = url.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
    let safePath = clean;
    try {
      safePath = encodeURI(decodeURI(clean));
    } catch (e) {
      safePath = clean;
    }
    if (window.location.protocol.startsWith('http')) {
      return window.location.origin + '/' + safePath;
    }
    return safePath;
  }

  let reviewUnmuteBadge = null;
  let reviewPlayOverlay = null;

  function removeReviewOverlays() {
    if (reviewUnmuteBadge && reviewUnmuteBadge.parentNode) {
      reviewUnmuteBadge.parentNode.removeChild(reviewUnmuteBadge);
      reviewUnmuteBadge = null;
    }
    if (reviewPlayOverlay && reviewPlayOverlay.parentNode) {
      reviewPlayOverlay.parentNode.removeChild(reviewPlayOverlay);
      reviewPlayOverlay = null;
    }
  }

  function showReviewUnmuteBadge() {
    if (!playerWrapper || reviewUnmuteBadge) return;
    reviewUnmuteBadge = document.createElement('button');
    reviewUnmuteBadge.type = 'button';
    reviewUnmuteBadge.className = 'video-unmute-badge';
    reviewUnmuteBadge.setAttribute('aria-label', 'Tap for sound');
    reviewUnmuteBadge.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      </svg>
      <span>Tap for Sound</span>
    `;
    reviewUnmuteBadge.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (player) player.muted = false;
      removeReviewOverlays();
    });
    playerWrapper.appendChild(reviewUnmuteBadge);
  }

  function showReviewPlayOverlay() {
    if (!playerWrapper || reviewPlayOverlay) return;
    reviewPlayOverlay = document.createElement('button');
    reviewPlayOverlay.type = 'button';
    reviewPlayOverlay.className = 'video-center-play-overlay';
    reviewPlayOverlay.setAttribute('aria-label', 'Play Video');
    reviewPlayOverlay.innerHTML = `
      <svg width="28" height="28" viewBox="0 0 24 24" fill="#ffffff" stroke="none">
        <polygon points="8 5 19 12 8 19 8 5"></polygon>
      </svg>
    `;
    reviewPlayOverlay.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (player) {
        player.muted = false;
        player.play().catch(() => {
          player.muted = true;
          player.play().catch(() => {});
        });
      }
      removeReviewOverlays();
    });
    playerWrapper.appendChild(reviewPlayOverlay);
  }

  if (modal) {
    const openVideoModal = (card) => {
      const trekker = card.getAttribute('data-trekker') || 'Trekker';
      const trek = card.getAttribute('data-trek') || 'Himalayan Trek';
      const rawVideoUrl = card.getAttribute('data-video-url') || card.getAttribute('data-video-src') || '../../video/Clip%20Video%20Third.mp4';
      const finalVideoUrl = resolveTrekMediaUrl(rawVideoUrl);
      const bgImg = card.querySelector('.video-card-bg');

      if (modalTitle) modalTitle.textContent = `${trekker}'s Experience`;
      if (modalSub) modalSub.textContent = trek;

      if (player) {
        removeReviewOverlays();

        // Clear any hardcoded child <source> tags
        while (player.firstChild) {
          player.removeChild(player.firstChild);
        }

        player.pause();
        player.controls = true;
        player.playsInline = true;
        player.setAttribute('playsinline', '');
        player.setAttribute('webkit-playsinline', '');
        player.preload = 'auto';

        if (bgImg && bgImg.src) player.poster = bgImg.src;

        player.src = finalVideoUrl;
        player.currentTime = 0;
        player.load();

        player.muted = false;
        const playPromise = player.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            removeReviewOverlays();
          }).catch((err) => {
            console.warn('Unmuted playback blocked by browser policy; trying muted:', err);
            player.muted = true;
            player.play().then(() => {
              showReviewUnmuteBadge();
            }).catch((err2) => {
              console.warn('Muted playback also blocked:', err2);
              showReviewPlayOverlay();
            });
          });
        }

        const handleWrapperClick = (e) => {
          if (e.target.closest('.video-unmute-badge') || e.target.closest('.video-center-play-overlay')) return;
          if (player.muted && reviewUnmuteBadge) {
            player.muted = false;
            removeReviewOverlays();
          }
        };
        if (playerWrapper) {
          playerWrapper.removeEventListener('click', handleWrapperClick);
          playerWrapper.addEventListener('click', handleWrapperClick);
        }

        const handleVolume = () => {
          if (!player.muted && reviewUnmuteBadge) {
            removeReviewOverlays();
          }
        };
        player.removeEventListener('volumechange', handleVolume);
        player.addEventListener('volumechange', handleVolume);
      }

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    };

    const closeVideoModal = () => {
      modal.classList.remove('active');
      removeReviewOverlays();
      if (player) {
        player.pause();
        player.currentTime = 0;
        while (player.firstChild) {
          player.removeChild(player.firstChild);
        }
        player.src = '';
        player.style.display = 'block';
      }
      const imgPreview = modal.querySelector('#photo-modal-img');
      if (imgPreview) imgPreview.style.display = 'none';
      document.body.style.overflow = '';
    };

    videoCards.forEach(card => {
      card.addEventListener('click', () => openVideoModal(card));
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeVideoModal();
      });
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeVideoModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeVideoModal();
      }
    });
  }

  // 3. Helpful Vote Buttons
  const helpfulBtns = document.querySelectorAll('.helpful-vote-btn');
  helpfulBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const countSpan = btn.querySelector('.vote-count');
      let votes = parseInt(btn.getAttribute('data-votes') || '0', 10);
      const isVoted = btn.classList.contains('voted');

      if (isVoted) {
        votes -= 1;
        btn.classList.remove('voted');
      } else {
        votes += 1;
        btn.classList.add('voted');
      }

      btn.setAttribute('data-votes', votes);
      if (countSpan) countSpan.textContent = votes;
    });
  });

  // 4. Photo Lightbox Trigger
  const photoThumbs = document.querySelectorAll('.review-photo-thumb');
  photoThumbs.forEach(thumb => {
    thumb.addEventListener('click', (e) => {
      e.stopPropagation();
      if (modal) {
        if (modalTitle) modalTitle.textContent = "Trek Photo Gallery";
        if (modalSub) modalSub.textContent = "Customer Uploaded Memory";
        if (player) player.style.display = 'none';

        let imgPreview = modal.querySelector('#photo-modal-img');
        if (!imgPreview) {
          imgPreview = document.createElement('img');
          imgPreview.id = 'photo-modal-img';
          imgPreview.style.cssText = 'width: 100%; max-height: 70vh; border-radius: 12px; object-fit: contain;';
          if (player && player.parentNode) {
            player.parentNode.appendChild(imgPreview);
          }
        }
        imgPreview.src = thumb.src;
        imgPreview.style.display = 'block';

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  // Reset modal elements when closed
  if (modal && closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (player) player.style.display = 'block';
      const imgPreview = modal.querySelector('#photo-modal-img');
      if (imgPreview) imgPreview.style.display = 'none';
    });
  }

  // 5. Sub-Platform Tab Switcher
  const platformSubTabs = document.querySelectorAll('.platform-sub-tab, .platform-subtab-btn');
  const platformCards = document.querySelectorAll('.platform-review-item');
  const summaryCount = document.getElementById('platform-summary-count');

  const platformCounts = {
    all: '(128 Verified Reviews)',
    google: '(82 Verified Google Reviews)',
    tripadvisor: '(46 Verified Tripadvisor Reviews)',
    trustpilot: '(250 Verified Reviews)'
  };

  platformSubTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      platformSubTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const targetPlatform = tab.getAttribute('data-platform');
      if (summaryCount && platformCounts[targetPlatform]) {
        summaryCount.textContent = platformCounts[targetPlatform];
      }

      platformCards.forEach(card => {
        const cardPlatform = card.getAttribute('data-platform');
        if (targetPlatform === 'all' || cardPlatform === targetPlatform) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // 6. Review "See more" / "See less" text expander (Delegated listener)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.review-see-more-btn');
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();
    const parent = btn.closest('.review-body-text');
    const textContent = parent ? parent.querySelector('.review-text-content') : null;
    if (!textContent) return;

    const isExpanded = textContent.classList.contains('expanded');
    if (isExpanded) {
      textContent.classList.remove('expanded');
      btn.textContent = 'See more';
    } else {
      textContent.classList.add('expanded');
      btn.textContent = 'See less';
    }
  });
}

// 6. Categorized FAQ Section Handler
function setupFaqSection() {
  const categoryBtns = document.querySelectorAll('.faq-category-btn');
  const categoryPanels = document.querySelectorAll('.faq-category-content');
  const currentCategoryTitle = document.getElementById('faq-current-category-title');
  const expandAllBtn = document.getElementById('faq-expand-all-btn');

  if (!categoryBtns.length) return;

  function updateFaqExpandAllBtnState() {
    if (!expandAllBtn) return;
    const activePanel = document.querySelector('.faq-category-content.active');
    if (!activePanel) return;
    const items = activePanel.querySelectorAll('.faq-item');
    if (!items.length) return;
    const allOpen = Array.from(items).every(it => it.classList.contains('active'));
    expandAllBtn.textContent = allOpen ? 'Collapse All' : 'Expand All';
    expandAllBtn.setAttribute('aria-expanded', String(allOpen));
  }

  // Category Tab Switcher
  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');

      const targetCat = btn.getAttribute('data-category');
      const labelEl = btn.querySelector('.faq-cat-label') || btn.querySelector('.faq-cat-name');
      const catText = labelEl ? labelEl.textContent.trim() : (btn.childNodes[0] ? btn.childNodes[0].textContent.trim() : btn.innerText.trim());

      if (currentCategoryTitle) {
        currentCategoryTitle.textContent = catText;
      }

      categoryPanels.forEach(panel => {
        if (panel.id === `faq-cat-${targetCat}`) {
          panel.classList.add('active');
        } else {
          panel.classList.remove('active');
        }
      });

      updateFaqExpandAllBtnState();
    });
  });

  document.querySelectorAll('.faq-item-question').forEach(question => {
    const item = question.closest('.faq-item');
    const answer = item && item.querySelector('.faq-item-answer');
    const isExpanded = Boolean(item && item.classList.contains('active'));
    question.setAttribute('role', 'button');
    question.setAttribute('tabindex', '0');
    question.setAttribute('aria-expanded', String(isExpanded));
    if (answer) answer.setAttribute('aria-hidden', String(!isExpanded));
  });

  // Accordion Item Toggle
  document.querySelectorAll('.faq-item-question').forEach(q => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      if (item) {
        item.classList.toggle('active');
        const isExpanded = item.classList.contains('active');
        q.setAttribute('aria-expanded', String(isExpanded));
        const answer = item.querySelector('.faq-item-answer');
        if (answer) answer.setAttribute('aria-hidden', String(!isExpanded));
        updateFaqExpandAllBtnState();
      }
    });

    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        q.click();
      }
    });
  });

  // Expand All / Collapse All Button
  if (expandAllBtn) {
    expandAllBtn.addEventListener('click', () => {
      const activePanel = document.querySelector('.faq-category-content.active');
      if (!activePanel) return;

      const items = activePanel.querySelectorAll('.faq-item');
      const isExpanded = expandAllBtn.textContent.trim() === 'Collapse All';

      items.forEach(item => {
        if (isExpanded) {
          item.classList.remove('active');
        } else {
          item.classList.add('active');
        }
        const question = item.querySelector('.faq-item-question');
        if (question) {
          question.setAttribute('aria-expanded', String(!isExpanded));
          const answer = item.querySelector('.faq-item-answer');
          if (answer) answer.setAttribute('aria-hidden', String(isExpanded));
        }
      });

      expandAllBtn.textContent = isExpanded ? 'Expand All' : 'Collapse All';
      expandAllBtn.setAttribute('aria-expanded', String(!isExpanded));
    });
  }

  // Initial check on page load
  updateFaqExpandAllBtnState();
}


/* ========================================================
   10. FULL-SCREEN EXPEDITION PHOTO GALLERY & LIGHTBOX
   ======================================================== */
function setupTrekPhotoGallery() {
  const seeAllBtns = document.querySelectorAll('.trek-gallery-see-all-btn, .trek-gallery-see-all-mobile-btn, .trek-gallery-all-btn');
  const collage = document.querySelector('.trek-gallery-collage');
  if (!seeAllBtns.length && !collage) return;

  const detailsWrapper = document.querySelector('[data-trek-details-wrapper]');
  const rawTrekKey = detailsWrapper ? detailsWrapper.getAttribute('data-trek-key') : '';
  const pathname = window.location.pathname.toLowerCase();
  const pathParts = pathname.replace(/\/$/, '').split('/');
  const currentSlug = pathParts[pathParts.length - 1] || '';

  // Determine relative image & video prefix based on existing collage images
  let imgPrefix = '../../images/';
  let rootPrefix = '../../';
  const firstCollageImg = collage ? collage.querySelector('img, video') : null;
  if (firstCollageImg && firstCollageImg.getAttribute('src')) {
    const src = firstCollageImg.getAttribute('src');
    if (src.startsWith('/images/') || src.startsWith('/video/')) { imgPrefix = '/images/'; rootPrefix = '/'; }
    else if (src.startsWith('../images/') || src.startsWith('../video/')) { imgPrefix = '../images/'; rootPrefix = '../'; }
    else if (src.startsWith('../../images/') || src.startsWith('../../video/')) { imgPrefix = '../../images/'; rootPrefix = '../../'; }
    else if (src.startsWith('images/') || src.startsWith('video/')) { imgPrefix = 'images/'; rootPrefix = ''; }
  }

  function formatTitle(filename) {
    const base = filename.split('/').pop().replace(/\.[^.]+$/, '');
    return base
      .replace(/^gallery-\d+-\d+-?/, '')
      .replace(/^dsc\d+/i, 'Expedition View')
      .replace(/^img_\d+/i, 'Trail Scenery')
      .replace(/^\d+_\d+/i, 'Himalayan Panorama')
      .split(/[-_]+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  function detectCategory(str) {
    const s = str.toLowerCase();
    if (s.endsWith('.mp4') || s.includes('video')) return 'Videos';
    if (s.includes('panorama') || s.includes('sunrise') || s.includes('sunset') || s.includes('range') || s.includes('view') || s.includes('overlook') || s.includes('bento')) return 'Panoramas';
    if (s.includes('peak') || s.includes('mountain') || s.includes('himal') || s.includes('everest') || s.includes('annapurna') || s.includes('machhapuchhre') || s.includes('ama-dablam') || s.includes('dhaulagiri') || s.includes('manaslu') || s.includes('kanchenjunga') || s.includes('makalu') || s.includes('summit')) return 'Peaks';
    if (s.includes('wildlife') || s.includes('rhino') || s.includes('elephant') || s.includes('deer') || s.includes('bird') || s.includes('yak') || s.includes('leopard') || s.includes('safari') || s.includes('jungle')) return 'Wildlife';
    if (s.includes('monastery') || s.includes('temple') || s.includes('stupa') || s.includes('gompa') || s.includes('buddha') || s.includes('heritage') || s.includes('durbar') || s.includes('tiji') || s.includes('square') || s.includes('palace') || s.includes('shrine') || s.includes('chorten') || s.includes('prayer')) return 'Heritage';
    if (s.includes('village') || s.includes('lodge') || s.includes('hotel') || s.includes('teahouse') || s.includes('camp') || s.includes('bazaar') || s.includes('resort') || s.includes('settlement')) return 'Villages';
    return 'Trail';
  }

  const GALLERY_KEYS = ["kailash-mansarovar-yatra","chitwan-national-park-safari","cycling-tour-around-kathmandu-valley","everest-base-camp-helicopter-tour","nepal-luxury-helicopter-tour","honeymoon-tour-in-nepal","jamacho-hike","kathmandu-cultural-heritage-tour","one-day-kathmandu-city-tour","kathmandu-pokhara-chitwan-tour","lumbini-birthplace-of-buddha-tour","nagarkot-sunrise-bhaktapur-tour","pokhara-valley-nature-tour","rara-lake-jeep-tour","upper-mustang-jeep-tour","upper-mustang-tiji-festival","ebc","gokyo","three_passes","everest_view","pikey","tengboche","island_peak","mera_peak","lobuche","yala_peak","abc","act","classic_act","poonhill","mardi","khopra","mohare","panchase","annapurna_luxury","langtang","gosaikunda","helambu","tamang","chisapani_nagarkot","manaslu","tsum","upper_mustang","lower_mustang","nar_phu","kanchenjunga","dolpo","rara","makalu","dhaulagiri","rolwaling","ruby","abc_mardi","poonhill_mardi","langtang_gosaikunda_helambu","tamang_langtang","manaslu_tsum","abc-with-mardi-himal-trek","annapurna-base-camp","annapurna-base-camp-trek","annapurna-base-camp-heli-return","annapurna-base-camp-trek-via-poon-hill","annapurna-circuit-luxury-trek","annapurna-circuit-trek","annapurna-circuit-with-tilicho-lake","annapurna-luxury-trek","annapurna-view-trek","chisapani-nagarkot-trek","classic-annapurna-circuit-trek","dhaulagiri-circuit-trek","ebc-chola-pass-gokyo-trek","everest-base-camp-luxury-trek","everest-base-camp-trek","everest-base-camp-trek-16-days","everest-base-camp-trek-heli-return","everest-base-camp-trek-with-island-peak-climb","everest-base-camp-trek-without-flight","everest-base-camp-via-gokyo-lakes","everest-chola-and-renjo-la-pass-trek","everest-three-passes-trek","everest-view-trek","ghorepani-poon-hill-trek","ghorepani-poon-hill-with-mardi-himal-trek","gokyo-lake-trek-with-helicopter-return","gokyo-lake-with-renjo-la-pass-trek","gokyo-lakes-luxury-trek","gokyo-lakes-trek","gosaikunda-lake-trek","gosaikunda-trek","helambu-trek","island-peak-climbing","kanchenjunga-base-camp-trek","kanchenjunga-circuit-trek","kanchenjunga-trek-without-flight","khopra-ridge-trek","langtang-gosaikunda-helambu-trek","langtang-valley-trek","lobuche-peak-climbing","lower-dolpo-trek","lower-mustang-trek","makalu-base-camp-trek","manaslu-circuit-trek","manaslu-circuit-trek-12-days","manaslu-tsum-valley-trek","mardi-himal-trek","mera-peak-climbing","mohare-danda-trek","nar-phu-valley-trek","north-annapurna-base-camp-trek","panchase-trek","pikey-peak-trek","rara-lake-trek","rolwaling-valley-trek","ruby-valley-trek","short-annapurna-base-camp-trek","tamang-heritage-trail-trek","tamang-heritage-trail-with-langtang-valley-trek","tengboche-trek","three-high-passes-with-island-peak-climb","tsum-valley-trek","upper-dolpo-trek","upper-mustang-trek","yala-peak-climbing","honeymoon_11","honeymoon","jamacho","one-day-kathmandu","city-tour","heritage","kpc-tour","lumbini","nagarkot","pokhara","rara-jeep","mustang-jeep","tiji","chitwan","everest-heli","luxury-heli","cycling","abc_heli","annapurna_circuit","annapurna_view","chisapani","classic_annapurna_circuit","ebc_chola_gokyo","ebc_luxury","ebc_16","ebc_heli","ebc_island_peak","ebc_without_flight","ebc_chola_renjola","everest_three_passes","poon_hill_9","gokyo_heli_11","gokyo_renjo_la","gokyo_luxury","gokyo_lakes","island_peak_climbing","khopra_ridge","lobuche_16","mustang","manaslu-12","manaslu-tsum","mardi_8","mohare_danda","panchase_8","pikey_peak"];

  // Determine matched key
  let matchedKey = null;
  if (rawTrekKey && GALLERY_KEYS.includes(rawTrekKey)) {
    matchedKey = rawTrekKey;
  } else if (currentSlug && GALLERY_KEYS.includes(currentSlug)) {
    matchedKey = currentSlug;
  } else {
    for (const key of GALLERY_KEYS) {
      if (pathname.includes('/' + key + '/') || pathname.includes(key)) {
        matchedKey = key;
        break;
      }
    }
  }

  let galleryModalController = null;
  let galleryLoadPromise = null;

  async function ensureGalleryController() {
    if (galleryModalController) return galleryModalController;
    if (galleryLoadPromise) return galleryLoadPromise;

    galleryLoadPromise = (async () => {
      let registryItems = [];
      if (matchedKey) {
        try {
          const resp = await fetch(rootPrefix + 'data/galleries/' + encodeURIComponent(matchedKey) + '.json');
          if (resp.ok) registryItems = await resp.json();
        } catch (err) {
          console.warn('[Gallery] Failed to load gallery JSON:', err);
        }
      }

      let activePhotos = [];
      const existingFileNames = new Set();
      const existingSrcKeys = new Set();
      const normalizeSrcKey = (raw) => String(raw || '').split('?')[0].replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '').toLowerCase();
      const isSkipDomImg = (fileName) => (
        !fileName || fileName.endsWith('.svg') || fileName.includes('icon') ||
        fileName.includes('avatar') || fileName.includes('logo') ||
        fileName.includes('payment') || fileName.includes('badge')
      );

      const isVideoSrc = (raw) => /\.(mp4|webm|mov)(\?|#|$)/i.test(String(raw || '').trim());
      const buildDomMediaItem = (el) => {
        const src = el.getAttribute('src');
        if (!src) return null;
        const cleanFileName = src.split('/').pop().split('?')[0].split('#')[0];
        const isVideo = el.tagName === 'VIDEO' || isVideoSrc(src);
        if (!isVideo && isSkipDomImg(cleanFileName)) return null;
        const alt = (el.getAttribute('data-title') || el.getAttribute('alt') || '').trim();
        const title = alt && alt.length > 3 ? alt : formatTitle(cleanFileName);
        const resolvedSrc = src.startsWith('http') || src.startsWith('/') || src.includes('images/') || src.includes('video/')
          ? src
          : ((isVideo ? rootPrefix + 'video/' : imgPrefix) + cleanFileName);
        if (isVideo) {
          return {
            src: resolvedSrc,
            poster: el.getAttribute('poster') || '',
            type: 'video',
            title: title,
            category: 'Videos',
            cleanFileName,
            srcKey: normalizeSrcKey(src)
          };
        }
        return {
          src: resolvedSrc,
          type: 'image',
          title: title,
          category: detectCategory(title + ' ' + cleanFileName),
          cleanFileName,
          srcKey: normalizeSrcKey(src)
        };
      };

      // 1. Collect Hero Bento Collage tiles first so indices 0..4 match tile click handlers
      const heroPhotos = [];
      const heroDomMedia = document.querySelectorAll('.trek-gallery-collage .trek-gallery-main img, .trek-gallery-collage .trek-gallery-main video, .trek-gallery-collage .trek-gallery-sub img, .trek-gallery-collage .trek-gallery-sub video');
      heroDomMedia.forEach((el) => {
        const item = buildDomMediaItem(el);
        if (!item) return;
        existingFileNames.add(item.cleanFileName);
        existingSrcKeys.add(item.srcKey);
        heroPhotos.push(item);
      });

      // 2. Collect CMS Additional Gallery Photos & Videos (.trek-gallery-extra-sources) and fallback DOM images
      const extraDomMedia = document.querySelectorAll('.trek-gallery-collage .trek-gallery-extra-sources img, .trek-gallery-collage .trek-gallery-extra-sources video');
      const extraScopeMedia = (registryItems && registryItems.length > 0) || extraDomMedia.length > 0
        ? extraDomMedia
        : document.querySelectorAll('.trek-gallery-collage .trek-gallery-extra-sources img, .trek-gallery-collage .trek-gallery-extra-sources video, #section-itinerary img, #section-overview img, #section-highlights img, #section-details img');

      const extraPagePhotos = [];
      extraScopeMedia.forEach((el) => {
        const item = buildDomMediaItem(el);
        if (!item) return;
        if (existingSrcKeys.has(item.srcKey) || existingFileNames.has(item.cleanFileName)) return;
        existingFileNames.add(item.cleanFileName);
        existingSrcKeys.add(item.srcKey);
        extraPagePhotos.push(item);
      });

      // 3. Append any remaining curated items from data/galleries/<key>.json without duplicating CMS media
      // When CMS has explicitly managed the gallery (data-cms-gallery="managed" or .trek-gallery-extra-sources),
      // skip legacy static JSON items so admin additions/deletions/replacements take 100% effect.
      const isCmsManagedGallery = Boolean(
        collage && (
          collage.getAttribute('data-cms-gallery') === 'managed' ||
          collage.querySelector('.trek-gallery-extra-sources')
        )
      );
      const registryPhotos = [];
      if (!isCmsManagedGallery && Array.isArray(registryItems) && registryItems.length > 0) {
        registryItems.forEach(item => {
          const isVideo = item.type === 'video' || /\.(mp4|webm|mov)(\?|#|$)/i.test(item.file);
          const fileName = item.file.split('/').pop().split('?')[0];
          const itemKey = normalizeSrcKey(item.file);
          if (existingSrcKeys.has(itemKey) || existingFileNames.has(fileName)) return;
          existingFileNames.add(fileName);
          existingSrcKeys.add(itemKey);
          const mediaSrc = (item.file.startsWith('video/') || item.file.startsWith('images/'))
            ? rootPrefix + item.file
            : imgPrefix + item.file;

          let poster = item.poster;
          if (poster && !poster.startsWith('http') && !poster.startsWith('/') && !poster.startsWith(rootPrefix)) {
            poster = rootPrefix + poster;
          }
          if (isVideo && !poster) {
            const lowerFile = mediaSrc.toLowerCase();
            if (lowerFile.includes('everest') || lowerFile.includes('ebc')) {
              poster = imgPrefix + 'Everest Base Camp Trek.jpg';
            } else if (lowerFile.includes('manaslu')) {
              poster = imgPrefix + 'manaslu-circuit-trek.webp';
            } else if (lowerFile.includes('mardi')) {
              poster = imgPrefix + 'mardi-himal-trek.webp';
            } else if (lowerFile.includes('circuit') || lowerFile.includes('annapurna-circuit')) {
              poster = imgPrefix + 'annapurna-circuit-trek.webp';
            } else if (lowerFile.includes('ghorepani') || lowerFile.includes('poon')) {
              poster = imgPrefix + 'abc-poon-hill-golden-sunrise-panorama.webp';
            } else if (lowerFile.includes('langtang')) {
              poster = imgPrefix + 'langtang-valley-trek.webp';
            } else if (lowerFile.includes('mustang')) {
              poster = imgPrefix + 'upper-mustang-trek.webp';
            } else if (lowerFile.includes('island-peak')) {
              poster = imgPrefix + 'island-peak-climbing.webp';
            } else if (lowerFile.includes('kanchenjunga')) {
              poster = imgPrefix + 'kanchenjunga-circuit-trek.webp';
            } else {
              poster = imgPrefix + 'abc-poon-hill-golden-sunrise-panorama.webp';
            }
          }

          registryPhotos.push({
            src: mediaSrc,
            poster: poster,
            type: isVideo ? 'video' : 'image',
            title: item.title,
            category: isVideo ? 'Videos' : (item.category || detectCategory(item.title + ' ' + item.file))
          });
        });
      }

      const videoItems = registryPhotos.filter(p => p.type === 'video');
      const registryImageItems = registryPhotos.filter(p => p.type !== 'video');
      activePhotos = [...heroPhotos, ...extraPagePhotos, ...videoItems, ...registryImageItems];

  if (activePhotos.length === 0) return null;

  // Extract trek/tour title for the modal header
  const h1 = document.querySelector('h1');
  let modalTrekTitle = h1 ? h1.textContent.trim().split('—')[0].split('&mdash;')[0].trim() : 'Expedition Gallery';

  // Inject Modal into DOM if not already present
  let modal = document.getElementById('trek-photo-gallery-modal');
  if (!modal) {
    const modalHTML = `
      <div id="trek-photo-gallery-modal" class="trek-gallery-modal-overlay" role="dialog" aria-modal="true" aria-label="Photo Gallery">
        <div class="tg-modal-container">
          <!-- Modal Top Header -->
          <div class="tg-modal-header">
            <div class="tg-header-left">
              <h3 id="tg-modal-title" class="tg-modal-title tg-title">${modalTrekTitle}</h3>
              <span id="tg-photo-count" class="tg-count-pill">${activePhotos.length} Photos</span>
            </div>
            <div class="tg-header-right">
              <div class="tg-view-switcher tg-view-toggle">
                <button type="button" id="tg-btn-grid" class="tg-view-btn tg-toggle-btn active" title="Grid View" aria-label="Grid View">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
                  <span>Grid</span>
                </button>
                <button type="button" id="tg-btn-single" class="tg-view-btn tg-toggle-btn" title="Photo Viewer" aria-label="Photo Viewer">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                  <span>Viewer</span>
                </button>
              </div>
              <button type="button" id="tg-modal-close" class="tg-close-btn" aria-label="Close Gallery">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          </div>

          <!-- Category Filter Bar (Grid View) -->
          <div id="tg-filter-bar" class="tg-filter-bar"></div>

          <!-- Body View 1: Responsive Photo & Video Grid -->
          <div id="tg-grid-view" class="tg-grid-view">
            <div id="tg-photos-grid" class="tg-photos-grid"></div>
          </div>

          <!-- Body View 2: Fullscreen Single Media Viewer -->
          <div id="tg-single-view" class="tg-single-view" style="display: none;">
            <div class="tg-viewer-stage">
              <button type="button" id="tg-prev-btn" class="tg-nav-arrow tg-prev-btn tg-prev-arrow" aria-label="Previous Media">&#10094;</button>
              <div class="tg-viewer-main-image-wrap tg-main-image-wrapper">
                <img id="tg-active-image" src="" alt="Active Gallery Media" class="tg-viewer-img tg-active-image" />
                <video id="tg-active-video" controls playsinline class="tg-viewer-video" style="display: none;"></video>
              </div>
              <button type="button" id="tg-next-btn" class="tg-nav-arrow tg-next-btn tg-next-arrow" aria-label="Next Media">&#10095;</button>
            </div>
            <div class="tg-viewer-footer">
              <div class="tg-caption-box tg-image-caption-bar">
                <p id="tg-image-caption" class="tg-caption-text"></p>
                <span id="tg-image-counter" class="tg-viewer-counter tg-counter-text"></span>
              </div>
              <div id="tg-thumb-strip" class="tg-thumb-strip"></div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    modal = document.getElementById('trek-photo-gallery-modal');
  }

  // Update title & media count badge
  const titleEl = modal.querySelector('#tg-modal-title');
  if (titleEl) titleEl.textContent = modalTrekTitle;
  const countEl = modal.querySelector('#tg-photo-count');
  const videoCount = activePhotos.filter(p => p.type === 'video').length;
  if (countEl) countEl.textContent = videoCount > 0 ? (activePhotos.length + ' Media Items') : (activePhotos.length + ' Photos');

  let currentView = 'grid'; // 'grid' | 'single'
  let currentIndex = 0;
  let activeCategory = 'All';

  // DOM Elements
  const gridView = modal.querySelector('#tg-grid-view');
  const singleView = modal.querySelector('#tg-single-view');
  const btnGrid = modal.querySelector('#tg-btn-grid');
  const btnSingle = modal.querySelector('#tg-btn-single');
  const closeBtn = modal.querySelector('#tg-modal-close');
  const filterBar = modal.querySelector('#tg-filter-bar');
  const photosGrid = modal.querySelector('#tg-photos-grid');
  const activeImg = modal.querySelector('#tg-active-image');
  const activeVideo = modal.querySelector('#tg-active-video');
  const captionEl = modal.querySelector('#tg-image-caption');
  const counterEl = modal.querySelector('#tg-image-counter');
  const prevBtn = modal.querySelector('#tg-prev-btn');
  const nextBtn = modal.querySelector('#tg-next-btn');
  const thumbStrip = modal.querySelector('#tg-thumb-strip');

  // Render Category Filter Pills (Priority: All, Videos, Panoramas, Peaks, etc.)
  const rawCats = [...new Set(activePhotos.map(p => p.category).filter(Boolean))];
  const sortedCats = [];
  if (rawCats.includes('Videos')) sortedCats.push('Videos');
  rawCats.forEach(c => { if (c !== 'Videos' && !sortedCats.includes(c)) sortedCats.push(c); });
  const categories = ['All', ...sortedCats];

  filterBar.innerHTML = categories.map(cat => {
    let label = cat;
    if (cat === 'All') label = videoCount > 0 ? ('All Media (' + activePhotos.length + ')') : ('All Photos (' + activePhotos.length + ')');
    else if (cat === 'Videos') label = 'Videos (' + activePhotos.filter(p => p.type === 'video').length + ')';
    return `
      <button type="button" class="tg-filter-pill ${cat === 'All' ? 'active' : ''}" data-cat="${cat}">
        ${label}
      </button>
    `;
  }).join('');

  // Render Grid Cards
  function renderGrid(filterCat) {
    const filtered = filterCat === 'All' ? activePhotos : activePhotos.filter(p => p.category === filterCat);
    photosGrid.innerHTML = filtered.map(photo => {
      const originalIndex = activePhotos.indexOf(photo);
      if (photo.type === 'video') {
        const thumbHtml = photo.poster
          ? `<img src="${photo.poster}" alt="${photo.title}" loading="lazy" class="tg-card-video-poster" />`
          : `<video src="${resolveTrekMediaUrl(photo.src)}" muted playsinline preload="none" class="tg-card-video-poster" style="background:linear-gradient(135deg,#0F172A,#1E293B);"></video>`;
        return `
          <div class="tg-card tg-card-video" data-index="${originalIndex}">
            <div class="tg-card-inner">
              ${thumbHtml}
              <div class="tg-card-play-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffffff" stroke="none"><polygon points="6 3 20 12 6 21 6 3"/></svg>
              </div>
              <div class="tg-card-overlay">
                <span class="tg-card-category" style="background: #DC2626; color: #FFFFFF;">Video</span>
                <p class="tg-card-caption">${photo.title}</p>
              </div>
            </div>
          </div>
        `;
      } else {
        return `
          <div class="tg-card" data-index="${originalIndex}">
            <div class="tg-card-inner">
              <img src="${photo.src}" alt="${photo.title}" loading="lazy" />
              <div class="tg-card-overlay">
                <span class="tg-card-category">${photo.category}</span>
                <p class="tg-card-caption">${photo.title}</p>
              </div>
            </div>
          </div>
        `;
      }
    }).join('');

    // Clicking any card opens single viewer at that index
    photosGrid.querySelectorAll('.tg-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.getAttribute('data-index'), 10);
        showViewer(idx);
      });
    });
  }

  // Render Thumb Strip
  function renderThumbStrip() {
    thumbStrip.innerHTML = activePhotos.map((photo, idx) => {
      if (photo.type === 'video') {
        const thumbHtml = photo.poster
          ? `<img src="${photo.poster}" alt="${photo.title}" loading="lazy" style="width:100%; height:100%; object-fit:cover; display:block;" />`
          : `<video src="${resolveTrekMediaUrl(photo.src)}" muted playsinline preload="none" style="width:100%; height:100%; object-fit:cover; display:block; background:linear-gradient(135deg,#0F172A,#1E293B);"></video>`;
        return `
          <button type="button" class="tg-thumb-btn tg-thumb-item ${idx === currentIndex ? 'active' : ''}" data-index="${idx}" aria-label="Video ${idx + 1}" style="position:relative;">
            ${thumbHtml}
            <span class="tg-thumb-video-badge"><svg width="10" height="10" viewBox="0 0 24 24" fill="#ffffff"><polygon points="6 3 20 12 6 21 6 3"/></svg></span>
          </button>
        `;
      } else {
        return `
          <button type="button" class="tg-thumb-btn tg-thumb-item ${idx === currentIndex ? 'active' : ''}" data-index="${idx}" aria-label="Thumbnail ${idx + 1}">
            <img src="${photo.src}" alt="Thumb ${idx + 1}" loading="lazy" />
          </button>
        `;
      }
    }).join('');

    thumbStrip.querySelectorAll('.tg-thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        updateViewerImage(idx);
      });
    });
  }

  // Update Single Viewer Media
  function updateViewerImage(idx) {
    if (idx < 0) idx = activePhotos.length - 1;
    if (idx >= activePhotos.length) idx = 0;
    currentIndex = idx;

    const media = activePhotos[currentIndex];

    if (media.type === 'video') {
      activeImg.style.display = 'none';
      activeImg.src = '';
      activeVideo.style.display = 'block';
      activeVideo.poster = media.poster || '';

      const finalVideoSrc = resolveTrekMediaUrl(media.src);

      while (activeVideo.firstChild) {
        activeVideo.removeChild(activeVideo.firstChild);
      }
      activeVideo.pause();
      activeVideo.controls = true;
      activeVideo.playsInline = true;
      activeVideo.setAttribute('playsinline', '');
      activeVideo.setAttribute('webkit-playsinline', '');
      activeVideo.preload = 'auto';
      activeVideo.src = finalVideoSrc;
      activeVideo.currentTime = 0;
      activeVideo.load();

      activeVideo.muted = false;
      const playPromise = activeVideo.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          activeVideo.muted = true;
          activeVideo.play().catch(() => { });
        });
      }
    } else {
      if (activeVideo) {
        activeVideo.pause();
        activeVideo.currentTime = 0;
        while (activeVideo.firstChild) {
          activeVideo.removeChild(activeVideo.firstChild);
        }
        activeVideo.src = '';
        activeVideo.style.display = 'none';
      }
      activeImg.style.display = 'block';
      activeImg.style.opacity = '0';
      setTimeout(() => {
        activeImg.src = media.src;
        activeImg.alt = media.title;
        activeImg.style.opacity = '1';
      }, 100);
    }

    captionEl.textContent = media.title;
    counterEl.textContent = `${currentIndex + 1} / ${activePhotos.length}`;

    // Highlight active thumbnail and scroll into view
    thumbStrip.querySelectorAll('.tg-thumb-btn').forEach((btn, bIdx) => {
      if (bIdx === currentIndex) {
        btn.classList.add('active');
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function showGrid() {
    currentView = 'grid';
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.currentTime = 0;
      while (activeVideo.firstChild) {
        activeVideo.removeChild(activeVideo.firstChild);
      }
      activeVideo.src = '';
    }
    gridView.style.display = 'block';
    singleView.style.display = 'none';
    filterBar.style.display = 'flex';
    btnGrid.classList.add('active');
    btnSingle.classList.remove('active');
  }

  function showViewer(idx = 0) {
    currentView = 'single';
    gridView.style.display = 'none';
    singleView.style.display = 'flex';
    filterBar.style.display = 'none';
    btnGrid.classList.remove('active');
    btnSingle.classList.add('active');
    renderThumbStrip();
    updateViewerImage(idx);
  }

  function openGalleryModal(mode = 'grid', startIdx = 0) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    renderGrid(activeCategory);
    if (mode === 'single') {
      showViewer(startIdx);
    } else {
      showGrid();
    }
  }

  function closeGalleryModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.currentTime = 0;
      while (activeVideo.firstChild) {
        activeVideo.removeChild(activeVideo.firstChild);
      }
      activeVideo.src = '';
    }
  }

  // Filter Pill Click Handlers
  filterBar.querySelectorAll('.tg-filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      filterBar.querySelectorAll('.tg-filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeCategory = pill.getAttribute('data-cat');
      renderGrid(activeCategory);
    });
  });

  // Switcher Buttons
  btnGrid.addEventListener('click', showGrid);
  btnSingle.addEventListener('click', () => showViewer(currentIndex));

  // Navigation Arrows
  prevBtn.addEventListener('click', () => updateViewerImage(currentIndex - 1));
  nextBtn.addEventListener('click', () => updateViewerImage(currentIndex + 1));

  // Close Handlers
  closeBtn.addEventListener('click', closeGalleryModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeGalleryModal();
  });

  // Keyboard Navigation
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('active')) return;
    if (e.key === 'Escape') closeGalleryModal();
    if (currentView === 'single') {
      if (e.key === 'ArrowLeft') updateViewerImage(currentIndex - 1);
      if (e.key === 'ArrowRight') updateViewerImage(currentIndex + 1);
    }
  });

  // Mobile Touch Swipe Handling
  let touchStartX = 0;
  let touchEndX = 0;
  const stageEl = modal.querySelector('.tg-viewer-stage');
  if (stageEl) {
    stageEl.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    stageEl.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 50) updateViewerImage(currentIndex + 1);
      if (touchEndX - touchStartX > 50) updateViewerImage(currentIndex - 1);
    }, { passive: true });
  }


      galleryModalController = { openGalleryModal };
      return galleryModalController;
    })();

    return galleryLoadPromise;
  }

  async function openGalleryModal(mode = 'grid', startIdx = 0) {
    const ctrl = await ensureGalleryController();
    if (ctrl && ctrl.openGalleryModal) ctrl.openGalleryModal(mode, startIdx);
  }

  // Hook Up Triggers: "See all photos" Buttons
  seeAllBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openGalleryModal('grid', 0);
    });
  });

  // Hook Up Hero Collage Images to Open Viewer Directly
  if (collage) {
    const mainPhoto = collage.querySelector('.trek-gallery-main');
    if (mainPhoto) {
      mainPhoto.addEventListener('click', (e) => {
        if (e.target.closest('.trek-gallery-see-all-mobile-btn') || e.target.closest('.trek-gallery-see-all-btn')) return;
        openGalleryModal('single', 0);
      });
    }

    const subPhotos = collage.querySelectorAll('.trek-gallery-sub');
    subPhotos.forEach((sub, subIdx) => {
      sub.addEventListener('click', (e) => {
        if (e.target.closest('.trek-gallery-see-all-btn') || e.target.closest('.trek-gallery-all-btn')) return;
        openGalleryModal('single', subIdx + 1);
      });
    });
  }

  // Hook Up In-Page Expedition Gallery Thumbnails to Open Viewer Directly
  const expeditionGalleryItems = document.querySelectorAll('.expedition-gallery-item');
  expeditionGalleryItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const indexAttr = item.getAttribute('data-gallery-index');
      const startIdx = indexAttr !== null ? parseInt(indexAttr, 10) : 0;
      openGalleryModal('single', startIdx);
    });
  });
}


// Initialise everything on page load
function initTrekDetails() {
  const detailsWrapper = document.querySelector('[data-trek-details-wrapper]');
  const trekKey = detailsWrapper ? detailsWrapper.getAttribute('data-trek-key') : 'ebc';

  const safeRun = (fn, label) => {
    try {
      fn();
    } catch (e) {
      console.warn(`[initTrekDetails] Error initializing ${label}:`, e);
    }
  };

  safeRun(() => setupSubNavScrollSpy(), 'setupSubNavScrollSpy');
  safeRun(() => setupAccordions(), 'setupAccordions');
  safeRun(() => setupGearChecklist(trekKey), 'setupGearChecklist');
  safeRun(() => setupBookingCalculator(), 'setupBookingCalculator');
  safeRun(() => setupReadTracker(trekKey), 'setupReadTracker');
  safeRun(() => setupDiscountAccordion(), 'setupDiscountAccordion');
  safeRun(() => setupDatesAndAvailability(), 'setupDatesAndAvailability');
  safeRun(() => setupHimalayanReviews(), 'setupHimalayanReviews');
  safeRun(() => setupFaqSection(), 'setupFaqSection');
  safeRun(() => setupTrekPhotoGallery(), 'setupTrekPhotoGallery');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTrekDetails);
} else {
  initTrekDetails();
}
