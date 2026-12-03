/**
 * Igloo Himalaya Treks — Centralized Booking & Inquiry System
 * Redesigned Himalayan Expedition Inquiry Modal with Searchable Country Picker,
 * Searchable Package Picker, Exact Date / Month-Season Toggle, Travelers Picker,
 * and Backend + FormSubmit Sync.
 */

const OFFICIAL_PHONE = '+9779860843980';
const OFFICIAL_PHONE_DISPLAY = '+977 9860843980';
const OFFICIAL_EMAIL = 'info@igloohimalayatreks.com';

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Argentina', 'Armenia', 'Australia', 'Austria',
  'Azerbaijan', 'Bahrain', 'Bangladesh', 'Belarus', 'Belgium', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina',
  'Brazil', 'Brunei', 'Bulgaria', 'Cambodia', 'Canada', 'Chile', 'China', 'Colombia', 'Costa Rica',
  'Croatia', 'Cyprus', 'Czech Republic', 'Denmark', 'Ecuador', 'Egypt', 'Estonia', 'Ethiopia',
  'Finland', 'France', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Hong Kong', 'Hungary',
  'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy',
  'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kuwait', 'Kyrgyzstan', 'Latvia', 'Lebanon',
  'Lithuania', 'Luxembourg', 'Malaysia', 'Maldives', 'Malta', 'Mexico', 'Moldova', 'Mongolia',
  'Morocco', 'Myanmar', 'Nepal', 'Netherlands', 'New Zealand', 'Nigeria', 'Norway', 'Oman',
  'Pakistan', 'Panama', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania',
  'Russia', 'Saudi Arabia', 'Serbia', 'Singapore', 'Slovakia', 'Slovenia', 'South Africa', 'South Korea',
  'Spain', 'Sri Lanka', 'Sweden', 'Switzerland', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand',
  'Turkey', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan',
  'Vietnam', 'Other'
];

const TRAVELER_OPTIONS = [
  { value: '1', label: '1 Person (Solo Trekker)' },
  { value: '2', label: '2 Persons (Most Popular)' },
  { value: '3-4', label: '3–4 Persons (Small Group)' },
  { value: '5-9', label: '5–9 Persons (Group Discount)' },
  { value: '10+', label: '10+ Persons (Large Group Deal)' }
];

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildCountryItems() {
  return COUNTRIES.map(c => `<div class="inq-opt-item" data-value="${escapeHtml(c)}">${escapeHtml(c)}</div>`).join('');
}

function buildMonthSeasonItems() {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const seasonLabel = (m) => {
    if (m >= 2 && m <= 4) return 'Spring';
    if (m >= 5 && m <= 7) return 'Summer / Monsoon';
    if (m >= 8 && m <= 10) return 'Autumn';
    return 'Winter';
  };

  const now = new Date();
  const baseYear = now.getFullYear();
  const baseMonth = now.getMonth();
  const opts = [];

  for (let i = 0; i < 12; i++) {
    const d = new Date(baseYear, baseMonth + i, 1);
    const label = `${monthNames[d.getMonth()]} ${d.getFullYear()} (${seasonLabel(d.getMonth())})`;
    opts.push(`<div class="inq-opt-item" data-value="${escapeHtml(label)}">${escapeHtml(label)}</div>`);
  }

  const nextYear = baseYear + 1;
  opts.push(`<div class="inq-opt-item" data-value="Spring ${nextYear} (Mar–May)">Spring ${nextYear} (Mar–May)</div>`);
  opts.push(`<div class="inq-opt-item" data-value="Autumn ${nextYear} (Sep–Nov)">Autumn ${nextYear} (Sep–Nov)</div>`);
  opts.push(`<div class="inq-opt-item" data-value="Flexible / Dates Not Fixed Yet">Flexible / Dates Not Fixed Yet</div>`);
  return opts.join('');
}

function buildTravelerItems() {
  return TRAVELER_OPTIONS.map((opt, idx) =>
    `<div class="inq-opt-item${idx === 1 ? ' selected' : ''}" data-value="${escapeHtml(opt.label)}">${escapeHtml(opt.label)}</div>`
  ).join('');
}

export function getPackageOptionsHtml() {
  return `
                <div class="inq-opt-group">Everest (Khumbu) Region</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Trek — 14 Days" data-slug="everest-base-camp-trek">Everest Base Camp Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Trek — 16 Days" data-slug="everest-base-camp-trek-16-days">Everest Base Camp Trek (16 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Trek with Helicopter Return — 12 Days" data-slug="everest-base-camp-trek-heli-return">Everest Base Camp Trek Heli Return (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Trek Without Flight — 17 Days" data-slug="everest-base-camp-trek-without-flight">Everest Base Camp Trek Without Flight (17 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Luxury Trek — 14 Days" data-slug="everest-base-camp-luxury-trek">Everest Base Camp Luxury Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Three High Passes Trek — 21 Days" data-slug="everest-three-passes-trek">Everest Three High Passes Trek (21 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: EBC Chola Pass Gokyo Trek — 17 Days" data-slug="ebc-chola-pass-gokyo-trek">EBC Chola Pass Gokyo Trek (17 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Cho La and Renjo La Pass Trek — 19 Days" data-slug="everest-chola-and-renjo-la-pass-trek">Everest Cho La and Renjo La Pass Trek (19 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gokyo Lakes Trek — 12 Days" data-slug="gokyo-lakes-trek">Gokyo Lakes Trek (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gokyo Lake Trek with Helicopter Return — 11 Days" data-slug="gokyo-lake-trek-with-helicopter-return">Gokyo Lake Trek with Heli Return (11 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gokyo Lake Renjo La Pass Trek — 14 Days" data-slug="gokyo-lake-with-renjo-la-pass-trek">Gokyo Lake Renjo La Pass Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gokyo Lakes Luxury Trek — 14 Days" data-slug="gokyo-lakes-luxury-trek">Gokyo Lakes Luxury Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest View Trek — 7 Days" data-slug="everest-view-trek">Everest View Trek (7 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Tengboche (Tengbuche) Trek — 9 Days" data-slug="tengboche-trek">Tengboche (Tengbuche) Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Pikey Peak Trek — 10 Days" data-slug="pikey-peak-trek">Pikey Peak Trek (10 Days)</div>

                <div class="inq-opt-group">Annapurna Region</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Base Camp Trek — 10 Days" data-slug="annapurna-base-camp">Annapurna Base Camp Trek (10 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Short Annapurna Base Camp Trek — 9 Days" data-slug="short-annapurna-base-camp-trek">Short Annapurna Base Camp Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: North Annapurna Base Camp Trek — 9 Days" data-slug="north-annapurna-base-camp-trek">North Annapurna Base Camp Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Base Camp Trek Heli Return — 11 Days" data-slug="annapurna-base-camp-heli-return">Annapurna Base Camp Trek Heli Return (11 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Base Camp Trek via Poon Hill — 13 Days" data-slug="annapurna-base-camp-trek-via-poon-hill">Annapurna Base Camp Trek via Poon Hill (13 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: ABC with Mardi Himal Trek — 13 Days" data-slug="abc-with-mardi-himal-trek">ABC with Mardi Himal Trek (13 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Circuit Trek — 14 Days" data-slug="annapurna-circuit-trek">Annapurna Circuit Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Classic Annapurna Circuit Trek — 17 Days" data-slug="classic-annapurna-circuit-trek">Classic Annapurna Circuit Trek (17 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Circuit with Tilicho Lake — 18 Days" data-slug="annapurna-circuit-with-tilicho-lake">Annapurna Circuit with Tilicho Lake (18 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Circuit Luxury Trek — 13 Days" data-slug="annapurna-circuit-luxury-trek">Annapurna Circuit Luxury Trek (13 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna Luxury Trek — 9 Days" data-slug="annapurna-luxury-trek">Annapurna Luxury Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Mardi Himal Trek — 8 Days" data-slug="mardi-himal-trek">Mardi Himal Trek (8 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Ghorepani Poon Hill Trek — 9 Days" data-slug="ghorepani-poon-hill-trek">Ghorepani Poon Hill Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Ghorepani Poon Hill with Mardi Himal Trek — 12 Days" data-slug="ghorepani-poon-hill-with-mardi-himal-trek">Ghorepani Poon Hill with Mardi Himal (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Khopra Ridge Trek — 11 Days" data-slug="khopra-ridge-trek">Khopra Ridge Trek (11 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Mohare Danda Trek — 9 Days" data-slug="mohare-danda-trek">Mohare Danda Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Annapurna View Trek — 8 Days" data-slug="annapurna-view-trek">Annapurna View Trek (8 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Panchase Trek — 8 Days" data-slug="panchase-trek">Panchase Trek (8 Days)</div>

                <div class="inq-opt-group">Manaslu & Tsum Valley</div>
                <div class="inq-opt-item" data-value="Inquiry: Manaslu Circuit Trek — 14 Days" data-slug="manaslu-circuit-trek">Manaslu Circuit Trek (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Manaslu Circuit Trek Budget Friendly — 12 Days" data-slug="manaslu-circuit-trek-12-days">Manaslu Circuit Trek Budget Friendly (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Manaslu Tsum Valley Trek — 20 Days" data-slug="manaslu-tsum-valley-trek">Manaslu Tsum Valley Trek (20 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Tsum Valley Trek — 14 Days" data-slug="tsum-valley-trek">Tsum Valley Trek (14 Days)</div>

                <div class="inq-opt-group">Langtang, Gosaikunda & Helambu</div>
                <div class="inq-opt-item" data-value="Inquiry: Langtang Valley Trek — 10 Days" data-slug="langtang-valley-trek">Langtang Valley Trek (10 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gosaikunda Lake Trek — 7 Days" data-slug="gosaikunda-lake-trek">Gosaikunda Lake Trek (7 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Gosaikunda Trek — 6 Days" data-slug="gosaikunda-trek">Gosaikunda Trek (6 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Langtang–Gosaikunda–Helambu Trek — 16 Days" data-slug="langtang-gosaikunda-helambu-trek">Langtang–Gosaikunda–Helambu Trek (16 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Tamang Heritage Trail — 10 Days" data-slug="tamang-heritage-trail-trek">Tamang Heritage Trail (10 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Tamang Heritage Trail With Langtang Valley Trek — 14 Days" data-slug="tamang-heritage-trail-with-langtang-valley-trek">Tamang Heritage Trail with Langtang Valley (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Helambu Trek — 6 Days" data-slug="helambu-trek">Helambu Trek (6 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Chisapani Nagarkot Trek — 5 Days" data-slug="chisapani-nagarkot-trek">Chisapani Nagarkot Trek (5 Days)</div>

                <div class="inq-opt-group">Mustang & Dolpo (Forbidden Kingdoms)</div>
                <div class="inq-opt-item" data-value="Inquiry: Upper Mustang Trek — 16 Days" data-slug="upper-mustang-trek">Upper Mustang Trek (16 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Lower Mustang Trek — 8 Days" data-slug="lower-mustang-trek">Lower Mustang Trek (8 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Nar Phu Valley Trek — 13 Days" data-slug="nar-phu-valley-trek">Nar Phu Valley Trek (13 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Upper Dolpo & Shey Gompa Trek — 24 Days" data-slug="upper-dolpo-trek">Upper Dolpo &amp; Shey Gompa Trek (24 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Lower Dolpo Circuit Trek — 18 Days" data-slug="lower-dolpo-trek">Lower Dolpo Circuit Trek (18 Days)</div>

                <div class="inq-opt-group">Wilderness & Remote Expeditions</div>
                <div class="inq-opt-item" data-value="Inquiry: Kanchenjunga Circuit Trek — 20 Days" data-slug="kanchenjunga-circuit-trek">Kanchenjunga Circuit Trek (20 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Kanchenjunga Circuit Trek Without Flight — 20 Days" data-slug="kanchenjunga-trek-without-flight">Kanchenjunga Circuit Trek Without Flight (20 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Kanchenjunga Base Camp Trek — 21 Days" data-slug="kanchenjunga-base-camp-trek">Kanchenjunga Base Camp Trek (21 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Makalu Base Camp Trek — 18 Days" data-slug="makalu-base-camp-trek">Makalu Base Camp Trek (18 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Dhaulagiri Circuit Trek — 18 Days" data-slug="dhaulagiri-circuit-trek">Dhaulagiri Circuit Trek (18 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Rolwaling Valley Trek — 15 Days" data-slug="rolwaling-valley-trek">Rolwaling Valley Trek (15 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Ruby Valley Trek — 9 Days" data-slug="ruby-valley-trek">Ruby Valley Trek (9 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Rara Lake Trek — 10 Days" data-slug="rara-lake-trek">Rara Lake Trek (10 Days)</div>

                <div class="inq-opt-group">Peak Climbing Expeditions</div>
                <div class="inq-opt-item" data-value="Inquiry: Island Peak Climbing — 16 Days" data-slug="island-peak-climbing">Island Peak Climbing (16 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Mera Peak Climbing — 18 Days" data-slug="mera-peak-climbing">Mera Peak Climbing (18 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Lobuche Peak Climbing With Everest Base Camp — 16 Days" data-slug="lobuche-peak-climbing">Lobuche Peak Climbing with EBC (16 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Yala Peak Climbing — 12 Days" data-slug="yala-peak-climbing">Yala Peak Climbing (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp Trek with Island Peak Climbing — 19 Days" data-slug="everest-base-camp-trek-with-island-peak-climb">Everest Base Camp Trek with Island Peak (19 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: EBC Three High Passes with Island Peak Climbing — 20 Days" data-slug="three-high-passes-with-island-peak-climb">EBC Three High Passes with Island Peak (20 Days)</div>

                <div class="inq-opt-group">Nepal Tours & Helicopter Flights</div>
                <div class="inq-opt-item" data-value="Inquiry: Everest Base Camp 1-Day Helicopter Tour" data-slug="everest-base-camp-helicopter-tour">Everest Base Camp 1-Day Helicopter Tour</div>
                <div class="inq-opt-item" data-value="Inquiry: Nepal Luxury Helicopter Sightseeing Tour — 5 Days" data-slug="nepal-luxury-helicopter-tour">Nepal Luxury Helicopter Sightseeing Tour (5 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Best of Nepal: Kathmandu, Pokhara & Chitwan — 8 Days" data-slug="best-of-nepal-tour">Best of Nepal: Kathmandu, Pokhara &amp; Chitwan (8 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Kathmandu Valley Cultural Heritage Tour — 4 Days" data-slug="kathmandu-cultural-heritage-tour">Kathmandu Valley Cultural Heritage Tour (4 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: 1-Day Kathmandu UNESCO City Tour" data-slug="kathmandu-unesco-tour">1-Day Kathmandu UNESCO City Tour</div>
                <div class="inq-opt-item" data-value="Inquiry: Pokhara Lakes, Caves & Sarangkot Sunrise — 4 Days" data-slug="pokhara-tour">Pokhara Lakes, Caves &amp; Sarangkot Sunrise (4 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Nagarkot Sunrise & Bhaktapur Ancient City — 3 Days" data-slug="nagarkot-bhaktapur-tour">Nagarkot Sunrise &amp; Bhaktapur Ancient City (3 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Chitwan National Park Jungle Safari — 3 Days" data-slug="chitwan-jungle-safari">Chitwan National Park Jungle Safari (3 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Romantic Luxury Honeymoon Tour in Nepal — 7 Days" data-slug="nepal-honeymoon-tour">Romantic Luxury Honeymoon Tour in Nepal (7 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: 7-Day Rara Lake Overland 4WD Jeep Tour" data-slug="rara-lake-jeep-tour">7-Day Rara Lake Overland 4WD Jeep Tour</div>
                <div class="inq-opt-item" data-value="Inquiry: Upper Mustang 4WD Jeep Overland Tour — 12 Days" data-slug="upper-mustang-jeep-tour">Upper Mustang 4WD Jeep Overland Tour (12 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Upper Mustang Tiji Festival Cultural Tour — 14 Days" data-slug="upper-mustang-tiji-festival">Upper Mustang Tiji Festival Cultural Tour (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Kailash Mansarovar Yatra — 14 Days" data-slug="kailash-mansarovar-yatra">Kailash Mansarovar Yatra (14 Days)</div>
                <div class="inq-opt-item" data-value="Inquiry: Kathmandu Valley Mountain Biking Tour" data-slug="kathmandu-mountain-biking">Kathmandu Valley Mountain Biking Tour</div>
                <div class="inq-opt-item" data-value="Inquiry: Jamacho Peak Day Hike (2,128m)" data-slug="jamacho-peak-hike">Jamacho Peak Day Hike (2,128m)</div>

                <div class="inq-opt-group">Custom & Special Requests</div>
                <div class="inq-opt-item" data-value="Inquiry: Tailor-Made Custom Himalayan Itinerary" data-slug="custom-plan">Tailor-Made Custom Himalayan Itinerary</div>
                <div class="inq-opt-item" data-value="Inquiry: General Inquiry / Need Expert Advice" data-slug="expert-advice">General Inquiry / Need Expert Advice</div>`;
}

export function getInquiryFormBodyTemplate({
  prefix = 'inq',
  formId = 'custom-inquiry-form',
  cleanDefault = '',
  defaultSubject = '',
  safeDeparture = '',
  messageRows = 2
} = {}) {
  return `
      <form id="${prefix === 'inq' ? 'custom-inquiry-form' : formId}" class="inq-form inq-v2-form" action="https://formsubmit.co/igloohimalayatreks@gmail.com" method="POST" novalidate>
        <input type="hidden" name="_captcha" value="false">
        <input type="hidden" name="_template" value="table">
        <input type="hidden" name="_autoresponse" value="Namaste from Igloo Himalaya Treks! Thank you for inquiring. Our Senior Sherpa Expedition Team in Kathmandu has received your details and is preparing your personalized itinerary and confirmed quotation. We will reach out to you within 2–4 hours.">
        <input type="hidden" id="${prefix}-hidden-trek" name="trekTitle" value="${cleanDefault}">
        <input type="hidden" id="${prefix}-hidden-subject" name="subject" value="${defaultSubject}">
        <input type="hidden" id="${prefix}-hidden-departure" name="departureDate" value="${safeDeparture}">
        <input type="hidden" id="${prefix}-date-mode" name="dateMode" value="exact">

        <!-- Row 1: Full Name & Email Address -->
        <div class="inq-form-grid">
          <div class="inq-field-group">
            <label class="inq-field-label" for="${prefix}-name">
              <span>Full Name <span class="required">*</span></span>
            </label>
            <div class="inq-input-wrap">
              <input type="text" id="${prefix}-name" name="name" autocomplete="name" class="inq-input inq-input-plain" placeholder="Sarah Jenkins" required>
            </div>
            <span class="inq-error-msg" id="${prefix}-name-error">Please enter your full name</span>
          </div>

          <div class="inq-field-group">
            <label class="inq-field-label" for="${prefix}-email">
              <span>Email Address <span class="required">*</span></span>
            </label>
            <div class="inq-input-wrap">
              <input type="email" id="${prefix}-email" name="email" autocomplete="email" class="inq-input inq-input-plain" placeholder="sarah@example.com" required>
            </div>
            <span class="inq-error-msg" id="${prefix}-email-error">Please enter a valid email address</span>
          </div>
        </div>

        <!-- Row 2: Country & WhatsApp / Phone -->
        <div class="inq-form-grid">
          <div class="inq-field-group">
            <label class="inq-field-label" for="${prefix}-country">
              <span>Country <span class="required">*</span></span>
            </label>
            <div class="inq-custom-select-wrap" id="${prefix}-country-picker">
              <div class="inq-input-wrap">
                <svg class="inq-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                <input type="text" id="${prefix}-country" name="country" class="inq-input inq-select-trigger" readonly value="" placeholder="Select your country" required aria-haspopup="listbox" aria-expanded="false">
                <svg class="inq-select-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
              <div class="inq-options-dropdown" id="${prefix}-country-dropdown" style="display: none;">
                <div class="inq-search-wrap">
                  <input type="text" id="${prefix}-country-search" class="inq-search-input" placeholder="Search country..." autocomplete="off">
                </div>
                <div class="inq-options-list" id="${prefix}-country-list" role="listbox">
                  ${buildCountryItems()}
                </div>
              </div>
            </div>
            <span class="inq-error-msg" id="${prefix}-country-error">Please select your country</span>
          </div>

          <div class="inq-field-group">
            <label class="inq-field-label" for="${prefix}-phone">
              <span>WhatsApp / Phone <span class="required">*</span></span>
            </label>
            <div class="inq-input-wrap">
              <svg class="inq-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              <input type="tel" id="${prefix}-phone" name="phone" autocomplete="tel" class="inq-input" placeholder="+1 (555) 000-0000" required>
            </div>
            <span class="inq-error-msg" id="${prefix}-phone-error">Please enter a valid WhatsApp or phone number</span>
          </div>
        </div>

        <!-- Row 3: Trek or Tour Package -->
        <div class="inq-field-group full-width">
          <label class="inq-field-label" for="${prefix}-subject">
            <span>Trek or Tour Package <span class="required">*</span></span>
          </label>
          <div class="inq-custom-select-wrap" id="${prefix}-subject-picker">
            <div class="inq-input-wrap">
              <input type="text" id="${prefix}-subject" name="packageDisplay" class="inq-input inq-input-plain inq-select-trigger" readonly value="${cleanDefault}" placeholder="Select your treks or tour package" required aria-haspopup="listbox" aria-expanded="false">
              <svg class="inq-select-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <div class="inq-options-dropdown" id="${prefix}-options-dropdown" style="display: none;">
              <div class="inq-search-wrap">
                <input type="text" id="${prefix}-package-search" class="inq-search-input" placeholder="Search packages (e.g. Everest, Mardi, Best of Nepal)..." autocomplete="off">
              </div>
              <div class="inq-options-list" id="${prefix}-options-list" role="listbox">
                ${getPackageOptionsHtml()}
              </div>
            </div>
          </div>
          <span class="inq-error-msg" id="${prefix}-subject-error">Please choose a trek or tour package</span>
        </div>

        <!-- Row 4: Target Travel Dates & Travelers -->
        <div class="inq-form-grid inq-form-grid-dates">
          <div class="inq-field-group">
            <div class="inq-date-label-row">
              <label class="inq-field-label" for="${prefix}-exact-date">
                <span>Target Travel Dates <span class="required">*</span></span>
              </label>
              <div class="inq-date-tabs" id="${prefix}-date-mode-toggle" aria-label="Travel date selection mode">
                <button type="button" class="inq-date-tab active" data-mode="exact">Exact Date</button>
                <button type="button" class="inq-date-tab" data-mode="month">Month / Season</button>
              </div>
            </div>

            <div class="inq-input-wrap" id="${prefix}-exact-date-wrap">
              <input type="date" id="${prefix}-exact-date" name="exactDate" class="inq-input inq-input-plain inq-date-input" required>
              <svg class="inq-date-calendar-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>

            <div class="inq-custom-select-wrap" id="${prefix}-month-picker" style="display: none;">
              <div class="inq-input-wrap">
                <input type="text" id="${prefix}-month-season" name="monthSeason" class="inq-input inq-input-plain inq-select-trigger" readonly value="" placeholder="Select month or season" aria-haspopup="listbox" aria-expanded="false">
                <svg class="inq-select-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
              <div class="inq-options-dropdown inq-dropdown-up" id="${prefix}-month-dropdown" style="display: none;">
                <div class="inq-options-list" id="${prefix}-month-list" role="listbox">
                  ${buildMonthSeasonItems()}
                </div>
              </div>
            </div>
            <span class="inq-error-msg" id="${prefix}-date-error">Please select your target travel date or season</span>
          </div>

          <div class="inq-field-group">
            <label class="inq-field-label" for="${prefix}-trekkers">
              <span>Travelers</span>
            </label>
            <div class="inq-custom-select-wrap" id="${prefix}-trekkers-picker">
              <div class="inq-input-wrap">
                <svg class="inq-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                <input type="text" id="${prefix}-trekkers" name="trekkers" class="inq-input inq-select-trigger" readonly value="2 Persons (Most Popular)" aria-haspopup="listbox" aria-expanded="false">
                <svg class="inq-select-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
              <div class="inq-options-dropdown inq-dropdown-up" id="${prefix}-trekkers-dropdown" style="display: none;">
                <div class="inq-options-list" id="${prefix}-trekkers-list" role="listbox">
                  ${buildTravelerItems()}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Row 5: Your message (Optional) -->
        <div class="inq-field-group full-width">
          <label class="inq-field-label" for="${prefix}-message">
            <span>Your message <span class="inq-optional-tag">(Optional)</span></span>
          </label>
          <textarea id="${prefix}-message" name="message" class="inq-textarea" rows="${messageRows}" placeholder="Share your fitness level, pace preference, or any questions..."></textarea>
          <textarea id="${prefix}-notes" name="notes" style="display: none;" tabindex="-1"></textarea>
        </div>

        <!-- Primary Submit Button -->
        <div class="inq-actions-wrap">
          <button type="submit" id="${prefix}-submit-btn" class="inq-submit-btn">
            <span class="btn-text">Send Inquiry &amp; Get Proposal</span>
            <svg class="btn-arrow" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </button>
          <div class="inq-btn-subtext">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            <span>No payment required &bull; Free custom route plan</span>
          </div>
        </div>

        <!-- Trust Badges Strip -->
        <div class="inq-trust-strip">
          <div class="inq-trust-item">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#D94E04" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>2–4 Hr Response</span>
          </div>
          <div class="inq-trust-item">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#D94E04" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>
            <span>Sherpa Certified</span>
          </div>
          <div class="inq-trust-item">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#D94E04" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            <span>No Booking Fees</span>
          </div>
        </div>
      </form>
  `;
}

export function getModalTemplate(trekTitle = "", departureInfo = "") {
  const cleanDefault = escapeHtml(String(trekTitle || "").replace(/^Inquiry:\s*/i, '').trim());
  const safeDeparture = escapeHtml(departureInfo);
  const defaultSubject = cleanDefault
    ? `Inquiry: ${cleanDefault}${safeDeparture ? ` (Departure: ${safeDeparture})` : ''}`
    : '';

  return `
    <div class="modal-card inq-modal-card inq-v2-card" role="dialog" aria-modal="true" aria-labelledby="modal-trek-title">
      <button id="modal-close-btn" class="modal-close" aria-label="Close Inquiry Modal" type="button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>

      <div class="inq-modal-header">
        <span class="inq-brand-badge">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>
          HIMALAYAN EXPEDITION INQUIRY
        </span>
        <h3 id="modal-trek-title" class="inq-modal-title">Plan Your Himalayan Trip</h3>
        <p class="inq-modal-subtitle">
          Get a custom itinerary &amp; quote from our Kathmandu Sherpa team within 2–4 hours.
        </p>
        <span class="inq-departure-tag" id="inq-departure-tag" style="${safeDeparture ? 'display: inline-flex;' : 'display: none;'}">
          ${safeDeparture ? `Departure: ${safeDeparture}` : ''}
        </span>
      </div>

      ${getInquiryFormBodyTemplate({
        prefix: 'inq',
        formId: 'custom-inquiry-form',
        cleanDefault,
        defaultSubject,
        safeDeparture,
        messageRows: 2
      })}
    </div>
  `;
}

function getKeywords(str) {
  return (str || '')
    .toLowerCase()
    .replace(/^inquiry:\s*/i, '')
    .replace(/\([a-z]{3}\s*\d+[^)]*\)/gi, ' ')
    .replace(/[^a-z0-9]/g, ' ')
    .split(/\s+/)
    .filter(w => w && !['trek', 'treks', 'tour', 'tours', 'days', 'day', 'and', 'with', 'the', 'from', 'via', 'to', 'in', 'of', 'for', 'inquiry'].includes(w));
}

function matchTitleToItem(title, items) {
  if (!title || !items || !items.length || title.includes('Leave a Review')) return null;

  const rawNorm = title.toLowerCase().replace(/^inquiry:\s*/i, '').replace(/[^a-z0-9]/g, '');

  // 1. Direct equality
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const val = item.getAttribute('data-value') || '';
    const cleanVal = val.toLowerCase().replace(/^inquiry:\s*/i, '').replace(/[^a-z0-9]/g, '');
    const cleanText = item.textContent.trim().toLowerCase().replace(/^inquiry:\s*/i, '').replace(/[^a-z0-9]/g, '');
    if (rawNorm === cleanVal || rawNorm === cleanText) {
      return item;
    }
  }

  // 2. Slug check
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const slug = item.getAttribute('data-slug');
    if (slug) {
      const slugNorm = slug.replace(/[^a-z0-9]/g, '');
      if (rawNorm.includes(slugNorm)) {
        return item;
      }
    }
  }

  // 3. Keyword scoring
  const titleWords = getKeywords(title);
  let bestItem = null;
  let maxScore = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const val = item.getAttribute('data-value') || '';
    const slug = item.getAttribute('data-slug') || '';
    const optWords = new Set([...getKeywords(val), ...getKeywords(slug)]);
    let score = 0;
    titleWords.forEach(w => {
      if (optWords.has(w) || (w === 'tengbuche' && optWords.has('tengboche'))) {
        score += 2;
      } else {
        for (let ow of optWords) {
          if (ow.length > 4 && (ow.startsWith(w) || w.startsWith(ow))) {
            score += 1;
            break;
          }
        }
      }
    });

    if (score > maxScore) {
      maxScore = score;
      bestItem = item;
    }
  }

  return maxScore > 0 ? bestItem : null;
}

/**
 * Shared controller for both the Inquiry Modal (#inquiry-modal) and the
 * Contact Us page Consultation Form (#contact-page-form-card).
 */
function createInquiryFormInstance({
  root,
  cardSelector,
  prefix = 'inq',
  source = 'MODAL',
  doneButtonText = 'Close & Back to Page',
  onBeforeReset = null,
  onAfterReset = null
}) {
  const pickerControllers = [];
  const el = (suffix) => document.getElementById(`${prefix}-${suffix}`);

  function closeAllDropdowns(exceptWrap = null) {
    pickerControllers.forEach(ctrl => {
      if (!exceptWrap || ctrl.wrap !== exceptWrap) {
        ctrl.close();
      }
    });
  }

  function setupCustomPicker({
    wrapId,
    inputId,
    dropdownId,
    listId,
    searchId = null,
    errorId = null,
    onSelect = null
  }) {
    const wrap = document.getElementById(wrapId);
    const input = document.getElementById(inputId);
    const dropdown = document.getElementById(dropdownId);
    const list = document.getElementById(listId);
    const search = searchId ? document.getElementById(searchId) : null;
    if (!wrap || !input || !dropdown || !list) return null;

    const filterList = (term) => {
      const cleanTerm = (term || '').trim().toLowerCase();
      const groups = list.querySelectorAll('.inq-opt-group');
      const items = list.querySelectorAll('.inq-opt-item');

      items.forEach(item => {
        const text = item.textContent.toLowerCase();
        const val = (item.getAttribute('data-value') || '').toLowerCase();
        item.style.display = (!cleanTerm || text.includes(cleanTerm) || val.includes(cleanTerm)) ? 'flex' : 'none';
      });

      groups.forEach(group => {
        let next = group.nextElementSibling;
        let hasVisible = false;
        while (next && !next.classList.contains('inq-opt-group')) {
          if (next.classList.contains('inq-opt-item') && next.style.display !== 'none') {
            hasVisible = true;
            break;
          }
          next = next.nextElementSibling;
        }
        group.style.display = hasVisible ? 'block' : 'none';
      });
    };

    const open = () => {
      closeAllDropdowns(wrap);
      dropdown.style.display = 'block';
      wrap.classList.add('open');
      input.setAttribute('aria-expanded', 'true');
      if (search) {
        search.value = '';
        filterList('');
        setTimeout(() => search.focus(), 50);
      }
    };

    const close = () => {
      dropdown.style.display = 'none';
      wrap.classList.remove('open');
      input.setAttribute('aria-expanded', 'false');
    };

    const toggle = () => {
      if (dropdown.style.display === 'none' || !dropdown.style.display) {
        open();
      } else {
        close();
      }
    };

    input.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        open();
      } else if (e.key === 'Escape') {
        close();
      }
    });

    if (search) {
      search.addEventListener('input', (e) => filterList(e.target.value));
      search.addEventListener('click', (e) => e.stopPropagation());
      search.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') close();
      });
    }

    list.addEventListener('click', (e) => {
      const item = e.target.closest('.inq-opt-item');
      if (!item) return;

      const label = item.textContent.trim();
      const val = item.getAttribute('data-value') || label;

      input.value = label;
      list.querySelectorAll('.inq-opt-item').forEach(it => it.classList.remove('selected'));
      item.classList.add('selected');

      input.classList.remove('has-error');
      if (errorId) {
        const err = document.getElementById(errorId);
        if (err) err.style.display = 'none';
      }

      if (onSelect) onSelect(label, val, item);
      close();
    });

    const controller = { wrap, close };
    pickerControllers.push(controller);
    return controller;
  }

  function setDateMode(mode) {
    const modeInput = el('date-mode');
    const exactWrap = el('exact-date-wrap');
    const monthPicker = el('month-picker');
    const exactInput = el('exact-date');
    const monthInput = el('month-season');
    const dateLabel = root.querySelector('.inq-date-label-row label');
    const tabs = root.querySelectorAll('.inq-date-tab');
    const errEl = el('date-error');

    const targetMode = mode === 'month' ? 'month' : 'exact';
    if (modeInput) modeInput.value = targetMode;

    tabs.forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-mode') === targetMode);
    });

    if (targetMode === 'month') {
      if (exactWrap) exactWrap.style.display = 'none';
      if (monthPicker) monthPicker.style.display = 'block';
      if (exactInput) {
        exactInput.required = false;
        exactInput.classList.remove('has-error');
      }
      if (monthInput) monthInput.required = true;
      if (dateLabel) dateLabel.setAttribute('for', `${prefix}-month-season`);
    } else {
      if (exactWrap) exactWrap.style.display = 'flex';
      if (monthPicker) monthPicker.style.display = 'none';
      if (exactInput) exactInput.required = true;
      if (monthInput) {
        monthInput.required = false;
        monthInput.classList.remove('has-error');
      }
      if (dateLabel) dateLabel.setAttribute('for', `${prefix}-exact-date`);
      closeAllDropdowns();
    }

    if (errEl) errEl.style.display = 'none';
  }

  function hydrateDynamicLists() {
    const countryList = el('country-list');
    if (countryList && !countryList.children.length) {
      countryList.innerHTML = buildCountryItems();
    }
    const optionsList = el('options-list');
    if (optionsList && !optionsList.children.length) {
      optionsList.innerHTML = getPackageOptionsHtml();
    }
    const monthList = el('month-list');
    if (monthList && !monthList.children.length) {
      monthList.innerHTML = buildMonthSeasonItems();
    }
    const trekkersList = el('trekkers-list');
    if (trekkersList && !trekkersList.children.length) {
      trekkersList.innerHTML = buildTravelerItems();
    }
  }

  function clearFormErrors() {
    root.querySelectorAll('.has-error').forEach(node => node.classList.remove('has-error'));
    root.querySelectorAll('.inq-error-msg').forEach(node => { node.style.display = 'none'; });
  }

  function bindInteractiveControls() {
    pickerControllers.length = 0;
    hydrateDynamicLists();

    const hiddenTrekInput = el('hidden-trek');
    const hiddenSubjectInput = el('hidden-subject');

    setupCustomPicker({
      wrapId: `${prefix}-country-picker`,
      inputId: `${prefix}-country`,
      dropdownId: `${prefix}-country-dropdown`,
      listId: `${prefix}-country-list`,
      searchId: `${prefix}-country-search`,
      errorId: `${prefix}-country-error`
    });

    setupCustomPicker({
      wrapId: `${prefix}-subject-picker`,
      inputId: `${prefix}-subject`,
      dropdownId: `${prefix}-options-dropdown`,
      listId: `${prefix}-options-list`,
      searchId: `${prefix}-package-search`,
      errorId: `${prefix}-subject-error`,
      onSelect: (label, val) => {
        if (hiddenTrekInput) hiddenTrekInput.value = label;
        if (hiddenSubjectInput) hiddenSubjectInput.value = val;
      }
    });

    setupCustomPicker({
      wrapId: `${prefix}-month-picker`,
      inputId: `${prefix}-month-season`,
      dropdownId: `${prefix}-month-dropdown`,
      listId: `${prefix}-month-list`,
      errorId: `${prefix}-date-error`
    });

    setupCustomPicker({
      wrapId: `${prefix}-trekkers-picker`,
      inputId: `${prefix}-trekkers`,
      dropdownId: `${prefix}-trekkers-dropdown`,
      listId: `${prefix}-trekkers-list`
    });

    root.querySelectorAll('.inq-date-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        setDateMode(tab.getAttribute('data-mode'));
      });
    });

    const exactDateWrap = el('exact-date-wrap');
    const exactDateInput = el('exact-date');
    if (exactDateInput) {
      const todayIso = new Date().toISOString().split('T')[0];
      exactDateInput.setAttribute('min', todayIso);
      exactDateInput.addEventListener('change', () => {
        exactDateInput.classList.remove('has-error');
        const err = el('date-error');
        if (err) err.style.display = 'none';
      });
    }
    if (exactDateWrap && exactDateInput) {
      exactDateWrap.addEventListener('click', () => {
        if (typeof exactDateInput.showPicker === 'function') {
          try {
            exactDateInput.showPicker();
          } catch (_err) {
            // Fallback for browsers blocking programmatic showPicker
          }
        }
      });
    }
  }

  function attachFormSubmit() {
    const inquiryForm = root.querySelector('form');
    if (!inquiryForm) return;

    inquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameEl = el('name');
      const emailEl = el('email');
      const countryEl = el('country');
      const phoneEl = el('phone');
      const trekkersEl = el('trekkers');
      const subjectEl = el('subject');
      const hiddenSubjEl = el('hidden-subject');
      const dateModeEl = el('date-mode');
      const exactDateEl = el('exact-date');
      const monthSeasonEl = el('month-season');
      const messageEl = el('message') || el('notes');
      const hiddenDepEl = el('hidden-departure');
      const submitBtn = el('submit-btn');

      let isValid = true;
      let firstInvalid = null;

      const markError = (fieldEl, errorSuffix) => {
        isValid = false;
        if (fieldEl) fieldEl.classList.add('has-error');
        const err = el(errorSuffix);
        if (err) err.style.display = 'block';
        if (!firstInvalid) firstInvalid = fieldEl;
      };

      const nameVal = nameEl ? nameEl.value.trim() : '';
      if (!nameVal || nameVal.length < 2) markError(nameEl, 'name-error');

      const emailVal = emailEl ? emailEl.value.trim() : '';
      if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) markError(emailEl, 'email-error');

      const countryVal = countryEl ? countryEl.value.trim() : '';
      if (!countryVal) markError(countryEl, 'country-error');

      const phoneVal = phoneEl ? phoneEl.value.trim() : '';
      if (!phoneVal || phoneVal.replace(/\D/g, '').length < 6) markError(phoneEl, 'phone-error');

      const packageDisplayVal = subjectEl && subjectEl.value ? subjectEl.value.trim() : '';
      if (!packageDisplayVal || packageDisplayVal.length < 3) markError(subjectEl, 'subject-error');

      const dateMode = dateModeEl ? dateModeEl.value : 'exact';
      const exactDateVal = exactDateEl ? exactDateEl.value.trim() : '';
      const monthSeasonVal = monthSeasonEl ? monthSeasonEl.value.trim() : '';
      const departureDate = hiddenDepEl ? hiddenDepEl.value.trim() : '';
      const chosenDate = dateMode === 'month' ? monthSeasonVal : exactDateVal;

      if (!chosenDate && !departureDate) {
        markError(dateMode === 'month' ? monthSeasonEl : exactDateEl, 'date-error');
      }

      if (!isValid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const preferredDate = chosenDate || departureDate || 'Flexible';
      const trekkers = trekkersEl && trekkersEl.value.trim() ? trekkersEl.value.trim() : '2 Persons (Most Popular)';
      const cleanTrekTitle = packageDisplayVal.replace(/^Inquiry:\s*/i, '').trim();
      const subjectVal = (hiddenSubjEl && hiddenSubjEl.value.trim())
        ? hiddenSubjEl.value.trim()
        : `Inquiry: ${cleanTrekTitle}`;
      const rawMessage = messageEl ? messageEl.value.trim() : '';
      const finalMessage = rawMessage.length >= 3
        ? rawMessage
        : `Trip inquiry for ${cleanTrekTitle} (${trekkers}, Target Date: ${preferredDate}, Country: ${countryVal}).`;

      try {
        localStorage.setItem('igloo_last_inquiry', JSON.stringify({
          trekTitle: cleanTrekTitle,
          subject: subjectVal,
          country: countryVal,
          departureDate: preferredDate,
          dateMode,
          name: nameVal,
          email: emailVal,
          phone: phoneVal,
          trekkers,
          message: finalMessage,
          submittedAt: new Date().toISOString()
        }));
      } catch (_err) {
        // LocalStorage fallback
      }

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <div class="spinner"></div>
          <span>Sending Your Inquiry...</span>
        `;
      }

      const waSummary = `Namaste Igloo Himalaya Treks! I just submitted an inquiry on your website.\n\n` +
        `• Name: ${nameVal}\n` +
        `• Country: ${countryVal}\n` +
        `• Package: ${cleanTrekTitle}\n` +
        `• Target Dates: ${preferredDate}\n` +
        `• Travelers: ${trekkers}\n` +
        `• Phone: ${phoneVal}` +
        (rawMessage ? `\n• Message: ${rawMessage}` : '');

      const waUrl = `https://wa.me/9779860843980?text=${encodeURIComponent(waSummary)}`;

      const emailPayload = {
        "Full Name": nameVal,
        "Email Address": emailVal,
        "Country": countryVal,
        "WhatsApp / Phone": phoneVal,
        "Trek or Tour Package": cleanTrekTitle,
        ...(departureDate ? { "Selected Departure": departureDate } : {}),
        "Target Travel Dates": preferredDate,
        "Date Selection Mode": dateMode === 'month' ? 'Month / Season' : 'Exact Date',
        "Travelers": trekkers,
        "Your Message": rawMessage || '(No additional message provided)',
        "Source Page URL": window.location.href,
        "Submitted At (NPT)": new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }) + ' (NPT)',
        "_subject": subjectVal.includes(nameVal) ? subjectVal : `${subjectVal} - ${nameVal}`,
        "_replyto": emailVal,
        "_template": "table",
        "_captcha": "false",
        "_autoresponse": `Namaste from Igloo Himalaya Treks! Thank you for inquiring about ${cleanTrekTitle}. Our senior trekking specialists in Kathmandu have received your details and are preparing your personalized route proposal, permit checklist, and quotation. We will respond within 2–4 hours.`
      };

      const selectedOpt = root.querySelector(`#${prefix}-options-list .inq-opt-item.selected`);
      const pathMatch = window.location.pathname.match(/^\/(?:trek|tour)\/([^/]+)/);
      const packageSlug = (selectedOpt && selectedOpt.getAttribute('data-slug')) || (pathMatch ? pathMatch[1] : undefined);

      const apiPayload = {
        name: nameVal,
        email: emailVal,
        phone: phoneVal,
        travelersLabel: trekkers,
        preferredDate,
        subject: subjectVal,
        message: finalMessage,
        packageSlug,
        packageTitle: cleanTrekTitle,
        source,
        sourceUrl: window.location.href,
        clientEmailFallback: true,
        customPlanJson: {
          country: countryVal,
          dateMode,
          targetDate: preferredDate,
          ...(departureDate ? { selectedDeparture: departureDate } : {})
        }
      };

      const renderSuccess = (referenceCode = '', serverWaUrl = '', initialStatus = '') => {
        const finalWaUrl = serverWaUrl || waUrl;
        const refBadgeHtml = referenceCode
          ? `<div style="display: inline-block; background: #EEF6FF; color: #0E3458; border: 1px solid #BFDBFE; border-radius: 999px; padding: 4px 12px; font-size: 0.82rem; font-weight: 700; margin-bottom: 12px;">Reference: ${escapeHtml(referenceCode)}</div>`
          : '';
        const card = inquiryForm.closest(cardSelector);
        if (!card) {
          alert('Thank you! Your inquiry has been submitted. Our team will contact you shortly.');
          if (onBeforeReset) onBeforeReset();
          inquiryForm.reset();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = false;
          if (originalBtnHtml) submitBtn.innerHTML = originalBtnHtml;
        }
        const originalHTML = card.innerHTML;

        card.innerHTML = `
          <div class="inq-success-wrap">
            <div class="inq-success-icon-box">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            ${refBadgeHtml}
            <h3 class="inq-success-title">Inquiry Received! Namaste, ${escapeHtml(nameVal)}</h3>
            <p class="inq-success-desc">
              Thank you for trusting <strong>Igloo Himalaya Treks</strong>! Our Senior Expedition Planner has received your inquiry for <strong>${escapeHtml(cleanTrekTitle)}</strong> (${escapeHtml(trekkers)}, ${escapeHtml(preferredDate)}).
              <br><br>
              We are preparing your personalized day-by-day route, gear checklist, and best price quotation. You will hear from us within <strong>2–4 hours</strong> on WhatsApp and Email.
            </p>
            <div class="inq-success-actions">
              <a href="${finalWaUrl}" target="_blank" rel="noopener" class="inq-submit-btn" style="width: auto; padding: 12px 28px; text-decoration: none;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                <span>Connect on WhatsApp for Instant Reply</span>
              </a>
              <button type="button" id="${prefix}-success-done-btn" class="btn" style="background: #F1F5F9; color: #0E3458; border: 1px solid #CBD5E1; padding: 12px 28px; border-radius: 12px; font-weight: 700; cursor: pointer;">
                ${escapeHtml(doneButtonText)}
              </button>
            </div>
            <div id="${prefix}-email-status" style="margin-top: 14px; font-size: 0.82rem; font-weight: 600; color: #475569; min-height: 18px;">
              ${escapeHtml(initialStatus)}
            </div>
            <div style="margin-top: 12px; font-size: 0.86rem; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 14px;">
              Direct Phone Assistance: <a href="tel:${OFFICIAL_PHONE}" style="color: #1A96C8; font-weight: 700; text-decoration: none;">${OFFICIAL_PHONE_DISPLAY}</a> &bull; Email: <a href="mailto:${OFFICIAL_EMAIL}" style="color: #1A96C8; font-weight: 700; text-decoration: none;">${OFFICIAL_EMAIL}</a>
            </div>
          </div>
        `;

        const doneBtn = card.querySelector(`#${prefix}-success-done-btn`);
        if (doneBtn) {
          doneBtn.addEventListener('click', () => {
            if (onBeforeReset) onBeforeReset();
            const restore = () => {
              card.innerHTML = originalHTML;
              bindInteractiveControls();
              attachFormSubmit();
              if (onAfterReset) onAfterReset();
            };
            if (onBeforeReset) {
              setTimeout(restore, 300);
            } else {
              restore();
            }
          });
        }
      };

      const fetchWithTimeout = async (url, options = {}, timeoutMs = 5000) => {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
          return await fetch(url, {
            ...options,
            ...(controller ? { signal: controller.signal } : {})
          });
        } finally {
          if (timerId) clearTimeout(timerId);
        }
      };

      const updateEmailStatus = (text, color = '#475569') => {
        const statusEl = document.getElementById(`${prefix}-email-status`);
        if (statusEl) {
          statusEl.textContent = text;
          statusEl.style.color = color;
        }
      };

      const submitNativeIframeFallback = (payload) => {
        try {
          const frameName = `igloo-formsubmit-frame-${prefix}`;
          let iframe = document.getElementById(frameName);
          if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = frameName;
            iframe.name = frameName;
            iframe.style.display = 'none';
            document.body.appendChild(iframe);
          }
          const hiddenForm = document.createElement('form');
          hiddenForm.method = 'POST';
          hiddenForm.action = 'https://formsubmit.co/igloohimalayatreks@gmail.com';
          hiddenForm.target = frameName;
          hiddenForm.style.display = 'none';
          Object.entries(payload).forEach(([k, v]) => {
            if (v === undefined || v === null) return;
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = k;
            input.value = String(v);
            hiddenForm.appendChild(input);
          });
          document.body.appendChild(hiddenForm);
          hiddenForm.submit();
          setTimeout(() => hiddenForm.remove(), 2000);
          return true;
        } catch (_err) {
          return false;
        }
      };

      const DEFAULT_WEB3FORMS_KEY = 'b89a642c-e9fc-44e2-8c4a-1151cab82ce5';

      const sendViaWeb3FormsClient = async (payload, accessKey = '', timeoutMs = 15000) => {
        const key = (accessKey || '').trim() || DEFAULT_WEB3FORMS_KEY;
        if (!key) return false;
        try {
          const formData = new FormData();
          formData.append('access_key', key);
          formData.append('from_name', 'Igloo Himalaya Treks');
          if (payload._subject) formData.append('subject', payload._subject);
          if (payload['Full Name']) formData.append('name', payload['Full Name']);
          if (payload['Email Address']) {
            formData.append('email', payload['Email Address']);
            formData.append('replyto', payload['Email Address']);
          }
          if (payload['Your Message']) {
            formData.append('message', payload['Your Message']);
          }
          Object.entries(payload).forEach(([k, v]) => {
            if (k.startsWith('_') || v === undefined || v === null) return;
            formData.append(k, String(v));
          });
          const res = await fetchWithTimeout('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: formData
          }, timeoutMs);
          const data = await res.json().catch(() => null);
          return Boolean(res.ok && data && (data.success === true || data.success === 'true'));
        } catch (_err) {
          return false;
        }
      };

      const sendFormSubmitFallback = async (refCode = '', timeoutMs = 90000, web3formsKey = '') => {
        const payload = refCode
          ? { "Reference Code": refCode, ...emailPayload }
          : emailPayload;

        const w3Sent = await sendViaWeb3FormsClient(payload, web3formsKey, 15000);
        if (w3Sent) {
          return { sent: true, via: 'web3forms' };
        }

        try {
          const formBody = new URLSearchParams();
          Object.entries(payload).forEach(([k, v]) => {
            if (v !== undefined && v !== null) formBody.append(k, String(v));
          });
          const res = await fetchWithTimeout('https://formsubmit.co/ajax/igloohimalayatreks@gmail.com', {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: formBody
          }, timeoutMs);
          const data = await res.json().catch(() => null);
          if (res.ok && data && (data.success === true || data.success === 'true')) {
            return { sent: true, via: 'formsubmit_ajax' };
          }
        } catch (_err) {
          // Blocked by extension/CORS or timed out — fall through to backend retry / native form
        }

        if (refCode) {
          try {
            const retryRes = await fetchWithTimeout(`/api/v1/public/inquiries/${encodeURIComponent(refCode)}/deliver-email`, {
              method: 'POST',
              headers: { 'Accept': 'application/json' }
            }, 30000);
            const retryJson = await retryRes.json().catch(() => null);
            if (retryRes.ok && retryJson && retryJson.success && retryJson.data && retryJson.data.emailSent) {
              return { sent: true, via: 'server_relay' };
            }
          } catch (_err) {
            // Fall through to native hidden-iframe POST
          }
        }

        const nativeSubmitted = submitNativeIframeFallback(payload);
        return { sent: nativeSubmitted, via: nativeSubmitted ? 'native_form' : 'failed' };
      };

      fetchWithTimeout('/api/v1/public/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(apiPayload)
      }, 10000)
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.success) {
            throw new Error('Backend API unavailable');
          }
          const { referenceCode, whatsappUrl, emailSent, web3formsAccessKey } = data.data;
          if (emailSent) {
            renderSuccess(referenceCode, whatsappUrl, 'Email confirmation sent to our team ✓');
            updateEmailStatus('Email confirmation sent to our team ✓', '#059669');
          } else {
            renderSuccess(referenceCode, whatsappUrl, 'Sending email copy to our team...');
            sendFormSubmitFallback(referenceCode, 90000, web3formsAccessKey || '').then((relay) => {
              if (relay && relay.sent) {
                updateEmailStatus('Email copy delivered to Igloo Himalaya Treks ✓', '#059669');
              } else {
                updateEmailStatus('Saved in our system — please also tap WhatsApp above for instant chat.', '#B45309');
              }
            });
          }
        })
        .catch(() => {
          renderSuccess('', '', 'Sending inquiry directly to our email...');
          sendFormSubmitFallback('', 90000, '').then((relay) => {
            if (relay && relay.sent) {
              updateEmailStatus('Inquiry sent to Igloo Himalaya Treks email ✓', '#059669');
            } else {
              updateEmailStatus('Please tap WhatsApp above to connect immediately.', '#B45309');
            }
          });
        });
    });
  }

  root.addEventListener('input', (e) => {
    const target = e.target;
    if (target && target.classList.contains('has-error')) {
      target.classList.remove('has-error');
      const errEl = document.getElementById(`${target.id}-error`);
      if (errEl) errEl.style.display = 'none';
    }
  });

  document.addEventListener('click', (e) => {
    const clickedInsidePicker = pickerControllers.some(ctrl => ctrl.wrap.contains(e.target));
    if (!clickedInsidePicker) {
      closeAllDropdowns();
    }
  });

  bindInteractiveControls();
  attachFormSubmit();

  return {
    pickerControllers,
    closeAllDropdowns,
    clearFormErrors,
    setDateMode,
    el
  };
}

export function setupInquiryModal() {
  let modalOverlay = document.getElementById('inquiry-modal');
  let controller = null;

  const closeModal = () => {
    if (modalOverlay) {
      modalOverlay.classList.remove('active');
      setTimeout(() => {
        modalOverlay.style.display = 'none';
      }, 200);
    }
    if (controller) controller.closeAllDropdowns();
    document.body.style.overflow = '';
  };

  const ensureModalInitialized = () => {
    modalOverlay = document.getElementById('inquiry-modal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'inquiry-modal';
      modalOverlay.className = 'modal-overlay';
      modalOverlay.style.display = 'none';
      modalOverlay.innerHTML = getModalTemplate();
      document.body.appendChild(modalOverlay);
    } else if (!modalOverlay.querySelector('.inq-v2-card') || !modalOverlay.querySelector('#inq-country-picker')) {
      modalOverlay.className = 'modal-overlay';
      modalOverlay.innerHTML = getModalTemplate();
    }

    if (!controller) {
      controller = createInquiryFormInstance({
        root: modalOverlay,
        cardSelector: '.modal-card',
        prefix: 'inq',
        source: 'MODAL',
        doneButtonText: 'Close & Back to Page',
        onBeforeReset: closeModal
      });
    }
  };

  const openModal = (title = "", departure = "") => {
    ensureModalInitialized();
    const cleanTitle = (title || "")
      .replace(/^Inquiry:\s*/i, '')
      .trim();

    const hiddenTrekInput = controller.el('hidden-trek');
    const hiddenSubjectInput = controller.el('hidden-subject');
    const departureTag = controller.el('departure-tag');
    const hiddenDepartureInput = controller.el('hidden-departure');
    const subjectInput = controller.el('subject');
    const optionsList = controller.el('options-list');

    if (hiddenTrekInput) hiddenTrekInput.value = cleanTitle;

    if (departureTag) {
      if (departure) {
        departureTag.textContent = `Departure: ${departure}`;
        departureTag.style.display = 'inline-flex';
        if (hiddenDepartureInput) hiddenDepartureInput.value = departure;
      } else {
        departureTag.textContent = '';
        departureTag.style.display = 'none';
        if (hiddenDepartureInput) hiddenDepartureInput.value = '';
      }
    }

    if (optionsList && subjectInput) {
      const items = Array.from(optionsList.querySelectorAll('.inq-opt-item'));
      items.forEach(it => it.classList.remove('selected'));

      if (!cleanTitle) {
        subjectInput.value = '';
        if (hiddenTrekInput) hiddenTrekInput.value = '';
        if (hiddenSubjectInput) hiddenSubjectInput.value = '';
      } else {
        const matchItem = matchTitleToItem(cleanTitle, items);

        if (matchItem) {
          matchItem.classList.add('selected');
          const formattedSubj = matchItem.getAttribute('data-value') || `Inquiry: ${cleanTitle}`;
          const displayLabel = matchItem.textContent.trim();
          subjectInput.value = displayLabel;
          if (hiddenTrekInput) hiddenTrekInput.value = displayLabel;
          if (hiddenSubjectInput) {
            hiddenSubjectInput.value = departure ? `${formattedSubj} (Departure: ${departure})` : formattedSubj;
          }
        } else if (cleanTitle.toLowerCase().includes('custom') || cleanTitle.toLowerCase().includes('tailor')) {
          subjectInput.value = "Tailor-Made Custom Himalayan Itinerary";
          if (hiddenSubjectInput) hiddenSubjectInput.value = "Inquiry: Tailor-Made Custom Himalayan Itinerary";
        } else {
          subjectInput.value = cleanTitle;
          if (hiddenSubjectInput) {
            hiddenSubjectInput.value = `Inquiry: ${cleanTitle}${departure ? ` (Departure: ${departure})` : ''}`;
          }
        }
      }
    }

    controller.clearFormErrors();
    controller.closeAllDropdowns();

    if (modalOverlay) {
      modalOverlay.style.display = 'flex';
      requestAnimationFrame(() => {
        modalOverlay.classList.add('active');
      });
    }
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      const nameInput = controller.el('name');
      if (nameInput) nameInput.focus();
    }, 100);
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('.play-video-trigger, .video-card, .video-story-card, .video-thumb-card, .how-works-video-wrapper, .video-review-card, [data-video-src], [data-video-url]')) {
      return;
    }

    const closeTrigger = e.target.closest('.modal-close, #modal-close-btn, #close-inquiry-modal, #inq-success-close-btn');
    if (closeTrigger && modalOverlay && modalOverlay.contains(closeTrigger)) {
      closeModal();
      return;
    }

    if (e.target === modalOverlay) {
      closeModal();
      return;
    }

    const btn = e.target.closest([
      '.open-inquiry-btn',
      '.open-inquiry-modal-btn',
      '.open-inquiry-modal-trigger',
      '.btn-journey-pill',
      '.btn-book-now',
      '#btn-select-private-date',
      '.btn-leave-review',
      '.mega-talk-pill',
      '.mobile-drawer-cta',
      '[data-inquiry-type]'
    ].join(', '));

    if (btn) {
      e.preventDefault();

      let title = btn.getAttribute('data-trek-title') || btn.getAttribute('data-inquiry-type');
      let departureInfo = '';

      const depRow = btn.closest('.departure-item-row');
      if (depRow) {
        const depTitleEl = depRow.querySelector('.departure-title');
        const depPriceEl = depRow.querySelector('.departure-price');
        if (depTitleEl) {
          departureInfo = depTitleEl.textContent.trim();
          if (depPriceEl) departureInfo += ` (${depPriceEl.textContent.trim()})`;
        }
      }

      if (!title) {
        const isPackagePage = Boolean(document.querySelector('[data-trek-details-wrapper]')) ||
                              /^\/(?:trek|tour)\//.test(window.location.pathname);
        const pageH1 = isPackagePage ? document.querySelector('h1') : null;
        title = (pageH1 && pageH1.textContent.trim()) ? pageH1.textContent.trim() : "";
      }

      const inquiryMessage = btn.getAttribute('data-inquiry-message');
      openModal(title, departureInfo);
      const messageInput = controller ? controller.el('message') : null;
      if (inquiryMessage && messageInput) {
        messageInput.value = inquiryMessage;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('active')) {
      const anyOpen = controller && controller.pickerControllers.some(ctrl => ctrl.wrap.classList.contains('open'));
      if (anyOpen) {
        controller.closeAllDropdowns();
      } else {
        closeModal();
      }
    }
  });

  if (typeof window !== 'undefined' && ['#inquiry-modal', '#book', '#inquire'].includes(window.location.hash)) {
    const isPackagePage = Boolean(document.querySelector('[data-trek-details-wrapper]')) ||
                          /^\/(?:trek|tour)\//.test(window.location.pathname);
    const pageH1 = isPackagePage ? document.querySelector('h1') : null;
    const autoTitle = (pageH1 && pageH1.textContent.trim()) ? pageH1.textContent.trim() : "";
    openModal(autoTitle);
  }
}

export function setupContactPageForm() {
  const formCard = document.getElementById('contact-page-form-card');
  if (!formCard) return;

  createInquiryFormInstance({
    root: formCard,
    cardSelector: '.contact-form-card',
    prefix: 'c',
    source: 'CONTACT_PAGE',
    doneButtonText: 'Send Another Inquiry'
  });
}

function initInquirySystems() {
  setupInquiryModal();
  setupContactPageForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initInquirySystems);
} else {
  initInquirySystems();
}
