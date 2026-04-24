require('dotenv').config();
const mongoose = require('mongoose');
const Song = require('./models/Song');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB for real music seeding'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

const CATEGORY_TERMS = {
  'bollywood': 'bollywood hindi latest',
  'hollywood': 'billboard top 100 pop',
  'south indian': 'tamil telugu hit songs',
  'electronic': 'edm dance electronic',
  'lo-fi': 'lofi chill study beat'
};
const SONGS_PER_CATEGORY = 35;

async function seedRealSongs() {
  try {
    console.log('Starting massive real song seeding using iTunes API...');

    // 1. Create a dummy master artist just in case, though we will try to create real artists
    let masterArtist = await User.findOne({ email: 'seed@musicverse.com' });
    if (!masterArtist) {
      masterArtist = await User.create({
        name: 'MusicVerse Records',
        email: 'seed@musicverse.com',
        password: 'password123',
        role: 'artist'
      });
    }

    // Optional: Clear existing system seeded songs to prevent duplicates
    // We'll leave this out to just add to the db, or we can just remove previous dummy songs:
    const removedStats = await Song.deleteMany({ tags: 'trending', description: /seeded automatically/i });
    console.log(`Cleared ${removedStats.deletedCount} old dummy seeded songs to make room for real ones.`);

    let totalInserted = 0;

    for (const [category, term] of Object.entries(CATEGORY_TERMS)) {
      console.log(`\nFetching ${SONGS_PER_CATEGORY} tracks for [${category}] from iTunes...`);
      
      const response = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=${SONGS_PER_CATEGORY + 10}`);
      const data = await response.json();
      const results = data.results || [];

      if (results.length === 0) {
        console.warn(`No results from iTunes for ${category}. Skipping.`);
        continue;
      }

      console.log(`Got ${results.length} tracks. Processing...`);

      let addedForCategory = 0;
      for (const item of results) {
        if (addedForCategory >= SONGS_PER_CATEGORY) break;

        // Ensure we have audio
        if (!item.previewUrl) continue;

        // Try to find or create the real artist
        const artistName = item.artistName || 'Unknown Artist';
        let artistDoc = await User.findOne({ name: artistName, role: 'artist' });
        
        if (!artistDoc) {
          try {
            artistDoc = await User.create({
              name: artistName,
              email: `${artistName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}_${Date.now()}@musicverse.artist`,
              password: 'password123',
              role: 'artist',
              avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(artistName)}&background=random&color=fff&size=200`
            });
          } catch (e) {
            // Fallback to master artist if creation fails (e.g. duplicate email due to race)
            artistDoc = masterArtist;
          }
        }

        // Get highest res artwork
        const artworkUrl = item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : '';

        // Check if track already exists by this artist to avoid exact duplicates
        const exists = await Song.findOne({ title: item.trackName, artist: artistDoc._id });
        if (exists) continue;

        await Song.create({
          title: item.trackName,
          artist: artistDoc._id,
          audioUrl: item.previewUrl,
          coverImage: artworkUrl,
          genre: category,
          category: category,
          mood: 'upbeat', // Default
          tags: [category, 'trending', item.primaryGenreName?.toLowerCase()].filter(Boolean),
          playCount: Math.floor(Math.random() * 500000) + 10000, // Random popular playcount
          likes: [], 
          isPublic: true,
          description: `Enjoy this amazing ${item.primaryGenreName || category} track by ${item.artistName}.`
        });

        addedForCategory++;
        totalInserted++;
      }
      
      console.log(`✅ [${category}] successfully seeded ${addedForCategory} REAL songs.`);
    }

    console.log(`\n🎉 Real Song Seeding Complete! Total songs inserted: ${totalInserted}`);
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedRealSongs();
