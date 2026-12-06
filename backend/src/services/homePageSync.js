'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const TICKER_CHECK_SVG = `<span class="check-icon-green"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><polyline points="20 6 9 17 4 12" /></svg></span>`;
const FAQ_BUBBLE_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>`;
const STAR_SVG_ORANGE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="#F6851F" style="display:inline-block; vertical-align:middle;"><use href="#icon-star" /></svg>`;
const VERIFIED_CHECK_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A96C8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><polyline points="20 6 9 17 4 12" /></svg>`;

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeHref(href) {
  const s = String(href || '').trim();
  if (!s) return '#';
  if (/^(javascript|data|vbscript):/i.test(s) || /[\x00-\x1f\x7f<>]/.test(s)) return '#';
  if (/^(https?:|mailto:|tel:|#|\/|\.\.\/|\.)/i.test(s)) return s;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;
  return '#';
}

function sanitizeMediaSrc(src) {
  const s = String(src || '').trim();
  if (!s || s === '#') return '';
  if (/^(javascript|data|vbscript):/i.test(s) || /[\x00-\x1f\x7f<>]/.test(s)) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) return normalizeRootMediaUrl(s);
  return '';
}

function normalizeRootMediaUrl(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith('data:')) return s;
  return s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\/+/, '');
}

function safeCssUrl(raw) {
  return String(raw || '').trim().replace(/['"\\]/g, '');
}

function extractCssVarUrl(styleAttr, varName) {
  const m = String(styleAttr || '').match(new RegExp(`${varName}\\s*:\\s*url\\(['"]?([^'")]+)['"]?\\)`, 'i'));
  return m ? m[1] : '';
}

function extractBgUrl(styleAttr) {
  const m = String(styleAttr || '').match(/url\(['"]?([^'")]+)['"]?\)/i);
  return m ? m[1] : '';
}

function replaceBgUrl(styleAttr, newUrl) {
  const cleanUrl = normalizeRootMediaUrl(newUrl);
  if (!cleanUrl) return styleAttr || '';
  if (/url\(/i.test(styleAttr || '')) {
    return String(styleAttr).replace(/url\(['"]?[^'")]+['"]?\)/i, `url('${cleanUrl}')`);
  }
  return `background-image: url('${cleanUrl}');`;
}

function textWithoutChildren($, $el) {
  const clone = $el.clone();
  clone.children().remove();
  return cleanText(clone.text());
}

/**
 * Shared extractor for the 4 homepage bestseller-style carousels:
 * #best-selling-packages, #short-treks-packages, #peak-climbing, #tour-packages.
 */
function extractCarouselSection($, selector) {
  const sec = $(selector);
  const cards = [];
  sec.find('.bestseller-carousel-track > a.bestseller-card').each((_i, a) => {
    const $a = $(a);
    const $img = $a.find('img.bestseller-img').first();
    const oldPriceEl = $a.find('.bestseller-old-price').first();
    cards.push({
      href: $a.attr('href') || '#',
      badgeText: cleanText($a.find('.bestseller-badge span').last().text()),
      imageUrl: $img.attr('src') || '',
      imageAlt: $img.attr('alt') || '',
      ratingText: cleanText($a.find('.bestseller-rating-pill span').last().text()),
      oldPrice: oldPriceEl.length ? cleanText(oldPriceEl.text()) : '',
      price: cleanText($a.find('.bestseller-price-amount').first().text()),
      priceSuffix: cleanText($a.find('.bestseller-price-pp').first().text() || 'PP'),
      title: cleanText($a.find('.bestseller-card-title').first().text())
    });
  });
  return {
    title: cleanText(sec.find('h2.section-title').first().text()),
    desc: cleanText(sec.find('p.section-desc').first().text()),
    cards
  };
}

/**
 * Shared DOM syncer for the 4 homepage bestseller-style carousels.
 * Clones the existing card structure so SVG icons, CSS classes, and layout remain 100% intact.
 */
function syncCarouselSection($, selector, data) {
  if (!data || typeof data !== 'object') return;
  const sec = $(selector);
  if (!sec.length) return;

  if (data.title) sec.find('h2.section-title').first().text(data.title);
  if (data.desc) sec.find('p.section-desc').first().text(data.desc);

  if (!Array.isArray(data.cards)) return;
  const track = sec.find('.bestseller-carousel-track').first();
  const existingCards = track.children('a.bestseller-card');
  if (!track.length || !existingCards.length) return;

  const tmplHtml = $.html(existingCards.first());
  const validCards = data.cards.filter((c) => c && c.title);
  if (!validCards.length) return;

  track.empty();
  validCards.forEach((c) => {
    const $card = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('a.bestseller-card').first();
    $card.attr('href', sanitizeHref(c.href || '#'));
    if (c.badgeText) {
      const badgeSpans = $card.find('.bestseller-badge span');
      if (badgeSpans.length) badgeSpans.last().text(c.badgeText);
    }
    const $img = $card.find('img.bestseller-img').first();
    if ($img.length) {
      if (c.imageUrl) $img.attr('src', normalizeRootMediaUrl(c.imageUrl));
      $img.attr('alt', c.imageAlt || c.title || '');
    }
    if (c.ratingText) {
      const ratingSpans = $card.find('.bestseller-rating-pill span');
      if (ratingSpans.length) ratingSpans.last().text(c.ratingText);
    }
    const priceFromEl = $card.find('.bestseller-price-from').first();
    if (priceFromEl.length) {
      if (c.oldPrice && String(c.oldPrice).trim()) {
        priceFromEl.html(`from <s class="bestseller-old-price">${escapeHtml(c.oldPrice)}</s>`);
      } else {
        priceFromEl.text('from');
      }
    }
    if (c.price) $card.find('.bestseller-price-amount').first().text(c.price);
    if (c.priceSuffix !== undefined) {
      $card.find('.bestseller-price-pp').first().text(c.priceSuffix || 'PP');
    }
    $card.find('.bestseller-card-title').first().text(c.title);
    track.append('\n              ' + $.html($card));
  });
}

function extractVideoReviewCards($, container) {
  const cards = [];
  container.find('.video-reviews-ticker-track > .video-card').each((_i, el) => {
    const $c = $(el);
    if ($c.attr('aria-hidden') === 'true') return;
    const ratingClone = $c.find('.badge-rating-green').first().clone();
    ratingClone.find('svg').remove();
    const nameEl = $c.find('.video-user-info h5').first();
    cards.push({
      videoSrc: $c.attr('data-video-src') || '',
      videoTitle: $c.attr('data-video-title') || '',
      videoSub: $c.attr('data-video-sub') || '',
      thumbUrl: extractBgUrl($c.attr('style')) || $c.find('img.video-avatar').attr('src') || '',
      rating: cleanText(ratingClone.text()) || '5.0',
      country: cleanText($c.find('.badge-date-translucent').first().text()),
      name: textWithoutChildren($, nameEl),
      tripLabel: cleanText($c.find('.video-user-info span').last().text())
    });
  });
  return cards;
}

function extractCustomerReviewCards($, container) {
  const cards = [];
  container.find('.customer-reviews-ticker-track > .customer-card').each((_i, el) => {
    const $c = $(el);
    if ($c.attr('aria-hidden') === 'true') return;
    const ratingClone = $c.find('.badge-rating-green').first().clone();
    ratingClone.find('svg').remove();
    const footerCols = $c.find('.customer-card-footer > div');
    const infoRows = footerCols.eq(1).children('div');
    cards.push({
      theme: $c.hasClass('customer-card-green') ? 'green' : 'brown',
      rating: cleanText(ratingClone.text()) || '5.0',
      dateLabel: cleanText($c.find('.customer-card-header > span').last().text()),
      title: cleanText($c.find('.customer-card-body h4').first().text()),
      quote: cleanText($c.find('.customer-card-body p').first().text()),
      initials: cleanText(footerCols.eq(0).text()),
      authorName: textWithoutChildren($, infoRows.eq(0)),
      tripLabel: cleanText(infoRows.eq(1).text())
    });
  });
  return cards;
}

function extractPlatformPanel($, panelEl) {
  const $p = $(panelEl);
  const ratingSpans = $p.find('.platform-summary-banner .platform-rating-info').children('span');
  const ctaBtn = $p.find('.platform-summary-banner a').first();
  const cards = [];
  $p.find('.platform-reviews-ticker-track > .platform-review-card').each((_i, el) => {
    const $c = $(el);
    if ($c.attr('aria-hidden') === 'true') return;
    const topBadge = $c.find('> div').first().find('> div').first().children('span').last();
    const userInfo = $c.find('.platform-user-row > div').last().children('div');
    cards.push({
      platformBadge: cleanText(topBadge.text()) || 'TripAdvisor',
      title: cleanText($c.find('h4').first().text()),
      quote: cleanText($c.find('p').first().text()),
      initials: cleanText($c.find('.avatar-initials').first().text()),
      authorName: textWithoutChildren($, userInfo.eq(0)),
      meta: cleanText(userInfo.eq(1).text())
    });
  });

  return {
    score: cleanText(ratingSpans.eq(1).text() || '5.0'),
    summaryText: cleanText(ratingSpans.eq(2).text()),
    ctaLabel: cleanText(ctaBtn.text()),
    ctaHref: ctaBtn.attr('href') || '#',
    cards
  };
}

/**
 * Extracts all current sections of the flagship homepage (index.html).
 */
function extractHomePageSections(rawHtml) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });

  // 1. Hero & Ticker
  const sHero = $('section.hero-container-light');
  const h1 = sHero.find('h1.hero-title').first();
  const h1Pill = cleanText(h1.find('.hero-pill-highlight').text());
  const h1Clone = h1.clone();
  h1Clone.find('.hero-pill-highlight').remove();
  const h1Main = cleanText(h1Clone.text());

  const subP = $('#hero-subheading-p');
  const proofAvatars = [];
  sHero.find('.proof-cta-pill .avatar-stack img').each((_i, img) => {
    proofAvatars.push({
      src: $(img).attr('src') || '',
      alt: $(img).attr('alt') || 'Trekker'
    });
  });

  const tickerItems = [];
  sHero.find('.hero-ticker-track > .hero-feature-item-light').each((_i, el) => {
    if ($(el).attr('aria-hidden') === 'true') return;
    const textSpan = $(el).find('.hero-feature-left > span').last();
    tickerItems.push({
      label: cleanText(textSpan.text()),
      tooltip: $(el).find('.info-icon').attr('title') || ''
    });
  });

  const desktopPreload = $('link[rel="preload"][as="image"][media*="min-width"]').first().attr('href');
  const mobilePreload = $('link[rel="preload"][as="image"][media*="max-width"]').first().attr('href');
  const videoEl = $('#hero-bg-video-1');
  const heroStyleAttr = sHero.attr('style') || '';
  const desktopVarUrl = extractCssVarUrl(heroStyleAttr, '--hero-bg-desktop');
  const mobileVarUrl = extractCssVarUrl(heroStyleAttr, '--hero-bg-mobile');
  const rawVideoAttr = videoEl.attr('data-video-src');
  const bgModeAttr = (videoEl.attr('data-bg-mode') || '').trim().toLowerCase();
  const hasExplicitEmptyVideo = rawVideoAttr !== undefined && String(rawVideoAttr).trim() === '';
  const extractedVideoUrl = rawVideoAttr !== undefined ? cleanText(rawVideoAttr) : 'video/hero-himalayas-scenic.mp4';
  const extractedBgMode = bgModeAttr === 'image' || hasExplicitEmptyVideo ? 'image' : 'video';

  // 2. Summit Milestones (#summit-milestones)
  const sMilestones = $('#summit-milestones');
  const milestoneCards = [];
  sMilestones.find('.milestones-grid > a.milestone-card').each((_i, a) => {
    const $a = $(a);
    const $img = $a.find('img.milestone-img').first();
    milestoneCards.push({
      href: $a.attr('href') || '#',
      imageUrl: $img.attr('src') || '',
      imageAlt: $img.attr('alt') || '',
      altitude: cleanText($a.find('.milestone-alt-pill').text()),
      tag: cleanText($a.find('.milestone-tag').text()),
      title: cleanText($a.find('.milestone-title').text()),
      subtitle: cleanText($a.find('.milestone-sub > span').first().text())
    });
  });

  // 3-6. Package Carousels (Best Selling, Short Treks, Peak Climbing, Tour Packages)
  const bestSelling = extractCarouselSection($, '#best-selling-packages');
  const shortTreks = extractCarouselSection($, '#short-treks-packages');
  const peakClimbing = extractCarouselSection($, '#peak-climbing');
  const tourPackages = extractCarouselSection($, '#tour-packages');

  // 7. Reviews Section (#reviews-section)
  const sRev = $('#reviews-section');
  const revCta = sRev.find('> .container > div:last-child a.btn').first();
  const platSubtabs = {};
  sRev.find('.platform-subtabs > .platform-subtab-btn').each((_i, btn) => {
    const key = $(btn).attr('data-platform');
    if (key) platSubtabs[key] = cleanText($(btn).text());
  });
  const firstPlat = sRev.find('.platform-reviews-content[data-platform="all"]');
  const firstPlatSpans = firstPlat.find('.platform-summary-banner .platform-rating-info').children('span');

  // 8. How It Works (#how-it-works)
  const sHow = $('#how-it-works');
  const howSteps = [];
  sHow.find('.how-works-steps-list > button.how-step-item').each((_i, el) => {
    const $s = $(el);
    howSteps.push({
      step: cleanText($s.attr('data-step') || String(_i + 1)),
      pill: $s.attr('data-pill') || cleanText($s.find('.how-step-title').text()),
      imageUrl: $s.attr('data-card-img') || '',
      imageAlt: $s.attr('data-card-alt') || '',
      fitMode: $s.attr('data-fit') || 'cover',
      badge: cleanText($s.find('.how-step-badge').text()),
      title: cleanText($s.find('.how-step-title').text()),
      desc: cleanText($s.find('.how-step-desc').text())
    });
  });

  // 9. Why Igloo Himalaya Treks (#trust-safety)
  const sWhy = $('#trust-safety');
  const whyCards = [];
  sWhy.find('.why-igloo-card-grid > .why-igloo-card').each((_i, el) => {
    const $c = $(el);
    whyCards.push({
      title: cleanText($c.find('.why-igloo-card-title').text()),
      desc: cleanText($c.find('.why-igloo-card-desc').text()),
      inquiryTitle: $c.attr('data-trek-title') || cleanText($c.find('.why-igloo-card-title').text())
    });
  });

  // 10. Founder Message (#founder-message)
  const sFnd = $('#founder-message');
  const founderParas = sFnd.find('.founder-right-col p.founder-letter-text');

  // 11. Resources (#resources-section: Webinars & Blogs Bento)
  const sRes = $('#resources-section');
  const resBtn = $('#resources-view-all-btn');
  const webinars = [];
  sRes.find('#resources-carousel-track > .resource-card').each((_i, el) => {
    const $c = $(el);
    const $thumb = $c.find('.resource-thumb-wrapper').first();
    webinars.push({
      videoSrc: $c.attr('data-video-src') || '',
      videoTitle: $c.attr('data-video-title') || '',
      videoSub: $c.attr('data-video-sub') || 'Igloo Himalaya Treks · YouTube',
      thumbUrl: $thumb.attr('data-bg') || extractBgUrl($thumb.attr('style')) || '',
      title: cleanText($c.find('.resource-card-title').first().text())
    });
  });
  const featBlogEl = sRes.find('#resources-blogs-bento > a.blog-bento-featured').first();
  const featBlogImg = featBlogEl.find('img.blog-bento-featured-img').first();
  const featuredBlog = {
    href: featBlogEl.attr('href') || '#',
    imageUrl: featBlogImg.attr('src') || '',
    imageAlt: featBlogImg.attr('alt') || '',
    meta: cleanText(featBlogEl.find('.blog-bento-meta span').last().text()),
    title: cleanText(featBlogEl.find('.blog-bento-featured-title').first().text())
  };
  const blogItems = [];
  sRes.find('#resources-blogs-bento .blog-bento-list > a.blog-bento-item').each((_i, el) => {
    const $b = $(el);
    const $img = $b.find('img').first();
    blogItems.push({
      href: $b.attr('href') || '#',
      imageUrl: $img.attr('src') || '',
      imageAlt: $img.attr('alt') || '',
      meta: cleanText($b.find('.blog-bento-meta span').last().text()),
      title: cleanText($b.find('.blog-bento-item-title').first().text())
    });
  });

  // 12. Team Specialists (#team-specialists)
  const sTeam = $('#team-specialists');
  const teamCards = [];
  sTeam.find('.team-cards-grid > .team-card').each((_i, el) => {
    const $c = $(el);
    const mailHref = $c.find('.team-social-links a[href^="mailto:"]').first().attr('href') || '';
    teamCards.push({
      imageUrl: $c.attr('data-bg') || extractBgUrl($c.attr('style')) || '',
      bio: cleanText($c.find('.team-card-bio').text()),
      name: cleanText($c.find('.team-name-role h4').text()),
      role: cleanText($c.find('.team-name-role span').text()),
      profileHref: $c.find('.team-social-links a').first().attr('href') || '#',
      email: mailHref.replace(/^mailto:/i, ''),
      linkedinHref: $c.find('.team-social-links a[title="LinkedIn"]').first().attr('href') || ''
    });
  });
  const sSup = sTeam.find('.team-support-pill-card');
  const allTeamAnchor = sTeam.find('.container > div').filter((_i, el) => $(el).find('a[href="team.html"]').length > 0).find('a').first();

  // 13. Categorized FAQs (#faq)
  const sFaq = $('#faq');
  const faqTitleEl = sFaq.find('h2.faq-title-main').clone();
  const faqHighlight = cleanText(faqTitleEl.find('span').text());
  faqTitleEl.find('span').remove();
  const faqPrefix = cleanText(faqTitleEl.text());
  const faqCategories = [];
  sFaq.find('.faq-pill-nav > .faq-category-btn').each((_i, btn) => {
    const key = $(btn).attr('data-faq-cat') || `cat-${_i + 1}`;
    const label = cleanText($(btn).text());
    const items = [];
    sFaq.find(`#faq-cat-${key} .faq-accordion-item`).each((_j, it) => {
      items.push({
        question: cleanText($(it).find('.faq-question-title').text()),
        answer: cleanText($(it).find('.faq-accordion-body p').text())
      });
    });
    faqCategories.push({ key, label, items });
  });

  // 14. Associated Logos
  const sAssoc = $('section.associated-section');
  const assocLogos = [];
  sAssoc.find('.associated-grid > a.associated-card').each((_i, a) => {
    const $a = $(a);
    const $img = $a.find('img').first();
    assocLogos.push({
      title: $a.attr('title') || cleanText($img.attr('alt')),
      href: $a.attr('href') || '#',
      imageUrl: $img.attr('src') || '',
      alt: $img.attr('alt') || ''
    });
  });

  return {
    hero: {
      bgMode: extractedBgMode,
      posterUrl: videoEl.attr('poster') || desktopVarUrl || desktopPreload || 'images/hero-himalayas.webp',
      mobilePosterUrl: mobileVarUrl || mobilePreload || 'images/hero-himalayas-mobile.webp',
      videoUrl: extractedVideoUrl,
      ratingBrand: cleanText(sHero.find('.gr-brand-name').text() || 'Reviews'),
      ratingText: cleanText(sHero.find('.gr-rating-title strong').text() || '4.9'),
      pillHighlight: h1Pill,
      titleMain: h1Main,
      introText: cleanText(subP.children('span').first().text()),
      extraText: cleanText($('#hero-extra-text').text()),
      learnMoreLabel: cleanText($('#hero-btn-label').text() || 'Learn more'),
      proofAvatars,
      trustedLabel: cleanText(sHero.find('.proof-cta-pill > span').first().text()),
      ctaButtonLabel: cleanText(sHero.find('.btn-cta-green').first().text()),
      tickerItems
    },
    milestones: {
      title: cleanText(sMilestones.find('h2.section-title').first().text()),
      desc: cleanText(sMilestones.find('p.section-desc').first().text()),
      cards: milestoneCards
    },
    bestSelling,
    shortTreks,
    peakClimbing,
    tourPackages,
    reviews: {
      title: cleanText(sRev.find('h2.section-title').first().text()),
      desc: cleanText(sRev.find('p.section-desc').first().text()),
      platformScore: cleanText(firstPlatSpans.eq(1).text() || '5.0'),
      platformCountText: cleanText(firstPlatSpans.eq(2).text()),
      ctaLabel: cleanText(revCta.text()),
      ctaHref: revCta.attr('href') || 'reviews.html',
      videoReviews: extractVideoReviewCards($, sRev),
      customerReviews: extractCustomerReviewCards($, sRev),
      platformTabLabels: {
        all: platSubtabs.all || 'All Verified (62)',
        tripadvisor: platSubtabs.tripadvisor || 'TripAdvisor (37)',
        google: platSubtabs.google || 'Google Reviews (25)'
      },
      platformPanels: {
        all: extractPlatformPanel($, sRev.find('.platform-reviews-content[data-platform="all"]')),
        tripadvisor: extractPlatformPanel($, sRev.find('.platform-reviews-content[data-platform="tripadvisor"]')),
        google: extractPlatformPanel($, sRev.find('.platform-reviews-content[data-platform="google"]'))
      }
    },
    howItWorks: {
      title: cleanText(sHow.find('h2.how-works-title').text()),
      desc: cleanText(sHow.find('p.how-works-desc').text()),
      steps: howSteps
    },
    whyUs: {
      title: cleanText(sWhy.find('h2.why-igloo-main-title').text()),
      desc: cleanText(sWhy.find('p.why-igloo-description').text()),
      cards: whyCards
    },
    founder: {
      titleHtml: cleanText(sFnd.find('h2.section-title').html()),
      subDesc: cleanText(sFnd.find('.founder-left-col p.section-desc').text()),
      profileHref: sFnd.find('.founder-profile-badge a').first().attr('href') || 'team/surya-lama.html',
      avatarUrl: sFnd.find('img.founder-avatar-img').attr('src') || '',
      name: cleanText(sFnd.find('.founder-signature-text').text()),
      role: cleanText(sFnd.find('.founder-role-title').text()),
      promiseText: cleanText(sFnd.find('.founder-letter-promise em').text()),
      greeting: cleanText(sFnd.find('.founder-letter-greeting').text()),
      para1Html: cleanText(founderParas.eq(0).html()),
      midHeading: cleanText(sFnd.find('.founder-letter-heading').text()),
      para2Html: cleanText(founderParas.eq(1).html()),
      closingQuote: cleanText(sFnd.find('.founder-letter-closing').text()),
      ctaLabel: cleanText(sFnd.find('.founder-right-col a span').first().text()),
      ctaHref: sFnd.find('.founder-right-col a').first().attr('href') || 'team/surya-lama.html'
    },
    resources: {
      title: cleanText(sRes.find('h2.resources-title-main').text()),
      webinarsTabLabel: cleanText(sRes.find('.res-tab-btn[data-res-cat="webinars"]').text() || 'Webinars'),
      blogsTabLabel: cleanText(sRes.find('.res-tab-btn[data-res-cat="blogs"]').text() || 'Blogs'),
      webinars,
      featuredBlog,
      blogItems,
      viewAllLabel: cleanText(resBtn.find('span').first().text() || resBtn.text()),
      viewAllHref: resBtn.attr('href') || 'blog/'
    },
    team: {
      title: cleanText(sTeam.find('h2.team-title-main').text()),
      subtitle: cleanText(sTeam.find('p.team-subtitle-text').text()),
      cards: teamCards,
      allTeamLabel: cleanText(allTeamAnchor.find('span').first().text() || allTeamAnchor.text()),
      allTeamHref: allTeamAnchor.attr('href') || 'team.html',
      supportProfileHref: sSup.find('.support-avatar-wrapper a').first().attr('href') || 'team/elise-yuan.html',
      supportAvatar: sSup.find('img.support-avatar-img').attr('src') || '',
      supportName: cleanText(sSup.find('.support-pill-left > div:last-child span').eq(0).text()),
      supportSubtitle: cleanText(sSup.find('.support-pill-left > div:last-child span').eq(1).text()),
      supportBtnLabel: cleanText(sSup.find('.btn-support-green').text())
    },
    faqs: {
      titlePrefix: faqPrefix || 'Frequently Asked Questions',
      titleHighlight: faqHighlight || '',
      subtitle: cleanText(sFaq.find('p.faq-subtitle-text').text()),
      categories: faqCategories
    },
    associated: {
      title: cleanText(sAssoc.find('h2.associated-title').text()),
      logos: assocLogos
    },
    seoKeywords: $('meta[name="keywords"]').attr('content') || '',
    ogImageUrl: $('meta[property="og:image"]').attr('content') || ''
  };
}

function renderVideoReviewCardHtml(c, isDup) {
  const thumb = normalizeRootMediaUrl(c.thumbUrl || 'images/video-thumb-review-1.webp');
  const videoSrc = sanitizeMediaSrc(c.videoSrc || '');
  return `
                <div class="video-card play-video-trigger"${isDup ? ' aria-hidden="true"' : ''} data-video-src="${escapeHtml(videoSrc)}"
                  data-video-title="${escapeHtml(c.videoTitle || `${c.name}'s Experience`)}" data-video-sub="${escapeHtml(c.videoSub || c.tripLabel || '')}" style="background-image: url('${escapeHtml(thumb)}');">
                  <div class="video-card-overlay">
                    <div class="video-top-badges">
                      <span class="badge-rating-green">${STAR_SVG_ORANGE} ${escapeHtml(c.rating || '5.0')}</span>
                      <span class="badge-date-translucent">${escapeHtml(c.country || '')}</span>
                    </div>
                    <div class="play-button-center">▶</div>
                    <div class="video-user-footer">
                      <img loading="lazy" src="${escapeHtml(thumb)}" alt="${escapeHtml(c.name || 'Trekker')}"
                        class="video-avatar" width="36" height="36" decoding="async">
                      <div class="video-user-info">
                        <h5>${escapeHtml(c.name || '')} <span style="color:#60A5FA;">${VERIFIED_CHECK_SVG}</span></h5>
                        <span>${escapeHtml(c.tripLabel || '')}</span>
                      </div>
                    </div>
                  </div>
                </div>`;
}

function renderCustomerReviewCardHtml(c, idx, isDup) {
  const themeClass = c.theme === 'green' || (c.theme !== 'brown' && idx % 2 === 1)
    ? 'customer-card-green'
    : 'customer-card-brown';
  const initials = c.initials || String(c.authorName || 'IH').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  return `
                <div class="customer-card ${themeClass}"${isDup ? ' aria-hidden="true"' : ''}>
                  <div class="customer-card-header">
                    <span class="badge-rating-green">${STAR_SVG_ORANGE} ${escapeHtml(c.rating || '5.0')}</span>
                    <span style="font-size:0.8rem; color:rgba(255,255,255,0.75);">${escapeHtml(c.dateLabel || '')}</span>
                  </div>
                  <div class="customer-card-body">
                    <h4>${escapeHtml(c.title || '')}</h4>
                    <p>${escapeHtml(c.quote || '')}</p>
                  </div>
                  <div class="customer-card-footer">
                    <div style="width:38px; height:38px; border-radius:50%; background:rgba(255,255,255,0.18); border:1.5px solid rgba(255,255,255,0.35); color:#FFFFFF; font-weight:800; font-size:0.85rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${escapeHtml(initials)}</div>
                    <div>
                      <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(c.authorName || '')} <span style="color:#60A5FA;">${VERIFIED_CHECK_SVG}</span></div>
                      <div style="font-size:0.75rem; color:rgba(255,255,255,0.75);">${escapeHtml(c.tripLabel || '')}</div>
                    </div>
                  </div>
                </div>`;
}

function renderPlatformReviewCardHtml(c, isDup) {
  const isGoogle = /google/i.test(c.platformBadge || '');
  const badgeStyle = isGoogle
    ? 'font-size:0.74rem; font-weight:700; color:#1D4ED8; background:#EFF6FF; padding:3px 9px; border-radius:9999px;'
    : 'font-size:0.74rem; font-weight:700; color:#007948; background:#E8F5E9; padding:3px 9px; border-radius:9999px;';
  const initials = c.initials || String(c.authorName || 'IH').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  return `
                  <div class="platform-review-card"${isDup ? ' aria-hidden="true"' : ''}>
                    <div>
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div class="stars-gold">${STAR_SVG_ORANGE}${STAR_SVG_ORANGE}${STAR_SVG_ORANGE}${STAR_SVG_ORANGE}${STAR_SVG_ORANGE}</div>
                        <span style="${badgeStyle}">${escapeHtml(c.platformBadge || 'TripAdvisor')}</span>
                      </div>
                      <h4>${escapeHtml(c.title || '')}</h4>
                      <p>${escapeHtml(c.quote || '')}</p>
                    </div>
                    <div class="platform-user-row">
                      <div class="avatar-initials">${escapeHtml(initials)}</div>
                      <div>
                        <div style="font-weight:700; font-size:0.9rem; color:var(--color-primary-navy);">${escapeHtml(c.authorName || '')} <span style="color:#1A96C8;">${VERIFIED_CHECK_SVG}</span></div>
                        <div style="font-size:0.75rem; color:var(--color-neutral-600);">${escapeHtml(c.meta || '')}</div>
                      </div>
                    </div>
                  </div>`;
}

/**
 * Applies structured Home sectionsJson & SEO back into index.html DOM.
 */
function syncHomePageDom(rawHtml, page) {
  const $ = cheerio.load(rawHtml, { decodeEntities: false });
  const sec = (page && page.sectionsJson && typeof page.sectionsJson === 'object') ? page.sectionsJson : {};

  // 0. SEO & Head Tags
  const seo = (page && page.seo) || {};
  const metaTitle = seo.metaTitle || (page && page.title);
  const metaDescription = seo.metaDescription;
  if (metaTitle) {
    $('title').first().text(metaTitle);
    $('meta[property="og:title"]').first().attr('content', metaTitle);
    $('meta[name="twitter:title"]').first().attr('content', metaTitle);
  }
  if (metaDescription) {
    $('meta[name="description"]').first().attr('content', metaDescription);
    $('meta[property="og:description"]').first().attr('content', metaDescription);
    $('meta[name="twitter:description"]').first().attr('content', metaDescription);
  }
  if (seo.canonicalUrl) {
    $('link[rel="canonical"]').first().attr('href', seo.canonicalUrl);
    $('meta[property="og:url"]').first().attr('content', seo.canonicalUrl);
    $('meta[name="twitter:url"]').first().attr('content', seo.canonicalUrl);
  }
  if (sec.seoKeywords) {
    $('meta[name="keywords"]').first().attr('content', sec.seoKeywords);
  }
  if (sec.ogImageUrl) {
    const absOg = /^https?:\/\//i.test(sec.ogImageUrl)
      ? sec.ogImageUrl
      : `https://www.igloohimalayatreks.com/${normalizeRootMediaUrl(sec.ogImageUrl)}`;
    $('meta[property="og:image"]').first().attr('content', absOg);
    $('meta[name="twitter:image"]').first().attr('content', absOg);
  }

  // 1. Hero & Ticker
  if (sec.hero) {
    const h = sec.hero;
    const sHero = $('section.hero-container-light');
    const desktopPoster = normalizeRootMediaUrl(h.posterUrl);
    const mobilePoster = normalizeRootMediaUrl(h.mobilePosterUrl || h.posterUrl);
    const video1 = $('#hero-bg-video-1');
    const video2 = $('#hero-bg-video-2');

    if (desktopPoster) {
      video1.attr('poster', desktopPoster);
      $('link[rel="preload"][as="image"][media*="min-width"]').first().attr('href', desktopPoster);
    }
    if (mobilePoster) {
      $('link[rel="preload"][as="image"][media*="max-width"]').first().attr('href', mobilePoster);
    }

    if (desktopPoster || mobilePoster) {
      const existingHeroStyle = String(sHero.attr('style') || '')
        .replace(/--hero-bg-desktop\s*:[^;]+;?/gi, '')
        .replace(/--hero-bg-mobile\s*:[^;]+;?/gi, '')
        .trim()
        .replace(/;+$/, '');
      const varParts = [
        desktopPoster ? `--hero-bg-desktop: url('${safeCssUrl(desktopPoster)}');` : '',
        mobilePoster ? `--hero-bg-mobile: url('${safeCssUrl(mobilePoster)}');` : ''
      ].filter(Boolean);
      const nextHeroStyle = [existingHeroStyle, ...varParts].filter(Boolean).join('; ').trim();
      if (nextHeroStyle) sHero.attr('style', nextHeroStyle);

      const critStyle = $('#critical-css');
      if (critStyle.length) {
        let css = critStyle.html() || '';
        if (desktopPoster) {
          css = css
            .replace(/(--hero-bg-desktop\s*,\s*url\()(['"]?)[^)'"]+\2(\))/gi, `$1'${safeCssUrl(desktopPoster)}'$3`)
            .replace(/(@media\s*\(\s*min-width\s*:\s*768px\s*\)\s*\{[^}]*\.hero-container-light[^}]*url\()(['"]?)[^)'"]+\2(\))/gi, `$1'${safeCssUrl(desktopPoster)}'$3`);
        }
        if (mobilePoster) {
          css = css
            .replace(/(--hero-bg-mobile\s*,\s*url\()(['"]?)[^)'"]+\2(\))/gi, `$1'${safeCssUrl(mobilePoster)}'$3`)
            .replace(/(\.hero-container-light\s*\{[^}]*background\s*:[^}]*url\()(['"]?)[^)'"]+\2(\))/gi, `$1'${safeCssUrl(mobilePoster)}'$3`)
            .replace(/(@media\s*\(\s*max-width\s*:\s*767px\s*\)\s*\{[^}]*\.hero-container-light[^}]*url\()(['"]?)[^)'"]+\2(\))/gi, `$1'${safeCssUrl(mobilePoster)}'$3`);
        }
        critStyle.html(css);
      }

      const heroBgRules = [
        mobilePoster
          ? `section.hero-container-light{background-image:linear-gradient(180deg,rgba(14,52,88,0.5) 0%,rgba(14,52,88,0.75) 100%),url('${safeCssUrl(mobilePoster)}') !important;}`
          : '',
        desktopPoster
          ? `@media (min-width:768px){section.hero-container-light{background-image:linear-gradient(180deg,rgba(14,52,88,0.5) 0%,rgba(14,52,88,0.75) 100%),url('${safeCssUrl(desktopPoster)}') !important;}}`
          : ''
      ].filter(Boolean).join('');
      if (heroBgRules) {
        const overrideEl = $('#cms-hero-bg-style');
        if (overrideEl.length) {
          overrideEl.text(heroBgRules);
        } else {
          $('head').append(`\n  <style id="cms-hero-bg-style">${heroBgRules}</style>`);
        }
      }
    }

    const hasVideoField = h.videoUrl !== undefined || h.bgMode !== undefined;
    if (hasVideoField) {
      const cleanVideo = normalizeRootMediaUrl(h.videoUrl);
      const isImageOnly = h.bgMode === 'image' || (h.videoUrl !== undefined && !cleanVideo);
      if (isImageOnly) {
        video1.attr('data-bg-mode', 'image');
        video1.attr('data-video-src', '');
        video1.removeAttr('src');
        video1.removeClass('active');
        video2.removeAttr('src').removeClass('active');
      } else {
        video1.attr('data-bg-mode', 'video');
        if (cleanVideo) {
          video1.attr('data-video-src', cleanVideo);
        }
        if (!video1.hasClass('active')) {
          video1.addClass('active');
        }
      }
    }
    if (h.ratingBrand) sHero.find('.gr-brand-name').text(h.ratingBrand);
    if (h.ratingText) sHero.find('.gr-rating-title strong').text(h.ratingText);
    if (h.pillHighlight || h.titleMain) {
      sHero.find('h1.hero-title').html(
        `<span class="hero-pill-highlight">${escapeHtml(h.pillHighlight || '')}</span> ${escapeHtml(h.titleMain || '')}`
      );
    }
    if (h.introText) $('#hero-subheading-p').children('span').first().text(h.introText);
    if (h.extraText) $('#hero-extra-text').text(h.extraText);
    if (h.learnMoreLabel) $('#hero-btn-label').text(h.learnMoreLabel);
    if (h.trustedLabel) sHero.find('.proof-cta-pill > span').first().text(h.trustedLabel);
    if (h.ctaButtonLabel) sHero.find('.btn-cta-green').first().text(h.ctaButtonLabel);

    if (Array.isArray(h.proofAvatars) && h.proofAvatars.length) {
      const avStack = sHero.find('.proof-cta-pill .avatar-stack').first();
      if (avStack.length) {
        avStack.html(
          h.proofAvatars
            .filter((av) => av && av.src)
            .map((av) => `<img src="${escapeHtml(normalizeRootMediaUrl(av.src))}" alt="${escapeHtml(av.alt || 'Trekker')}" width="36" height="36" loading="lazy" decoding="async">`)
            .join('\n                ')
        );
      }
    }

    if (Array.isArray(h.tickerItems) && h.tickerItems.length) {
      const renderSet = (isDup) =>
        h.tickerItems
          .filter((it) => it && it.label)
          .map((it) => `
              <div class="hero-feature-item-light"${isDup ? ' aria-hidden="true"' : ''}>
                <div class="hero-feature-left">${TICKER_CHECK_SVG} <span>${escapeHtml(it.label)}</span></div>
                <span class="info-icon" title="${escapeHtml(it.tooltip || '')}">ⓘ</span>
              </div>`)
          .join('\n');
      sHero.find('.hero-ticker-track').html(`${renderSet(false)}\n${renderSet(true)}`);
    }
  }

  // 2. Summit Milestones (template-based so cards can be added, edited, or removed)
  if (sec.milestones) {
    const m = sec.milestones;
    const sMil = $('#summit-milestones');
    if (m.title) sMil.find('h2.section-title').first().text(m.title);
    if (m.desc) sMil.find('p.section-desc').first().text(m.desc);
    if (Array.isArray(m.cards) && m.cards.length) {
      const grid = sMil.find('#milestones-carousel-track, .milestones-grid').first();
      const firstCard = grid.children('a.milestone-card').first();
      if (grid.length && firstCard.length) {
        const tmplHtml = $.html(firstCard);
        const validCards = m.cards.filter((c) => c && c.title);
        if (validCards.length) {
          grid.empty();
          validCards.forEach((c) => {
            const $a = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('a.milestone-card').first();
            if (c.href) $a.attr('href', sanitizeHref(c.href));
            const $img = $a.find('img.milestone-img').first();
            if (c.imageUrl) $img.attr('src', normalizeRootMediaUrl(c.imageUrl));
            $img.attr('alt', c.imageAlt || c.title || '');
            if (c.altitude) {
              const svg = $.html($a.find('.milestone-alt-pill svg').first());
              $a.find('.milestone-alt-pill').html(`${svg}\n                  ${escapeHtml(c.altitude)}`);
            }
            if (c.tag !== undefined) $a.find('.milestone-tag').text(c.tag || '');
            $a.find('.milestone-title').text(c.title);
            if (c.subtitle !== undefined) $a.find('.milestone-sub > span').first().text(c.subtitle || '');
            grid.append('\n            ' + $.html($a));
          });
        }
      }
    }
  }

  // 3-6. 4 Homepage Package Carousels
  syncCarouselSection($, '#best-selling-packages', sec.bestSelling);
  syncCarouselSection($, '#short-treks-packages', sec.shortTreks);
  syncCarouselSection($, '#peak-climbing', sec.peakClimbing);
  syncCarouselSection($, '#tour-packages', sec.tourPackages);

  // 7. Reviews Section
  if (sec.reviews) {
    const rv = sec.reviews;
    const sRev = $('#reviews-section');
    if (rv.title) sRev.find('h2.section-title').first().text(rv.title);
    if (rv.desc) sRev.find('p.section-desc').first().text(rv.desc);

    const revCta = sRev.find('> .container > div:last-child a.btn').first();
    if (revCta.length) {
      if (rv.ctaLabel) revCta.text(rv.ctaLabel);
      if (rv.ctaHref) revCta.attr('href', sanitizeHref(rv.ctaHref));
    }

    if (Array.isArray(rv.videoReviews) && rv.videoReviews.length) {
      const validVids = rv.videoReviews.filter((v) => v && v.name);
      if (validVids.length) {
        const set1 = validVids.map((v) => renderVideoReviewCardHtml(v, false)).join('\n');
        const set2 = validVids.map((v) => renderVideoReviewCardHtml(v, true)).join('\n');
        sRev.find('#video-reviews .video-reviews-ticker-track').html(`${set1}\n${set2}`);
      }
    }

    if (Array.isArray(rv.customerReviews) && rv.customerReviews.length) {
      const validCust = rv.customerReviews.filter((c) => c && (c.authorName || c.title));
      if (validCust.length) {
        const set1 = validCust.map((c, idx) => renderCustomerReviewCardHtml(c, idx, false)).join('\n');
        const set2 = validCust.map((c, idx) => renderCustomerReviewCardHtml(c, idx, true)).join('\n');
        sRev.find('#customer-reviews .customer-reviews-ticker-track').html(`${set1}\n${set2}`);
      }
    }

    if (rv.platformTabLabels && typeof rv.platformTabLabels === 'object') {
      ['all', 'tripadvisor', 'google'].forEach((k) => {
        const lbl = rv.platformTabLabels[k];
        if (!lbl) return;
        const btn = sRev.find(`.platform-subtab-btn[data-platform="${k}"]`).first();
        if (btn.length) {
          const svg = $.html(btn.find('svg').first());
          btn.html(`${svg ? `${svg} ` : ''}${escapeHtml(lbl)}`);
        }
      });
    }

    if (rv.platformPanels && typeof rv.platformPanels === 'object') {
      ['all', 'tripadvisor', 'google'].forEach((k) => {
        const panelData = rv.platformPanels[k];
        if (!panelData) return;
        const panelEl = sRev.find(`.platform-reviews-content[data-platform="${k}"]`).first();
        if (!panelEl.length) return;
        const spans = panelEl.find('.platform-summary-banner .platform-rating-info').children('span');
        if (panelData.score) spans.eq(1).text(panelData.score);
        if (panelData.summaryText) spans.eq(2).text(panelData.summaryText);
        const cta = panelEl.find('.platform-summary-banner a').first();
        if (cta.length) {
          if (panelData.ctaLabel) cta.text(panelData.ctaLabel);
          if (panelData.ctaHref) cta.attr('href', sanitizeHref(panelData.ctaHref));
        }
        if (Array.isArray(panelData.cards) && panelData.cards.length) {
          const validCards = panelData.cards.filter((c) => c && (c.authorName || c.title));
          if (validCards.length) {
            const set1 = validCards.map((c) => renderPlatformReviewCardHtml(c, false)).join('\n');
            const set2 = validCards.map((c) => renderPlatformReviewCardHtml(c, true)).join('\n');
            panelEl.find('.platform-reviews-ticker-track').html(`${set1}\n${set2}`);
          }
        }
      });
    } else {
      // Backwards compatibility if only platformScore / platformCountText were supplied
      const platSpans = sRev.find('.platform-reviews-content[data-platform="all"] .platform-summary-banner .platform-rating-info').children('span');
      if (rv.platformScore) platSpans.eq(1).text(rv.platformScore);
      if (rv.platformCountText) platSpans.eq(2).text(rv.platformCountText);
    }
  }

  // 8. How It Works (#how-it-works)
  if (sec.howItWorks) {
    const hw = sec.howItWorks;
    const sHow = $('#how-it-works');
    if (hw.title) sHow.find('h2.how-works-title').text(hw.title);
    else if (hw.titleHtml) sHow.find('h2.how-works-title').html(hw.titleHtml);
    if (hw.desc) sHow.find('p.how-works-desc').text(hw.desc);

    if (Array.isArray(hw.steps) && hw.steps.length) {
      const existing = sHow.find('.how-works-steps-list > button.how-step-item');
      hw.steps.forEach((st, idx) => {
        const $s = existing.eq(idx);
        if (!$s.length) return;
        if (st.pill) $s.attr('data-pill', st.pill);
        if (st.imageUrl) $s.attr('data-card-img', normalizeRootMediaUrl(st.imageUrl));
        if (st.imageAlt) $s.attr('data-card-alt', st.imageAlt);
        if (st.fitMode === 'contain') $s.attr('data-fit', 'contain');
        else $s.removeAttr('data-fit');
        if (st.badge) $s.find('.how-step-badge').text(st.badge);
        if (st.title) $s.find('.how-step-title').text(st.title);
        if (st.desc) $s.find('.how-step-desc').text(st.desc);
      });

      const first = hw.steps[0];
      if (first) {
        if (first.imageUrl) $('#how-visual-photo-img').attr('src', normalizeRootMediaUrl(first.imageUrl));
        if (first.imageAlt) $('#how-visual-photo-img').attr('alt', first.imageAlt);
        if (first.pill || first.title) $('#how-visual-pill').text(first.pill || first.title);
        sHow.find('.how-visual-photo-wrap').toggleClass('is-ui-preview', first.fitMode === 'contain');
      }
    }
  }

  // 9. Why Igloo Himalaya Treks (#trust-safety)
  if (sec.whyUs) {
    const wu = sec.whyUs;
    const sWhy = $('#trust-safety');
    if (wu.title) sWhy.find('h2.why-igloo-main-title').text(wu.title);
    if (wu.desc) sWhy.find('p.why-igloo-description').text(wu.desc);
    if (Array.isArray(wu.cards)) {
      const existing = sWhy.find('.why-igloo-card-grid > .why-igloo-card');
      wu.cards.forEach((c, idx) => {
        const $c = existing.eq(idx);
        if (!$c.length) return;
        if (c.title) $c.find('.why-igloo-card-title').text(c.title);
        if (c.desc) $c.find('.why-igloo-card-desc').text(c.desc);
        if (c.inquiryTitle || c.title) $c.attr('data-trek-title', c.inquiryTitle || c.title);
      });
    }
  }

  // 10. Founder Message (#founder-message)
  if (sec.founder) {
    const fn = sec.founder;
    const sFnd = $('#founder-message');
    if (fn.titleHtml) sFnd.find('h2.section-title').html(fn.titleHtml);
    if (fn.subDesc) sFnd.find('.founder-left-col p.section-desc').text(fn.subDesc);
    if (fn.profileHref) sFnd.find('.founder-profile-badge a').first().attr('href', sanitizeHref(fn.profileHref));
    if (fn.avatarUrl) sFnd.find('img.founder-avatar-img').attr('src', normalizeRootMediaUrl(fn.avatarUrl));
    if (fn.name) sFnd.find('.founder-signature-text').text(fn.name);
    if (fn.role) sFnd.find('.founder-role-title').text(fn.role);
    if (fn.promiseText) sFnd.find('.founder-letter-promise em').text(fn.promiseText);
    if (fn.greeting) sFnd.find('.founder-letter-greeting').text(fn.greeting);
    const paras = sFnd.find('.founder-right-col p.founder-letter-text');
    if (fn.para1Html !== undefined) paras.eq(0).html(fn.para1Html);
    if (fn.midHeading) sFnd.find('.founder-letter-heading').text(fn.midHeading);
    if (fn.para2Html !== undefined) paras.eq(1).html(fn.para2Html);
    if (fn.closingQuote) sFnd.find('.founder-letter-closing').text(fn.closingQuote);
    if (fn.ctaLabel) sFnd.find('.founder-right-col a span').first().text(fn.ctaLabel);
    if (fn.ctaHref) sFnd.find('.founder-right-col a').first().attr('href', sanitizeHref(fn.ctaHref));
  }

  // 11. Resources (#resources-section)
  if (sec.resources) {
    const rs = sec.resources;
    const sRes = $('#resources-section');
    if (rs.title) sRes.find('h2.resources-title-main').text(rs.title);
    else if (rs.titleHtml) sRes.find('h2.resources-title-main').html(rs.titleHtml);
    if (rs.webinarsTabLabel) sRes.find('.res-tab-btn[data-res-cat="webinars"]').text(rs.webinarsTabLabel);
    if (rs.blogsTabLabel) sRes.find('.res-tab-btn[data-res-cat="blogs"]').text(rs.blogsTabLabel);

    if (Array.isArray(rs.webinars) && rs.webinars.length) {
      const track = sRes.find('#resources-carousel-track').first();
      const firstCard = track.children('.resource-card').first();
      if (track.length && firstCard.length) {
        const tmplHtml = $.html(firstCard);
        const validWebs = rs.webinars.filter((w) => w && w.title);
        if (validWebs.length) {
          track.empty();
          validWebs.forEach((w) => {
            const $w = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('.resource-card').first();
            $w.attr('data-video-src', sanitizeMediaSrc(w.videoSrc || ''));
            $w.attr('data-video-title', w.videoTitle || w.title || '');
            $w.attr('data-video-sub', w.videoSub || 'Igloo Himalaya Treks · YouTube');
            const $thumb = $w.find('.resource-thumb-wrapper').first();
            if ($thumb.length && w.thumbUrl) {
              $thumb.attr('data-bg', normalizeRootMediaUrl(w.thumbUrl));
              $thumb.removeAttr('style');
            }
            $w.find('.resource-card-title').first().text(w.title);
            track.append('\n            ' + $.html($w));
          });
        }
      }
    }

    if (rs.featuredBlog && typeof rs.featuredBlog === 'object') {
      const fb = rs.featuredBlog;
      const featEl = sRes.find('#resources-blogs-bento > a.blog-bento-featured').first();
      if (featEl.length) {
        if (fb.href) featEl.attr('href', sanitizeHref(fb.href));
        const $img = featEl.find('img.blog-bento-featured-img').first();
        if ($img.length) {
          if (fb.imageUrl) $img.attr('src', normalizeRootMediaUrl(fb.imageUrl));
          $img.attr('alt', fb.imageAlt || fb.title || '');
        }
        if (fb.meta) featEl.find('.blog-bento-meta span').last().text(fb.meta);
        if (fb.title) featEl.find('.blog-bento-featured-title').first().text(fb.title);
      }
    }

    if (Array.isArray(rs.blogItems) && rs.blogItems.length) {
      const listEl = sRes.find('#resources-blogs-bento .blog-bento-list').first();
      const firstItem = listEl.children('a.blog-bento-item').first();
      if (listEl.length && firstItem.length) {
        const tmplHtml = $.html(firstItem);
        const validBlogs = rs.blogItems.filter((b) => b && b.title);
        if (validBlogs.length) {
          listEl.empty();
          validBlogs.forEach((b) => {
            const $b = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('a.blog-bento-item').first();
            $b.attr('href', sanitizeHref(b.href || '#'));
            const $img = $b.find('img').first();
            if ($img.length) {
              if (b.imageUrl) $img.attr('src', normalizeRootMediaUrl(b.imageUrl));
              $img.attr('alt', b.imageAlt || b.title || '');
            }
            if (b.meta) $b.find('.blog-bento-meta span').last().text(b.meta);
            $b.find('.blog-bento-item-title').first().text(b.title);
            listEl.append('\n              ' + $.html($b));
          });
        }
      }
    }

    if (rs.viewAllHref) $('#resources-view-all-btn').attr('href', sanitizeHref(rs.viewAllHref));
    if (rs.viewAllLabel) {
      const spanEl = $('#resources-view-all-btn span').first();
      if (spanEl.length) {
        spanEl.text(rs.viewAllLabel);
      } else {
        const svg = $.html($('#resources-view-all-btn svg').first());
        $('#resources-view-all-btn').html(`<span>${escapeHtml(rs.viewAllLabel)}</span>${svg ? ` ${svg}` : ''}`);
      }
    }
  }

  // 12. Team Specialists & Support Pill (#team-specialists)
  if (sec.team) {
    const tm = sec.team;
    const sTeam = $('#team-specialists');
    if (tm.title) sTeam.find('h2.team-title-main').text(tm.title);
    else if (tm.titleHtml) sTeam.find('h2.team-title-main').html(tm.titleHtml);
    if (tm.subtitle) sTeam.find('p.team-subtitle-text').text(tm.subtitle);

    if (Array.isArray(tm.cards) && tm.cards.length) {
      const grid = sTeam.find('.team-cards-grid').first();
      const firstCard = grid.children('.team-card').first();
      if (grid.length && firstCard.length) {
        const tmplHtml = $.html(firstCard);
        const validTeam = tm.cards.filter((c) => c && c.name);
        if (validTeam.length) {
          grid.empty();
          validTeam.forEach((c) => {
            const $c = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('.team-card').first();
            if (c.imageUrl) {
              $c.attr('data-bg', normalizeRootMediaUrl(c.imageUrl));
              $c.removeAttr('style');
            }
            if (c.bio !== undefined) $c.find('.team-card-bio').text(c.bio || '');
            $c.find('.team-name-role h4').text(c.name);
            if (c.role !== undefined) $c.find('.team-name-role span').text(c.role || '');
            if (c.profileHref) $c.find('.team-social-links a').first().attr('href', sanitizeHref(c.profileHref));
            if (c.email) $c.find('.team-social-links a[href^="mailto:"]').first().attr('href', `mailto:${c.email.trim()}`);
            if (c.linkedinHref) $c.find('.team-social-links a[title="LinkedIn"]').first().attr('href', sanitizeHref(c.linkedinHref));
            grid.append('\n            ' + $.html($c));
          });
        }
      }
    }

    const allTeamAnchor = sTeam.find('.container > div').filter((_i, el) => $(el).find('a[href="team.html"], a[href*="team"]').length > 0 && !$(el).hasClass('team-cards-grid') && !$(el).hasClass('team-support-banner-wrapper')).find('a').first();
    if (allTeamAnchor.length) {
      if (tm.allTeamLabel) allTeamAnchor.find('span').first().text(tm.allTeamLabel);
      if (tm.allTeamHref) allTeamAnchor.attr('href', sanitizeHref(tm.allTeamHref));
    }

    const sSup = sTeam.find('.team-support-pill-card');
    if (tm.supportProfileHref) sSup.find('.support-avatar-wrapper a').first().attr('href', sanitizeHref(tm.supportProfileHref));
    if (tm.supportAvatar) sSup.find('img.support-avatar-img').attr('src', normalizeRootMediaUrl(tm.supportAvatar));
    const supSpans = sSup.find('.support-pill-left > div:last-child span');
    if (tm.supportName) supSpans.eq(0).text(tm.supportName);
    if (tm.supportSubtitle) supSpans.eq(1).text(tm.supportSubtitle);
    if (tm.supportBtnLabel) sSup.find('.btn-support-green').text(tm.supportBtnLabel);
  }

  // 13. Categorized FAQs (#faq)
  if (sec.faqs) {
    const sFaq = $('#faq');
    if (sec.faqs.titlePrefix || sec.faqs.titleHighlight) {
      const prefix = escapeHtml(sec.faqs.titlePrefix || 'Frequently Asked Questions');
      const hl = sec.faqs.titleHighlight ? ` <span>${escapeHtml(sec.faqs.titleHighlight)}</span>` : '';
      sFaq.find('h2.faq-title-main').html(`${prefix}${hl}`);
    }
    if (sec.faqs.subtitle) sFaq.find('p.faq-subtitle-text').text(sec.faqs.subtitle);
    if (Array.isArray(sec.faqs.categories) && sec.faqs.categories.length) {
      const navHtml = sec.faqs.categories
        .map((cat, idx) => {
          const safeKey = String(cat.key || `cat-${idx + 1}`).replace(/[^a-z0-9_-]/gi, '');
          return `<button class="faq-category-btn${idx === 0 ? ' active' : ''}" data-faq-cat="${escapeHtml(safeKey)}">${escapeHtml(cat.label || safeKey)}</button>`;
        })
        .join('\n              ');
      sFaq.find('.faq-pill-nav').html(navHtml);

      const panelsHtml = sec.faqs.categories
        .map((cat, cIdx) => {
          const safeKey = String(cat.key || `cat-${cIdx + 1}`).replace(/[^a-z0-9_-]/gi, '');
          const itemsHtml = (Array.isArray(cat.items) ? cat.items : [])
            .filter((it) => it && it.question)
            .map((it, iIdx) => `
              <div class="faq-accordion-item${cIdx === 0 && iIdx === 0 ? ' active' : ''}">
                <div class="faq-accordion-header">
                  <div class="faq-header-left">
                    <div class="faq-icon-bubble">${FAQ_BUBBLE_SVG}</div>
                    <h3 class="faq-question-title">${escapeHtml(it.question)}</h3>
                  </div>
                  <span class="faq-chevron">▼</span>
                </div>
                <div class="faq-accordion-body">
                  <p>${escapeHtml(it.answer || '')}</p>
                </div>
              </div>`)
            .join('\n');
          return `
            <div id="faq-cat-${escapeHtml(safeKey)}" class="faq-category-panel${cIdx === 0 ? ' active' : ''}">
              ${itemsHtml}
            </div>`;
        })
        .join('\n');
      sFaq.find('.faq-frame-container').html(panelsHtml);
    }
  }

  // 14. Associated Logos (template-based so partners can be added, edited, or removed)
  if (sec.associated) {
    const as = sec.associated;
    const sAssoc = $('section.associated-section');
    if (as.title) sAssoc.find('h2.associated-title').text(as.title);
    if (Array.isArray(as.logos) && as.logos.length) {
      const grid = sAssoc.find('.associated-grid').first();
      const firstLogo = grid.children('a.associated-card').first();
      if (grid.length && firstLogo.length) {
        const tmplHtml = $.html(firstLogo);
        const validLogos = as.logos.filter((lg) => lg && lg.imageUrl);
        if (validLogos.length) {
          grid.empty();
          validLogos.forEach((lg) => {
            const $a = cheerio.load(`<div class="_wrap">${tmplHtml}</div>`, { decodeEntities: false })('a.associated-card').first();
            if (lg.title) $a.attr('title', lg.title);
            if (lg.href) $a.attr('href', sanitizeHref(lg.href));
            const $img = $a.find('img').first();
            $img.attr('src', normalizeRootMediaUrl(lg.imageUrl));
            $img.attr('alt', lg.alt || lg.title || '');
            grid.append('\n            ' + $.html($a));
          });
        }
      }
    }
  }

  return $.html();
}

function loadHomeDefaultsFromHtml() {
  const filePath = path.join(ROOT_DIR, 'index.html');
  if (!fs.existsSync(filePath)) return null;
  const rawHtml = fs.readFileSync(filePath, 'utf8');
  return extractHomePageSections(rawHtml);
}

module.exports = {
  extractHomePageSections,
  syncHomePageDom,
  loadHomeDefaultsFromHtml
};
