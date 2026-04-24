const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Song = require('./models/Song');
const User = require('./models/User');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/MusicVerse";
const searchTerms = ['bollywood', 'latest hindi', '90s bollywood', 'pop hits', 'lofi beats', 'rock classics', 'edm'];

async function fetchFromITunes(term) {
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=10`);
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error(`Error fetching for ${term}:`, error.message);
    return [];
  }
}

async function getOrCreateArtist(artistName, artworkUrl, genre) {
  const safeEmail = artistName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  let artist = await User.findOne({ email: { $regex: new RegExp(`^${safeEmail}`, 'i') } });
  
  if (!artist) {
    artist = new User({
      name: artistName,
      email: `${safeEmail}_${Date.now()}@musicverse.seed`,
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

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');
    console.log('🎵 Starting data migration from external API into Songs collection...');

    let songsAdded = 0;

    for (const term of searchTerms) {
      console.log(`Fetching records for: "${term}"...`);
      const songs = await fetchFromITunes(term);

      for (const song of songs) {
        if (!song.previewUrl || !song.trackName || !song.artistName) continue;

        // Check if song already exists (avoid duplicates)
        const exists = await Song.findOne({ title: song.trackName, audioUrl: song.previewUrl });
        if (exists) continue;

        const genre = song.primaryGenreName || term;
        const artist = await getOrCreateArtist(song.artistName, song.artworkUrl100, genre);
        
        const newSong = new Song({
          title: song.trackName,
          artist: artist._id,
          audioUrl: song.previewUrl,
          coverImage: song.artworkUrl100 ? song.artworkUrl100.replace('100x100', '600x600') : '',
          genre: genre,
          mood: term,
          duration: Math.floor((song.trackTimeMillis || 30000) / 1000),
          isPublic: true,
          description: `A ${genre} track by ${song.artistName}`,
          tags: [genre, term],
          playCount: Math.floor(Math.random() * 5000)
        });

        await newSong.save();
        songsAdded++;
      }
      
      // Delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 500));
    }

    console.log(`\n🎉 Data Migration Complete!`);
    console.log(`Successfully fetched and stored ${songsAdded} new songs into the database-first architecture.`);
    console.log('You can now press Ctrl+C to exit.');
  } catch (error) {
    console.error('❌ Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
}

seedDatabase();
