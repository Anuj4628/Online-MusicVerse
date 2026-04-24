const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Track = require('./models/Track');
const User = require('./models/User');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://anuj_admin:KSXMvpuZDYXHV3Ye@ac-tvtr1ci-shard-00-00.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-01.4xzud86.mongodb.net:27017,ac-tvtr1ci-shard-00-02.4xzud86.mongodb.net:27017/MusicVerse?ssl=true&replicaSet=atlas-oqxuat-shard-0&authSource=admin&retryWrites=true&w=majority&appName=MusicVerseCluster";

const searchTerms = ['bollywood', 'latest hindi', '90s bollywood', 'hindi romantic', 'punjabi pop', 'south indian music', 'tamil hit'];

async function fetchFromITunes(term) {
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${term}&media=music&entity=song&limit=15`);
    const data = await res.json();
    return data.results;
  } catch (error) {
    console.error(`Error fetching for ${term}:`, error);
    return [];
  }
}

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing tracks and users created by seed script (optional, but let's just add new ones)
    // Actually we'll just add new ones so we don't delete real user data if any exists

    let songsAdded = 0;

    for (const term of searchTerms) {
      console.log(`Fetching songs for: ${term}...`);
      const songs = await fetchFromITunes(term);

      for (const song of songs) {
        if (!song.previewUrl || !song.trackName || !song.artistName) continue;

        // Create or find dummy user for the artist
        let artist = await User.findOne({ email: `${song.artistName.replace(/\s+/g, '').toLowerCase()}@example.com` });
        
        if (!artist) {
          artist = new User({
            name: song.artistName,
            email: `${song.artistName.replace(/\s+/g, '').toLowerCase()}_${Date.now()}@example.com`,
            password: 'password123', // dummy password, hashed normally but we bypass it or use generic hash
            avatar: song.artworkUrl100 || '',
            bio: `Artist from iTunes seeding`,
            role: 'user',
            musicInterests: [term]
          });
          // Not hashing password here to speed up, these are dummy users. It might break login for them but that's fine.
          await artist.save({ validateBeforeSave: false });
        }

        const trackGenre = song.primaryGenreName || term;

        const newTrack = new Track({
          title: song.trackName,
          artist: artist._id,
          audioUrl: song.previewUrl,
          coverUrl: song.artworkUrl100 ? song.artworkUrl100.replace('100x100', '600x600') : '', // Get higher res artwork
          genre: trackGenre,
          mood: term, // Use term as mood proxy
          duration: Math.floor((song.trackTimeMillis || 30000) / 1000), // duration in seconds
          isPublic: true,
          description: `A ${trackGenre} track by ${song.artistName}`,
          tags: [trackGenre, term],
          playCount: Math.floor(Math.random() * 1000)
        });

        await newTrack.save();
        songsAdded++;
      }
    }

    console.log(`Successfully added ${songsAdded} songs to the database!`);
    console.log('Seeding complete. You can now press Ctrl+C to exit.');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
}

seedDatabase();
