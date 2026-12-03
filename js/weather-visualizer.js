const WEATHER_PROFILES = {
  "ruby-valley-heritage-trail-test": {
    regionTitle: "Ganesh Himal / Ruby Valley Regional Climate",
    monthData: [
      { name: "January", min: -8, max: 12 },
      { name: "February", min: -6, max: 14 },
      { name: "March", min: -2, max: 17 },
      { name: "April", min: 3, max: 20 },
      { name: "May", min: 7, max: 22 },
      { name: "June", min: 11, max: 23 },
      { name: "July", min: 13, max: 23 },
      { name: "August", min: 13, max: 23 },
      { name: "September", min: 10, max: 21 },
      { name: "October", min: 4, max: 18 },
      { name: "November", min: -1, max: 15 },
      { name: "December", min: -6, max: 13 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,460 m)", min: 5, max: 20 },
      { label: "Day 2 (2,238 m)", min: 3, max: 17 },
      { label: "Day 3 (3,270 m)", min: -1, max: 12 },
      { label: "Day 4 (3,850 m)", min: -4, max: 9 },
      { label: "Day 5 (1,875 m)", min: 4, max: 18 },
      { label: "Day 6 (1,700 m)", min: 5, max: 19 },
      { label: "Day 7 (1,600 m)", min: 6, max: 20 },
      { label: "Day 8 (950 m)", min: 9, max: 24 },
      { label: "Day 9 (1,400 m)", min: 5, max: 21 }
    ]
  },
  "gokyo_luxury": {
    regionTitle: "Gokyo Valley / Khumbu Regional Climate",
    monthData: [
      { name: "January", min: -17, max: 4 },
      { name: "February", min: -15, max: 5 },
      { name: "March", min: -10, max: 8 },
      { name: "April", min: -5, max: 11 },
      { name: "May", min: -1, max: 13 },
      { name: "June", min: 3, max: 14 },
      { name: "July", min: 5, max: 14 },
      { name: "August", min: 5, max: 14 },
      { name: "September", min: 2, max: 13 },
      { name: "October", min: -4, max: 10 },
      { name: "November", min: -10, max: 7 },
      { name: "December", min: -15, max: 5 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 3 (2,610 m / 8,563 ft)", min: -3, max: 14 },
      { label: "Day 4 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 5 (3,880 m / 12,730 ft)", min: -9, max: 9 },
      { label: "Day 6 (4,000 m / 13,123 ft)", min: -10, max: 8 },
      { label: "Day 7 (4,470 m / 14,665 ft)", min: -13, max: 6 },
      { label: "Day 8 (4,790 m / 15,715 ft)", min: -15, max: 4 },
      { label: "Day 9 (5,357 m / 17,575 ft)", min: -17, max: 2 },
      { label: "Day 10 (4,000 m / 13,123 ft)", min: -10, max: 8 },
      { label: "Day 11 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 12 (2,860 m / 9,383 ft)", min: -4, max: 13 },
      { label: "Day 13 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 14 (Departure)", min: 4, max: 20 }
    ]
  },
  "gokyo-lakes-luxury-trek": {
    regionTitle: "Gokyo Valley / Khumbu Regional Climate",
    monthData: [
      { name: "January", min: -17, max: 4 },
      { name: "February", min: -15, max: 5 },
      { name: "March", min: -10, max: 8 },
      { name: "April", min: -5, max: 11 },
      { name: "May", min: -1, max: 13 },
      { name: "June", min: 3, max: 14 },
      { name: "July", min: 5, max: 14 },
      { name: "August", min: 5, max: 14 },
      { name: "September", min: 2, max: 13 },
      { name: "October", min: -4, max: 10 },
      { name: "November", min: -10, max: 7 },
      { name: "December", min: -15, max: 5 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 3 (2,610 m / 8,563 ft)", min: -3, max: 14 },
      { label: "Day 4 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 5 (3,880 m / 12,730 ft)", min: -9, max: 9 },
      { label: "Day 6 (4,000 m / 13,123 ft)", min: -10, max: 8 },
      { label: "Day 7 (4,470 m / 14,665 ft)", min: -13, max: 6 },
      { label: "Day 8 (4,790 m / 15,715 ft)", min: -15, max: 4 },
      { label: "Day 9 (5,357 m / 17,575 ft)", min: -17, max: 2 },
      { label: "Day 10 (4,000 m / 13,123 ft)", min: -10, max: 8 },
      { label: "Day 11 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 12 (2,860 m / 9,383 ft)", min: -4, max: 13 },
      { label: "Day 13 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 14 (Departure)", min: 4, max: 20 }
    ]
  },


  "everest-base-camp-trek-16-days": {
    regionTitle: "Khumbu / Everest Base Camp Regional Climate",
    monthData: [
      { name: "January", min: -17, max: 4 },
      { name: "February", min: -15, max: 5 },
      { name: "March", min: -10, max: 8 },
      { name: "April", min: -5, max: 11 },
      { name: "May", min: -1, max: 13 },
      { name: "June", min: 3, max: 14 },
      { name: "July", min: 5, max: 14 },
      { name: "August", min: 5, max: 14 },
      { name: "September", min: 2, max: 13 },
      { name: "October", min: -4, max: 10 },
      { name: "November", min: -10, max: 7 },
      { name: "December", min: -15, max: 5 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 3 (2,610 m / 8,563 ft)", min: -3, max: 14 },
      { label: "Day 4 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 5 (3,880 m / 12,730 ft)", min: -9, max: 9 },
      { label: "Day 6 (3,867 m / 12,687 ft)", min: -9, max: 9 },
      { label: "Day 7 (4,410 m / 14,468 ft)", min: -12, max: 7 },
      { label: "Day 8 (5,083 m / 16,676 ft)", min: -14, max: 5 },
      { label: "Day 9 (4,940 m / 16,207 ft)", min: -13, max: 6 },
      { label: "Day 10 (5,364 m / 17,598 ft)", min: -16, max: 3 },
      { label: "Day 11 (5,545 m / 18,192 ft)", min: -18, max: 2 },
      { label: "Day 12 (3,867 m / 12,687 ft)", min: -9, max: 9 },
      { label: "Day 13 (2,835 m / 9,301 ft)", min: -4, max: 13 },
      { label: "Day 14 (2,860 m / 9,383 ft)", min: -4, max: 13 },
      { label: "Day 15 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 16 (Departure)", min: 4, max: 20 }
    ]
  },
  "ebc_16": {
    regionTitle: "Khumbu / Everest Base Camp Regional Climate",
    monthData: [
      { name: "January", min: -17, max: 4 },
      { name: "February", min: -15, max: 5 },
      { name: "March", min: -10, max: 8 },
      { name: "April", min: -5, max: 11 },
      { name: "May", min: -1, max: 13 },
      { name: "June", min: 3, max: 14 },
      { name: "July", min: 5, max: 14 },
      { name: "August", min: 5, max: 14 },
      { name: "September", min: 2, max: 13 },
      { name: "October", min: -4, max: 10 },
      { name: "November", min: -10, max: 7 },
      { name: "December", min: -15, max: 5 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 3 (2,610 m / 8,563 ft)", min: -3, max: 14 },
      { label: "Day 4 (3,440 m / 11,286 ft)", min: -7, max: 11 },
      { label: "Day 5 (3,880 m / 12,730 ft)", min: -9, max: 9 },
      { label: "Day 6 (3,867 m / 12,687 ft)", min: -9, max: 9 },
      { label: "Day 7 (4,410 m / 14,468 ft)", min: -12, max: 7 },
      { label: "Day 8 (5,083 m / 16,676 ft)", min: -14, max: 5 },
      { label: "Day 9 (4,940 m / 16,207 ft)", min: -13, max: 6 },
      { label: "Day 10 (5,364 m / 17,598 ft)", min: -16, max: 3 },
      { label: "Day 11 (5,545 m / 18,192 ft)", min: -18, max: 2 },
      { label: "Day 12 (3,867 m / 12,687 ft)", min: -9, max: 9 },
      { label: "Day 13 (2,835 m / 9,301 ft)", min: -4, max: 13 },
      { label: "Day 14 (2,860 m / 9,383 ft)", min: -4, max: 13 },
      { label: "Day 15 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 16 (Departure)", min: 4, max: 20 }
    ]
  },
  "short-annapurna-base-camp-trek": {
    regionTitle: "Annapurna Sanctuary / Modi Khola Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 8 },
      { name: "February", min: -8, max: 10 },
      { name: "March", min: -4, max: 14 },
      { name: "April", min: 1, max: 17 },
      { name: "May", min: 5, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 11, max: 21 },
      { name: "August", min: 10, max: 20 },
      { name: "September", min: 7, max: 18 },
      { name: "October", min: 1, max: 15 },
      { name: "November", min: -5, max: 11 },
      { name: "December", min: -8, max: 9 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 3 (2,340 m / 7,677 ft)", min: 4, max: 17 },
      { label: "Day 4 (3,200 m / 10,498 ft)", min: -1, max: 12 },
      { label: "Day 5 (4,130 m / 13,550 ft)", min: -8, max: 6 },
      { label: "Day 6 (2,310 m / 7,578 ft)", min: 3, max: 16 },
      { label: "Day 7 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 8 (1,400 m / 4,593 ft)", min: 6, max: 22 },
      { label: "Day 9 (1,400 m / 4,593 ft)", min: 6, max: 22 }
    ]
  },
  "short_abc": {
    regionTitle: "Annapurna Sanctuary / Modi Khola Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 8 },
      { name: "February", min: -8, max: 10 },
      { name: "March", min: -4, max: 14 },
      { name: "April", min: 1, max: 17 },
      { name: "May", min: 5, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 11, max: 21 },
      { name: "August", min: 10, max: 20 },
      { name: "September", min: 7, max: 18 },
      { name: "October", min: 1, max: 15 },
      { name: "November", min: -5, max: 11 },
      { name: "December", min: -8, max: 9 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 3 (2,340 m / 7,677 ft)", min: 4, max: 17 },
      { label: "Day 4 (3,200 m / 10,498 ft)", min: -1, max: 12 },
      { label: "Day 5 (4,130 m / 13,550 ft)", min: -8, max: 6 },
      { label: "Day 6 (2,310 m / 7,578 ft)", min: 3, max: 16 },
      { label: "Day 7 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 8 (1,400 m / 4,593 ft)", min: 6, max: 22 },
      { label: "Day 9 (1,400 m / 4,593 ft)", min: 6, max: 22 }
    ]
  },
  "annapurna-base-camp-trek-via-poon-hill": {
    regionTitle: "Annapurna Sanctuary & Poon Hill Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 8 },
      { name: "February", min: -8, max: 10 },
      { name: "March", min: -4, max: 14 },
      { name: "April", min: 1, max: 17 },
      { name: "May", min: 5, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 11, max: 21 },
      { name: "August", min: 10, max: 20 },
      { name: "September", min: 7, max: 18 },
      { name: "October", min: 1, max: 15 },
      { name: "November", min: -5, max: 11 },
      { name: "December", min: -8, max: 9 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 3 (1,980 m / 6,496 ft)", min: 5, max: 19 },
      { label: "Day 4 (2,885 m / 9,465 ft)", min: 0, max: 13 },
      { label: "Day 5 (2,660 m / 8,727 ft)", min: 1, max: 14 },
      { label: "Day 6 (2,170 m / 7,119 ft)", min: 4, max: 17 },
      { label: "Day 7 (2,800 m / 9,186 ft)", min: 0, max: 13 },
      { label: "Day 8 (4,130 m / 13,550 ft)", min: -8, max: 6 },
      { label: "Day 9 (2,315 m / 7,595 ft)", min: 3, max: 16 },
      { label: "Day 10 (1,775 m / 5,823 ft)", min: 6, max: 20 },
      { label: "Day 11 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 12 (1,400 m / 4,593 ft)", min: 6, max: 22 },
      { label: "Day 13 (1,400 m / 4,593 ft)", min: 6, max: 22 }
    ]
  },
  "abc_poon_hill": {
    regionTitle: "Annapurna Sanctuary & Poon Hill Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 8 },
      { name: "February", min: -8, max: 10 },
      { name: "March", min: -4, max: 14 },
      { name: "April", min: 1, max: 17 },
      { name: "May", min: 5, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 11, max: 21 },
      { name: "August", min: 10, max: 20 },
      { name: "September", min: 7, max: 18 },
      { name: "October", min: 1, max: 15 },
      { name: "November", min: -5, max: 11 },
      { name: "December", min: -8, max: 9 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 3 (1,980 m / 6,496 ft)", min: 5, max: 19 },
      { label: "Day 4 (2,885 m / 9,465 ft)", min: 0, max: 13 },
      { label: "Day 5 (2,660 m / 8,727 ft)", min: 1, max: 14 },
      { label: "Day 6 (2,170 m / 7,119 ft)", min: 4, max: 17 },
      { label: "Day 7 (2,800 m / 9,186 ft)", min: 0, max: 13 },
      { label: "Day 8 (4,130 m / 13,550 ft)", min: -8, max: 6 },
      { label: "Day 9 (2,315 m / 7,595 ft)", min: 3, max: 16 },
      { label: "Day 10 (1,775 m / 5,823 ft)", min: 6, max: 20 },
      { label: "Day 11 (850 m / 2,789 ft)", min: 10, max: 24 },
      { label: "Day 12 (1,400 m / 4,593 ft)", min: 6, max: 22 },
      { label: "Day 13 (1,400 m / 4,593 ft)", min: 6, max: 22 }
    ]
  },
  "chitwan-national-park-safari": {
    regionTitle: "Chitwan National Park & Terai Lowlands Climate",
    monthData: [
      { name: "January", min: 8, max: 24 },
      { name: "February", min: 11, max: 27 },
      { name: "March", min: 16, max: 33 },
      { name: "April", min: 21, max: 37 },
      { name: "May", min: 24, max: 38 },
      { name: "June", min: 25, max: 36 },
      { name: "July", min: 26, max: 34 },
      { name: "August", min: 26, max: 34 },
      { name: "September", min: 24, max: 33 },
      { name: "October", min: 19, max: 31 },
      { name: "November", min: 13, max: 28 },
      { name: "December", min: 9, max: 24 }
    ],
    baseDailyData: [
      { label: "Sauraha / Chitwan Lowlands (150 m)", min: 18, max: 31 },
      { label: "Rapti River Banks (150 m)", min: 17, max: 30 },
      { label: "Chitwan Forest Interior (160 m)", min: 18, max: 29 },
      { label: "Kathmandu Valley (1400 m)", min: 12, max: 25 }
    ]
  },
  "chitwan-jungle-safari-tour": {
    regionTitle: "Chitwan National Park & Terai Lowlands Climate",
    monthData: [
      { name: "January", min: 8, max: 24 },
      { name: "February", min: 11, max: 27 },
      { name: "March", min: 16, max: 33 },
      { name: "April", min: 21, max: 37 },
      { name: "May", min: 24, max: 38 },
      { name: "June", min: 25, max: 36 },
      { name: "July", min: 26, max: 34 },
      { name: "August", min: 26, max: 34 },
      { name: "September", min: 24, max: 33 },
      { name: "October", min: 19, max: 31 },
      { name: "November", min: 13, max: 28 },
      { name: "December", min: 9, max: 24 }
    ],
    baseDailyData: [
      { label: "Sauraha / Chitwan Lowlands (150 m)", min: 18, max: 31 },
      { label: "Rapti River Banks (150 m)", min: 17, max: 30 },
      { label: "Chitwan Forest Interior (160 m)", min: 18, max: 29 },
      { label: "Kathmandu Valley (1400 m)", min: 12, max: 25 }
    ]
  },
  "chitwan-safari": {
    regionTitle: "Chitwan National Park & Terai Lowlands Climate",
    monthData: [
      { name: "January", min: 8, max: 24 },
      { name: "February", min: 11, max: 27 },
      { name: "March", min: 16, max: 33 },
      { name: "April", min: 21, max: 37 },
      { name: "May", min: 24, max: 38 },
      { name: "June", min: 25, max: 36 },
      { name: "July", min: 26, max: 34 },
      { name: "August", min: 26, max: 34 },
      { name: "September", min: 24, max: 33 },
      { name: "October", min: 19, max: 31 },
      { name: "November", min: 13, max: 28 },
      { name: "December", min: 9, max: 24 }
    ],
    baseDailyData: [
      { label: "Sauraha / Chitwan Lowlands (150 m)", min: 18, max: 31 },
      { label: "Rapti River Banks (150 m)", min: 17, max: 30 },
      { label: "Chitwan Forest Interior (160 m)", min: 18, max: 29 },
      { label: "Kathmandu Valley (1400 m)", min: 12, max: 25 }
    ]
  },
  "chitwan": {
    regionTitle: "Chitwan National Park & Terai Lowlands Climate",
    monthData: [
      { name: "January", min: 8, max: 24 },
      { name: "February", min: 11, max: 27 },
      { name: "March", min: 16, max: 33 },
      { name: "April", min: 21, max: 37 },
      { name: "May", min: 24, max: 38 },
      { name: "June", min: 25, max: 36 },
      { name: "July", min: 26, max: 34 },
      { name: "August", min: 26, max: 34 },
      { name: "September", min: 24, max: 33 },
      { name: "October", min: 19, max: 31 },
      { name: "November", min: 13, max: 28 },
      { name: "December", min: 9, max: 24 }
    ],
    baseDailyData: [
      { label: "Sauraha / Chitwan Lowlands (150 m)", min: 18, max: 31 },
      { label: "Rapti River Banks (150 m)", min: 17, max: 30 },
      { label: "Chitwan Forest Interior (160 m)", min: 18, max: 29 },
      { label: "Kathmandu Valley (1400 m)", min: 12, max: 25 }
    ]
  },
  "cycling-tour-around-kathmandu-valley": {
    regionTitle: "Kathmandu Valley & Trail Ridges Climate",
    monthData: [
      { name: "January", min: 3, max: 18 },
      { name: "February", min: 5, max: 20 },
      { name: "March", min: 9, max: 25 },
      { name: "April", min: 12, max: 28 },
      { name: "May", min: 16, max: 29 },
      { name: "June", min: 19, max: 28 },
      { name: "July", min: 20, max: 28 },
      { name: "August", min: 20, max: 27 },
      { name: "September", min: 18, max: 27 },
      { name: "October", min: 12, max: 26 },
      { name: "November", min: 7, max: 22 },
      { name: "December", min: 4, max: 19 }
    ],
    baseDailyData: [
      { label: "Kathmandu Valley (1350 m)", min: 14, max: 24 },
      { label: "Mudkhu Ridge (1550 m)", min: 12, max: 22 },
      { label: "Budhanilkantha (1480 m)", min: 13, max: 23 },
      { label: "Jamacho Hill (2128 m)", min: 8, max: 18 },
      { label: "Phulchowki Trail (2600 m)", min: 6, max: 15 },
      { label: "Valley Floor Return (1350 m)", min: 14, max: 24 }
    ]
  },
  "one-day-bicycle-trip-kathmandu": {
    regionTitle: "Kathmandu Valley & Trail Ridges Climate",
    monthData: [
      { name: "January", min: 3, max: 18 },
      { name: "February", min: 5, max: 20 },
      { name: "March", min: 9, max: 25 },
      { name: "April", min: 12, max: 28 },
      { name: "May", min: 16, max: 29 },
      { name: "June", min: 19, max: 28 },
      { name: "July", min: 20, max: 28 },
      { name: "August", min: 20, max: 27 },
      { name: "September", min: 18, max: 27 },
      { name: "October", min: 12, max: 26 },
      { name: "November", min: 7, max: 22 },
      { name: "December", min: 4, max: 19 }
    ],
    baseDailyData: [
      { label: "Kathmandu Valley (1350 m)", min: 14, max: 24 },
      { label: "Mudkhu Ridge (1550 m)", min: 12, max: 22 },
      { label: "Budhanilkantha (1480 m)", min: 13, max: 23 },
      { label: "Jamacho Hill (2128 m)", min: 8, max: 18 },
      { label: "Phulchowki Trail (2600 m)", min: 6, max: 15 },
      { label: "Valley Floor Return (1350 m)", min: 14, max: 24 }
    ]
  },
  "cycling_tour_around_kathmandu_valley": {
    regionTitle: "Kathmandu Valley & Trail Ridges Climate",
    monthData: [
      { name: "January", min: 3, max: 18 },
      { name: "February", min: 5, max: 20 },
      { name: "March", min: 9, max: 25 },
      { name: "April", min: 12, max: 28 },
      { name: "May", min: 16, max: 29 },
      { name: "June", min: 19, max: 28 },
      { name: "July", min: 20, max: 28 },
      { name: "August", min: 20, max: 27 },
      { name: "September", min: 18, max: 27 },
      { name: "October", min: 12, max: 26 },
      { name: "November", min: 7, max: 22 },
      { name: "December", min: 4, max: 19 }
    ],
    baseDailyData: [
      { label: "Kathmandu Valley (1350 m)", min: 14, max: 24 },
      { label: "Mudkhu Ridge (1550 m)", min: 12, max: 22 },
      { label: "Budhanilkantha (1480 m)", min: 13, max: 23 },
      { label: "Jamacho Hill (2128 m)", min: 8, max: 18 },
      { label: "Phulchowki Trail (2600 m)", min: 6, max: 15 },
      { label: "Valley Floor Return (1350 m)", min: 14, max: 24 }
    ]
  },
  "jamacho-hike": {
    regionTitle: "Shivapuri Nagarjun & Jamacho Ridge Climate",
    monthData: [
      { name: "January", min: 2, max: 17 },
      { name: "February", min: 4, max: 19 },
      { name: "March", min: 8, max: 24 },
      { name: "April", min: 11, max: 27 },
      { name: "May", min: 15, max: 28 },
      { name: "June", min: 18, max: 27 },
      { name: "July", min: 19, max: 27 },
      { name: "August", min: 19, max: 26 },
      { name: "September", min: 17, max: 26 },
      { name: "October", min: 11, max: 25 },
      { name: "November", min: 6, max: 21 },
      { name: "December", min: 3, max: 18 }
    ],
    baseDailyData: [
      { label: "Kathmandu Hotel (1400 m)", min: 13, max: 23 },
      { label: "Fulbari Gate (1480 m)", min: 12, max: 22 },
      { label: "Nagarjun Mid-Forest (1800 m)", min: 10, max: 20 },
      { label: "Jamacho Gumba (2128 m)", min: 8, max: 18 },
      { label: "Forest Trail Descent (1800 m)", min: 10, max: 20 },
      { label: "Fulbari Gate Return (1480 m)", min: 12, max: 22 },
      { label: "Hotel Drop-off (1400 m)", min: 13, max: 23 }
    ]
  },
  "jamacho_hike": {
    regionTitle: "Shivapuri Nagarjun & Jamacho Ridge Climate",
    monthData: [
      { name: "January", min: 2, max: 17 },
      { name: "February", min: 4, max: 19 },
      { name: "March", min: 8, max: 24 },
      { name: "April", min: 11, max: 27 },
      { name: "May", min: 15, max: 28 },
      { name: "June", min: 18, max: 27 },
      { name: "July", min: 19, max: 27 },
      { name: "August", min: 19, max: 26 },
      { name: "September", min: 17, max: 26 },
      { name: "October", min: 11, max: 25 },
      { name: "November", min: 6, max: 21 },
      { name: "December", min: 3, max: 18 }
    ],
    baseDailyData: [
      { label: "Kathmandu Hotel (1400 m)", min: 13, max: 23 },
      { label: "Fulbari Gate (1480 m)", min: 12, max: 22 },
      { label: "Nagarjun Mid-Forest (1800 m)", min: 10, max: 20 },
      { label: "Jamacho Gumba (2128 m)", min: 8, max: 18 },
      { label: "Forest Trail Descent (1800 m)", min: 10, max: 20 },
      { label: "Fulbari Gate Return (1480 m)", min: 12, max: 22 },
      { label: "Hotel Drop-off (1400 m)", min: 13, max: 23 }
    ]
  },
  "kathmandu-cultural-heritage-tour": {
    regionTitle: "Kathmandu Valley & Heritage Zones Climate",
    monthData: [
      { name: "January", min: 3, max: 19 },
      { name: "February", min: 5, max: 21 },
      { name: "March", min: 9, max: 26 },
      { name: "April", min: 13, max: 29 },
      { name: "May", min: 17, max: 30 },
      { name: "June", min: 20, max: 29 },
      { name: "July", min: 21, max: 29 },
      { name: "August", min: 20, max: 29 },
      { name: "September", min: 19, max: 28 },
      { name: "October", min: 13, max: 27 },
      { name: "November", min: 8, max: 23 },
      { name: "December", min: 4, max: 20 }
    ],
    baseDailyData: [
      { label: "Boudhanath Stupa (1400 m)", min: 14, max: 24 },
      { label: "Changu Narayan (1600 m)", min: 12, max: 22 },
      { label: "Bhaktapur Durbar (1400 m)", min: 14, max: 24 },
      { label: "Pashupatinath (1380 m)", min: 14, max: 24 },
      { label: "Patan Durbar (1400 m)", min: 14, max: 24 },
      { label: "Kathmandu Durbar (1400 m)", min: 14, max: 24 },
      { label: "Swayambhunath (1480 m)", min: 13, max: 23 }
    ]
  },
  "kathmandu-heritage-tour": {
    regionTitle: "Kathmandu Valley & Heritage Zones Climate",
    monthData: [
      { name: "January", min: 3, max: 19 },
      { name: "February", min: 5, max: 21 },
      { name: "March", min: 9, max: 26 },
      { name: "April", min: 13, max: 29 },
      { name: "May", min: 17, max: 30 },
      { name: "June", min: 20, max: 29 },
      { name: "July", min: 21, max: 29 },
      { name: "August", min: 20, max: 29 },
      { name: "September", min: 19, max: 28 },
      { name: "October", min: 13, max: 27 },
      { name: "November", min: 8, max: 23 },
      { name: "December", min: 4, max: 20 }
    ],
    baseDailyData: [
      { label: "Boudhanath Stupa (1400 m)", min: 14, max: 24 },
      { label: "Changu Narayan (1600 m)", min: 12, max: 22 },
      { label: "Bhaktapur Durbar (1400 m)", min: 14, max: 24 },
      { label: "Pashupatinath (1380 m)", min: 14, max: 24 },
      { label: "Patan Durbar (1400 m)", min: 14, max: 24 },
      { label: "Kathmandu Durbar (1400 m)", min: 14, max: 24 },
      { label: "Swayambhunath (1480 m)", min: 13, max: 23 }
    ]
  },
  "kathmandu_heritage_tour": {
    regionTitle: "Kathmandu Valley & Heritage Zones Climate",
    monthData: [
      { name: "January", min: 3, max: 19 },
      { name: "February", min: 5, max: 21 },
      { name: "March", min: 9, max: 26 },
      { name: "April", min: 13, max: 29 },
      { name: "May", min: 17, max: 30 },
      { name: "June", min: 20, max: 29 },
      { name: "July", min: 21, max: 29 },
      { name: "August", min: 20, max: 29 },
      { name: "September", min: 19, max: 28 },
      { name: "October", min: 13, max: 27 },
      { name: "November", min: 8, max: 23 },
      { name: "December", min: 4, max: 20 }
    ],
    baseDailyData: [
      { label: "Boudhanath Stupa (1400 m)", min: 14, max: 24 },
      { label: "Changu Narayan (1600 m)", min: 12, max: 22 },
      { label: "Bhaktapur Durbar (1400 m)", min: 14, max: 24 },
      { label: "Pashupatinath (1380 m)", min: 14, max: 24 },
      { label: "Patan Durbar (1400 m)", min: 14, max: 24 },
      { label: "Kathmandu Durbar (1400 m)", min: 14, max: 24 },
      { label: "Swayambhunath (1480 m)", min: 13, max: 23 }
    ]
  },
  "rara-lake-jeep-tour": {
    regionTitle: "Rara Lake & Karnali Climate Patterns",
    monthData: [
      { name: "January", min: -6, max: 7 },
      { name: "February", min: -4, max: 9 },
      { name: "March", min: 0, max: 14 },
      { name: "April", min: 4, max: 18 },
      { name: "May", min: 8, max: 22 },
      { name: "June", min: 12, max: 24 },
      { name: "July", min: 14, max: 23 },
      { name: "August", min: 13, max: 22 },
      { name: "September", min: 10, max: 20 },
      { name: "October", min: 3, max: 16 },
      { name: "November", min: -2, max: 12 },
      { name: "December", min: -5, max: 8 }
    ],
    baseDailyData: [
      { label: "Kathmandu (1,400 m)", min: 8, max: 24 },
      { label: "Kohalpur (175 m)", min: 14, max: 32 },
      { label: "Manma (Kalikot) (2,033 m)", min: 6, max: 20 },
      { label: "Rara Lake (2,990 m)", min: 1, max: 16 },
      { label: "Murma Top (3,700 m)", min: -3, max: 11 },
      { label: "Kathmandu Return (1,400 m)", min: 8, max: 24 }
    ]
  },
  "rara_lake_jeep_tour": {
    regionTitle: "Rara Lake & Karnali Climate Patterns",
    monthData: [
      { name: "January", min: -6, max: 7 },
      { name: "February", min: -4, max: 9 },
      { name: "March", min: 0, max: 14 },
      { name: "April", min: 4, max: 18 },
      { name: "May", min: 8, max: 22 },
      { name: "June", min: 12, max: 24 },
      { name: "July", min: 14, max: 23 },
      { name: "August", min: 13, max: 22 },
      { name: "September", min: 10, max: 20 },
      { name: "October", min: 3, max: 16 },
      { name: "November", min: -2, max: 12 },
      { name: "December", min: -5, max: 8 }
    ],
    baseDailyData: [
      { label: "Kathmandu (1,400 m)", min: 8, max: 24 },
      { label: "Kohalpur (175 m)", min: 14, max: 32 },
      { label: "Manma (Kalikot) (2,033 m)", min: 6, max: 20 },
      { label: "Rara Lake (2,990 m)", min: 1, max: 16 },
      { label: "Murma Top (3,700 m)", min: -3, max: 11 },
      { label: "Kathmandu Return (1,400 m)", min: 8, max: 24 }
    ]
  },
  "everest-base-camp-helicopter-tour": {
    regionTitle: "Hotel Everest View & Khumbu Flying Weather",
    monthData: [
      { name: "January", min: -14, max: 3 },
      { name: "February", min: -12, max: 5 },
      { name: "March", min: -7, max: 8 },
      { name: "April", min: -3, max: 12 },
      { name: "May", min: 1, max: 14 },
      { name: "June", min: 5, max: 15 },
      { name: "July", min: 7, max: 16 },
      { name: "August", min: 6, max: 15 },
      { name: "September", min: 4, max: 13 },
      { name: "October", min: -3, max: 10 },
      { name: "November", min: -8, max: 7 },
      { name: "December", min: -12, max: 4 }
    ],
    baseDailyData: [
      { label: "Kathmandu Departure (1,400 m)", min: 4, max: 22 },
      { label: "Lukla Airport Stop (2,846 m)", min: -2, max: 14 },
      { label: "Everest BC / Kala Patthar Aerial (5,364 m)", min: -16, max: -2 },
      { label: "Hotel Everest View (3,880 m)", min: -8, max: 8 },
      { label: "Lukla Refuel (2,846 m)", min: -2, max: 14 },
      { label: "Kathmandu Return (1,400 m)", min: 4, max: 22 }
    ]
  },
  "everest-heli-tour": {
    regionTitle: "Hotel Everest View & Khumbu Flying Weather",
    monthData: [
      { name: "January", min: -14, max: 3 },
      { name: "February", min: -12, max: 5 },
      { name: "March", min: -7, max: 8 },
      { name: "April", min: -3, max: 12 },
      { name: "May", min: 1, max: 14 },
      { name: "June", min: 5, max: 15 },
      { name: "July", min: 7, max: 16 },
      { name: "August", min: 6, max: 15 },
      { name: "September", min: 4, max: 13 },
      { name: "October", min: -3, max: 10 },
      { name: "November", min: -8, max: 7 },
      { name: "December", min: -12, max: 4 }
    ],
    baseDailyData: [
      { label: "Kathmandu Departure (1,400 m)", min: 4, max: 22 },
      { label: "Lukla Airport Stop (2,846 m)", min: -2, max: 14 },
      { label: "Everest BC / Kala Patthar Aerial (5,364 m)", min: -16, max: -2 },
      { label: "Hotel Everest View (3,880 m)", min: -8, max: 8 },
      { label: "Lukla Refuel (2,846 m)", min: -2, max: 14 },
      { label: "Kathmandu Return (1,400 m)", min: 4, max: 22 }
    ]
  },
  "annapurna-circuit-luxury-trek": {
    regionTitle: "Annapurna Circuit / Thorong La Regional Climate",
    monthData: [
      { name: "January", min: -14, max: 5 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -7, max: 11 },
      { name: "April", min: -2, max: 14 },
      { name: "May", min: 3, max: 16 },
      { name: "June", min: 7, max: 17 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 8, max: 17 },
      { name: "September", min: 5, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -8, max: 8 },
      { name: "December", min: -12, max: 6 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (1860 m / 6102 ft)", min: 6, max: 21 },
      { label: "Day 3 (2670 m / 8760 ft)", min: 1, max: 16 },
      { label: "Day 4 (3300 m / 10827 ft)", min: -3, max: 13 },
      { label: "Day 5 (3660 m / 12008 ft)", min: -6, max: 11 },
      { label: "Day 6 (3540 m / 11614 ft)", min: -5, max: 11 },
      { label: "Day 7 (3540 m / 11614 ft)", min: -5, max: 11 },
      { label: "Day 8 (4050 m / 13287 ft)", min: -9, max: 8 },
      { label: "Day 9 (4450 m / 14600 ft)", min: -12, max: 5 },
      { label: "Day 10 (5416 m / 3800 m)", min: -18, max: 2 },
      { label: "Day 11 (822 m / 2697 ft)", min: 12, max: 26 },
      { label: "Day 12 (1400 m / 4593 ft)", min: 6, max: 22 },
      { label: "Day 13 (1400 m / 4593 ft)", min: 6, max: 22 }
    ]
  },
  "annapurna-circuit-trek": {
    regionTitle: "Annapurna Circuit / Thorong La Regional Climate",
    monthData: [
      { name: "January", min: -14, max: 5 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -7, max: 11 },
      { name: "April", min: -2, max: 14 },
      { name: "May", min: 3, max: 16 },
      { name: "June", min: 7, max: 17 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 8, max: 17 },
      { name: "September", min: 5, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -8, max: 8 },
      { name: "December", min: -12, max: 6 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,300 m / 4,265 ft)", min: 6, max: 22 },
      { label: "Day 3 (1,960 m / 6,430 ft)", min: 3, max: 18 },
      { label: "Day 4 (2,650 m / 8,694 ft)", min: 1, max: 16 },
      { label: "Day 5 (3,300 m / 10,827 ft)", min: -3, max: 13 },
      { label: "Day 6 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 7 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 8 (4,050 m / 13,287 ft)", min: -9, max: 8 },
      { label: "Day 9 (4,540 m / 14,895 ft)", min: -13, max: 4 },
      { label: "Day 10 (5,416 m / 3,800 m)", min: -18, max: 2 },
      { label: "Day 11 (2,750 m / 9,022 ft)", min: 1, max: 16 },
      { label: "Day 12 (850 m / 2,789 ft)", min: 12, max: 26 },
      { label: "Day 13 (1,350 m / 4,429 ft)", min: 6, max: 22 },
      { label: "Day 14 (1,350 m / 4,429 ft)", min: 6, max: 22 }
    ]
  },
  "annapurna_circuit_trek": {
    regionTitle: "Annapurna Circuit / Thorong La Regional Climate",
    monthData: [
      { name: "January", min: -14, max: 5 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -7, max: 11 },
      { name: "April", min: -2, max: 14 },
      { name: "May", min: 3, max: 16 },
      { name: "June", min: 7, max: 17 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 8, max: 17 },
      { name: "September", min: 5, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -8, max: 8 },
      { name: "December", min: -12, max: 6 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,300 m / 4,265 ft)", min: 6, max: 22 },
      { label: "Day 3 (1,960 m / 6,430 ft)", min: 3, max: 18 },
      { label: "Day 4 (2,650 m / 8,694 ft)", min: 1, max: 16 },
      { label: "Day 5 (3,300 m / 10,827 ft)", min: -3, max: 13 },
      { label: "Day 6 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 7 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 8 (4,050 m / 13,287 ft)", min: -9, max: 8 },
      { label: "Day 9 (4,540 m / 14,895 ft)", min: -13, max: 4 },
      { label: "Day 10 (5,416 m / 3,800 m)", min: -18, max: 2 },
      { label: "Day 11 (2,750 m / 9,022 ft)", min: 1, max: 16 },
      { label: "Day 12 (850 m / 2,789 ft)", min: 12, max: 26 },
      { label: "Day 13 (1,350 m / 4,429 ft)", min: 6, max: 22 },
      { label: "Day 14 (1,350 m / 4,429 ft)", min: 6, max: 22 }
    ]
  },
  "classic-annapurna-circuit-trek": {
    regionTitle: "Annapurna Circuit / Thorong La Regional Climate",
    monthData: [
      { name: "January", min: -14, max: 5 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -7, max: 11 },
      { name: "April", min: -2, max: 14 },
      { name: "May", min: 3, max: 16 },
      { name: "June", min: 7, max: 17 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 8, max: 17 },
      { name: "September", min: 5, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -8, max: 8 },
      { name: "December", min: -12, max: 6 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (1,300 m / 4,265 ft)", min: 6, max: 22 },
      { label: "Day 3 (1,960 m / 6,430 ft)", min: 3, max: 18 },
      { label: "Day 4 (2,650 m / 8,694 ft)", min: 1, max: 16 },
      { label: "Day 5 (3,300 m / 10,827 ft)", min: -3, max: 13 },
      { label: "Day 6 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 7 (3,540 m / 11,614 ft)", min: -5, max: 11 },
      { label: "Day 8 (4,050 m / 13,287 ft)", min: -9, max: 8 },
      { label: "Day 9 (4,540 m / 14,895 ft)", min: -13, max: 4 },
      { label: "Day 10 (5,416 m / 3,800 m)", min: -18, max: 2 },
      { label: "Day 11 (2,750 m / 9,022 ft)", min: 1, max: 16 },
      { label: "Day 12 (850 m / 2,789 ft)", min: 12, max: 26 },
      { label: "Day 13 (1,350 m / 4,429 ft)", min: 6, max: 22 },
      { label: "Day 14 (1,350 m / 4,429 ft)", min: 6, max: 22 }
    ]
  },
  "annapurna_circuit_luxury": {
    regionTitle: "Annapurna Circuit / Thorong La Regional Climate",
    monthData: [
      { name: "January", min: -14, max: 5 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -7, max: 11 },
      { name: "April", min: -2, max: 14 },
      { name: "May", min: 3, max: 16 },
      { name: "June", min: 7, max: 17 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 8, max: 17 },
      { name: "September", min: 5, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -8, max: 8 },
      { name: "December", min: -12, max: 6 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (1860 m / 6102 ft)", min: 6, max: 21 },
      { label: "Day 3 (2670 m / 8760 ft)", min: 1, max: 16 },
      { label: "Day 4 (3300 m / 10827 ft)", min: -3, max: 13 },
      { label: "Day 5 (3660 m / 12008 ft)", min: -6, max: 11 },
      { label: "Day 6 (3540 m / 11614 ft)", min: -5, max: 11 },
      { label: "Day 7 (3540 m / 11614 ft)", min: -5, max: 11 },
      { label: "Day 8 (4050 m / 13287 ft)", min: -9, max: 8 },
      { label: "Day 9 (4450 m / 14600 ft)", min: -12, max: 5 },
      { label: "Day 10 (5416 m / 3800 m)", min: -18, max: 2 },
      { label: "Day 11 (822 m / 2697 ft)", min: 12, max: 26 },
      { label: "Day 12 (1400 m / 4593 ft)", min: 6, max: 22 },
      { label: "Day 13 (1400 m / 4593 ft)", min: 6, max: 22 }
    ]
  },
  "north-annapurna-base-camp-trek": {
    regionTitle: "Northern Annapurna / Panch Pokhari Averages",
    monthData: [
      { name: "January", min: -12, max: 7 },
      { name: "February", min: -10, max: 8 },
      { name: "March", min: -6, max: 12 },
      { name: "April", min: -2, max: 15 },
      { name: "May", min: 3, max: 17 },
      { name: "June", min: 7, max: 18 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 9, max: 18 },
      { name: "September", min: 6, max: 16 },
      { name: "October", min: -1, max: 13 },
      { name: "November", min: -6, max: 10 },
      { name: "December", min: -10, max: 8 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (830 m / 2723 ft)", min: 10, max: 24 },
      { label: "Day 3 (3160 m / 10367 ft)", min: -4, max: 13 },
      { label: "Day 4 (3551 m / 11650 ft)", min: -7, max: 11 },
      { label: "Day 5 (4050 m / 13287 ft)", min: -10, max: 8 },
      { label: "Day 6 (4190 m / 13747 ft)", min: -11, max: 7 },
      { label: "Day 7 (822 m / 2697 ft)", min: 10, max: 25 },
      { label: "Day 8 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 9 (1400 m / 4593 ft)", min: 4, max: 20 }
    ]
  },
  "north-annapurna": {
    regionTitle: "Northern Annapurna / Panch Pokhari Averages",
    monthData: [
      { name: "January", min: -12, max: 7 },
      { name: "February", min: -10, max: 8 },
      { name: "March", min: -6, max: 12 },
      { name: "April", min: -2, max: 15 },
      { name: "May", min: 3, max: 17 },
      { name: "June", min: 7, max: 18 },
      { name: "July", min: 9, max: 18 },
      { name: "August", min: 9, max: 18 },
      { name: "September", min: 6, max: 16 },
      { name: "October", min: -1, max: 13 },
      { name: "November", min: -6, max: 10 },
      { name: "December", min: -10, max: 8 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (830 m / 2723 ft)", min: 10, max: 24 },
      { label: "Day 3 (3160 m / 10367 ft)", min: -4, max: 13 },
      { label: "Day 4 (3551 m / 11650 ft)", min: -7, max: 11 },
      { label: "Day 5 (4050 m / 13287 ft)", min: -10, max: 8 },
      { label: "Day 6 (4190 m / 13747 ft)", min: -11, max: 7 },
      { label: "Day 7 (822 m / 2697 ft)", min: 10, max: 25 },
      { label: "Day 8 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 9 (1400 m / 4593 ft)", min: 4, max: 20 }
    ]
  },
  "tengboche-trek": {
    regionTitle: "Tengboche / Lower Khumbu Averages",
    monthData: [
      { name: "January", min: -14, max: 6 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -8, max: 10 },
      { name: "April", min: -3, max: 13 },
      { name: "May", min: 1, max: 15 },
      { name: "June", min: 5, max: 16 },
      { name: "July", min: 7, max: 16 },
      { name: "August", min: 7, max: 16 },
      { name: "September", min: 4, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -7, max: 9 },
      { name: "December", min: -12, max: 7 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (2610 m / 8563 ft)", min: -4, max: 14 },
      { label: "Day 3 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 4 (3880 m / 12730 ft)", min: -10, max: 9 },
      { label: "Day 5 (3860 m / 12664 ft)", min: -10, max: 9 },
      { label: "Day 6 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 7 (2860 m / 9383 ft)", min: -5, max: 13 },
      { label: "Day 8 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 9 (1400 m / 4593 ft)", min: 4, max: 20 }
    ]
  },
  "tengboche": {
    regionTitle: "Tengboche / Lower Khumbu Averages",
    monthData: [
      { name: "January", min: -14, max: 6 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -8, max: 10 },
      { name: "April", min: -3, max: 13 },
      { name: "May", min: 1, max: 15 },
      { name: "June", min: 5, max: 16 },
      { name: "July", min: 7, max: 16 },
      { name: "August", min: 7, max: 16 },
      { name: "September", min: 4, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -7, max: 9 },
      { name: "December", min: -12, max: 7 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (2610 m / 8563 ft)", min: -4, max: 14 },
      { label: "Day 3 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 4 (3880 m / 12730 ft)", min: -10, max: 9 },
      { label: "Day 5 (3860 m / 12664 ft)", min: -10, max: 9 },
      { label: "Day 6 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 7 (2860 m / 9383 ft)", min: -5, max: 13 },
      { label: "Day 8 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 9 (1400 m / 4593 ft)", min: 4, max: 20 }
    ]
  },
  "tengbuche": {
    regionTitle: "Tengboche / Lower Khumbu Averages",
    monthData: [
      { name: "January", min: -14, max: 6 },
      { name: "February", min: -12, max: 7 },
      { name: "March", min: -8, max: 10 },
      { name: "April", min: -3, max: 13 },
      { name: "May", min: 1, max: 15 },
      { name: "June", min: 5, max: 16 },
      { name: "July", min: 7, max: 16 },
      { name: "August", min: 7, max: 16 },
      { name: "September", min: 4, max: 15 },
      { name: "October", min: -2, max: 12 },
      { name: "November", min: -7, max: 9 },
      { name: "December", min: -12, max: 7 }
    ],
    baseDailyData: [
      { label: "Day 1 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 2 (2610 m / 8563 ft)", min: -4, max: 14 },
      { label: "Day 3 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 4 (3880 m / 12730 ft)", min: -10, max: 9 },
      { label: "Day 5 (3860 m / 12664 ft)", min: -10, max: 9 },
      { label: "Day 6 (3440 m / 11286 ft)", min: -8, max: 11 },
      { label: "Day 7 (2860 m / 9383 ft)", min: -5, max: 13 },
      { label: "Day 8 (1400 m / 4593 ft)", min: 4, max: 20 },
      { label: "Day 9 (1400 m / 4593 ft)", min: 4, max: 20 }
    ]
  },
  "default": {
    regionTitle: "Everest Averages",
    monthData: [
      { name: "January", min: -15, max: 9 },
      { name: "February", min: -20, max: 11 },
      { name: "March", min: -2, max: 15 },
      { name: "April", min: 1, max: 18 },
      { name: "May", min: 4, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 10, max: 19 },
      { name: "August", min: 10, max: 19 },
      { name: "September", min: 9, max: 18 },
      { name: "October", min: 2, max: 16 },
      { name: "November", min: -5, max: 12 },
      { name: "December", min: -10, max: 10 }
    ],
    baseDailyData: [
      { label: "Day 1 (1300 m / 4265 ft)", min: 5, max: 19 },
      { label: "Day 2 (2651 m / 8697 ft)", min: -10, max: 11 },
      { label: "Day 3 (3440 m / 11286 ft)", min: -15, max: 6 },
      { label: "Day 4 (3700 m / 12139 ft)", min: -15, max: 6 },
      { label: "Day 5 (3956 m / 12979 ft)", min: -17, max: 5 },
      { label: "Day 6 (4380 m / 14370 ft)", min: -25, max: -5 },
      { label: "Day 7 (4380 m / 14370 ft)", min: -25, max: -5 },
      { label: "Day 8 (4938 m / 16200 ft)", min: -20, max: 0 },
      { label: "Day 9 (5160 m / 16929 ft)", min: -20, max: -3 },
      { label: "Day 10 (4371 m / 14340 ft)", min: -15, max: 4 },
      { label: "Day 11 (3440 m / 11286 ft)", min: -15, max: 6 },
      { label: "Day 12 (2860 m / 9383 ft)", min: -10, max: 11 },
      { label: "Day 13 (1300 m / 4265 ft)", min: 5, max: 19 }
    ]
  },
  "kathmandu_day_tour": {
    regionTitle: "Kathmandu Valley Averages",
    monthData: [
      { name: "January", min: 3, max: 19 },
      { name: "February", min: 5, max: 21 },
      { name: "March", min: 9, max: 26 },
      { name: "April", min: 13, max: 29 },
      { name: "May", min: 17, max: 30 },
      { name: "June", min: 20, max: 29 },
      { name: "July", min: 21, max: 29 },
      { name: "August", min: 20, max: 29 },
      { name: "September", min: 19, max: 28 },
      { name: "October", min: 13, max: 27 },
      { name: "November", min: 8, max: 23 },
      { name: "December", min: 4, max: 20 }
    ],
    baseDailyData: [
      { label: "Hotel Pickup (1350 m)", min: 14, max: 23 },
      { label: "Swayambhunath (1400 m)", min: 13, max: 22 },
      { label: "Kathmandu Durbar (1340 m)", min: 15, max: 25 },
      { label: "Patan Durbar (1335 m)", min: 15, max: 25 },
      { label: "Pashupatinath (1310 m)", min: 14, max: 24 },
      { label: "Boudhanath Stupa (1330 m)", min: 15, max: 25 },
      { label: "Hotel Drop-off (1350 m)", min: 14, max: 23 }
    ]
  },
  "honeymoon_tour": {
    regionTitle: "Honeymoon Multi-Region Averages",
    monthData: [
      { name: "January", min: 4, max: 20 },
      { name: "February", min: 7, max: 23 },
      { name: "March", min: 11, max: 27 },
      { name: "April", min: 15, max: 30 },
      { name: "May", min: 19, max: 32 },
      { name: "June", min: 22, max: 33 },
      { name: "July", min: 23, max: 32 },
      { name: "August", min: 23, max: 32 },
      { name: "September", min: 21, max: 31 },
      { name: "October", min: 16, max: 28 },
      { name: "November", min: 10, max: 24 },
      { name: "December", min: 5, max: 21 }
    ],
    baseDailyData: [
      { label: "Day 1: Kathmandu (1350 m)", min: 14, max: 24 },
      { label: "Day 2: Nagarkot (2175 m)", min: 8, max: 18 },
      { label: "Day 3: Pokhara (820 m)", min: 14, max: 26 },
      { label: "Day 4: Fewa Lake (820 m)", min: 15, max: 26 },
      { label: "Day 5: Sarangkot (1592 m)", min: 11, max: 21 },
      { label: "Day 6: Ghandruk (1940 m)", min: 9, max: 19 },
      { label: "Day 7: Pokhara (820 m)", min: 15, max: 26 },
      { label: "Day 8: Chitwan (150 m)", min: 19, max: 31 },
      { label: "Day 9: Chitwan Safari (150 m)", min: 19, max: 32 },
      { label: "Day 10: Kathmandu (1350 m)", min: 14, max: 24 },
      { label: "Day 11: Departure (1350 m)", min: 14, max: 24 }
    ]
  },
  "chisapani_nagarkot": {
    regionTitle: "Kathmandu Rim & Ridge Averages",
    monthData: [
      { name: "January", min: 1, max: 14 },
      { name: "February", min: 3, max: 16 },
      { name: "March", min: 7, max: 21 },
      { name: "April", min: 11, max: 24 },
      { name: "May", min: 14, max: 25 },
      { name: "June", min: 17, max: 25 },
      { name: "July", min: 18, max: 24 },
      { name: "August", min: 18, max: 24 },
      { name: "September", min: 16, max: 23 },
      { name: "October", min: 11, max: 21 },
      { name: "November", min: 6, max: 17 },
      { name: "December", min: 2, max: 15 }
    ],
    baseDailyData: [
      { label: "Day 1: Sundarijal (1460 m)", min: 13, max: 23 },
      { label: "Day 1: Chisapani (2165 m)", min: 7, max: 17 },
      { label: "Day 2: Chauki Bhanjyang (1800 m)", min: 10, max: 20 },
      { label: "Day 2: Nagarkot (2175 m)", min: 7, max: 17 },
      { label: "Day 3: Changunarayan (1540 m)", min: 13, max: 23 },
      { label: "Day 3: Kathmandu Return (1350 m)", min: 14, max: 24 }
    ]
  },
  "khopra_ridge": {
    regionTitle: "Khopra Ridge & Annapurna South Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 4 },
      { name: "February", min: -8, max: 6 },
      { name: "March", min: -4, max: 10 },
      { name: "April", min: 0, max: 14 },
      { name: "May", min: 4, max: 16 },
      { name: "June", min: 8, max: 17 },
      { name: "July", min: 10, max: 18 },
      { name: "August", min: 9, max: 17 },
      { name: "September", min: 6, max: 15 },
      { name: "October", min: 0, max: 12 },
      { name: "November", min: -5, max: 8 },
      { name: "December", min: -9, max: 5 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 2 (827 m / 2,713 ft)", min: 12, max: 25 },
      { label: "Day 3 (2,630 m / 8,629 ft)", min: 2, max: 16 },
      { label: "Day 4 (3,350 m / 10,991 ft)", min: -3, max: 12 },
      { label: "Day 5 (3,660 m / 12,008 ft)", min: -6, max: 9 },
      { label: "Day 6 (4,660 m / 15,289 ft)", min: -11, max: 4 },
      { label: "Day 7 (2,214 m / 7,264 ft)", min: 4, max: 18 },
      { label: "Day 8 (2,850 m / 9,350 ft)", min: 1, max: 15 },
      { label: "Day 9 (827 m / 2,713 ft)", min: 12, max: 25 },
      { label: "Day 10 (1,400 m / 4,593 ft)", min: 4, max: 20 },
      { label: "Day 11 (1,400 m / 4,593 ft)", min: 4, max: 20 }
    ]
  }
};

// Aliases
WEATHER_PROFILES["annapurna-base-camp-heli-return"] = {
    regionTitle: "Annapurna Sanctuary & Poon Hill Regional Climate",
    monthData: [
      { name: "January", min: -10, max: 8 },
      { name: "February", min: -8, max: 10 },
      { name: "March", min: -4, max: 14 },
      { name: "April", min: 1, max: 17 },
      { name: "May", min: 5, max: 19 },
      { name: "June", min: 9, max: 20 },
      { name: "July", min: 11, max: 21 },
      { name: "August", min: 10, max: 20 },
      { name: "September", min: 7, max: 18 },
      { name: "October", min: 1, max: 15 },
      { name: "November", min: -5, max: 11 },
      { name: "December", min: -8, max: 9 }
    ],
    baseDailyData: [
      { label: "Day 1 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 2 (827 m / 2,713 ft)", min: 10, max: 24 },
      { label: "Day 3 (2,050 m / 6,725 ft)", min: 5, max: 19 },
      { label: "Day 4 (2,860 m / 9,383 ft)", min: 0, max: 13 },
      { label: "Day 5 (2,310 m / 7,578 ft)", min: 3, max: 16 },
      { label: "Day 6 (2,200 m / 7,217 ft)", min: 4, max: 17 },
      { label: "Day 7 (3,230 m / 10,597 ft)", min: -2, max: 10 },
      { label: "Day 8 (4,130 m / 13,550 ft)", min: -8, max: 6 },
      { label: "Day 9 (827 m / 2,713 ft)", min: 10, max: 24 },
      { label: "Day 10 (1,350 m / 4,429 ft)", min: 4, max: 20 },
      { label: "Day 11 (1,350 m / 4,429 ft)", min: 4, max: 20 }
    ]
  };
WEATHER_PROFILES["abc_heli"] = WEATHER_PROFILES["annapurna-base-camp-trek-via-poon-hill"];
WEATHER_PROFILES["one-day-kathmandu-city-tour"] = WEATHER_PROFILES["kathmandu_day_tour"];
WEATHER_PROFILES["honeymoon-tour-in-nepal"] = WEATHER_PROFILES["honeymoon_tour"];
WEATHER_PROFILES["chisapani-nagarkot-trek"] = WEATHER_PROFILES["chisapani_nagarkot"];
WEATHER_PROFILES["khopra-ridge-trek"] = WEATHER_PROFILES["khopra_ridge"];
WEATHER_PROFILES["kailash-mansarovar-yatra"] = {
  regionTitle: "Western Tibet Plateau & Mount Kailash (Ngari) Climate",
  monthData: [
    { name: "January", min: -20, max: -2 },
    { name: "February", min: -18, max: 1 },
    { name: "March", min: -13, max: 4 },
    { name: "April", min: -8, max: 8 },
    { name: "May", min: -3, max: 12 },
    { name: "June", min: 2, max: 15 },
    { name: "July", min: 4, max: 16 },
    { name: "August", min: 3, max: 15 },
    { name: "September", min: 0, max: 12 },
    { name: "October", min: -8, max: 7 },
    { name: "November", min: -15, max: 2 },
    { name: "December", min: -19, max: -1 }
  ],
  baseDailyData: [
    { label: "Day 1 (1,400 m / 4,593 ft)", min: 4, max: 19 },
    { label: "Day 2 (1,400 m / 4,593 ft)", min: 4, max: 19 },
    { label: "Day 3 (1,750 m / 5,741 ft)", min: 2, max: 16 },
    { label: "Day 4 (2,700 m / 8,858 ft)", min: -3, max: 11 },
    { label: "Day 5 (4,600 m / 15,092 ft)", min: -15, max: 1 },
    { label: "Day 6 (4,600 m / 15,092 ft)", min: -15, max: 1 },
    { label: "Day 7 (4,590 m / 15,059 ft)", min: -15, max: 1 },
    { label: "Day 8 (4,575 m / 15,010 ft)", min: -15, max: 1 },
    { label: "Day 9 (4,900 m / 16,076 ft)", min: -17, max: -1 },
    { label: "Day 10 (5,630 m / 18,471 ft)", min: -22, max: -5 },
    { label: "Day 11 (4,600 m / 15,092 ft)", min: -15, max: 1 },
    { label: "Day 12 (2,700 m / 8,858 ft)", min: -3, max: 11 },
    { label: "Day 13 (1,400 m / 4,593 ft)", min: 4, max: 19 },
    { label: "Day 14 (Departure)", min: 4, max: 19 }
  ]
};
WEATHER_PROFILES["kailash_14"] = WEATHER_PROFILES["kailash-mansarovar-yatra"];

const monthOffsets = {
  "January": 0,
  "February": 2,
  "March": 7,
  "April": 10,
  "May": 12,
  "June": 15,
  "July": 16,
  "August": 16,
  "September": 14,
  "October": 9,
  "November": 4,
  "December": 1
};

let currentTab = "daily"; // "daily" or "monthly"
let tempUnit = localStorage.getItem("igloo-temp-unit") || "c"; // "c" or "f"
let currentMonth = "January";

function formatTemp(c) {
  if (tempUnit === "f") {
    const f = Math.floor((c * 9) / 5 + 32);
    return `${f}°F`;
  }
  return `${c}°C`;
}

function getSplinePath(points, includeM = true) {
  if (points.length === 0) return "";
  let d = includeM ? `M ${points[0].x},${points[0].y}` : `L ${points[0].x},${points[0].y}`;
  if (points.length === 1) return d;
  
  const tension = 0.15;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    
    const cpX1 = p1.x + (p2.x - p0.x) * tension;
    const cpY1 = p1.y + (p2.y - p0.y) * tension;
    
    const cpX2 = p2.x - (p3.x - p1.x) * tension;
    const cpY2 = p2.y - (p3.y - p1.y) * tension;
    
    d += ` C ${cpX1},${cpY1} ${cpX2},${cpY2} ${p2.x},${p2.y}`;
  }
  return d;
}

export function renderWeatherChart(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const rawKey = container.getAttribute('data-trek-key') || 'default';
  const cmsProfile = (typeof window !== 'undefined' && window.__CMS_WEATHER_PROFILE__ && Array.isArray(window.__CMS_WEATHER_PROFILE__.baseDailyData) && window.__CMS_WEATHER_PROFILE__.baseDailyData.length > 0)
    ? window.__CMS_WEATHER_PROFILE__
    : null;
  const normalizedKey = rawKey.replace(/-/g, '_');
  const profile = WEATHER_PROFILES[rawKey] || WEATHER_PROFILES[normalizedKey] || cmsProfile || WEATHER_PROFILES['default'];
  const baseDailyData = profile.baseDailyData;
  const monthData = profile.monthData;
  const regionTitle = profile.regionTitle || 'Regional Averages';

  const isDaily = currentTab === "daily";
  const isFahrenheit = tempUnit === "f";

  // Data to render
  let points = [];
  if (isDaily) {
    const offset = monthOffsets[currentMonth] || 0;
    points = baseDailyData.map(d => ({
      label: d.label,
      min: d.min + offset,
      max: d.max + offset
    }));
  } else {
    points = monthData.map(m => ({
      label: m.name,
      min: m.min,
      max: m.max
    }));
  }

  // Dimensions
  const width = isDaily ? Math.max(580, Math.min(820, points.length * 64 + 120)) : 740;
  const height = 300;
  const paddingLeft = isDaily ? 130 : 60;
  const paddingRight = 45;
  const paddingTop = 50;
  const paddingBottom = 60;

  const allVals = points.flatMap(p => [p.min, p.max]);
  const maxVal = Math.max(...allVals) + 5;
  const minVal = Math.min(...allVals) - 5;

  const getX = (index) => points.length <= 1
    ? paddingLeft + (width - paddingLeft - paddingRight) / 2
    : paddingLeft + (index / (points.length - 1)) * (width - paddingLeft - paddingRight);
  const getY = (val) => maxVal === minVal
    ? (height - paddingBottom + paddingTop) / 2
    : height - paddingBottom - ((val - minVal) / (maxVal - minVal)) * (height - paddingTop - paddingBottom);

  // Generate Splines and Range Areas
  let pathHTML = "";
  let areaCoords = "";
  const colorTheme = isDaily ? "#00a8ff" : "#f59e0b"; // Blue for daily, Orange for monthly
  const fillOpacity = isDaily ? "0.15" : "0.12";

  if (isDaily) {
    // Range Area Chart with top/bottom lines
    const maxCoords = points.map((p, i) => ({ x: getX(i), y: getY(p.max) }));
    const minCoords = points.map((p, i) => ({ x: getX(i), y: getY(p.min) }));
    
    const maxSpline = getSplinePath(maxCoords, true);
    const minCoordsReversed = [...minCoords].reverse();
    const minSplineReversed = getSplinePath(minCoordsReversed, false);
    
    areaCoords = `${maxSpline} ${minSplineReversed} Z`;
    
    pathHTML = `
      <path d="${areaCoords}" fill="url(#weatherGradient)" />
      <path d="${maxSpline}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="${getSplinePath(minCoords, true)}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else {
    // Single Average Max Chart
    const maxCoords = points.map((p, i) => ({ x: getX(i), y: getY(p.max) }));
    const maxSpline = getSplinePath(maxCoords, true);
    
    areaCoords = `${maxSpline} L ${getX(points.length - 1)},${height - paddingBottom} L ${getX(0)},${height - paddingBottom} Z`;
    
    pathHTML = `
      <path d="${areaCoords}" fill="url(#weatherGradient)" />
      <path d="${maxSpline}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
    `;
  }

  // Draw grid lines
  const gridLines = [];
  const step = isFahrenheit ? 20 : 10;
  const startGrid = Math.ceil(minVal / step) * step;
  const endGrid = Math.floor(maxVal / step) * step;
  for (let val = startGrid; val <= endGrid; val += step) {
    gridLines.push(val);
  }

  const wrapperHTML = `
    <!-- Segmented Tab Group Switcher -->
    <div class="weather-tab-group">
      <button type="button" class="weather-tab-btn ${isDaily ? 'active' : ''}" data-tab="daily">Daily Temperature Variation</button>
      <button type="button" class="weather-tab-btn ${!isDaily ? 'active' : ''}" data-tab="monthly">Average Temperature (Month to Month)</button>
    </div>

    <!-- Interactive Sub-control Row -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 16px; min-width: 0; max-width: 100%;">
      <!-- Month Dropdown (Daily Tab Only) -->
      <div style="min-width: 0; max-width: 100%;">
        ${isDaily ? `
          <select id="weather-month-selector" name="weather_month_selector" aria-label="Select Forecast Month" class="control-select" style="background: #ffffff; color: var(--color-primary-navy); border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 16px; font-size: 0.95rem; font-weight: bold; cursor: pointer; outline: none; max-width: 100%; box-sizing: border-box; text-overflow: ellipsis;">
            ${monthData.map(m => `<option value="${m.name}" ${currentMonth === m.name ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        ` : `
          <span style="font-size: 1.1rem; font-weight: 700; color: var(--color-primary-navy);">${regionTitle}</span>
        `}
      </div>

      <!-- Unit Switcher -->
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <span style="font-size: 0.8rem; font-weight: 700; color: var(--color-neutral-400); text-transform: uppercase; letter-spacing: 0.05em; user-select: none; white-space: nowrap;">Temperature in:</span>
        <div style="display: inline-flex; background: #f1f5f9; padding: 3px; border-radius: 30px; border: 1px solid #e2e8f0; flex-shrink: 0;">
          <button type="button" class="weather-unit-btn ${!isFahrenheit ? 'active' : ''}" data-unit="c">CELSIUS</button>
          <button type="button" class="weather-unit-btn ${isFahrenheit ? 'active' : ''}" data-unit="f">FAHRENHEIT</button>
        </div>
      </div>
    </div>

    <!-- Scrollable Chart Container -->
    <div class="weather-scroll-container">
      <svg viewBox="0 0 ${width} ${height}" style="width: 100%; max-width: 100%; min-width: ${isDaily ? `${Math.min(680, Math.max(460, points.length * 52))}px` : '580px'}; height: auto; display: block; overflow: visible;">
        <defs>
          <linearGradient id="weatherGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${colorTheme}" stop-opacity="${fillOpacity}"/>
            <stop offset="100%" stop-color="${colorTheme}" stop-opacity="0.0"/>
          </linearGradient>
        </defs>

        <!-- Horizontal Grid Lines -->
        ${gridLines.map(val => `
          <line x1="${paddingLeft}" y1="${getY(val)}" x2="${width - paddingRight}" y2="${getY(val)}" stroke="#E2E8F0" stroke-dasharray="4"/>
          <text x="${paddingLeft - 8}" y="${getY(val) + 4}" font-size="10.5" font-weight="600" text-anchor="end" fill="#94A3B8">${isFahrenheit ? Math.round((val * 9)/5 + 32) : val}°</text>
        `).join('')}

        <!-- Spline Line and Shaded Areas -->
        ${pathHTML}

        <!-- Solid X-axis Base Line -->
        <line x1="${paddingLeft}" y1="${height - paddingBottom}" x2="${width - paddingRight}" y2="${height - paddingBottom}" stroke="#CBD5E1" stroke-width="1.5"/>

        <!-- Nodes, Anchors, and Labels -->
        ${points.map((p, i) => {
          const x = getX(i);
          const yMin = getY(p.min);
          const yMax = getY(p.max);

          const minLabel = formatTemp(p.min);
          const maxLabel = formatTemp(p.max);

          return `
            <!-- Vertical Anchor Line (Between Max and Min for daily, or to baseline for monthly) -->
            <line x1="${x}" y1="${yMax}" x2="${x}" y2="${isDaily ? yMin : height - paddingBottom}" stroke="${colorTheme}" stroke-dasharray="2" stroke-width="1.5" opacity="0.6"/>
            
            <!-- Nodes (Min/Max points) -->
            <circle cx="${x}" cy="${yMax}" r="4.5" fill="#FFFFFF" stroke="${colorTheme}" stroke-width="2"/>
            ${isDaily ? `<circle cx="${x}" cy="${yMin}" r="4.5" fill="#FFFFFF" stroke="${colorTheme}" stroke-width="2"/>` : ''}

            <!-- Min/Max Floating Label Box -->
            <g transform="translate(${x}, ${yMax - 22})">
              <!-- Label bubble background -->
              <rect x="-38" y="-12" width="76" height="24" rx="4" fill="${colorTheme}"/>
              <!-- Label texts -->
              <text x="0" y="-1" font-size="8.5" font-weight="700" text-anchor="middle" fill="#FFFFFF">Min: ${minLabel}</text>
              <text x="0" y="8" font-size="8.5" font-weight="700" text-anchor="middle" fill="#FFFFFF">Max: ${maxLabel}</text>
            </g>

            <!-- Slanted X-axis labels -->
            <g transform="translate(${x}, ${height - paddingBottom + 20})">
              <text transform="rotate(-15)" font-size="9" font-weight="600" text-anchor="end" fill="#64748B">${p.label}</text>
            </g>
          `;
        }).join('')}
      </svg>
    </div>

    <!-- Custom Navigation Scrollbar Bar -->
    <div class="weather-scroll-controls">
      <button type="button" class="weather-scroll-btn prev">◀</button>
      <div class="weather-scrollbar-track">
        <div class="weather-scrollbar-thumb"></div>
      </div>
      <button type="button" class="weather-scroll-btn next">▶</button>
    </div>
  `;

  container.innerHTML = wrapperHTML;

  // Bind Switch Tab click handlers
  const tabButtons = container.querySelectorAll('.weather-tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      currentTab = e.target.getAttribute('data-tab');
      renderWeatherChart(containerId);
    });
  });

  // Bind Month selector change handlers
  const monthSelector = container.querySelector('#weather-month-selector');
  if (monthSelector) {
    monthSelector.addEventListener('change', (e) => {
      currentMonth = e.target.value;
      renderWeatherChart(containerId);
    });
  }

  // Bind unit switcher button handlers
  const unitButtons = container.querySelectorAll('.weather-unit-btn');
  unitButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      tempUnit = e.target.getAttribute('data-unit');
      localStorage.setItem("igloo-temp-unit", tempUnit);
      renderWeatherChart(containerId);
    });
  });

  // Setup scrollbar thumb tracking and sync logic
  const scrollContainer = container.querySelector('.weather-scroll-container');
  const thumb = container.querySelector('.weather-scrollbar-thumb');
  const prevBtn = container.querySelector('.weather-scroll-btn.prev');
  const nextBtn = container.querySelector('.weather-scroll-btn.next');
  
  if (scrollContainer && thumb) {
    const updateThumb = () => {
      const maxScroll = scrollContainer.scrollWidth - scrollContainer.clientWidth;
      const controls = container.querySelector('.weather-scroll-controls');
      if (maxScroll <= 0) {
        thumb.style.width = '100%';
        thumb.style.left = '0%';
        if (controls) controls.style.display = 'none';
        return;
      }
      if (controls) controls.style.display = 'flex';
      const scrollRatio = scrollContainer.scrollLeft / maxScroll;
      const visibleRatio = scrollContainer.clientWidth / scrollContainer.scrollWidth;
      const thumbWidth = Math.max(20, visibleRatio * 100);
      thumb.style.width = `${thumbWidth}%`;
      thumb.style.left = `${scrollRatio * (100 - thumbWidth)}%`;
    };

    scrollContainer.addEventListener('scroll', updateThumb);
    window.addEventListener('resize', updateThumb);
    
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        scrollContainer.scrollBy({ left: -200, behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        scrollContainer.scrollBy({ left: 200, behavior: 'smooth' });
      });
    }
    
    // Call initially to size and position
    setTimeout(updateThumb, 50);
  }
}

function initWeatherChart() {
  const wrapper = document.getElementById('weather-chart-wrapper');
  if (!wrapper) return;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        renderWeatherChart('weather-chart-wrapper');
      }
    }, { rootMargin: '600px 0px' });
    io.observe(wrapper);
  } else {
    renderWeatherChart('weather-chart-wrapper');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWeatherChart);
} else {
  initWeatherChart();
}
