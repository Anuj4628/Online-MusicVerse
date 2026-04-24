require('dotenv').config();
const mongoose = require('mongoose');
const Song = require('./models/Song');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB for seeding'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

const CATEGORIES = ['bollywood', 'hollywood', 'south indian', 'electronic', 'lo-fi'];
const SONGS_PER_CATEGORY = 35;

// Sample placeholder data for tracks
const SAMPLE_AUDIO = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

async function seedCategories() {
  try {
    console.log('Starting category seeding...');

    // Get an admin user or create a dummy artist to own the songs
    let artist = await User.findOne({ role: 'admin' });
    if (!artist) {
      artist = await User.findOne({ role: 'artist' });
    }
    if (!artist) {
      artist = await User.create({
        name: 'System Auto Seed',
        email: 'seed@musicverse.com',
        password: 'password123',
        role: 'artist'
      });
      console.log('Created dummy artist:', artist.name);
    }

    let totalInserted = 0;

    for (const category of CATEGORIES) {
      // Check existing songs in this category
      const existingCount = await Song.countDocuments({ category });
      console.log(`[${category}] found ${existingCount} existing songs.`);

      const remainingToSeed = SONGS_PER_CATEGORY - existingCount;

      if (remainingToSeed <= 0) {
        console.log(`[${category}] already has 35 or more songs. Skipping.`);
        continue;
      }

      console.log(`[${category}] seeding ${remainingToSeed} songs...`);
      const newSongs = [];

      for (let i = 0; i < remainingToSeed; i++) {
        newSongs.push({
          title: `${category.charAt(0).toUpperCase() + category.slice(1)} Hit Track ${existingCount + i + 1}`,
          artist: artist._id,
          audioUrl: SAMPLE_AUDIO,
          coverImage: `https://images.unsplash.com/photo-${1470225620780 + i}?q=80&w=300&auto=format`,
          genre: category, 
          category: category,
          mood: 'energy',
          tags: [category, 'trending'],
          playCount: Math.floor(Math.random() * 10000),
          isPublic: true,
          description: `An amazing ${category} track seeded automatically.`
        });
      }

      await Song.insertMany(newSongs);
      totalInserted += newSongs.length;
      console.log(`[${category}] successfully seeded ${remainingToSeed} songs.`);
    }

    console.log(`\n🎉 Seeding complete! Total songs inserted: ${totalInserted}`);
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedCategories();
