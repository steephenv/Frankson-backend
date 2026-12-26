/**
 * SAMPLE CONTENT. Names, dates, venues, contact details and letters are placeholders.
 * Replace them in the admin dashboard, then turn off "Show the sample content notice".
 * Paths starting with assets/ are files that ship with the frontend.
 */
const img = (name) => `assets/images/${name}.webp`;

export const sampleSite = {
  couple: { partnerOne: 'Clara', partnerTwo: 'Julian' },
  weddingDate: new Date('2027-10-02T10:30:00Z'), // 4:00 pm in Kolkata
  timezone: 'Asia/Kolkata',
  theme: { accent: '#B99B77', particles: true, grain: true },
  content: {
    hero: { overline: 'Save the date', location: 'Fort Kochi, Kerala', image: img('hero'), video: '' },
    invitation: {
      text: 'Come and stand beside us on the day two families, one long friendship and a great many letters become a marriage.',
      signature: 'With our families',
      image: img('veil-hands'),
    },
    story: {
      heading: 'How we got here',
      chapters: [
        {
          title: 'A crowd, and one face in it', date: 'December 2019', image: img('story-met'), alt: 'Two people in a crowd lit by sparklers',
          text: 'A friend’s New Year party, a box of sparklers that would not light, and a stranger with the only working match. We talked until the street was swept.',
        },
        {
          title: 'The first evening', date: 'January 2020', image: img('story-date'), alt: 'A couple in silhouette at sunset',
          text: 'Dinner was meant to be at seven. We missed it, because neither of us wanted to be the one to say it was time to leave the hill.',
        },
        {
          title: 'The question', date: 'April 2026', image: img('story-proposal'), alt: 'Two hands and an engagement ring',
          text: 'No audience and no speech. A ring in a coat pocket, a rehearsed sentence that came out in the wrong order, and a yes before it was finished.',
        },
        {
          title: 'A promise, said aloud', date: 'June 2026', image: img('story-engagement'), alt: 'A couple holding hands',
          text: 'We told our parents over lunch. There were tears, then a second lunch, then a guest list that has not stopped growing since.',
        },
        {
          title: 'The road to October', date: 'Now', image: img('story-journey'), alt: 'A couple standing beside a white van',
          text: 'Between fittings, phone calls and far too many cake samples, we keep coming back to the same thought: we cannot wait to see you all there.',
        },
      ],
    },
    countdown: {
      heading: 'Until we say I do', afterHeading: 'We said I do',
      afterMessage: 'Thank you for being part of it, in the room and from afar.', image: img('countdown'),
    },
    closing: {
      heading: 'And so it begins', image: img('closing'),
      message: 'You taught us, cheered for us, and waited up for us. Thank you for walking this far. We would love to have you beside us for the rest.',
    },
  },
  music: {
    enabled: true, url: 'assets/audio/the-golden-thread.mp3', title: 'The Golden Thread', credit: 'Original recording made for this website',
  },
  publication: { sitePublished: true, guestbookOpen: true, sampleContent: true },
};

export const sampleEvents = [
  {
    type: 'betrothal',
    live: {
      title: 'The Betrothal',
      description: 'An afternoon in the garden, where our families exchange rings and blessings.',
      startsAt: new Date('2027-09-25T10:30:00Z'), endsAt: new Date('2027-09-25T14:30:00Z'),
      venueName: 'The Garden Pavilion', address: 'Sample address, Garden Road, Fort Kochi, Kerala 682001',
      coordinates: { lat: 9.9629, lng: 76.2429 }, coverImage: img('venue-garden'), directionsUrl: '', published: true,
    },
  },
  {
    type: 'wedding',
    live: {
      title: 'The Wedding',
      description: 'The ceremony, followed by dinner and dancing until the candles give out.',
      startsAt: new Date('2027-10-02T10:30:00Z'), endsAt: new Date('2027-10-02T17:30:00Z'),
      venueName: 'Chapel of the Harbour Light', address: 'Sample address, Harbour Road, Fort Kochi, Kerala 682001',
      coordinates: { lat: 9.9668, lng: 76.2421 }, coverImage: img('venue-nave'), directionsUrl: '', published: true,
    },
  },
];

const photo = (name, width, height, category, caption, featured = false) => ({
  url: img(name), storage: 'static', mediaType: 'image', width, height, category, caption, featured, published: true,
});

export const sampleGallery = [
  photo('gallery-veil', 2000, 1166, 'Portraits', 'Wind on the shore, and nobody minded', true),
  photo('gallery-shore', 1400, 2100, 'Portraits', 'Where the tide turned'),
  photo('gallery-hills', 1600, 1067, 'Portraits', 'The last of the light'),
  photo('gallery-meadow', 1400, 1972, 'Portraits', 'Under one veil'),
  photo('gallery-bouquet', 1600, 1068, 'Details', 'Roses and seeded eucalyptus'),
  photo('gallery-palm', 1400, 2100, 'Portraits', 'After dusk'),
  photo('gallery-hands', 1600, 1067, 'Details', 'Two rings'),
  photo('gallery-lake', 1600, 1067, 'Portraits', 'Early autumn'),
  photo('gallery-petals', 1400, 2100, 'Celebration', 'Petals everywhere'),
  photo('gallery-rings', 1600, 1067, 'Details', 'Before the ceremony'),
  photo('gallery-aisle', 1600, 1067, 'Celebration', 'Back down the aisle'),
  photo('gallery-arch', 1600, 1068, 'Details', 'Linen and garden flowers'),
  photo('gallery-shoes', 1600, 1067, 'Details', 'Ready'),
  photo('gallery-table', 1600, 1067, 'Celebration', 'A long table'),
  {
    url: 'assets/videos/our-film.mp4', posterUrl: img('film-poster'), storage: 'static', mediaType: 'video',
    width: 1280, height: 536, category: 'Film', caption: 'A short film, before the day', published: true,
  },
].map((item, order) => ({ ...item, order }));

export const sampleWishes = [
  { name: 'Sample Guest One', relationship: 'Clara’s godmother', featured: true, message: 'I held you the day you were born and I will be holding a handkerchief the day you marry. Be patient with each other in small things. The large things look after themselves.' },
  { name: 'Sample Guest Two', relationship: 'Julian’s oldest friend', featured: true, message: 'He called me from the train after that first evening and did not stop talking for four stations. I knew then. Save me a seat near the cake.' },
  { name: 'Sample Guest Three', relationship: 'Neighbours', message: 'From two people forty-one years in: laugh at breakfast, and always leave the porch light on.' },
  { name: 'Sample Guest Four', relationship: 'Clara’s colleague', message: 'You have shown everyone at work what kindness looks like. May it come back to you every single day.' },
  { name: 'Sample Guest Five', relationship: 'Cousins', message: 'We have been practising the dance. We are not getting better. See you in October!' },
  { name: 'Sample Guest Six', relationship: 'University friends', message: 'To the two people who made a tiny flat feel like the best restaurant in the city. We love you both.' },
  { name: 'Sample Guest Seven', relationship: 'Julian’s teacher', message: 'The boy who never sat still has found someone worth standing still for. My warmest blessings.' },
].map((wish) => ({ ...wish, status: 'approved' }));
