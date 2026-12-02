/**
 * Header Scroll & Mobile Navigation Controller
 * Igloo Himalaya Treks — Seamless In-Place Mobile Accordions & Clean Scroll States
 */
(function () {
  'use strict';

  // 1. Sticky Header Scroll Effect (batched in rAF to prevent forced layout reflows)
  const header = document.querySelector('.main-header');
  if (header) {
    const SCROLL_THRESHOLD = 30;
    let scrollTicking = false;
    function updateHeaderScroll() {
      scrollTicking = false;
      if (window.scrollY > SCROLL_THRESHOLD) {
        header.classList.add('header-scrolled');
      } else {
        header.classList.remove('header-scrolled');
      }
    }
    function onScroll() {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateHeaderScroll);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(updateHeaderScroll);
  }

  // 2. Mobile Navigation & In-Place Accordion Controller
  let isNavInitialized = false;

  function initMobileNav() {
    if (isNavInitialized) return;
    const toggleBtn = document.querySelector('.mobile-nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    if (!toggleBtn || !navMenu) return;

    isNavInitialized = true;

    // Quick WhatsApp button in header if not already present
    let actionsWrapper = toggleBtn.closest('.mobile-header-actions');
    if (!actionsWrapper) {
      actionsWrapper = document.createElement('div');
      actionsWrapper.className = 'mobile-header-actions';

      const quickWhatsApp = document.createElement('a');
      quickWhatsApp.className = 'mobile-quick-whatsapp';
      quickWhatsApp.href = 'https://wa.me/9779860843980?text=Hello%20Igloo%20Himalaya%20Treks%2C%20I%20would%20like%20to%20inquire%20about%20a%20trek';
      quickWhatsApp.target = '_blank';
      quickWhatsApp.rel = 'noopener';
      quickWhatsApp.setAttribute('aria-label', 'Chat on WhatsApp');
      quickWhatsApp.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>';

      actionsWrapper.appendChild(quickWhatsApp);
      if (toggleBtn.parentNode) {
        toggleBtn.parentNode.insertBefore(actionsWrapper, toggleBtn);
      }
      actionsWrapper.appendChild(toggleBtn);

      const navEl = navMenu.closest('nav');
      if (navEl && navEl.parentNode) {
        navEl.parentNode.insertBefore(actionsWrapper, navEl.nextSibling);
      }
    }

    // Ensure action buttons exist at bottom of mobile menu
    let drawerFooter = navMenu.querySelector('.mobile-drawer-footer');
    if (!drawerFooter) {
      drawerFooter = document.createElement('li');
      drawerFooter.className = 'mobile-drawer-footer';
      drawerFooter.innerHTML = `
        <a href="https://wa.me/9779860843980?text=Hello%20Igloo%20Himalaya%20Treks%2C%20I%20am%20interested%20in%20a%20trek%20in%20Nepal." target="_blank" rel="noopener" class="mobile-drawer-whatsapp-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
          WhatsApp (24/7 Expert Advice)
        </a>
        <button type="button" class="mobile-drawer-plan-btn open-inquiry-btn">
          Plan Custom Trip →
        </button>
        <a href="tel:+9779860843980" class="mobile-drawer-phone-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F6851F" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          Direct Hotline: <strong>+977 9860843980</strong>
        </a>
      `;
      navMenu.appendChild(drawerFooter);
    }

    function syncResponsiveVisibility() {
      const isDesktop = window.matchMedia('(min-width: 1025px)').matches;
      if (drawerFooter) {
        drawerFooter.style.display = isDesktop ? 'none' : 'flex';
      }
      if (actionsWrapper && actionsWrapper.classList.contains('mobile-header-actions')) {
        actionsWrapper.style.display = isDesktop ? 'none' : 'flex';
      }
    }
    requestAnimationFrame(syncResponsiveVisibility);

    // Open / Close Controllers
    function closeMobileMenu() {
      navMenu.classList.remove('active');
      toggleBtn.classList.remove('active');
      toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('mobile-nav-lock');
      document.documentElement.classList.remove('mobile-nav-lock');
      if (window.innerWidth > 1024 && drawerFooter) {
        drawerFooter.style.display = 'none';
      }
    }

    function openMobileMenu() {
      navMenu.classList.add('active');
      toggleBtn.classList.add('active');
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('mobile-nav-lock');
      document.documentElement.classList.add('mobile-nav-lock');
      if (drawerFooter) {
        drawerFooter.style.display = 'flex';
      }
    }

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (navMenu.classList.contains('active')) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });

    // Accordion Controllers for Mobile
    const dropdownItems = navMenu.querySelectorAll('.nav-item-dropdown');
    dropdownItems.forEach(item => {
      const row = item.querySelector('.nav-link-row');
      if (!row) return;

      const toggleAccordion = () => {
        const isOpen = item.classList.contains('dropdown-open');

        // Close all other open dropdowns
        dropdownItems.forEach(other => {
          if (other !== item) other.classList.remove('dropdown-open');
        });

        item.classList.toggle('dropdown-open', !isOpen);

        if (!isOpen) {
          setTimeout(() => {
            item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 80);
        }
      };

      row.addEventListener('click', (e) => {
        if (window.innerWidth <= 1024) {
          // If clicking directly on a category link with a valid page URL, allow immediate navigation!
          const link = e.target.closest('a');
          if (link && link.getAttribute('href') && link.getAttribute('href') !== '#' && !link.getAttribute('href').startsWith('javascript:')) {
            return;
          }

          // Otherwise (e.g. clicking the arrow button or category non-link title), toggle accordion
          e.preventDefault();
          e.stopPropagation();
          toggleAccordion();
        }
      });
    });

    // Handle in-page hash anchor links (#...) and modal buttons inside mobile menu
    navMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        const href = link.getAttribute('href');
        // Only close mobile drawer for in-page hash anchors (e.g. #booking-calculator)
        // Never intercept or hide the menu for real page links (which must navigate natively on 1st click)
        if (href && href.startsWith('#')) {
          if (window.innerWidth <= 1024) {
            closeMobileMenu();
          }
        }
      });
    });

    navMenu.querySelectorAll('.open-inquiry-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.innerWidth <= 1024) {
          closeMobileMenu();
        }
      });
    });

    // Reset mobile menu if page is restored from bfcache (Back/Forward navigation)
    window.addEventListener('pageshow', () => {
      closeMobileMenu();
    });

    // Close when clicking outside header & menu
    document.addEventListener('click', (e) => {
      if (navMenu.classList.contains('active')) {
        if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
          closeMobileMenu();
        }
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('active')) {
        closeMobileMenu();
      }
    });

    // Window Resize Guard
    window.addEventListener('resize', () => {
      syncResponsiveVisibility();
      if (window.innerWidth > 1024 && navMenu.classList.contains('active')) {
        closeMobileMenu();
      }
    });
  }

  // 3. Desktop Mega Menu Tab Switching Logic
  function initMegaMenuTabs() {
    if (window.__megaMenuInitialized) return;
    const sidebarItems = document.querySelectorAll('.mega-sidebar-item');
    const tabContents = document.querySelectorAll('.mega-tab-content');
    if (!sidebarItems.length || !tabContents.length) return;
    window.__megaMenuInitialized = true;

    sidebarItems.forEach(item => {
      ['mouseenter', 'click'].forEach(evtType => {
        item.addEventListener(evtType, () => {
          const targetId = item.getAttribute('data-target');
          if (!targetId) return;

          sidebarItems.forEach(i => i.classList.remove('active'));
          tabContents.forEach(c => c.classList.remove('active'));

          item.classList.add('active');
          const targetTab = document.getElementById(targetId);
          if (targetTab) {
            targetTab.classList.add('active');
          }
        });
      });
    });
  }

  // 4. Lazy-load offscreen [data-bg] background images
  function initLazyBackgrounds() {
    const els = document.querySelectorAll('[data-bg]');
    if (!els.length) return;
    const applyBg = (el) => {
      const url = el.getAttribute('data-bg');
      if (url) {
        el.style.backgroundImage = `url('${url}')`;
        el.removeAttribute('data-bg');
      }
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            applyBg(entry.target);
          }
        });
      }, { rootMargin: '500px 0px' });
      els.forEach(el => io.observe(el));
    } else {
      els.forEach(applyBg);
    }
  }

  // 5. Global Navbar Currency Switcher & Package Price Converter
  const CURRENCY_STORAGE_KEY = 'igloo_currency';
  const CURRENCIES = [
    { code: 'USD', label: 'USD ($)', symbol: '$', prefix: '$', rate: 1 },
    { code: 'AUD', label: 'AUD ($)', symbol: 'A$', prefix: 'A$', rate: 1.55 },
    { code: 'EUR', label: 'EUR (€)', symbol: '€', prefix: '€', rate: 0.92 },
    { code: 'CHF', label: 'CHF (CHf)', symbol: 'CHf', prefix: 'CHf\u00A0', rate: 0.88 },
    { code: 'GBP', label: 'GBP (£)', symbol: '£', prefix: '£', rate: 0.79 },
    { code: 'CAD', label: 'CAD ($)', symbol: 'C$', prefix: 'C$', rate: 1.40 },
    { code: 'SGD', label: 'SGD ($)', symbol: 'S$', prefix: 'S$', rate: 1.34 },
    { code: 'SEK', label: 'SEK (kr)', symbol: 'kr', prefix: 'kr\u00A0', rate: 10.85 },
    { code: 'DKK', label: 'DKK (Kr.)', symbol: 'Kr.', prefix: 'Kr.\u00A0', rate: 6.88 },
    { code: 'AED', label: 'AED (د.إ)', symbol: 'AED', prefix: 'AED\u00A0', rate: 3.67 }
  ];

  const CURRENCY_MAP = {};
  const FX_RATES = {};
  CURRENCIES.forEach((c) => {
    CURRENCY_MAP[c.code] = c;
    FX_RATES[c.code] = c.rate;
  });

  window.fxRates = Object.assign({}, window.fxRates || {}, FX_RATES);
  window.CURRENCY_MAP = CURRENCY_MAP;

  function readSavedCurrency() {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && CURRENCY_MAP[saved]) return saved;
    } catch (_err) {}
    return 'USD';
  }

  function saveCurrency(code) {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    } catch (_err) {}
  }

  let activeCurrencyCode = readSavedCurrency();
  let isApplyingCurrency = false;
  const origTextMap = new WeakMap();
  const origYmlHtmlMap = new WeakMap();

  window.getCurrentCurrency = function () {
    return activeCurrencyCode;
  };

  window.formatCurrencyPrice = function (usdAmount, code) {
    const targetCode = (code && CURRENCY_MAP[code]) ? code : activeCurrencyCode;
    const cfg = CURRENCY_MAP[targetCode] || CURRENCY_MAP.USD;
    const rate = (window.fxRates && window.fxRates[cfg.code]) || cfg.rate || 1;
    const num = Number(usdAmount);
    if (!Number.isFinite(num)) return String(usdAmount);
    const converted = Math.round(num * rate);
    return `${cfg.prefix}${converted.toLocaleString('en-US')}`;
  };

  const PRICE_TOKEN_REGEX = /((?:US\s*)?\$\s*\d[\d,]*(?:\.\d{1,2})?|USD\s+\d[\d,]*(?:\.\d{1,2})?)/gi;

  function convertAmountToken(match, cfg) {
    const isCodeFormat = /^USD\s+/i.test(match);
    const numStr = match.replace(/[^0-9.]/g, '');
    const usdVal = parseFloat(numStr);
    if (!Number.isFinite(usdVal)) return match;
    const rate = (window.fxRates && window.fxRates[cfg.code]) || cfg.rate || 1;
    const converted = Math.round(usdVal * rate).toLocaleString('en-US');
    return isCodeFormat ? `${cfg.code} ${converted}` : `${cfg.prefix}${converted}`;
  }

  function convertTextNode(node, cfg) {
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (!parent) return;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || tag === 'OPTION') {
      return;
    }
    if (parent.closest('.currency-switcher, #booking-calculator, .yml-price-value')) {
      return;
    }

    if (!origTextMap.has(node)) {
      const raw = node.nodeValue || '';
      PRICE_TOKEN_REGEX.lastIndex = 0;
      if (!PRICE_TOKEN_REGEX.test(raw)) return;
      origTextMap.set(node, raw);
    }

    const orig = origTextMap.get(node);
    if (cfg.code === 'USD') {
      if (node.nodeValue !== orig) node.nodeValue = orig;
      return;
    }

    PRICE_TOKEN_REGEX.lastIndex = 0;
    const nextVal = orig.replace(PRICE_TOKEN_REGEX, (m) => convertAmountToken(m, cfg));
    if (node.nodeValue !== nextVal) {
      node.nodeValue = nextVal;
    }
  }

  function walkElementTextNodes(rootEl, cfg) {
    if (!rootEl) return;
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }
    nodes.forEach((n) => convertTextNode(n, cfg));
  }

  function convertPackagePrices() {
    if (isApplyingCurrency) return;
    isApplyingCurrency = true;
    try {
      const cfg = CURRENCY_MAP[activeCurrencyCode] || CURRENCY_MAP.USD;

      // 1. Direct package card & detail price selectors
      const directSelectors = [
        '.act-price-val',
        '.price-amount',
        '.trek-price-value',
        '.tour-price-value',
        '.hero-price-val',
        '.departure-price .price-val',
        '.pricing-table-badge',
        '.pricing-table .price-value',
        '.dates-price-highlight-val',
        '.dates-tier-price',
        '.dates-price-card-intro',
        '.dates-price-cta-text',
        '.mobile-sticky-price-val',
        '.mobile-booking-bar',
        '.sidebar-booking-card',
        '#section-dates',
        '#section-booking',
        '.dates-card-container',
        '.departures-card',
        '.dates-price-card',
        '.pricing-table-card',
        '.exotic-trek-card',
        '.bestseller-price-box',
        '.you-might-like-section'
      ];

      document.querySelectorAll(directSelectors.join(', ')).forEach((el) => {
        walkElementTextNodes(el, cfg);
      });

      // 2. Special handling for "USD <strong>99</strong>" / "USD <strong>$1,120</strong>"
      document.querySelectorAll('.yml-price-value').forEach((el) => {
        if (!origYmlHtmlMap.has(el)) {
          origYmlHtmlMap.set(el, el.innerHTML);
        }
        const origHtml = origYmlHtmlMap.get(el);
        if (cfg.code === 'USD') {
          if (el.innerHTML !== origHtml) el.innerHTML = origHtml;
          return;
        }
        const numMatch = origHtml.replace(/<[^>]+>/g, ' ').match(/(\d[\d,]*(?:\.\d{1,2})?)/);
        if (!numMatch) return;
        const usdVal = parseFloat(numMatch[1].replace(/,/g, ''));
        if (!Number.isFinite(usdVal)) return;
        const rate = (window.fxRates && window.fxRates[cfg.code]) || cfg.rate || 1;
        const converted = Math.round(usdVal * rate).toLocaleString('en-US');
        el.innerHTML = `${cfg.code} <strong>${cfg.prefix}${converted}</strong>`;
      });

      // 3. Inline currency indicators like "Currency: USD ($)" in departure cards
      document.querySelectorAll('.currency-selector strong').forEach((el) => {
        el.textContent = cfg.label;
      });

      // 4. "From USD" labels on mobile sticky/booking bars
      document.querySelectorAll('.mobile-booking-bar span').forEach((el) => {
        if (!origTextMap.has(el)) {
          const txt = (el.textContent || '').trim();
          if (/^From\s+USD$/i.test(txt)) {
            origTextMap.set(el, txt);
          } else {
            return;
          }
        }
        el.textContent = cfg.code === 'USD' ? origTextMap.get(el) : `From ${cfg.code}`;
      });
    } finally {
      isApplyingCurrency = false;
    }
  }

  window.convertPackagePrices = convertPackagePrices;

  function createCurrencySwitcherElement(isMobile) {
    const wrap = document.createElement('div');
    wrap.className = isMobile ? 'currency-switcher currency-switcher--mobile' : 'currency-switcher';

    const cfg = CURRENCY_MAP[activeCurrencyCode] || CURRENCY_MAP.USD;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'currency-switcher-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Select currency');
    btn.innerHTML = `
      <span class="currency-switcher-label">${cfg.label}</span>
      <svg class="currency-switcher-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
    `;

    const menu = document.createElement('div');
    menu.className = 'currency-dropdown-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', 'Currency options');

    CURRENCIES.forEach((c) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'currency-option' + (c.code === cfg.code ? ' active' : '');
      opt.setAttribute('role', 'option');
      opt.setAttribute('data-currency', c.code);
      opt.setAttribute('aria-selected', String(c.code === cfg.code));
      opt.textContent = c.label;
      menu.appendChild(opt);
    });

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    return wrap;
  }

  function syncCurrencySwitcherUI() {
    const cfg = CURRENCY_MAP[activeCurrencyCode] || CURRENCY_MAP.USD;
    document.querySelectorAll('.currency-switcher').forEach((wrap) => {
      const labelEl = wrap.querySelector('.currency-switcher-label');
      if (labelEl) labelEl.textContent = cfg.label;
      wrap.querySelectorAll('.currency-option').forEach((opt) => {
        const isActive = opt.getAttribute('data-currency') === cfg.code;
        opt.classList.toggle('active', isActive);
        opt.setAttribute('aria-selected', String(isActive));
      });
    });
  }

  function closeAllCurrencyDropdowns(exceptWrap) {
    document.querySelectorAll('.currency-switcher.open').forEach((w) => {
      if (w !== exceptWrap) {
        w.classList.remove('open');
        const b = w.querySelector('.currency-switcher-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function setActiveCurrency(code) {
    if (!CURRENCY_MAP[code]) return;
    activeCurrencyCode = code;
    saveCurrency(code);
    syncCurrencySwitcherUI();
    convertPackagePrices();
    window.dispatchEvent(new CustomEvent('currencychange', { detail: { currency: code } }));
  }

  window.setCurrentCurrency = setActiveCurrency;

  function ensureFallbackCurrencyStyles(sampleMenu) {
    if (!sampleMenu || document.getElementById('iht-currency-fallback-css')) return;
    const computed = window.getComputedStyle(sampleMenu);
    if (computed && computed.position === 'absolute') return;
    const style = document.createElement('style');
    style.id = 'iht-currency-fallback-css';
    style.textContent = `
      .header-cta-desktop{display:flex;align-items:center;gap:10px;flex-shrink:0}
      .currency-switcher{position:relative;display:inline-flex;align-items:center;flex-shrink:0;z-index:120}
      .currency-switcher-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 12px;border-radius:12px;border:1px solid #CBD5E1;background:rgba(255,255,255,0.96);color:#0E3458;font-family:inherit;font-size:0.88rem;font-weight:700;line-height:1.2;cursor:pointer;white-space:nowrap}
      .currency-switcher-chevron{width:14px;height:14px;flex-shrink:0;color:#475569;transition:transform 0.2s ease}
      .currency-switcher.open .currency-switcher-chevron{transform:rotate(180deg)}
      .currency-dropdown-menu{position:absolute;top:100%;right:0;margin-top:6px;min-width:146px;background:#FFFFFF;border:1px solid #CBD5E1;border-radius:10px;box-shadow:0 12px 30px rgba(14,52,88,0.16);padding:4px;display:none;flex-direction:column;gap:1px;z-index:1200}
      .currency-switcher.open .currency-dropdown-menu{display:flex}
      .currency-option{display:flex;align-items:center;width:100%;padding:7px 12px;border:none;border-radius:6px;background:transparent;color:#0E3458;font-family:inherit;font-size:0.88rem;font-weight:600;line-height:1.35;text-align:left;cursor:pointer;white-space:nowrap}
      .currency-option:hover{background:#EFF6FF;color:#1D4ED8}
      .currency-option.active{background:#1A6CE8;color:#FFFFFF}
      @media (max-width:1024px){.currency-switcher--mobile .currency-switcher-btn{height:38px;padding:0 9px;border-radius:10px;font-size:0.78rem;background:#F8FAFC;border:1px solid #E2E8F0;gap:4px}.currency-switcher--mobile .currency-dropdown-menu{right:0}}
    `;
    document.head.appendChild(style);
  }

  function bindCurrencySwitcher(wrap) {
    if (!wrap || wrap.dataset.currencyBound === '1') return;
    wrap.dataset.currencyBound = '1';

    const btn = wrap.querySelector('.currency-switcher-btn');
    const menu = wrap.querySelector('.currency-dropdown-menu');
    if (!btn || !menu) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains('open');
      closeAllCurrencyDropdowns(wrap);
      wrap.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });

    menu.addEventListener('click', (e) => {
      const opt = e.target.closest('.currency-option');
      if (!opt) return;
      e.stopPropagation();
      const code = opt.getAttribute('data-currency');
      setActiveCurrency(code);
      closeAllCurrencyDropdowns(null);
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeAllCurrencyDropdowns(wrap);
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        const activeOpt = menu.querySelector('.currency-option.active') || menu.querySelector('.currency-option');
        if (activeOpt) activeOpt.focus();
      }
    });

    menu.addEventListener('keydown', (e) => {
      const options = Array.from(menu.querySelectorAll('.currency-option'));
      const idx = options.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = options[(idx + 1) % options.length];
        if (next) next.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = options[(idx - 1 + options.length) % options.length];
        if (prev) prev.focus();
      } else if (e.key === 'Escape') {
        closeAllCurrencyDropdowns(null);
        btn.focus();
      }
    });
  }

  function initCurrencySwitcher() {
    if (window.__currencySwitcherInitialized) return;
    window.__currencySwitcherInitialized = true;

    const mainHeader = document.querySelector('.main-header');
    if (mainHeader) {
      const desktopCta = mainHeader.querySelector('.header-cta-desktop');
      if (desktopCta && !desktopCta.querySelector('.currency-switcher')) {
        desktopCta.insertBefore(createCurrencySwitcherElement(false), desktopCta.firstChild);
      }

      const mobileActions = mainHeader.querySelector('.mobile-header-actions');
      if (mobileActions && !mobileActions.querySelector('.currency-switcher')) {
        mobileActions.insertBefore(createCurrencySwitcherElement(true), mobileActions.firstChild);
      }

      // Fallback for minimal headers without .header-cta-desktop (e.g. team profile pages)
      if (!desktopCta && !mobileActions) {
        const container = mainHeader.querySelector('.container');
        if (container && !container.querySelector('.currency-switcher')) {
          container.appendChild(createCurrencySwitcherElement(false));
        }
      }
    }

    const sampleMenu = document.querySelector('.currency-dropdown-menu');
    ensureFallbackCurrencyStyles(sampleMenu);

    document.querySelectorAll('.currency-switcher').forEach(bindCurrencySwitcher);
    syncCurrencySwitcherUI();

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.currency-switcher')) {
        closeAllCurrencyDropdowns(null);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllCurrencyDropdowns(null);
      }
    });

    // Apply initial conversion if non-USD was saved, and broadcast event for trek-details calculator
    convertPackagePrices();
    if (activeCurrencyCode !== 'USD') {
      window.dispatchEvent(new CustomEvent('currencychange', { detail: { currency: activeCurrencyCode } }));
    }

    // Re-convert dynamically rendered package grids (tabs, filters, async CMS cards)
    let pendingConvert = false;
    const scheduleConvert = () => {
      if (pendingConvert || activeCurrencyCode === 'USD') return;
      pendingConvert = true;
      requestAnimationFrame(() => {
        pendingConvert = false;
        convertPackagePrices();
      });
    };

    const observer = new MutationObserver((mutations) => {
      if (isApplyingCurrency || activeCurrencyCode === 'USD') return;
      for (const m of mutations) {
        if (m.type === 'childList' && m.addedNodes.length > 0) {
          const targetEl = m.target && m.target.nodeType === 1 ? m.target : null;
          if (targetEl && (
            targetEl.id === 'act-packages-grid' ||
            targetEl.id === 'treks-grid-container' ||
            targetEl.id === 'treks-container' ||
            targetEl.id === 'tours-container' ||
            targetEl.closest('#act-packages-grid, #treks-grid-container, #treks-container, #tours-container, .you-might-like-section')
          )) {
            scheduleConvert();
            break;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function initAll() {
    initMobileNav();
    initMegaMenuTabs();
    initLazyBackgrounds();
    initCurrencySwitcher();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
