const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Track = require('./models/Track');
const User = require('./models/User');
const Podcast = require('./models/Podcast');
const PodcastEpisode = require('./models/PodcastEpisode');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://anuj_admin:KSXMvpuZDYXHV3Ye@ac-tvtr1ci-shard-00-00.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-01.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-02.4xzud86.mongodb.net:27017/MusicVerse?ssl=true&replicaSet=atlas-oqxuat-shard-0&authSource=admin&retryWrites=true&w=majority&appName=MusicVerseCluster";

// ---- MUSIC SEARCH TERMS ----
const musicSearchTerms = [
  // South Indian
  'tamil songs', 'telugu songs', 'kannada songs', 'malayalam songs',
  // Hindi Hip Hop
  'hindi hip hop', 'desi rap', 'indian rap',
  // Lofi
  'lofi hindi', 'lofi beats', 'lofi chill',
  // Bollywood old/new
  'arijit singh', 'kishore kumar', 'lata mangeshkar', 'neha kakkar',
  // More Bollywood variety
  'ar rahman', 'badshah songs', 'honey singh',
  // Hollywood / Western
  'hollywood hits', 'top english songs', 'pop hits 2024', 'rock classics', 'edm hits',
  'billie eilish', 'the weeknd', 'taylor swift', 'imagine dragons',
  // Extra categories
  'jazz classics', 'classical piano'
];

// ---- PODCAST DATA (manually curated since iTunes podcast API returns different data) ----
const podcastsData = [
  {
    title: 'Bollywood Unplugged',
    description: 'Deep dives into the making of Bollywood hits, interviews with composers and lyricists.',
    category: 'Music',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop',
    episodes: [
      { title: 'The Golden Era of 90s Bollywood', description: 'Exploring the magic of 90s Bollywood music with Jatin-Lalit and Nadeem-Shravan.', duration: 2400 },
      { title: 'AR Rahman: The Mozart of Madras', description: 'A tribute to AR Rahman and his revolutionary contribution to Indian cinema.', duration: 1800 },
      { title: 'Arijit Singh: Voice of a Generation', description: 'How Arijit Singh became the most streamed Indian artist.', duration: 2100 },
      { title: 'Indie Music Revolution in India', description: 'The rise of independent music artists in the Indian music scene.', duration: 1500 },
    ]
  },
  {
    title: 'Lofi Vibes Radio',
    description: 'Chill lofi beats to study, relax, and unwind. Episodes curated by top lofi producers.',
    category: 'Music',
    coverUrl: 'https://images.unsplash.com/photo-1494232410401-ad00d5433cfa?q=80&w=600&auto=format&fit=crop',
    episodes: [
      { title: 'Late Night Study Session', description: 'Two hours of smooth lofi beats for late night studying.', duration: 7200 },
      { title: 'Rainy Day Lofi Mix', description: 'Perfect rain + lofi combination for maximum chill.', duration: 3600 },
      { title: 'Coffee Shop Ambience', description: 'Lofi beats with coffee shop background sounds.', duration: 2700 },
    ]
  },
  {
    title: 'Desi Hip Hop Chronicles',
    description: 'Tracking the explosive growth of hip hop and rap in India. Artist interviews and battle breakdowns.',
    category: 'Music',
    coverUrl: 'https://images.unsplash.com/photo-1571609860754-01a1f367aab4?q=80&w=600&auto=format&fit=crop',
    episodes: [
      { title: 'Divine & Naezy: Gully Boy Origins', description: 'The real story behind Gully Boy and Mumbai rap scene.', duration: 2000 },
      { title: 'Raftaar vs Emiway: The Beef Timeline', description: 'A complete breakdown of the biggest rap beef in India.', duration: 1800 },
      { title: 'Seedhe Maut: Redefining Hindi Rap', description: 'How Seedhe Maut is pushing boundaries in Desi hip hop.', duration: 1600 },
      { title: 'The South Indian Rap Scene', description: 'Exploring the growing rap culture in Tamil Nadu and Kerala.', duration: 1400 },
    ]
  },
  {
    title: 'Music Production Masterclass',
    description: 'Learn music production from scratch. Tips, tutorials, and industry secrets.',
    category: 'Education',
    coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=600&auto=format&fit=crop',
    episodes: [
      { title: 'Getting Started with FL Studio', description: 'A beginners guide to making your first beat in FL Studio.', duration: 3000 },
      { title: 'Mixing and Mastering 101', description: 'Essential mixing techniques every producer should know.', duration: 2500 },
      { title: 'How to Make Lofi Beats', description: 'Step by step guide to creating smooth lofi hip hop.', duration: 2200 },
    ]
  },
  {
    title: 'South Beats Podcast',
    description: 'Celebrating the rich musical heritage of South India - from Carnatic to modern film music.',
    category: 'Music',
    coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=600&auto=format&fit=crop',
    episodes: [
      { title: 'Ilaiyaraaja: The Maestro', description: 'A look at the legendary composer who defined South Indian film music.', duration: 2800 },
      { title: 'Tamil Indie Scene Explosion', description: 'How independent Tamil artists are changing the music landscape.', duration: 1900 },
      { title: 'Carnatic Fusion: Old Meets New', description: 'Artists blending Carnatic classical with modern genres.', duration: 2100 },
    ]
  }
];

async function fetchFromITunes(term) {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=15`;
    const res = await fetch(url);
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error(`  Error fetching "${term}":`, error.message);
    return [];
  }
}

async function getOrCreateArtist(artistName, artworkUrl, genre) {
  const safeEmail = artistName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  let artist = await User.findOne({ email: { $regex: new RegExp(`^${safeEmail}`, 'i') } });
  
  if (!artist) {
    artist = new User({
      name: artistName,
      email: `${safeEmail}_${Date.now()}@musicverse.app`,
      password: 'seeded_password_123',
      avatar: artworkUrl || '',
      bio: `${artistName} - Artist on MusicVerse`,
      role: 'user',
      musicInterests: [genre]
    });
    await artist.save({ validateBeforeSave: false });
  }
  return artist;
}

async function seedMusic() {
  let songsAdded = 0;
  
  for (const term of musicSearchTerms) {
    console.log(`🎵 Fetching songs for: "${term}"...`);
    const songs = await fetchFromITunes(term);
    console.log(`   Found ${songs.length} results`);
    
    for (const song of songs) {
      if (!song.previewUrl || !song.trackName || !song.artistName) continue;
      
      // Check if track already exists (avoid duplicates)
      const exists = await Track.findOne({ title: song.trackName, audioUrl: song.previewUrl });
      if (exists) continue;

      const artist = await getOrCreateArtist(song.artistName, song.artworkUrl100, song.primaryGenreName || term);
      const trackGenre = song.primaryGenreName || term;

      const newTrack = new Track({
        title: song.trackName,
        artist: artist._id,
        audioUrl: song.previewUrl,
        coverUrl: song.artworkUrl100 ? song.artworkUrl100.replace('100x100', '600x600') : '',
        genre: trackGenre,
        mood: term,
        duration: Math.floor((song.trackTimeMillis || 30000) / 1000),
        isPublic: true,
        description: `${trackGenre} track by ${song.artistName}`,
        tags: [trackGenre, term].filter(Boolean),
        playCount: Math.floor(Math.random() * 5000)
      });

      await newTrack.save();
      songsAdded++;
    }
    
    // Small delay between API calls to avoid rate limiting
    await new Promise(r => setTimeout(r, 500));
  }
  
  console.log(`\n✅ Added ${songsAdded} new songs to the database!\n`);
}

async function seedPodcasts() {
  let podcastsAdded = 0;
  let episodesAdded = 0;

  for (const podData of podcastsData) {
    console.log(`🎙️  Creating podcast: "${podData.title}"...`);
    
    // Create a host user for the podcast
    const host = await getOrCreateArtist(`${podData.title} Host`, podData.coverUrl, podData.category);

    // Check if podcast already exists
    const exists = await Podcast.findOne({ title: podData.title });
    if (exists) {
      console.log(`   Podcast already exists, skipping.`);
      continue;
    }

    const podcast = new Podcast({
      title: podData.title,
      host: host._id,
      description: podData.description,
      coverUrl: podData.coverUrl,
      category: podData.category,
    });
    await podcast.save();
    podcastsAdded++;

    // Create episodes
    for (let i = 0; i < podData.episodes.length; i++) {
      const epData = podData.episodes[i];
      const episode = new PodcastEpisode({
        title: epData.title,
        podcast: podcast._id,
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-' + ((i % 16) + 1) + '.mp3',
        description: epData.description,
        duration: epData.duration,
        episodeNumber: i + 1,
        playCount: Math.floor(Math.random() * 500)
      });
      await episode.save();
      episodesAdded++;
    }
    console.log(`   Added ${podData.episodes.length} episodes.`);
  }

  console.log(`\n✅ Added ${podcastsAdded} podcasts with ${episodesAdded} episodes!\n`);
}

async function main() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('🔗 Connected to MongoDB\n');

    await seedMusic();
    await seedPodcasts();

    console.log('🚀 All seeding complete! Press Ctrl+C to exit.');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
}

main();
