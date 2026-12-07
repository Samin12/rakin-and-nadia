/* ============================================================================
   Rakin & Nadia · The Candlelit Estate — site configuration
   ----------------------------------------------------------------------------
   Everything a guest reads that might change lives here. Edit this file only;
   app.js renders the schedule, hotels, FAQ, palette and RSVP from it.
   ========================================================================== */
window.WEDDING = {
  couple: { a: 'Rakin', b: 'Nadia', monogram: 'R & N' },
  event: 'A Reception Celebrating Their Marriage',
  theme: {
    name: 'The Candlelit Estate',
    tagline: 'Midnight Elegance · Timeless Romance · Unforgettable Night',
  },

  // Countdown target + calendar times (America/New_York, EDT = UTC-4 in April).
  start: '2027-04-17T18:00:00-04:00',
  end: '2027-04-17T23:30:00-04:00',
  dateLong: 'Saturday, April 17, 2027',
  rsvpBy: 'March 1, 2027',

  venue: {
    name: 'Crest Hollow Country Club',
    room: 'Grand Ballroom',
    street: '8325 Jericho Turnpike',
    city: 'Woodbury, NY 11797',
    cityLong: 'Woodbury, New York',
    googleMaps: 'https://www.google.com/maps/dir/?api=1&destination=Crest+Hollow+Country+Club,+8325+Jericho+Turnpike,+Woodbury,+NY+11797',
    appleMaps: 'https://maps.apple.com/?daddr=8325+Jericho+Turnpike,+Woodbury,+NY+11797&q=Crest+Hollow+Country+Club',
    parking: 'Complimentary valet parking at the main entrance all evening.',
  },

  schedule: [
    { time: '6:00 PM', title: 'Arrival & Candlelit Cocktail Hour',
      note: "Grand Foyer & Estate Gardens — Signature mocktails, hors d'oeuvres & warm welcomes" },
    { time: '7:30 PM', title: 'Grand Ballroom Doors Open',
      note: "Take your seats beneath the crystal chandeliers for the couple's grand entrance" },
    { time: '8:00 PM', title: 'Dinner & Toasts',
      note: 'A celebratory multi-course South Asian & continental feast surrounded by candlelight' },
    { time: '9:30 PM', title: 'Cake Cutting & Dancing',
      note: 'Four-tiered floral cake cutting, desserts, music & celebration into the night' },
  ],

  dressCode: 'Formal / Black-Tie Optional · South Asian & Western Evening Wear Encouraged',

  // Nadia's swatches, in mood-board order. `note` is the styling idea shown on tap.
  palette: [
    { name: 'Midnight Navy', hex: '#172943', share: '20%',
      note: 'Midnight tuxedos, deep navy sherwanis and velvet lehengas — the color of the candlelit sky over the estate.' },
    { name: 'Burgundy', hex: '#722D40', share: '25%',
      note: 'Rich wine velvets, burgundy silk saris and embroidered dupattas — echoing the roses on our invitation.' },
    { name: 'Champagne', hex: '#E8D9C2', share: '35%',
      note: 'Champagne silk gowns, ivory kurtas and soft linen tones — warm, luminous and timeless by candlelight.' },
    { name: 'Antique Gold', hex: '#B08A54', share: '5%',
      note: 'Gold zari embroidery, heirloom jewelry, cufflinks and a touch of shimmer — the finishing glow.' },
    { name: 'Sage', hex: '#929783', share: '15%',
      note: 'Muted sage chiffon, botanical prints and soft green accents — the garden greenery woven through our florals.' },
  ],

  decor: [
    { img: './assets/images/01-archway.webp', title: 'Candlelit Limestone Arrival',
      note: 'Pillar candles line the stone steps beneath a cascading burgundy & ivory arch.' },
    { img: './assets/images/03-sweetheart.webp', title: 'Burgundy & Champagne Florals',
      note: 'Garden roses, ranunculus and trailing greenery over draped champagne silk.' },
    { img: './assets/images/04-cake-lounge.webp', title: 'Midnight Velvet & Four-Tiered Cake',
      note: 'A floral four-tier cake beside a deep navy velvet lounge glowing with tapers.' },
  ],

  hotels: [
    { name: 'The Inn at Fox Hollow', address: '7755 Jericho Turnpike, Woodbury, NY 11797',
      distance: '2 minutes from Crest Hollow Country Club', url: 'https://www.theinnatfoxhollow.com/',
      cta: 'Visit Website' },
    { name: 'Hilton Long Island / Huntington', address: '598 Broadhollow Rd, Melville, NY 11747',
      distance: '10 minutes from Crest Hollow Country Club', url: 'https://www.hilton.com/',
      cta: 'Visit Website' },
    { name: 'Airports & Arrival', address: 'Flying in for the evening',
      distance: 'JFK International (~35 min) · LaGuardia (~40 min) · Long Island MacArthur (~35 min) · Complimentary Valet at Crest Hollow',
      url: '', cta: '' },
  ],

  faq: [
    { q: 'What is the dress code?',
      a: 'Formal / Black-Tie Optional. South Asian and Western evening wear are both warmly encouraged — think velvet, silk and a touch of gold in our Candlelit Estate palette.' },
    { q: 'Is parking available at the venue?',
      a: 'Yes. Crest Hollow Country Club offers complimentary valet parking at the main entrance for the entire evening.' },
    { q: 'What dietary options will be served?',
      a: 'All meat served is 100% Halal. Vegetarian and allergy accommodations are available — simply note them on your RSVP.' },
    { q: 'Can I bring a plus one or children?',
      a: 'Please refer to the names listed on your formal invitation envelope. We have reserved a seat for each guest named.' },
    { q: 'What time should we arrive?',
      a: 'Cocktail hour begins at 6:00 PM. We suggest arriving between 5:45 and 6:15 PM so you can settle in before the Grand Ballroom doors open at 7:30 PM.' },
    { q: 'Do you have a wedding registry?',
      a: 'Your presence and duas are the greatest gift we could ask for. If you wish to honor us further, boxed gifts are warmly appreciated.' },
  ],

  // Optional: POST each RSVP as JSON to this URL (e.g. a Google Apps Script or
  // Formspree endpoint). Leave empty to keep RSVPs on the guest's device only.
  rsvpWebhookUrl: '',

  music: { src: './assets/audio/our-song.mp3', title: 'always & forever', volume: 0.38 },
};
