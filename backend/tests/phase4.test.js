'use strict';

process.env.NODE_ENV = 'test';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { validateTrekHtml, validateBlogHtml, checkTagBalance } = require('../src/services/publishValidator');
const { renderCanonicalPackageHtml } = require('../src/services/trekTemplateRenderer');
const { extractDestinationSections, syncDestinationHtml } = require('../src/services/destinationPageSyncService');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

describe('Phase 4 Publishing Engine & AGENTS.md Quality Validator', () => {
  it('renders a canonical trek page that passes all AGENTS.md checks and tag balance', () => {
    const samplePkg = {
      id: 999,
      slug: 'sample-himalayan-trek',
      trekKey: 'sample_himalayan_10',
      type: 'TREK',
      title: 'Sample Himalayan Ridge Trek',
      durationDays: 10,
      maxAltitudeM: 4250,
      startingPriceUsd: 985,
      heroSummary: 'A pristine ten-day Himalayan trek through Sherpa villages and alpine ridgelines.',
      highlightsJson: ['Walk beneath towering 8,000m snow peaks', 'Stay in authentic family-run teahouses'],
      itineraryDays: [
        { dayNumber: 1, title: 'Arrival in Kathmandu', altitudeM: 1400, descriptionHtml: '<p>Airport pickup and briefing.</p>' },
        { dayNumber: 2, title: 'Trek to High Camp', altitudeM: 3500, descriptionHtml: '<p>Scenic forest ascent.</p>' }
      ],
      faqs: [
        { question: 'Is a guide included?', answerHtml: '<p>Yes, a licensed Sherpa guide is included.</p>' }
      ],
      recommendations: [],
      galleries: [],
      seo: {
        metaTitle: 'Sample Himalayan Ridge Trek — 10 Days',
        metaDescription: 'Scenic 10-day Himalayan ridge trek with certified Sherpa guides.',
        canonicalUrl: 'https://www.igloohimalayatreks.com/trek/sample-himalayan-trek'
      }
    };

    const html = renderCanonicalPackageHtml(samplePkg, { whatsappNumber: '9779860843980' });
    const result = validateTrekHtml(html);
    assert.equal(result.valid, true, `Validation errors: ${result.errors.join('; ')}`);
    assert.equal(checkTagBalance(html).length, 0);
  });

  it('catches pre-footer ordering and inline FAQ display:none violations', () => {
    const badHtml = `
      <html><head><link rel="canonical" href="https://example.com"><script type="application/ld+json">{}</script></head>
      <body>
        <div data-trek-details-wrapper data-trek-key="x">
          <div id="section-overview"></div><div id="section-itinerary"></div><div id="section-reviews"></div><div id="section-faqs">
            <div class="faq-category-content" style="display: none;"></div>
          </div>
          <div class="trek-sidebar-col"><div class="sidebar-booking-card"></div></div>
        </div>
        <section class="you-might-like-section"></section>
        <div id="inquiry-modal"></div>
      </body></html>
    `;
    const result = validateTrekHtml(badHtml);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('Pre-footer ordering violation')));
    assert.ok(result.errors.some((e) => e.includes('Rule 15 violation')));
  });

  it('verifies Gold Standard trek/everest-base-camp-trek/index.html has zero tag mismatches', () => {
    const ebcHtml = fs.readFileSync(path.join(ROOT_DIR, 'trek', 'everest-base-camp-trek', 'index.html'), 'utf8');
    const mismatches = checkTagBalance(ebcHtml);
    assert.equal(mismatches.length, 0);
    assert.equal(validateBlogHtml(fs.readFileSync(path.join(ROOT_DIR, 'blog', 'everest-base-camp-vs-annapurna-circuit', 'index.html'), 'utf8')).valid, true);
  });

  it('syncs all editable sections into existing tour and trek HTML while keeping AGENTS.md valid', () => {
    const { syncExistingPackageDom } = require('../src/services/publishService');

    const tourPath = path.join(ROOT_DIR, 'tour', 'one-day-kathmandu-city-tour', 'index.html');
    const rawTour = fs.readFileSync(tourPath, 'utf8');
    const syncedTour = syncExistingPackageDom(rawTour, {
      slug: 'one-day-kathmandu-city-tour',
      trekKey: 'one-day-kathmandu-city-tour',
      type: 'TOUR',
      title: 'Updated Kathmandu City Tour',
      durationDays: 1,
      maxAltitudeM: 1480,
      startingPriceUsd: 89,
      heroSummary: 'Updated sightseeing summary across five heritage sites.',
      tripFactsJson: [{ category: 'DURATION', value: '1 Full Day', subtitle: 'Private transport' }],
      highlightsJson: ['Highlight One Verified', 'Highlight Two Verified'],
      inclusionsJson: [{ title: 'Included Transport', text: 'Private AC vehicle all day.' }],
      exclusionsJson: [{ title: 'Lunch', text: 'Personal meals and drinks.' }],
      groupPricingJson: {
        intro: 'Request custom quote for your group size.',
        tiers: [{ label: '2-4 People', price: 'USD 89 / pp', note: 'Best Value' }],
        sidebarTiers: [{ label: '2-4 People', price: 'USD 89 / person' }],
        sidebarBullets: ['Private AC Car & Driver']
      },
      packingListJson: {
        intro: 'Bring light daypack.',
        categories: [{ title: 'Essentials', items: [{ label: 'Sun Hat', desc: 'UV protection', qty: '1 pc' }] }]
      },
      readBeforeBookJson: {
        title: 'Read Before You Book Updated',
        subtitle: 'Updated briefing intro.',
        items: [{ id: 'walk', title: 'Walking Access', contentHtml: '<p>Expect steps at Swayambhunath.</p>' }]
      },
      itineraryDays: [
        {
          dayNumber: 1,
          title: 'Five Heritage Sites Tour',
          subtitle: 'Full Day • 1,400 m',
          altitudeM: 1400,
          routeSummary: 'Durbar Square -> Patan',
          descriptionHtml: '<p>Full sightseeing route.</p>'
        }
      ],
      faqs: [{ category: 'GENERAL', question: 'Are entry fees included?', answerHtml: '<p>Yes, included.</p>' }],
      seo: { metaTitle: 'Updated Kathmandu City Tour — 1 Day', metaDescription: 'Updated SEO description.' }
    });

    const vTour = validateTrekHtml(syncedTour);
    assert.equal(vTour.valid, true, `Tour sync errors: ${vTour.errors.join('; ')}`);
    assert.equal(checkTagBalance(syncedTour).length, 0);
    assert.ok(syncedTour.includes('Updated Kathmandu City Tour'));
    assert.ok(syncedTour.includes('Highlight Two Verified'));
    assert.ok(syncedTour.includes('Included Transport'));
    assert.ok(syncedTour.includes('Private AC Car &amp; Driver') || syncedTour.includes('Private AC Car & Driver'));
    assert.ok(syncedTour.includes('Expect steps at Swayambhunath.'));
    assert.ok(syncedTour.includes('Are entry fees included?'));

    const ebcPath = path.join(ROOT_DIR, 'trek', 'everest-base-camp-trek', 'index.html');
    const rawEbc = fs.readFileSync(ebcPath, 'utf8');
    const syncedEbc = syncExistingPackageDom(rawEbc, {
      slug: 'everest-base-camp-trek',
      trekKey: 'everest_base_camp',
      type: 'TREK',
      title: 'Everest Base Camp Trek',
      durationDays: 14,
      maxAltitudeM: 5545,
      startingPriceUsd: 1499,
      highlightsJson: ['Reach Everest Base Camp at 5,364 m'],
      weatherProfileJson: {
        sectionTitle: 'Weather & Best Time Updated',
        seasonalTable: [{ season: 'Autumn', months: 'Sep-Nov', expect: 'Crisp mountain views' }]
      },
      seo: { metaTitle: 'Everest Base Camp Trek — 14 Days', metaDescription: 'Classic EBC trek.' }
    });
    const vEbc = validateTrekHtml(syncedEbc);
    assert.equal(vEbc.valid, true, `EBC sync errors: ${vEbc.errors.join('; ')}`);
    assert.ok(syncedEbc.includes('Weather &amp; Best Time Updated') || syncedEbc.includes('Weather & Best Time Updated'));

    // Verify div-wrapped overview + hero summary without itemprop="description" (e.g. Manaslu Circuit)
    const manasluRaw = fs.readFileSync(path.join(ROOT_DIR, 'trek', 'manaslu-circuit-trek', 'index.html'), 'utf8');
    const syncedManaslu = syncExistingPackageDom(manasluRaw, {
      slug: 'manaslu-circuit-trek',
      trekKey: 'manaslu',
      type: 'TREK',
      title: 'Manaslu Circuit Updated',
      durationDays: 14,
      maxAltitudeM: 5106,
      startingPriceUsd: 1190,
      heroSummary: 'Updated Manaslu hero summary matching SEO.',
      overviewHtml: '<p>Brand new Manaslu overview paragraph from CMS.</p>',
      seo: { metaTitle: 'Manaslu Circuit Updated — 14 Days', metaDescription: 'Updated Manaslu hero summary matching SEO.' }
    });
    assert.equal(checkTagBalance(syncedManaslu).length, 0);
    assert.ok(syncedManaslu.includes('Updated Manaslu hero summary matching SEO.'));
    assert.ok(syncedManaslu.includes('Brand new Manaslu overview paragraph from CMS.'));
    assert.ok(!syncedManaslu.includes('Our fourteen-day Manaslu Circuit Trek follows the Budhi Gandaki'), 'Old wrapped overview should be replaced');

    // Verify inline-grid includes/excludes (e.g. Gokyo Lakes) and #section-cost includes/excludes (e.g. Three Passes)
    const gokyoRaw = fs.readFileSync(path.join(ROOT_DIR, 'trek', 'gokyo-lakes-trek', 'index.html'), 'utf8');
    const syncedGokyo = syncExistingPackageDom(gokyoRaw, {
      slug: 'gokyo-lakes-trek',
      trekKey: 'gokyo',
      type: 'TREK',
      title: 'Gokyo Lakes Trek',
      durationDays: 12,
      startingPriceUsd: 1120,
      inclusionsJson: [{ title: 'Updated Gokyo Permit', text: 'Sagarmatha National Park permit included.' }],
      exclusionsJson: [{ title: 'Updated Gokyo Drinks', text: 'Personal bottled beverages excluded.' }]
    });
    assert.equal(checkTagBalance(syncedGokyo).length, 0);
    assert.ok(syncedGokyo.includes('Updated Gokyo Permit'));
    assert.ok(syncedGokyo.includes('Updated Gokyo Drinks'));

    const passesRaw = fs.readFileSync(path.join(ROOT_DIR, 'trek', 'everest-three-passes-trek', 'index.html'), 'utf8');
    const syncedPasses = syncExistingPackageDom(passesRaw, {
      slug: 'everest-three-passes-trek',
      trekKey: 'three_passes',
      type: 'TREK',
      title: 'Everest Three Passes Trek',
      durationDays: 21,
      startingPriceUsd: 1650,
      inclusionsJson: [{ title: 'Updated Three Passes Guide', text: 'Senior high-pass Sherpa guide.' }],
      exclusionsJson: [{ title: 'Updated Three Passes Insurance', text: 'Emergency rescue insurance.' }]
    });
    assert.equal(checkTagBalance(syncedPasses).length, 0);
    assert.ok(syncedPasses.includes('Updated Three Passes Guide'));
    assert.ok(syncedPasses.includes('Updated Three Passes Insurance'));

    // Verify extractOverview handles wrapped div overview on tour/upper-mustang-jeep-tour and trek/manaslu-circuit-trek
    const cheerio = require('cheerio');
    const { extractOverview } = require('../src/services/packageDomMapper');
    const jeepOv = extractOverview(cheerio.load(fs.readFileSync(path.join(ROOT_DIR, 'tour', 'upper-mustang-jeep-tour', 'index.html'), 'utf8')));
    assert.ok(jeepOv.overviewHtml && jeepOv.overviewHtml.includes('Upper Mustang Jeep Tour'), 'Expected Upper Mustang Jeep Tour overviewHtml to be extracted');

    // Verify Hero Bento slot mapping + Additional Gallery (.trek-gallery-extra-sources) sync in syncExistingPackageDom
    const syncedGalleryEbc = syncExistingPackageDom(rawEbc, {
      slug: 'everest-base-camp-trek',
      trekKey: 'ebc',
      type: 'TREK',
      title: 'Everest Base Camp Trek',
      durationDays: 14,
      startingPriceUsd: 1499,
      galleries: [
        { slot: 'HERO_MAIN', caption: 'Custom Main Caption', media: { legacyLocalPath: 'images/custom-main.webp', altText: 'Old Main Alt' } },
        { slot: 'HERO_TILE_2', caption: 'Custom Tile 2', media: { secureUrl: 'https://res.cloudinary.com/demo/image/upload/tile2.webp', altText: 'Tile 2 Alt' } },
        { slot: 'GALLERY', caption: 'Extra Glacier Photo', media: { legacyLocalPath: 'images/extra-glacier.webp', altText: 'Glacier Alt' } }
      ]
    });
    const $gal = cheerio.load(syncedGalleryEbc);
    assert.equal($gal('.trek-gallery-main img').first().attr('src'), '../../images/custom-main.webp');
    assert.equal($gal('.trek-gallery-main img').first().attr('alt'), 'Custom Main Caption');
    assert.equal($gal('.trek-gallery-sub img').eq(1).attr('src'), 'https://res.cloudinary.com/demo/image/upload/tile2.webp');
    assert.notEqual($gal('.trek-gallery-sub img').eq(0).attr('src'), 'https://res.cloudinary.com/demo/image/upload/tile2.webp');
    assert.equal($gal('.trek-gallery-extra-sources img').length, 1);
    assert.equal($gal('.trek-gallery-extra-sources img').first().attr('src'), '../../images/extra-glacier.webp');
    assert.equal(checkTagBalance(syncedGalleryEbc).length, 0);

    // Verify removing extra gallery photos removes .trek-gallery-extra-sources cleanly
    const syncedClearedExtra = syncExistingPackageDom(syncedGalleryEbc, {
      slug: 'everest-base-camp-trek',
      trekKey: 'ebc',
      type: 'TREK',
      title: 'Everest Base Camp Trek',
      durationDays: 14,
      startingPriceUsd: 1499,
      tagsJson: { galleryManaged: true },
      galleries: [
        { slot: 'HERO_MAIN', caption: 'Custom Main Caption', media: { legacyLocalPath: 'images/custom-main.webp' } }
      ]
    });
    const $cleared = cheerio.load(syncedClearedExtra);
    assert.equal($cleared('.trek-gallery-extra-sources').length, 0);
    assert.equal($cleared('.trek-gallery-collage').attr('data-cms-gallery'), 'managed');

    // Verify Hero & Additional Gallery video items render cleanly as <video> elements
    const syncedVideoEbc = syncExistingPackageDom(rawEbc, {
      slug: 'everest-base-camp-trek',
      trekKey: 'ebc',
      type: 'TREK',
      title: 'Everest Base Camp Trek',
      durationDays: 14,
      startingPriceUsd: 1499,
      tagsJson: { galleryManaged: true },
      galleries: [
        { slot: 'HERO_MAIN', caption: 'Main Summit Clip', media: { resourceType: 'VIDEO', legacyLocalPath: 'video/hero-himalayas-scenic.mp4' } },
        { slot: 'HERO_TILE_1', caption: 'Tile 1 Image', media: { resourceType: 'IMAGE', legacyLocalPath: 'images/custom-tile1.webp' } },
        { slot: 'GALLERY', caption: 'Extra Trail Video', media: { resourceType: 'VIDEO', secureUrl: 'https://res.cloudinary.com/demo/video/upload/trail.mp4' } }
      ]
    });
    const $vid = cheerio.load(syncedVideoEbc);
    assert.equal($vid('.trek-gallery-main video').length, 1);
    assert.equal($vid('.trek-gallery-main video').attr('src'), '../../video/hero-himalayas-scenic.mp4');
    assert.equal($vid('.trek-gallery-sub').eq(0).find('img').attr('src'), '../../images/custom-tile1.webp');
    assert.equal($vid('.trek-gallery-extra-sources video').length, 1);
    assert.equal($vid('.trek-gallery-extra-sources video').attr('src'), 'https://res.cloudinary.com/demo/video/upload/trail.mp4');
    assert.equal($vid('meta[property="og:image"]').attr('content'), 'https://www.igloohimalayatreks.com/images/custom-tile1.webp');
    assert.equal(checkTagBalance(syncedVideoEbc).length, 0);
    const manasluOv = extractOverview(cheerio.load(fs.readFileSync(path.join(ROOT_DIR, 'trek', 'manaslu-circuit-trek', 'index.html'), 'utf8')));
    assert.ok(manasluOv.overviewHtml && manasluOv.overviewHtml.includes('Budhi Gandaki'), 'Expected Manaslu overviewHtml to be extracted');
  });

  it('extracts and syncs all 9 sections of /everest-region-treks with zero tag mismatches', () => {
    const everestPath = path.join(ROOT_DIR, 'everest-region-treks', 'index.html');
    const rawEverest = fs.readFileSync(everestPath, 'utf8');
    const extracted = extractDestinationSections('everest-region-treks');

    assert.equal(extracted.hero.title, 'Everest Region Treks');
    assert.equal(extracted.filterSection.cards.length, 7);
    assert.equal(extracted.treksSection.cards.length, 15);
    assert.equal(extracted.compareSection.rows.length, 8);
    assert.equal(extracted.mapSection.legend.length, 3);
    assert.equal(extracted.experienceSection.cards.length, 6);
    assert.equal(extracted.guideSection.whyItems.length, 6);
    assert.equal(extracted.guideSection.seasons.length, 4);
    assert.equal(extracted.guideSection.altitudeItems.length, 5);
    assert.equal(extracted.travelInfoCards.length, 4);
    assert.equal(extracted.featureBanner.pillars.length, 4);
    assert.equal(extracted.faqSection.faqs.length, 8);
    assert.equal(extracted.otherRegionsSection.links.length, 6);
    assert.equal(extracted.inquiryModal.title, 'Plan Your Everest Expedition');

    const updatedSections = {
      ...extracted,
      hero: { ...extracted.hero, title: 'Everest Region Treks Updated', subtitle: 'Updated Khumbu hero intro.' },
      treksSection: {
        ...extracted.treksSection,
        cards: [{ ...extracted.treksSection.cards[0], title: 'Everest Base Camp Classic Updated', price: '$1,495' }]
      },
      faqSection: {
        ...extracted.faqSection,
        plannerHeading: 'Speak with an Everest Expert'
      }
    };

    const synced = syncDestinationHtml(rawEverest, {
      slug: 'everest-region-treks',
      name: 'Everest Region',
      summary: 'Updated Khumbu hero intro.',
      permitInfoJson: updatedSections,
      faqJson: [{ question: 'Updated Everest FAQ?', answer: 'Yes, updated answer.' }],
      seo: {
        metaTitle: 'Everest Region Treks Updated — Igloo Himalaya Treks',
        metaDescription: 'Updated Everest region meta description.'
      }
    });

    assert.equal(checkTagBalance(synced).length, 0);
    assert.ok(synced.includes('Everest Region Treks Updated'));
    assert.ok(synced.includes('Everest Base Camp Classic Updated'));
    assert.ok(synced.includes('$1,495'));
    assert.ok(synced.includes('Speak with an Everest Expert'));
    assert.ok(synced.includes('Updated Everest FAQ?'));
  });

  it('renders a canonical blog article with global header, bento footer, and zero validation errors', () => {
    const { renderBlogArticle } = require('../../components/blog/BlogArticleTemplate');
    const html = renderBlogArticle({
      slug: 'sample-blog-post',
      title: 'Sample Blog Post — Igloo Himalaya Treks',
      h1: 'Sample Blog Post',
      category: 'Trekking Guide',
      desc: 'Sample description',
      lead: 'Sample lead paragraph.',
      heroImg: 'images/hero-himalayas.webp',
      sections: [{ id: 'intro', h2: 'Introduction', content: '<p>Sample section body.</p>' }],
      faqs: [
        { category: 'general', q: 'How long is the trail?', a: 'Usually 12 to 14 days.' },
        { category: 'logistics', q: 'What permits are needed?', a: 'Restricted area and conservation permits.' }
      ]
    }, '../../');
    const res = validateBlogHtml(html);
    assert.equal(res.valid, true, `Blog validation errors: ${res.errors.join('; ')}`);
    assert.ok(html.includes('<footer class="himalayan-ref-footer'), 'Expected extracted global footer');
    assert.ok(html.includes('<header class="main-header'), 'Expected extracted global header');
    assert.ok(html.includes('class="faq-layout-container"'), 'Expected categorized FAQ section');
    assert.ok(html.includes('"@type": "FAQPage"'), 'Expected FAQPage JSON-LD schema');
  });

  it('treats ENOENT, EROFS, EACCES, and EPERM as read-only filesystem errors', () => {
    const { isReadOnlyFsError } = require('../src/services/publishService');
    for (const code of ['ENOENT', 'EROFS', 'EACCES', 'EPERM']) {
      assert.equal(isReadOnlyFsError({ code }), true, `Expected ${code} to be treated as read-only FS error`);
    }
    assert.equal(isReadOnlyFsError({ code: 'EINVAL' }), false);
    assert.equal(isReadOnlyFsError(null), false);
  });

  it('resolves package listing placement by category and upserts/removes cards cleanly without tag mismatches', () => {
    const {
      resolvePackageListingPlacement,
      upsertPackageCardInHtml,
      removePackageCardFromHtml
    } = require('../src/services/packageCatalogSync');

    const trekPlacement = resolvePackageListingPlacement({
      id: 9001,
      slug: 'new-alpine-luxury-trek',
      type: 'TREK',
      title: 'New Alpine Luxury Trek',
      durationDays: 11,
      maxAltitudeM: 4200,
      difficulty: 'MODERATE',
      startingPriceUsd: 1650,
      category: { slug: 'luxury-treks', name: 'Luxury Lodge & Heli Return Treks' },
      destination: { regionKey: 'everest', name: 'Everest Region' }
    });
    assert.equal(trekPlacement.listingPage, 'trekking');
    assert.equal(trekPlacement.filterCategory, 'luxury-heli');
    assert.equal(trekPlacement.regionKey, 'everest');

    const tourPlacement = resolvePackageListingPlacement({
      id: 9002,
      slug: 'pokhara-helicopter-tour',
      type: 'TREK', // even if type was left as TREK, tour category routes it to /nepal-tour-packages
      title: 'Pokhara Helicopter Tour',
      durationDays: 1,
      difficulty: 'EASY',
      startingPriceUsd: 550,
      category: { slug: 'helicopter-tours', name: 'Helicopter Tours' },
      destination: { regionKey: 'annapurna', name: 'Annapurna Region' }
    });
    assert.equal(tourPlacement.listingPage, 'tour');
    assert.equal(tourPlacement.filterCategory, 'heli');

    const trekRaw = fs.readFileSync(path.join(ROOT_DIR, 'nepal-trekking-packages', 'index.html'), 'utf8');
    const trekWithCard = upsertPackageCardInHtml(
      trekRaw,
      'trekking',
      { id: 9001, slug: 'new-alpine-luxury-trek', title: 'New Alpine Luxury Trek', durationDays: 11, startingPriceUsd: 1650 },
      trekPlacement,
      '../'
    );
    assert.ok(trekWithCard.includes('data-slug="new-alpine-luxury-trek"'));
    assert.equal(checkTagBalance(trekWithCard).length, 0);
    const trekRemoved = removePackageCardFromHtml(trekWithCard, 'trekking', 'new-alpine-luxury-trek');
    assert.ok(!trekRemoved.includes('data-slug="new-alpine-luxury-trek"'));
    assert.equal(checkTagBalance(trekRemoved).length, 0);

    const tourRaw = fs.readFileSync(path.join(ROOT_DIR, 'nepal-tour-packages', 'index.html'), 'utf8');
    const tourWithCard = upsertPackageCardInHtml(
      tourRaw,
      'tour',
      { id: 9002, slug: 'pokhara-helicopter-tour', title: 'Pokhara Helicopter Tour', durationDays: 1, startingPriceUsd: 550 },
      tourPlacement,
      '../'
    );
    assert.ok(tourWithCard.includes('data-slug="pokhara-helicopter-tour"'));
    assert.equal(checkTagBalance(tourWithCard).length, 0);
  });

  it('always builds a multi-point elevation chart profile even when only 1 itinerary day is provided', () => {
    const html = renderCanonicalPackageHtml({
      id: 9999,
      slug: 'single-day-alt-test',
      trekKey: 'single-day-alt-test',
      type: 'TOUR',
      title: 'Pokhara Sunrise Test',
      durationDays: 3,
      maxAltitudeM: 1600,
      startingPriceUsd: 395,
      heroSummary: 'Three-day Pokhara sunrise cultural tour.',
      highlightsJson: ['Sarangkot sunrise view'],
      itineraryDays: [
        { dayNumber: 1, title: 'Pokhara Arrival & Phewa Lake', altitudeM: 820, descriptionHtml: '<p>Arrival.</p>' }
      ],
      faqs: [{ category: 'GENERAL', question: 'Included?', answerHtml: '<p>Yes.</p>' }],
      recommendations: [],
      galleries: [],
      seo: { metaTitle: 'Pokhara Sunrise Test — 3 Days', metaDescription: 'Test description.' }
    }, {});

    const match = html.match(/window\.__CMS_ALTITUDE_PROFILE__\s*=\s*(\{[\s\S]*?\});/);
    assert.ok(match, 'Expected __CMS_ALTITUDE_PROFILE__ runtime script in rendered HTML');
    const profile = JSON.parse(match[1]);
    assert.ok(Array.isArray(profile.points) && profile.points.length >= 3, `Expected >= 3 points, got ${profile.points.length}`);
    assert.equal(Math.max(...profile.points.map((p) => p.altitudeM)), 1600);
  });

  it('extracts standalone blog HTML sections, FAQs, and quick answers without mangling relative image paths', () => {
    const { extractBlogArticleFromHtml } = require('../scripts/import_existing_content');
    const { renderBlogArticle } = require('../../components/blog/BlogArticleTemplate');
    const sampleHtml = fs.readFileSync(path.join(ROOT_DIR, 'blog', 'everest-base-camp-trek-cost', 'index.html'), 'utf8');
    const parsed = extractBlogArticleFromHtml(sampleHtml, 'everest-base-camp-trek-cost');

    assert.ok(parsed.sectionsJson.length >= 10, `Expected >= 10 sections, got ${parsed.sectionsJson.length}`);
    assert.ok(parsed.faqJson.length >= 4, `Expected >= 4 extracted FAQs, got ${parsed.faqJson.length}`);
    assert.ok(parsed.quickAnswerJson && parsed.quickAnswerJson.content.length > 50);
    assert.ok(parsed.wordCount > 1000);

    const rerendered = renderBlogArticle({
      slug: parsed.slug,
      title: parsed.title,
      h1: parsed.h1,
      breadcrumbTitle: parsed.breadcrumbTitle,
      category: parsed.catName,
      desc: parsed.desc || '',
      lead: parsed.lead,
      quickAnswerTitle: parsed.quickAnswerJson.title,
      quickAnswerContent: parsed.quickAnswerJson.content,
      quickAnswerCtaText: parsed.quickAnswerJson.ctaText,
      heroImg: parsed.heroImgRaw || 'images/everest-base-camp-trek-cost.webp',
      heroAlt: parsed.heroAlt,
      heroCaption: parsed.heroCaption || '',
      sections: parsed.sectionsJson,
      faqs: parsed.faqJson
    }, '../../');

    assert.ok(!rerendered.includes('../../../images/'), 'Did not expect ../../../images/ path mangling');
    assert.equal(checkTagBalance(rerendered).length, 0);

    // Ensure <details class="faq-item"> fallback sections auto-upgrade to categorized .faq-layout-container
    const upgradedFromDetails = renderBlogArticle({
      slug: 'details-faq-upgrade-test',
      title: 'Details Upgrade Test',
      h1: 'Details Upgrade Test',
      category: 'Trekking Guides',
      desc: 'Test',
      lead: 'Lead copy.',
      heroImg: 'images/hero-himalayas.webp',
      sections: [
        { id: 'overview', h2: 'Overview', content: '<p>Trail overview.</p>' },
        {
          id: 'frequently-asked-questions',
          h2: 'Frequently Asked Questions',
          content: '<details class="faq-item"><summary>Do I need a guide?</summary><p>Yes, recommended.</p></details><details class="faq-item"><summary>How many days?</summary><p>5 days.</p></details>'
        }
      ]
    }, '../../');
    assert.ok(upgradedFromDetails.includes('class="faq-layout-container"'));
    assert.ok(!upgradedFromDetails.includes('<details class="faq-item">'));
    assert.equal(checkTagBalance(upgradedFromDetails).length, 0);

    // Ensure unhydrated DB rows self-heal from bundled articles / static HTML
    const { enrichBlogPostFromBundle } = require('../src/services/publishService');
    const healedKathmandu = enrichBlogPostFromBundle({ slug: 'best-hiking-places-near-kathmandu', h1: 'Kathmandu Hikes', faqJson: null });
    assert.ok(Array.isArray(healedKathmandu.faqJson) && healedKathmandu.faqJson.length >= 4);
    const healedEbcCost = enrichBlogPostFromBundle({ slug: 'everest-base-camp-trek-cost', h1: 'EBC Cost', sectionsJson: null, faqJson: null });
    assert.ok(Array.isArray(healedEbcCost.sectionsJson) && healedEbcCost.sectionsJson.length >= 10);
    assert.ok(Array.isArray(healedEbcCost.faqJson) && healedEbcCost.faqJson.length >= 4);
  });

  it('extracts and syncs all current index.html homepage sections with zero tag mismatches', () => {
    const { extractHomePageSections, syncHomePageDom } = require('../src/services/homePageSync');
    const rawHome = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const sec = extractHomePageSections(rawHome);

    assert.ok(sec.hero && sec.hero.titleMain.includes('Authentic'));
    assert.equal(sec.hero.tickerItems.length, 6);
    assert.equal(sec.hero.proofAvatars.length, 4);
    assert.equal(sec.milestones.cards.length, 5);
    assert.equal(sec.bestSelling.cards.length, 6);
    assert.equal(sec.shortTreks.cards.length, 8);
    assert.equal(sec.peakClimbing.cards.length, 8);
    assert.equal(sec.tourPackages.cards.length, 8);
    assert.equal(sec.reviews.videoReviews.length, 8);
    assert.equal(sec.reviews.customerReviews.length, 6);
    assert.equal(sec.howItWorks.steps.length, 5);
    assert.equal(sec.whyUs.cards.length, 8);
    assert.equal(sec.resources.webinars.length, 6);
    assert.ok(sec.resources.featuredBlog && sec.resources.featuredBlog.title);
    assert.equal(sec.resources.blogItems.length, 3);
    assert.equal(sec.team.cards.length, 5);
    assert.ok(sec.team.cards[0].imageUrl.includes('surya-lama.webp'));
    assert.equal(sec.faqs.categories.length, 4);
    assert.equal(sec.associated.logos.length, 8);

    const updated = {
      ...sec,
      bestSelling: {
        ...sec.bestSelling,
        title: 'Best Selling Packages Updated',
        cards: [{ ...sec.bestSelling.cards[0], title: 'Everest Base Camp Updated - 14 Days', price: 'US$ 1499' }]
      },
      howItWorks: {
        ...sec.howItWorks,
        steps: [
          { ...sec.howItWorks.steps[0], title: 'Pick Your Himalayan Route', pill: 'Pick Your Route' },
          ...sec.howItWorks.steps.slice(1)
        ]
      },
      team: {
        ...sec.team,
        cards: [
          { ...sec.team.cards[0], imageUrl: 'images/surya-lama-updated.webp' },
          ...sec.team.cards.slice(1)
        ]
      }
    };

    const synced = syncHomePageDom(rawHome, {
      slug: 'home',
      title: 'Igloo Himalaya Treks',
      sectionsJson: updated,
      seo: { metaTitle: 'Igloo Himalaya Treks — Updated Home Test', metaDescription: 'Updated home meta desc.' }
    });

    assert.equal(checkTagBalance(synced).length, 0);
    assert.ok(synced.includes('Best Selling Packages Updated'));
    assert.ok(synced.includes('Everest Base Camp Updated - 14 Days'));
    assert.ok(synced.includes('US$ 1499'));
    assert.ok(synced.includes('Pick Your Himalayan Route'));
    assert.ok(synced.includes('data-bg="images/surya-lama-updated.webp"'));
    assert.ok(synced.includes('Igloo Himalaya Treks — Updated Home Test'));
  });

  it('updates homepage hero background (desktop/mobile posters, video mode, and repeated edits) cleanly', () => {
    const { extractHomePageSections, syncHomePageDom } = require('../src/services/homePageSync');
    const rawHome = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const sec = extractHomePageSections(rawHome);

    // 1. Switch to static image background with custom desktop & mobile images
    const imageModeHtml = syncHomePageDom(rawHome, {
      slug: 'home',
      title: 'Igloo Himalaya Treks',
      sectionsJson: {
        ...sec,
        hero: {
          ...sec.hero,
          bgMode: 'image',
          posterUrl: '/images/custom-desktop-bg.webp',
          mobilePosterUrl: '/images/custom-mobile-bg.webp',
          videoUrl: ''
        }
      }
    });

    assert.equal(checkTagBalance(imageModeHtml).length, 0);
    assert.ok(imageModeHtml.includes('id="cms-hero-bg-style"'));
    assert.ok(imageModeHtml.includes("url('images/custom-desktop-bg.webp') !important"));
    assert.ok(imageModeHtml.includes("url('images/custom-mobile-bg.webp') !important"));
    assert.ok(imageModeHtml.includes('--hero-bg-desktop: url(\'images/custom-desktop-bg.webp\')'));
    assert.ok(imageModeHtml.includes('--hero-bg-mobile: url(\'images/custom-mobile-bg.webp\')'));
    assert.ok(imageModeHtml.includes('data-bg-mode="image"'));
    assert.ok(imageModeHtml.includes('data-video-src=""'));

    const reExtracted = extractHomePageSections(imageModeHtml);
    assert.equal(reExtracted.hero.bgMode, 'image');
    assert.equal(reExtracted.hero.posterUrl, 'images/custom-desktop-bg.webp');
    assert.equal(reExtracted.hero.mobilePosterUrl, 'images/custom-mobile-bg.webp');
    assert.equal(reExtracted.hero.videoUrl, '');

    // 2. Second edit on already-synced HTML -> switch back to video mode with new URLs
    const secondEditHtml = syncHomePageDom(imageModeHtml, {
      slug: 'home',
      title: 'Igloo Himalaya Treks',
      sectionsJson: {
        ...reExtracted,
        hero: {
          ...reExtracted.hero,
          bgMode: 'video',
          posterUrl: 'https://res.cloudinary.com/demo/image/upload/hero2.webp',
          mobilePosterUrl: 'images/second-mobile-bg.webp',
          videoUrl: 'https://res.cloudinary.com/demo/video/upload/hero2.mp4'
        }
      }
    });

    assert.equal(checkTagBalance(secondEditHtml).length, 0);
    assert.ok(!secondEditHtml.includes('custom-desktop-bg.webp'));
    assert.ok(!secondEditHtml.includes('custom-mobile-bg.webp'));
    assert.ok(secondEditHtml.includes('https://res.cloudinary.com/demo/image/upload/hero2.webp'));
    assert.ok(secondEditHtml.includes('images/second-mobile-bg.webp'));
    assert.ok(secondEditHtml.includes('data-bg-mode="video"'));
    assert.ok(secondEditHtml.includes('data-video-src="https://res.cloudinary.com/demo/video/upload/hero2.mp4"'));
  });

  it('preserves homepage review video sources and multi-segment relative links on syncHomePageDom', () => {
    const { extractHomePageSections, syncHomePageDom } = require('../src/services/homePageSync');
    const rawHome = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const sec = extractHomePageSections(rawHome);

    const synced = syncHomePageDom(rawHome, {
      slug: 'home',
      title: 'Igloo Himalaya Treks',
      sectionsJson: {
        ...sec,
        bestSelling: {
          ...sec.bestSelling,
          cards: [
            { ...sec.bestSelling.cards[0], href: 'trek/everest-base-camp-trek/' },
            ...sec.bestSelling.cards.slice(1)
          ]
        },
        reviews: {
          ...sec.reviews,
          ctaHref: 'reviews.html#verified-reviews',
          videoReviews: [
            {
              ...sec.reviews.videoReviews[0],
              videoSrc: '/video/uploads/custom-trekker-review.mp4'
            },
            {
              ...sec.reviews.videoReviews[1],
              videoSrc: 'https://res.cloudinary.com/demo/video/upload/trekker2.mp4'
            },
            {
              ...sec.reviews.videoReviews[2],
              videoSrc: 'javascript:alert(1)'
            },
            ...sec.reviews.videoReviews.slice(3)
          ]
        }
      }
    });

    assert.equal(checkTagBalance(synced).length, 0);
    assert.ok(synced.includes('data-video-src="video/uploads/custom-trekker-review.mp4"'));
    assert.ok(synced.includes('data-video-src="https://res.cloudinary.com/demo/video/upload/trekker2.mp4"'));
    assert.ok(!synced.includes('javascript:alert(1)'));
    assert.ok(synced.includes('href="trek/everest-base-camp-trek/"'));
    assert.ok(synced.includes('href="reviews.html#verified-reviews"'));
  });
});
