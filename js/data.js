/* Wundart prototype — sample data. Every artist, gallery, artwork, order and figure here is invented for the demo. */
window.WD = (() => {
  const PAL = {
    lagoon: ['#e9eef0', '#1f5f74', '#7fb3b8', '#24323a', '#d9c27a'],
    ochre: ['#f1e6d2', '#c8842b', '#7a3b1d', '#e9c46a', '#2b2b2b'],
    rosso: ['#f4efe9', '#b3261e', '#e7a297', '#2d2a32', '#f0c419'],
    night: ['#14172b', '#3a4ccf', '#8fa2ff', '#f2d14b', '#e8e6f0'],
    sage: ['#eef0e8', '#6d8b6a', '#2f4a3a', '#c9d3b0', '#d77a61'],
    stone: ['#e7e5e0', '#8c8a85', '#3d3c3a', '#c9c5bc', '#111111'],
    silver: ['#dcdcdc', '#9a9a9a', '#4a4a4a', '#efefef', '#1b1b1b'],
    coral: ['#fff4ee', '#ef6f5e', '#2b3a67', '#f9c9b6', '#4fb0a5'],
    clay: ['#efe3da', '#d5a68c', '#a5694f', '#f7ece4', '#6b4535'],
    ultra: ['#f3f3f6', '#2639c9', '#ffd447', '#15151a', '#9aa6f2']
  };

  const galleries = [
    { id: 'g1', name: 'Spazio Brera Nove', city: 'Milan', country: 'Italy', since: 2009, plan: 'Gold', likes: 64, bio: 'A two-room space in Brera showing painting and works on paper by artists under forty.' },
    { id: 'g2', name: 'Galleria Lucernario', city: 'Turin', country: 'Italy', since: 2014, plan: 'Silver', likes: 38, bio: 'Photography and lens-based work, with a yearly open call for emerging photographers.' },
    { id: 'g3', name: 'Casa Ottagono', city: 'Naples', country: 'Italy', since: 2018, plan: 'Silver', likes: 27, bio: 'An artist-run gallery in a former bookbindery, focused on sculpture and ceramics.' }
  ];

  const artists = [
    { id: 'r1', name: 'Chiara Valsecchi', city: 'Milan', country: 'Italy', born: 1991, gallery: 'g1', level: 'Emerging', medium: 'Painting', style: 'leaf', pal: 'lagoon', plan: 'Gold', likes: 88 },
    { id: 'r2', name: 'Tommaso Brivio', city: 'Como', country: 'Italy', born: 1984, gallery: null, level: 'Established', medium: 'Painting', style: 'field', pal: 'ochre', plan: 'Silver', likes: 54 },
    { id: 'r3', name: 'Ilaria Fontana', city: 'Turin', country: 'Italy', born: 1996, gallery: 'g2', level: 'Emerging', medium: 'Photography', style: 'photo', pal: 'silver', plan: 'Silver', likes: 71 },
    { id: 'r4', name: 'Davide Mancuso', city: 'Palermo', country: 'Italy', born: 1979, gallery: 'g3', level: 'Established', medium: 'Sculpture', style: 'figure', pal: 'clay', plan: 'Gold', likes: 102 },
    { id: 'r5', name: 'Nuria Castells', city: 'Barcelona', country: 'Spain', born: 1988, gallery: null, level: 'Established', medium: 'Mixed media', style: 'grid', pal: 'coral', plan: 'Gold', likes: 66 },
    { id: 'r6', name: 'Elena Rinaldi', city: 'Bologna', country: 'Italy', born: 1993, gallery: 'g1', level: 'Emerging', medium: 'Works on paper', style: 'lines', pal: 'rosso', plan: 'Basic', likes: 33 },
    { id: 'r7', name: 'Matteo Sala', city: 'Bergamo', country: 'Italy', born: 1987, gallery: null, level: 'Emerging', medium: 'Painting', style: 'orbit', pal: 'night', plan: 'Silver', likes: 45 },
    { id: 'r8', name: 'Giada Ferri', city: 'Venice', country: 'Italy', born: 1990, gallery: 'g2', level: 'Emerging', medium: 'Photography', style: 'photo', pal: 'stone', plan: 'Basic', likes: 29 },
    { id: 'r9', name: 'Samuel Ortega', city: 'Madrid', country: 'Spain', born: 1982, gallery: null, level: 'Established', medium: 'Print', style: 'grid', pal: 'ultra', plan: 'Silver', likes: 58 },
    { id: 'r10', name: 'Beatrice Colombo', city: 'Milan', country: 'Italy', born: 1998, gallery: 'g1', level: 'Emerging', medium: 'Painting', style: 'field', pal: 'rosso', plan: 'Basic', likes: 22 },
    { id: 'r11', name: 'Luca Arena', city: 'Bari', country: 'Italy', born: 1975, gallery: 'g3', level: 'Established', medium: 'Sculpture', style: 'figure', pal: 'stone', plan: 'Gold', likes: 79 },
    { id: 'r12', name: 'Marta Kowal', city: 'Kraków', country: 'Poland', born: 1994, gallery: null, level: 'Emerging', medium: 'Works on paper', style: 'leaf', pal: 'sage', plan: 'Silver', likes: 40 }
  ];
  const bios = {
    Painting: 'works in oil and acrylic on large linen, building colour in thin layers over weeks. The paintings start from walks and sketchbook notes and end somewhere between landscape and memory.',
    Photography: 'shoots on medium-format film and prints in a small darkroom. Skin, shadow and interiors recur: quiet pictures that reward a second look.',
    Sculpture: 'carves and casts in plaster, terracotta and bronze. The forms are bodies reduced to weight and balance, made to be walked around.',
    'Mixed media': 'combines collage, textile and paint on panel. Found papers from flea markets meet hard-edged geometry.',
    'Works on paper': 'draws in ink, pastel and pencil on cotton paper. Lines are repeated until they turn into surfaces.',
    Print: 'makes screenprints and risographs in small numbered editions, each pulled by hand in the studio.'
  };
  artists.forEach(a => { a.bio = `${a.name.split(' ')[0]} (${a.city}, ${a.born}) ${bios[a.medium]}`; });

  const titles = ['Laguna, mattino', 'Leaves after rain', 'Verde silenzio', 'Campo giallo', 'Two horizons', 'Terra di Siena', 'Interior, 4 pm', 'Skin study III', 'Ombra', 'Torso in clay', 'Weight', 'Quiet figure', 'Mercato', 'Tessere', 'Patchwork for M.', 'Red lines', 'Contour, July', 'Respiro', 'Orbit no. 7', 'Night garden', 'Moons over Bergamo', 'Canal window', 'Fondamenta', 'Grey water', 'Blue system', 'Edition 12/30', 'Plaza', 'Rosso pieno', 'Small fire', 'Pause', 'Standing woman', 'Basalt', 'Stillness', 'Herbarium I', 'Herbarium II', 'Fern'];
  const meds = { Painting: ['Oil on linen', 'Acrylic on canvas'], Photography: ['Silver gelatin print', 'Archival pigment print'], Sculpture: ['Bronze', 'Terracotta', 'Plaster and pigment'], 'Mixed media': ['Collage and acrylic on panel', 'Textile and paint on board'], 'Works on paper': ['Ink on cotton paper', 'Pastel on paper'], Print: ['Screenprint, edition of 30', 'Risograph, edition of 50'] };
  const sizes = { Painting: [[80, 100], [100, 120], [60, 60], [120, 90]], Photography: [[30, 40], [40, 50], [50, 50]], Sculpture: [[25, 40], [30, 55], [20, 32]], 'Mixed media': [[50, 70], [70, 70], [60, 80]], 'Works on paper': [[35, 50], [50, 70], [29, 42]], Print: [[50, 70], [42, 59]] };
  const prices = { Painting: [1200, 3400, 900, 5800], Photography: [350, 620, 480], Sculpture: [2400, 4100, 1650], 'Mixed media': [980, 1450, 1800], 'Works on paper': [420, 760, 300], Print: [240, 380] };

  const artworks = [];
  let n = 0;
  artists.forEach((a, ai) => {
    for (let k = 0; k < 3; k++) {
      const s = sizes[a.medium][(ai + k) % sizes[a.medium].length];
      const id = 'a' + (101 + n);
      const d = new Date(2026, 11, 14 - n * 3);
      artworks.push({
        id, title: titles[n], artist: a.id, gallery: a.gallery, medium: a.medium,
        material: meds[a.medium][k % meds[a.medium].length], w: s[0], h: s[1], depth: a.medium === 'Sculpture' ? 18 : 2,
        year: 2026 - (k % 3), price: prices[a.medium][(ai + k) % prices[a.medium].length] + (k * 40),
        status: n % 11 === 5 ? 'Sold' : n % 13 === 7 ? 'Reserved' : 'Available',
        likes: (a.likes % 17) + k * 6 + 3, added: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
        style: a.style, pal: k === 2 && a.pal !== 'silver' && a.pal !== 'stone' ? Object.keys(PAL)[(ai + 3) % 10] : a.pal,
        desc: `From ${a.name}'s current series. ${a.medium === 'Photography' ? 'Printed by the artist, signed and numbered on the back.' : a.medium === 'Sculpture' ? 'A unique piece, signed under the base.' : 'Signed on the back and ready to hang.'} Comes with a certificate of authenticity.`
      });
      n++;
    }
  });
  // feature the most expensive works
  artworks[10].price = 18300; artworks[10].title = 'Weight'; artworks[0].price = 2900;

  const posts = [
    { id: 'p1', title: 'Why we named it Wundart', date: '2026-11-28', read: 4, pal: 'ultra', style: 'grid', excerpt: 'Cabinets of curiosity gathered marvels from everywhere into one room. We wanted the same feeling for contemporary art online.', body: ['Every project starts with a small spark of wonder. For us it came from the wunderkammer, the cabinets of curiosity where collectors once gathered strange and beautiful objects from around the world.', 'Wundart borrows that idea: one place where you open a drawer and find something you did not expect. Every artist is reviewed by our curators before their profile goes live, so the cabinet stays worth opening.', 'We grew out of the Milan art scene and work with partners who know it well, from associations that support emerging artists to established galleries.'] },
    { id: 'p2', title: 'How to buy your first original artwork', date: '2026-11-10', read: 6, pal: 'lagoon', style: 'leaf', excerpt: 'Budget, size, the wall it will live on and what the certificate means. A short guide for first-time collectors.', body: ['Start with the wall, not the artwork. Measure it, and note the light it gets during the day.', 'Set a budget you are comfortable with. Original works on paper and photography editions are a good way in.', 'Every work on Wundart comes with a certificate of authenticity. Keep it with your purchase records: it matters if you ever lend, insure or resell the piece.', 'Not sure about scale? Use the "View on a wall" button on any artwork page to see it next to a sofa at real size.'] },
    { id: 'p3', title: 'Studio visit: casting in Palermo', date: '2026-10-22', read: 5, pal: 'clay', style: 'figure', excerpt: 'Plaster dust, terracotta and a kiln that runs all night. We spent a day in a sculpture studio by the sea.', body: ['The studio sits two streets back from the sea, in a former carpentry workshop.', 'Each sculpture begins as a small clay sketch that fits in a hand. The best ones are scaled up and cast.', 'Sample post for the prototype.'] }
  ];

  const orders = [
    { id: 'WD-1048', date: '2026-12-15', buyer: 'Anna M.', country: 'Germany', work: 'a106', total: 3460, status: 'Paid', ship: 'Awaiting pickup' },
    { id: 'WD-1047', date: '2026-12-13', buyer: 'Pierre L.', country: 'France', work: 'a119', total: 1290, status: 'Shipped', ship: 'In transit' },
    { id: 'WD-1046', date: '2026-12-11', buyer: 'Sofia R.', country: 'Italy', work: 'a110', total: 520, status: 'Delivered', ship: 'Delivered' },
    { id: 'WD-1045', date: '2026-12-08', buyer: 'James K.', country: 'United Kingdom', work: 'a127', total: 4270, status: 'Delivered', ship: 'Delivered' },
    { id: 'WD-1044', date: '2026-12-05', buyer: 'Lena V.', country: 'Netherlands', work: 'a131', total: 700, status: 'Refund requested', ship: 'Delivered' },
    { id: 'WD-1043', date: '2026-12-02', buyer: 'Marco B.', country: 'Italy', work: 'a103', total: 1060, status: 'Delivered', ship: 'Delivered' }
  ];

  const applications = [
    { id: 'AP-311', name: 'Federica Neri', type: 'Artist', level: 'Emerging', city: 'Florence', date: '2026-12-15', link: 'instagram.com/federica.neri.studio', medium: 'Painting', status: 'New' },
    { id: 'AP-310', name: 'Galleria Ponte Vecchio Arte', type: 'Gallery', level: 'Owner', city: 'Florence', date: '2026-12-14', link: 'pontevecchioarte.it', medium: 'Mixed', status: 'New' },
    { id: 'AP-309', name: 'Jonas Weber', type: 'Artist', level: 'Established', city: 'Munich', date: '2026-12-12', link: 'jonasweber.de', medium: 'Sculpture', status: 'In review' },
    { id: 'AP-308', name: 'Alice Moretti', type: 'Artist', level: 'Emerging', city: 'Rome', date: '2026-12-10', link: 'behance.net/alicemoretti', medium: 'Photography', status: 'In review' },
    { id: 'AP-307', name: 'Paolo Greco', type: 'Artist', level: 'Emerging', city: 'Lecce', date: '2026-12-07', link: 'paologreco.art', medium: 'Works on paper', status: 'Approved' },
    { id: 'AP-306', name: 'Studio Navigli', type: 'Gallery', level: 'Director', city: 'Milan', date: '2026-12-03', link: 'studionavigli.com', medium: 'Painting', status: 'Rejected' }
  ];

  const plans = {
    artist: [
      { name: 'Basic', works: 'Up to 3 artworks', m: 0, q: 0, y: 0 },
      { name: 'Silver', works: 'Up to 20 artworks', m: 20, q: 54, y: 204 },
      { name: 'Gold', works: 'Unlimited artworks', m: 40, q: 108, y: 408 }
    ],
    gallery: [
      { name: 'Silver', works: 'Up to 40 artworks', m: 40, q: 108, y: 408 },
      { name: 'Gold', works: 'Unlimited artworks', m: 100, q: 279, y: 1020 }
    ]
  };

  return { PAL, galleries, artists, artworks, posts, orders, applications, plans };
})();
