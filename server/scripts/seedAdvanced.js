const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Track = require('../models/Track');
const User = require('../models/User');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/MusicVerse";

const fetchConfig = [
  { genre: 'Bollywood', term: 'bollywood hits', limit: 80, mood: 'vibrant' },
  { genre: 'Hollywood', term: 'pop hits', limit: 75, mood: 'energetic' },
  { genre: 'South Indian', term: 'telugu tamil hits', limit: 55, mood: 'cultural' },
  { genre: 'Lo-fi', term: 'lofi chill', limit: 80, mood: 'relaxing' }
];

async function fetchFromITunes(term, limit) {
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`);
    const data = await res.json();
    return data.results;
  } catch (error) {
    console.error(`Error fetching for ${term}:`, error);
    return [];
  }
}

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    let songsAdded = 0;

    for (const config of fetchConfig) {
      console.log(`🎵 Fetching ${config.limit} songs for: ${config.genre} (${config.term})...`);
      const songs = await fetchFromITunes(config.term, config.limit);

      for (const song of songs) {
        if (!song.previewUrl || !song.trackName || !song.artistName) continue;

        // Check if track already exists by title and artist to avoid pure duplicates
        let artistEmail = `${song.artistName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}_artist@musicverse.com`;
        
        let artist = await User.findOne({ email: artistEmail });
        if (!artist) {
          artist = new User({
            name: song.artistName,
            email: artistEmail,
            role: 'artist',
            avatar: song.artworkUrl100 ? song.artworkUrl100.replace('100x100', '300x300') : '',
            bio: `Official artist profile for ${song.artistName}`,
            musicInterests: [config.genre]
          });
          await artist.save({ validateBeforeSave: false });
        }

        const existingTrack = await Track.findOne({ title: song.trackName, artist: artist._id });
        if (existingTrack) continue;

        const newTrack = new Track({
          title: song.trackName,
          artist: artist._id,
          audioUrl: song.previewUrl, // 30s preview from iTunes
          coverUrl: song.artworkUrl100 ? song.artworkUrl100.replace('100x100', '600x600') : '',
          genre: config.genre,
          mood: config.mood,
          duration: Math.floor((song.trackTimeMillis || 30000) / 1000),
          isPublic: true,
          description: `${config.genre} track by ${song.artistName}`,
          tags: [config.genre.toLowerCase(), config.mood, 'trending'],
          playCount: Math.floor(Math.random() * 5000) + 100
        });

        await newTrack.save();
        songsAdded++;
      }
    }

    console.log(`🎉 Successfully added ${songsAdded} new songs to the database!`);
    console.log('You can now run the server and test the advanced search features.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

seedDatabase();
