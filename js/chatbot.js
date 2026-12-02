/**
 * Igloo Himalaya Treks — Client-Side Trail Assistant Chatbot
 * Pure browser-side (no backend required). Positioned at bottom-right corner.
 */
(function () {
  'use strict';

  if (window.__iglooChatbotInitialized) return;
  window.__iglooChatbotInitialized = true;

  var STORAGE_KEY = 'igloo_chatbot_history_v1';
  var STATE_KEY = 'igloo_chatbot_open_v1';
  var DISMISS_BADGE_KEY = 'igloo_chatbot_badge_seen_v1';

  // Resolve site root URL from this script's src so links work at any URL depth
  function resolveSiteRoot() {
    try {
      var scripts = document.querySelectorAll('script[src*="chatbot.js"]');
      var src = scripts.length ? scripts[scripts.length - 1].src : '';
      if (src) {
        return src.replace(/js\/chatbot\.js(?:\?.*)?$/i, '');
      }
    } catch (_err) {
      // Fallback below
    }
    return window.location.origin + '/';
  }

  var SITE_ROOT = resolveSiteRoot();

  function siteUrl(relPath) {
    if (!relPath) return SITE_ROOT;
    if (/^https?:\/\//i.test(relPath)) return relPath;
    return SITE_ROOT + relPath.replace(/^\/+/, '');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getCurrentPageContext() {
    var path = window.location.pathname || '';
    var h1 = document.querySelector('h1');
    var title = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
    var isTrek = /\/trek\//i.test(path) || Boolean(document.querySelector('[data-trek-details-wrapper]'));
    var isTour = /\/tour\//i.test(path);
    return { path: path, title: title, isTrek: isTrek, isTour: isTour };
  }

  var QUICK_CHIPS = [
    { label: 'Popular Treks & Prices', query: 'popular treks and prices' },
    { label: 'Best Trekking Season', query: 'best season to trek in nepal' },
    { label: 'Permits & Visa', query: 'permits and nepal visa' },
    { label: 'Beginner Friendly Treks', query: 'best treks for beginners' },
    { label: 'Altitude & Safety', query: 'altitude sickness and safety' },
    { label: 'Contact & WhatsApp', query: 'contact whatsapp office' }
  ];

  var TREK_CATALOG = [
    {
      keys: ['everest base camp', 'ebc', 'kala patthar', 'khumbu'],
      name: 'Everest Base Camp Trek',
      days: '14 Days',
      price: '$1,445',
      maxAlt: '5,545 m (Kala Patthar)',
      difficulty: 'Challenging',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/everest-base-camp-trek/',
      summary: 'Iconic Sherpa trail from Lukla via Namche Bazaar & Tengboche to EBC (5,364m) and Kala Patthar.'
    },
    {
      keys: ['everest three passes', 'three passes', 'kongma la', '3 passes'],
      name: 'Everest Three Passes Trek',
      days: '21 Days',
      price: '$2,145',
      maxAlt: '5,550 m',
      difficulty: 'Challenging',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/everest-three-passes-trek/',
      summary: 'Ultimate Khumbu circuit crossing Kongma La, Cho La, and Renjo La passes plus EBC and Gokyo Lakes.'
    },
    {
      keys: ['gokyo', 'cho la', 'renjo la'],
      name: 'Gokyo Lakes Trek',
      days: '12 Days',
      price: '$1,290',
      maxAlt: '5,357 m (Gokyo Ri)',
      difficulty: 'Moderate–Challenging',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/gokyo-lakes-trek/',
      summary: 'Turquoise alpine lakes, Ngozumpa Glacier, and panoramic Everest views from Gokyo Ri.'
    },
    {
      keys: ['annapurna base camp', 'abc', 'sanctuary'],
      name: 'Annapurna Base Camp Trek',
      days: '11 Days',
      price: '$980',
      maxAlt: '4,130 m',
      difficulty: 'Moderate',
      season: 'Mar–May, Sep–Nov & Winter',
      slug: 'trek/annapurna-base-camp-trek/',
      summary: 'Walk through rhododendron forests into the Annapurna Sanctuary amphitheater with Jhinu hot springs.'
    },
    {
      keys: ['annapurna circuit', 'thorong la', 'tilicho'],
      name: 'Annapurna Circuit Trek',
      days: '14 Days',
      price: '$1,000',
      maxAlt: '5,416 m (Thorong La)',
      difficulty: 'Challenging',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/annapurna-circuit-trek/',
      summary: 'Cross dramatic Thorong La Pass from lush Marsyangdi Valley into Mustang and sacred Muktinath.'
    },
    {
      keys: ['mardi himal', 'mardi', 'fishtail'],
      name: 'Mardi Himal Trek',
      days: '8 Days',
      price: '$650',
      maxAlt: '4,500 m',
      difficulty: 'Moderate',
      season: 'Mar–May, Sep–Dec',
      slug: 'trek/mardi-himal-trek/',
      summary: 'Quiet high-ridge trail near Pokhara with close-up views of Machhapuchhre (Fishtail) and Annapurna South.'
    },
    {
      keys: ['poon hill', 'ghorepani'],
      name: 'Ghorepani Poon Hill Trek',
      days: '9 Days',
      price: '$690',
      maxAlt: '3,210 m',
      difficulty: 'Easy–Moderate',
      season: 'Year-round (best Mar–May, Sep–Dec)',
      slug: 'trek/ghorepani-poon-hill-trek/',
      summary: 'Classic family- and beginner-friendly sunrise trek overlooking Dhaulagiri and Annapurna ranges.'
    },
    {
      keys: ['manaslu', 'larkya', 'larke la'],
      name: 'Manaslu Circuit Trek',
      days: '15 Days',
      price: '$1,250',
      maxAlt: '5,106 m (Larkya La)',
      difficulty: 'Challenging',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/manaslu-circuit-trek/',
      summary: 'Remote restricted-area circuit around Mt. Manaslu (8,163m) rich in Tibetan Buddhist culture.'
    },
    {
      keys: ['tsum valley', 'mu gompa'],
      name: 'Tsum Valley Trek',
      days: '14 Days',
      price: '$795',
      maxAlt: '3,700 m',
      difficulty: 'Moderate',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/tsum-valley-trek/',
      summary: 'Sacred hidden valley of happiness in Gorkha featuring ancient Mu Gompa monastery.'
    },
    {
      keys: ['langtang', 'kyanjin'],
      name: 'Langtang Valley Trek',
      days: '9 Days',
      price: '$750',
      maxAlt: '3,870 m (Kyanjin) / 4,984 m (Tserko Ri)',
      difficulty: 'Moderate',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/langtang-valley-trek/',
      summary: 'Scenic valley of glaciers just north of Kathmandu with Tamang heritage and yak cheese farms.'
    },
    {
      keys: ['gosaikunda', 'gosainkunda'],
      name: 'Gosaikunda Trek',
      days: '6 Days',
      price: '$315',
      maxAlt: '4,380 m',
      difficulty: 'Moderate',
      season: 'Mar–May & Sep–Nov',
      slug: 'trek/gosaikunda-trek/',
      summary: 'Short alpine pilgrimage to sacred Gosaikunda Lake with sweeping Ganesh & Langtang Himal views.'
    }
  ];

  function getBotReply(rawInput) {
    var q = (rawInput || '').toLowerCase().trim();
    if (!q) return null;

    // 1. Greetings
    if (/^(hi|hello|hey|namaste|namaskar|good morning|good afternoon|good evening|hola|yo)[\s!.,?]*$/i.test(q) || /\bnamaste\b/.test(q)) {
      return {
        text: 'Namaste! Welcome to Igloo Himalaya Treks. I can help you compare Nepal treks, check prices & durations, pick the best season, review permit rules, or connect you with our Kathmandu team.',
        chips: ['Popular Treks & Prices', 'Best Trekking Season', 'Beginner Friendly Treks', 'Contact & WhatsApp']
      };
    }

    // 2. Thanks / Bye
    if (/^(thanks|thank you|thx|cheers|bye|goodbye|see ya)[\s!.,?]*$/i.test(q)) {
      return {
        text: 'You are most welcome! Whenever you are ready to plan your Himalayan adventure, you can chat with us on WhatsApp or open the quick inquiry form.',
        actions: [
          { type: 'inquiry', label: 'Plan Custom Trip' },
          { type: 'link', label: 'WhatsApp Us', href: 'https://wa.me/9779860843980?text=Hello%20Igloo%20Himalaya%20Treks%2C%20I%20would%20like%20help%20planning%20a%20trek.', external: true }
        ]
      };
    }

    // 3. Everest vs Annapurna comparison
    if ((q.includes('everest') && q.includes('annapurna')) || q.includes('vs') || q.includes('compare')) {
      return {
        text: '<strong>Everest Base Camp (14d, from $1,445)</strong> goes up to 5,545m via a Lukla flight with dramatic Sherpa culture and 8,000m giants.<br><br><strong>Annapurna Base Camp (11d, from $980)</strong> reaches 4,130m by road/trail from Pokhara with lush forests, hot springs, and lower altitude risk.<br><br><em>Short on time?</em> Try <strong>Mardi Himal (8d, $650)</strong> or <strong>Langtang Valley (9d, $750)</strong>.',
        actions: [
          { type: 'link', label: 'View Everest Base Camp', href: siteUrl('trek/everest-base-camp-trek/') },
          { type: 'link', label: 'View Annapurna Base Camp', href: siteUrl('trek/annapurna-base-camp-trek/') }
        ],
        chips: ['Best Trekking Season', 'Beginner Friendly Treks']
      };
    }

    // 4. Specific Trek Match
    for (var i = 0; i < TREK_CATALOG.length; i++) {
      var trek = TREK_CATALOG[i];
      var matched = trek.keys.some(function (k) { return q.indexOf(k) !== -1; });
      if (matched) {
        return {
          text: '<strong>' + escapeHtml(trek.name) + '</strong><br>' +
            '• Duration: <strong>' + escapeHtml(trek.days) + '</strong><br>' +
            '• Starting From: <strong>' + escapeHtml(trek.price) + '</strong><br>' +
            '• Max Altitude: <strong>' + escapeHtml(trek.maxAlt) + '</strong><br>' +
            '• Difficulty: ' + escapeHtml(trek.difficulty) + ' | Best: ' + escapeHtml(trek.season) + '<br><br>' +
            escapeHtml(trek.summary),
          actions: [
            { type: 'link', label: 'View Full Itinerary', href: siteUrl(trek.slug) },
            { type: 'inquiry', label: 'Inquire Now', trekTitle: trek.name }
          ],
          chips: ['What is included in price?', 'Permits & Visa', 'Best Trekking Season']
        };
      }
    }

    // 5. Contact / WhatsApp / Human / Office
    if (/contact|whatsapp|phone|call|email|mail|office|kathmandu|address|human|agent|talk|speak|representative/.test(q)) {
      return {
        text: 'You can reach our Kathmandu team anytime:<br>' +
          '• <strong>Phone / WhatsApp (24/7):</strong> +977 9860843980<br>' +
          '• <strong>Email:</strong> info@igloohimalayatreks.com<br>' +
          '• <strong>Office:</strong> Aja Swan Marg, Geetanjali Chowk, Ward 16, Kathmandu (Sun–Fri, 9 AM–7 PM NPT)',
        actions: [
          { type: 'link', label: 'Chat on WhatsApp', href: 'https://wa.me/9779860843980?text=Hello%20Igloo%20Himalaya%20Treks%2C%20I%20have%20a%20question%20about%20trekking%20in%20Nepal.', external: true },
          { type: 'inquiry', label: 'Open Inquiry Form' },
          { type: 'link', label: 'Contact Page', href: siteUrl('contact.html') }
        ]
      };
    }

    // 6. Popular Treks & Prices / Packages / Budget
    if (/popular|trek|package|price|cost|budget|cheap|how much|list|options|recommend/.test(q)) {
      return {
        text: 'Here are our most popular Nepal treks (starting rates):<br>' +
          '• <strong>Gosaikunda Trek (6d):</strong> $315<br>' +
          '• <strong>Mardi Himal Trek (8d):</strong> $650<br>' +
          '• <strong>Langtang Valley Trek (9d):</strong> $750<br>' +
          '• <strong>Annapurna Base Camp (11d):</strong> $980<br>' +
          '• <strong>Annapurna Circuit (14d):</strong> $1,000<br>' +
          '• <strong>Manaslu Circuit (15d):</strong> $1,250<br>' +
          '• <strong>Everest Base Camp (14d):</strong> $1,445',
        actions: [
          { type: 'link', label: 'Browse All Treks', href: siteUrl('nepal-trekking-packages/') },
          { type: 'inquiry', label: 'Get Custom Quote' }
        ],
        chips: ['Everest vs Annapurna', 'What is included in price?', 'Beginner Friendly Treks']
      };
    }

    // 7. Best Season / Weather / Month
    if (/season|weather|when|month|spring|autumn|winter|monsoon|rain|snow|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/.test(q)) {
      return {
        text: '<strong>Best Trekking Seasons in Nepal:</strong><br>' +
          '• <strong>Autumn (Sep–Nov):</strong> Peak clarity, crisp skies, comfortable daytime temperatures.<br>' +
          '• <strong>Spring (Mar–May):</strong> Blooming rhododendrons, warmer trails, great mountain visibility.<br>' +
          '• <strong>Winter (Dec–Feb):</strong> Clear skies & quiet trails; ideal for lower routes like Poon Hill, Langtang, Mardi Himal, or ABC.<br>' +
          '• <strong>Monsoon (Jun–Aug):</strong> Lush green valleys; best in rain-shadow regions like Upper Mustang & Nar Phu.',
        chips: ['Popular Treks & Prices', 'Packing & Gear Tips', 'Permits & Visa']
      };
    }

    // 8. Permits, Restricted Areas & Visa
    if (/permit|visa|tims|acap|sagarmatha|restricted|passport|entry|document/.test(q)) {
      return {
        text: '<strong>Permits & Nepal Visa Basics:</strong><br>' +
          '• <strong>Nepal Tourist Visa:</strong> Available on arrival at Kathmandu Airport (15d $30, 30d $50, 90d $125) — carry passport (6+ months validity).<br>' +
          '• <strong>Standard Treks:</strong> Require National Park / Conservation fees (e.g., Sagarmatha, ACAP, Langtang) & TIMS/local entry permits.<br>' +
          '• <strong>Restricted Regions (Manaslu, Tsum, Upper Mustang, Dolpo):</strong> Require a Special Restricted Area Permit + licensed guide (min. 2 trekkers).<br>' +
          '<em>Igloo Himalaya Treks arranges all required permits before your trek starts.</em>',
        actions: [
          { type: 'link', label: 'Nepal Visa Guide', href: siteUrl('nepal-visa/') },
          { type: 'inquiry', label: 'Ask About Permits' }
        ]
      };
    }

    // 9. Beginner / Fitness / Difficulty / Short Treks
    if (/beginner|easy|first time|fit|fitness|hard|difficult|short|family|age|kids/.test(q)) {
      return {
        text: '<strong>Best Treks for Beginners & First-Timers:</strong><br>' +
          '• <strong>Ghorepani Poon Hill (9d, max 3,210m):</strong> Gentle pace, cozy lodges, iconic sunrise.<br>' +
          '• <strong>Mardi Himal Ridge (8d, max 4,500m):</strong> Short & scenic with close Machhapuchhre views.<br>' +
          '• <strong>Langtang Valley (9d, max 3,870m):</strong> No domestic flight needed, rich Tamang culture.<br>' +
          '• <strong>Everest View Trek (7d):</strong> Experience Namche Bazaar & Everest panoramas without going to Base Camp.<br>' +
          'Tip: Light cardio (jogging, cycling, stair climbing) 4–6 weeks before departure makes a huge difference!',
        actions: [
          { type: 'link', label: 'Explore All Treks', href: siteUrl('nepal-trekking-packages/') },
          { type: 'inquiry', label: 'Get Tailored Advice' }
        ]
      };
    }

    // 10. Altitude Sickness / Safety / Insurance
    if (/altitude|ams|sick|sickness|diamox|acclimat|safety|safe|insur|rescue|helicopt|oximeter|oxygen|medical/.test(q)) {
      return {
        text: '<strong>Altitude & Mountain Safety:</strong><br>' +
          '• Above 3,000m, gradual ascent and dedicated acclimatization days (e.g., Namche Bazaar & Dingboche) are key.<br>' +
          '• Our licensed local guides carry pulse oximeters, first-aid kits, and monitor daily hydration & symptoms.<br>' +
          '• <strong>Travel Insurance:</strong> Mandatory for high-altitude treks — make sure your policy explicitly covers emergency helicopter evacuation up to 6,000m.',
        actions: [
          { type: 'link', label: 'Travel Insurance Info', href: siteUrl('travel-insurance/') },
          { type: 'link', label: 'Medical Kit Guide', href: siteUrl('recommended-medical-kit/') }
        ]
      };
    }

    // 11. Packing / Gear / Equipment
    if (/pack|gear|equip|cloth|boot|jacket|sleeping|bag|pole|rent|luggage|weight|porter/.test(q)) {
      return {
        text: '<strong>Essential Trekking Gear & Porter Allowance:</strong><br>' +
          '• Layering system: moisture-wicking base layers, warm fleece, down jacket, waterproof shell, broken-in trekking boots, headlamp, sun hat & sunglasses.<br>' +
          '• We provide sleeping bags/down jackets on request, or you can easily rent/buy quality gear in Thamel, Kathmandu.<br>' +
          '• Domestic Lukla flights typically allow 10 kg checked duffel + 5 kg daypack.',
        actions: [
          { type: 'link', label: 'Full Equipment Checklist', href: siteUrl('equipment-checklist/') }
        ]
      };
    }

    // 12. Inclusions / Booking / Guide / Porter / Solo / Private / Custom
    if (/includ|exclud|book|reserv|deposit|pay|custom|private|solo|group|guide|porter|food|meal|teahouse|lodge|wifi|shower/.test(q)) {
      return {
        text: '<strong>What Is Typically Included & Booking Info:</strong><br>' +
          '• Airport transfers, Kathmandu hotel nights (per package), ground transport/domestic flights (where specified), licensed English-speaking guide, porters (usually 1 porter per 2 trekkers), all trekking permits, teahouse lodging, and full board meals on trail.<br>' +
          '• <strong>Private & Custom Trips:</strong> Yes! Solo trekkers, couples, and private groups can customize dates and pace anytime.',
        actions: [
          { type: 'inquiry', label: 'Request Custom Trip' },
          { type: 'link', label: 'Build Custom Plan', href: siteUrl('custom-plan.html') }
        ]
      };
    }

    // 13. Peak Climbing & Cultural Tours
    if (/peak|climb|island peak|mera|lobuche|tour|pokhara|chitwan|kathmandu tour|safari|heli/.test(q)) {
      return {
        text: 'Alongside teahouse treks, we also organize <strong>Peak Climbing</strong> (Island Peak, Mera Peak, Lobuche East) and <strong>Nepal Cultural & Wildlife Tours</strong> (Kathmandu, Pokhara, Chitwan, Lumbini).',
        actions: [
          { type: 'link', label: 'Peak Climbing', href: siteUrl('peak-climbing-nepal/') },
          { type: 'link', label: 'Nepal Tour Packages', href: siteUrl('nepal-tour-packages/') }
        ]
      };
    }

    // Fallback
    return {
      text: 'I am a quick offline trail assistant, so I might not have caught all details of "<em>' + escapeHtml(rawInput) + '</em>". Try one of the quick topics below, or chat directly with our Kathmandu experts!',
      chips: ['Popular Treks & Prices', 'Best Trekking Season', 'Permits & Visa', 'Altitude & Safety', 'Contact & WhatsApp'],
      actions: [
        { type: 'inquiry', label: 'Ask Our Guides' },
        { type: 'link', label: 'WhatsApp (+977 9860843980)', href: 'https://wa.me/9779860843980?text=Hello%20Igloo%20Himalaya%20Treks%2C%20I%20have%20a%20question.', external: true }
      ]
    };
  }

  function injectStyles() {
    if (document.getElementById('igloo-chatbot-style')) return;
    var style = document.createElement('style');
    style.id = 'igloo-chatbot-style';
    style.textContent = [
      '.igloo-bot-root{position:fixed;right:24px;bottom:24px;left:auto;z-index:990;display:flex;flex-direction:column;align-items:flex-end;gap:10px;font-family:var(--font-body,"Inter",-apple-system,BlinkMacSystemFont,sans-serif);color:#1E293B;}',
      '.igloo-bot-wa-btn{display:flex;align-items:center;justify-content:center;width:52px;height:52px;padding:0;margin:0;line-height:0;flex-shrink:0;border:none;border-radius:50%;background:#25D366;color:#FFFFFF;text-decoration:none;box-shadow:0 6px 18px rgba(37,211,102,0.36);cursor:pointer;transition:transform 0.2s ease,box-shadow 0.2s ease,background 0.2s ease,opacity 0.2s ease,visibility 0.2s ease;position:relative;}',
      '.igloo-bot-wa-btn:hover{transform:translateY(-2px) scale(1.04);background:#20BD5A;box-shadow:0 10px 24px rgba(37,211,102,0.46);color:#FFFFFF;}',
      '.igloo-bot-wa-btn:focus-visible{outline:3px solid #25D366;outline-offset:2px;}',
      '.igloo-bot-wa-icon{width:31px;height:31px;line-height:0;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.igloo-bot-wa-icon svg{width:31px;height:31px;display:block;}',
      '.igloo-bot-root.chat-open .igloo-bot-wa-btn{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(6px);}',
      '.igloo-bot-launcher{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:11px 18px 11px 14px;border:1.5px solid rgba(255,255,255,0.22);border-radius:9999px;background:linear-gradient(135deg,#0A2540 0%,#0E3458 60%,#164B7C 100%);color:#FFFFFF;box-shadow:0 12px 30px rgba(10,37,64,0.28);cursor:pointer;font-family:var(--font-heading,"Outfit",sans-serif);font-size:0.9rem;font-weight:700;letter-spacing:0.01em;transition:transform 0.2s ease,box-shadow 0.2s ease,background 0.2s ease;position:relative;}',
      '.igloo-bot-launcher:hover{transform:translateY(-2px);box-shadow:0 16px 36px rgba(10,37,64,0.36);}',
      '.igloo-bot-launcher:focus-visible{outline:3px solid #F6851F;outline-offset:2px;}',
      '.igloo-bot-launcher-icon{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#F6851F,#F9AF6D);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;position:relative;}',
      '.igloo-bot-status-dot{position:absolute;top:-1px;right:-1px;width:9px;height:9px;border-radius:50%;background:#22C55E;border:2px solid #0E3458;}',
      '.igloo-bot-badge{position:absolute;top:-6px;right:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:9999px;background:#F6851F;color:#FFFFFF;font-size:0.7rem;font-weight:800;display:inline-flex;align-items:center;justify-content:center;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.2);}',
      '.igloo-bot-badge.hidden{display:none;}',
      '.igloo-bot-window{position:fixed;right:24px;left:auto;bottom:84px;width:368px;max-width:calc(100vw - 32px);height:500px;max-height:calc(100dvh - 110px);background:#FFFFFF;border:1px solid #E2E8F0;border-radius:18px;box-shadow:0 22px 55px rgba(10,37,64,0.24);display:flex;flex-direction:column;overflow:hidden;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(14px) scale(0.97);transform-origin:bottom right;transition:opacity 0.22s ease,transform 0.22s ease,visibility 0.22s ease;z-index:991;}',
      '.igloo-bot-window.open{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0) scale(1);}',
      '.igloo-bot-header{background:linear-gradient(135deg,#0A2540 0%,#0E3458 60%,#144A75 100%);color:#FFFFFF;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;}',
      '.igloo-bot-header-left{display:flex;align-items:center;gap:10px;min-width:0;}',
      '.igloo-bot-avatar{width:36px;height:36px;border-radius:11px;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.22);display:flex;align-items:center;justify-content:center;flex-shrink:0;color:#F9AF6D;}',
      '.igloo-bot-title{font-family:var(--font-heading,"Outfit",sans-serif);font-size:0.96rem;font-weight:700;color:#FFFFFF;margin:0;line-height:1.2;}',
      '.igloo-bot-subtitle{font-size:0.75rem;color:#CBD5E1;display:flex;align-items:center;gap:5px;margin-top:2px;}',
      '.igloo-bot-online-pill{width:7px;height:7px;border-radius:50%;background:#22C55E;display:inline-block;}',
      '.igloo-bot-header-actions{display:flex;align-items:center;gap:6px;}',
      '.igloo-bot-icon-btn{width:30px;height:30px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.08);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 0.15s ease;}',
      '.igloo-bot-icon-btn:hover{background:rgba(255,255,255,0.2);}',
      '.igloo-bot-messages{flex:1;overflow-y:auto;padding:14px;background:#F8FAFC;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth;}',
      '.igloo-bot-msg{display:flex;flex-direction:column;max-width:88%;animation:iglooBotFadeIn 0.18s ease;}',
      '.igloo-bot-msg.bot{align-self:flex-start;}',
      '.igloo-bot-msg.user{align-self:flex-end;}',
      '.igloo-bot-bubble{padding:10px 13px;border-radius:14px;font-size:0.87rem;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere;}',
      '.igloo-bot-msg.bot .igloo-bot-bubble{background:#FFFFFF;color:#1E293B;border:1px solid #E2E8F0;border-bottom-left-radius:4px;box-shadow:0 2px 6px rgba(14,52,88,0.04);}',
      '.igloo-bot-msg.user .igloo-bot-bubble{background:linear-gradient(135deg,#0E3458,#1A96C8);color:#FFFFFF;border-bottom-right-radius:4px;}',
      '.igloo-bot-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.igloo-bot-action-btn{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:8px;font-size:0.78rem;font-weight:700;text-decoration:none;cursor:pointer;border:1px solid #1A96C8;background:#F0F9FF;color:#0E3458;transition:all 0.15s ease;}',
      '.igloo-bot-action-btn:hover{background:#1A96C8;color:#FFFFFF;}',
      '.igloo-bot-action-btn.primary{background:#F6851F;border-color:#F6851F;color:#FFFFFF;}',
      '.igloo-bot-action-btn.primary:hover{background:#E07412;border-color:#E07412;}',
      '.igloo-bot-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;}',
      '.igloo-bot-chip{padding:6px 10px;border-radius:9999px;border:1px solid #CBD5E1;background:#FFFFFF;color:#0E3458;font-size:0.76rem;font-weight:600;cursor:pointer;transition:all 0.15s ease;text-align:left;}',
      '.igloo-bot-chip:hover{border-color:#1A96C8;background:#F0F9FF;color:#0A2540;}',
      '.igloo-bot-typing{display:inline-flex;align-items:center;gap:4px;padding:10px 14px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;border-bottom-left-radius:4px;align-self:flex-start;}',
      '.igloo-bot-typing span{width:6px;height:6px;border-radius:50%;background:#94A3B8;animation:iglooBotBounce 1s infinite ease-in-out;}',
      '.igloo-bot-typing span:nth-child(2){animation-delay:0.15s;}',
      '.igloo-bot-typing span:nth-child(3){animation-delay:0.3s;}',
      '.igloo-bot-input-wrap{padding:10px 12px;background:#FFFFFF;border-top:1px solid #E2E8F0;display:flex;align-items:center;gap:8px;flex-shrink:0;}',
      '.igloo-bot-input{flex:1;min-width:0;border:1.5px solid #CBD5E1;border-radius:10px;padding:9px 12px;font-size:0.88rem;color:#0E3458;background:#F8FAFC;outline:none;transition:border-color 0.15s ease,background 0.15s ease;}',
      '.igloo-bot-input:focus{border-color:#1A96C8;background:#FFFFFF;}',
      '.igloo-bot-send{width:38px;height:38px;border-radius:10px;border:none;background:linear-gradient(135deg,#F6851F,#E07412);color:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:transform 0.15s ease,opacity 0.15s ease;}',
      '.igloo-bot-send:hover{transform:scale(1.04);}',
      '.igloo-bot-footer-note{background:#F8FAFC;border-top:1px solid #F1F5F9;padding:5px 12px;font-size:0.7rem;color:#64748B;text-align:center;flex-shrink:0;}',
      '@keyframes iglooBotFadeIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}',
      '@keyframes iglooBotBounce{0%,80%,100%{transform:translateY(0);opacity:0.45}40%{transform:translateY(-4px);opacity:1}}',
      'body:has(#igloo-bot-root) .back-to-top-btn{left:24px;right:auto;bottom:24px;}',
      '@media (max-width:640px){',
      '  .igloo-bot-root{right:14px;left:auto;bottom:16px;gap:8px;}',
      '  .igloo-bot-wa-btn,.igloo-bot-launcher{width:48px;height:48px;padding:0;}',
      '  .igloo-bot-wa-icon,.igloo-bot-wa-icon svg{width:28px;height:28px;}',
      '  .igloo-bot-launcher-label{display:none;}',
      '  .igloo-bot-window{left:12px;right:12px;bottom:74px;width:auto;max-width:none;height:min(460px,calc(100dvh - 100px));}',
      '  body:has(#igloo-bot-root) .back-to-top-btn{left:14px;right:auto;bottom:16px;}',
      '}',
      '@media (max-width:768px){',
      '  body:has(.mobile-sticky-booking-bar) .igloo-bot-root,body:has(.mobile-book-cta) .igloo-bot-root,.igloo-bot-root.above-sticky-bar{bottom:calc(78px + env(safe-area-inset-bottom,0px));}',
      '  body:has(.mobile-sticky-booking-bar) .igloo-bot-window,body:has(.mobile-book-cta) .igloo-bot-window,.igloo-bot-window.above-sticky-bar{bottom:calc(136px + env(safe-area-inset-bottom,0px));height:min(420px,calc(100dvh - 158px));}',
      '}',
      '@media print{.igloo-bot-root,.igloo-bot-window{display:none !important;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createWidget() {
    if (document.getElementById('igloo-bot-root')) return;
    injectStyles();

    var ctx = getCurrentPageContext();

    var root = document.createElement('div');
    root.id = 'igloo-bot-root';
    root.className = 'igloo-bot-root';

    var waText = (ctx.isTrek && ctx.title)
      ? 'Hello Igloo Himalaya Treks, I would like to inquire about ' + ctx.title + '.'
      : 'Hello Igloo Himalaya Treks, I would like to inquire about a trek in Nepal.';

    var waBtn = document.createElement('a');
    waBtn.id = 'igloo-bot-wa';
    waBtn.className = 'igloo-bot-wa-btn';
    waBtn.href = 'https://wa.me/9779860843980?text=' + encodeURIComponent(waText);
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    waBtn.setAttribute('aria-label', 'Chat on WhatsApp');
    waBtn.setAttribute('title', 'Chat on WhatsApp');
    waBtn.innerHTML =
      '<span class="igloo-bot-wa-icon" aria-hidden="true">' +
        '<svg width="31" height="31" viewBox="0 0 24 24" fill="#FFFFFF">' +
          '<path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>' +
        '</svg>' +
      '</span>';

    var launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.id = 'igloo-bot-launcher';
    launcher.className = 'igloo-bot-launcher';
    launcher.setAttribute('aria-label', 'Open Trail Assistant Chat');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'igloo-bot-window');
    launcher.innerHTML =
      '<span class="igloo-bot-launcher-icon" aria-hidden="true">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
        '</svg>' +
        '<span class="igloo-bot-status-dot"></span>' +
      '</span>' +
      '<span class="igloo-bot-launcher-label">Ask Trail Guide</span>' +
      '<span id="igloo-bot-badge" class="igloo-bot-badge">1</span>';

    var win = document.createElement('section');
    win.id = 'igloo-bot-window';
    win.className = 'igloo-bot-window';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', 'Igloo Himalaya Trail Assistant');
    win.setAttribute('aria-hidden', 'true');

    win.innerHTML =
      '<div class="igloo-bot-header">' +
        '<div class="igloo-bot-header-left">' +
          '<div class="igloo-bot-avatar" aria-hidden="true">' +
            '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="m8 3 4 8 5-5 5 15H2L8 3z"></path>' +
            '</svg>' +
          '</div>' +
          '<div>' +
            '<h2 class="igloo-bot-title">Igloo Trail Assistant</h2>' +
            '<div class="igloo-bot-subtitle"><span class="igloo-bot-online-pill"></span> Instant Trek Guide &bull; No Wait</div>' +
          '</div>' +
        '</div>' +
        '<div class="igloo-bot-header-actions">' +
          '<button type="button" id="igloo-bot-reset" class="igloo-bot-icon-btn" title="Restart conversation" aria-label="Restart conversation">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>' +
              '<path d="M3 3v5h5"></path>' +
            '</svg>' +
          '</button>' +
          '<button type="button" id="igloo-bot-close" class="igloo-bot-icon-btn" title="Close chat" aria-label="Close chat">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
              '<line x1="18" y1="6" x2="6" y2="18"></line>' +
              '<line x1="6" y1="6" x2="18" y2="18"></line>' +
            '</svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div id="igloo-bot-messages" class="igloo-bot-messages" aria-live="polite"></div>' +
      '<form id="igloo-bot-form" class="igloo-bot-input-wrap" autocomplete="off">' +
        '<input type="text" id="igloo-bot-input" class="igloo-bot-input" placeholder="Ask about treks, prices, seasons, permits..." aria-label="Type your trekking question" maxlength="280">' +
        '<button type="submit" class="igloo-bot-send" aria-label="Send message">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
            '<line x1="22" y1="2" x2="11" y2="13"></line>' +
            '<polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>' +
          '</svg>' +
        '</button>' +
      '</form>' +
      '<div class="igloo-bot-footer-note">Instant offline guide &bull; Live help: WhatsApp +977 9860843980</div>';

    root.appendChild(waBtn);
    root.appendChild(launcher);
    document.body.appendChild(root);
    document.body.appendChild(win);

    function syncStickyBarClearance() {
      var hasBar = Boolean(document.querySelector('.mobile-sticky-booking-bar, .mobile-book-cta'));
      root.classList.toggle('above-sticky-bar', hasBar);
      win.classList.toggle('above-sticky-bar', hasBar);
    }
    syncStickyBarClearance();

    var messagesEl = document.getElementById('igloo-bot-messages');
    var formEl = document.getElementById('igloo-bot-form');
    var inputEl = document.getElementById('igloo-bot-input');
    var closeBtn = document.getElementById('igloo-bot-close');
    var resetBtn = document.getElementById('igloo-bot-reset');
    var badgeEl = document.getElementById('igloo-bot-badge');

    var history = [];

    function saveHistory() {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-24)));
      } catch (_err) {}
    }

    function loadHistory() {
      try {
        var raw = sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) return parsed;
        }
      } catch (_err) {}
      return null;
    }

    function buildWelcomeEntry() {
      var greeting = 'Namaste! Welcome to <strong>Igloo Himalaya Treks</strong>.';
      if (ctx.isTrek && ctx.title) {
        greeting += ' Viewing <strong>' + escapeHtml(ctx.title) + '</strong>? Ask me about best season, permits, packing, or compare other Nepal treks.';
      } else {
        greeting += ' Ask me about trek prices, durations, best seasons, permits, or tap a topic below:';
      }
      return {
        role: 'bot',
        text: greeting,
        chips: QUICK_CHIPS.map(function (c) { return c.label; })
      };
    }

    function scrollToBottom() {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function renderEntry(entry, animate) {
      var msg = document.createElement('div');
      msg.className = 'igloo-bot-msg ' + (entry.role === 'user' ? 'user' : 'bot');
      if (!animate) msg.style.animation = 'none';

      var bubble = document.createElement('div');
      bubble.className = 'igloo-bot-bubble';
      if (entry.role === 'user') {
        bubble.textContent = entry.text;
      } else {
        bubble.innerHTML = entry.text;
      }
      msg.appendChild(bubble);

      if (entry.role === 'bot' && Array.isArray(entry.actions) && entry.actions.length) {
        var actionsWrap = document.createElement('div');
        actionsWrap.className = 'igloo-bot-actions';
        entry.actions.forEach(function (act) {
          if (act.type === 'inquiry') {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'igloo-bot-action-btn primary open-inquiry-btn';
            if (act.trekTitle) btn.setAttribute('data-trek-title', act.trekTitle);
            btn.textContent = act.label;
            btn.addEventListener('click', function () {
              setOpen(false);
            });
            actionsWrap.appendChild(btn);
          } else if (act.type === 'link') {
            var a = document.createElement('a');
            a.className = 'igloo-bot-action-btn';
            a.href = act.href;
            a.textContent = act.label;
            if (act.external) {
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
            }
            actionsWrap.appendChild(a);
          }
        });
        msg.appendChild(actionsWrap);
      }

      if (entry.role === 'bot' && Array.isArray(entry.chips) && entry.chips.length) {
        var chipsWrap = document.createElement('div');
        chipsWrap.className = 'igloo-bot-chips';
        entry.chips.forEach(function (label) {
          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'igloo-bot-chip';
          chip.textContent = label;
          chip.addEventListener('click', function () {
            var matched = QUICK_CHIPS.find(function (c) { return c.label === label; });
            handleUserMessage(matched ? matched.query : label, label);
          });
          chipsWrap.appendChild(chip);
        });
        msg.appendChild(chipsWrap);
      }

      messagesEl.appendChild(msg);
      scrollToBottom();
    }

    function renderAll() {
      messagesEl.innerHTML = '';
      history.forEach(function (entry) { renderEntry(entry, false); });
      scrollToBottom();
    }

    function handleUserMessage(queryText, displayLabel) {
      var trimmed = (queryText || '').trim();
      if (!trimmed) return;

      var userEntry = { role: 'user', text: displayLabel || trimmed };
      history.push(userEntry);
      renderEntry(userEntry, true);
      saveHistory();

      var typing = document.createElement('div');
      typing.className = 'igloo-bot-typing';
      typing.innerHTML = '<span></span><span></span><span></span>';
      messagesEl.appendChild(typing);
      scrollToBottom();

      setTimeout(function () {
        if (typing.parentNode) typing.parentNode.removeChild(typing);
        var reply = getBotReply(trimmed);
        if (reply) {
          var botEntry = {
            role: 'bot',
            text: reply.text,
            actions: reply.actions || null,
            chips: reply.chips || null
          };
          history.push(botEntry);
          renderEntry(botEntry, true);
          saveHistory();
        }
      }, 260);
    }

    function setOpen(open) {
      root.classList.toggle('chat-open', open);
      win.classList.toggle('open', open);
      win.setAttribute('aria-hidden', open ? 'false' : 'true');
      launcher.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        badgeEl.classList.add('hidden');
        try {
          sessionStorage.setItem(DISMISS_BADGE_KEY, '1');
          sessionStorage.setItem(STATE_KEY, '1');
        } catch (_err) {}
        setTimeout(function () {
          inputEl.focus();
          scrollToBottom();
        }, 120);
      } else {
        try {
          sessionStorage.setItem(STATE_KEY, '0');
        } catch (_err) {}
      }
    }

    launcher.addEventListener('click', function () {
      setOpen(!win.classList.contains('open'));
    });

    closeBtn.addEventListener('click', function () {
      setOpen(false);
    });

    resetBtn.addEventListener('click', function () {
      history = [buildWelcomeEntry()];
      saveHistory();
      renderAll();
      inputEl.focus();
    });

    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = inputEl.value.trim();
      if (!val) return;
      inputEl.value = '';
      handleUserMessage(val);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && win.classList.contains('open')) {
        setOpen(false);
        launcher.focus();
      }
    });

    // Hydrate state
    var saved = loadHistory();
    history = saved || [buildWelcomeEntry()];
    renderAll();

    try {
      if (sessionStorage.getItem(DISMISS_BADGE_KEY) === '1') {
        badgeEl.classList.add('hidden');
      }
      if (sessionStorage.getItem(STATE_KEY) === '1') {
        setOpen(true);
      }
    } catch (_err) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createWidget);
  } else {
    createWidget();
  }
})();
