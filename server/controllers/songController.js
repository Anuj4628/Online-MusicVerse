const Song = require('../models/Song');

/**
 * @desc    Upload / Create a new song
 * @route   POST /api/songs
 */
exports.createSong = async (req, res) => {
  try {
    const { title, genre, mood, tags, description, isPublic, audioUrl, coverImage } = req.body;
    
    // Fallback logic for when using multer (req.file) or direct URL payload
    const finalAudioUrl = req.file ? req.file.path : (audioUrl || '');
    
    if (!finalAudioUrl || !title || !genre) {
      return res.status(400).json({ message: 'Title, Genre, and Audio are required' });
    }

    const song = await Song.create({
      title,
      genre,
      mood: mood || '',
      description: description || '',
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      artist: req.user._id,
      audioUrl: finalAudioUrl,
      coverImage: coverImage || '',
      isPublic: isPublic !== 'false'
    });

    await song.populate('artist', 'name avatar');
    res.status(201).json(song);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get all songs (with pagination, filtering, search, category)
 * @route   GET /api/songs
 * Queries: page, limit, genre, category, mood, q (search), sort
 */
exports.getSongs = async (req, res) => {
  try {
    const { page = 1, limit = 10, genre, category, mood, q, sort = '-createdAt', artist, search } = req.query;
    const query = { isPublic: true };

    // Genre/category filtering
    if (category && category !== 'all') {
      query.category = category.toLowerCase();
    } else if (genre && genre !== 'all') {
      const genreMap = {
        'bollywood': 'bollywood|indian|hindi',
        'hollywood': 'hollywood|english|western',
        'south indian': 'south indian|tamil|telugu|kannada|malayalam',
        'electronic': 'electronic|edm|dance',
        'lo-fi': 'lo-fi|lofi|chill',
        'hip hop': 'hip hop|hip-hop|rap',
        'pop': 'pop',
        'rock': 'rock',
      };
      const pattern = genreMap[genre.toLowerCase()] || genre;
      query.$or = [
        { genre: { $regex: pattern, $options: 'i' } },
        { mood: { $regex: pattern, $options: 'i' } },
        { tags: { $elemMatch: { $regex: pattern, $options: 'i' } } }
      ];
    }

    if (mood && !category && !genre) query.mood = { $regex: mood, $options: 'i' };
    if (artist) query.artist = artist;

    // Search query (text search or regex)
    const searchTerm = q || search;
    if (searchTerm) {
      // Don't use $text if we already have $or
      if (query.$or) {
        query.$or.push({ title: { $regex: searchTerm, $options: 'i' } });
      } else {
        query.$or = [
          { title: { $regex: searchTerm, $options: 'i' } },
          { genre: { $regex: searchTerm, $options: 'i' } },
          { tags: { $elemMatch: { $regex: searchTerm, $options: 'i' } } }
        ];
      }
    }

    const limitInt = Math.min(parseInt(limit) || 10, 100);
    const pageInt = Math.max(parseInt(page) || 1, 1);

    const songs = await Song.find(query)
      .populate('artist', 'name avatar')
      .sort(sort)
      .limit(limitInt)
      .skip((pageInt - 1) * limitInt);

    console.log(`[DEBUG] /api/songs fetched ${songs.length} songs for category: ${category || 'all'} (limit: ${limitInt})`);
    if (songs.length === 0) {
      console.warn(`[DEBUG] No songs found for category: ${category || 'all'}`);
    }

    const total = await Song.countDocuments(query);

    res.json({
      songs,
      total,
      page: pageInt,
      pages: Math.ceil(total / limitInt)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get single song
 * @route   GET /api/songs/:id
 */
exports.getSongById = async (req, res) => {
  try {
    const song = await Song.findById(req.params.id).populate('artist', 'name avatar bio');
    if (!song) return res.status(404).json({ message: 'Song not found' });
    res.json(song);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Update single song
 * @route   PUT /api/songs/:id
 */
exports.updateSong = async (req, res) => {
  try {
    let song = await Song.findById(req.params.id);
    if (!song) return res.status(404).json({ message: 'Song not found' });

    // Ensure authorized user (only owner or admin)
    if (song.artist.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this song' });
    }

    song = await Song.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    
    res.json(song);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Delete single song
 * @route   DELETE /api/songs/:id
 */
exports.deleteSong = async (req, res) => {
  try {
    const song = await Song.findById(req.params.id);
    if (!song) return res.status(404).json({ message: 'Song not found' });

    if (song.artist.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this song' });
    }

    await song.deleteOne();
    res.json({ message: 'Song removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
