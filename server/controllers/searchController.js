const Track = require('../models/Track');
const User = require('../models/User');
const Playlist = require('../models/Playlist');
const Podcast = require('../models/Podcast');

/**
 * Build a fuzzy regex from a query string.
 * Handles partial matches and minor typos by allowing optional characters between letters.
 */
function buildFuzzyRegex(query) {
  // Escape special regex characters
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Allow any character between letters for fuzzy matching
  const fuzzy = escaped.split('').join('.*?');
  return new RegExp(fuzzy, 'i');
}

/**
 * Score a track result for relevance ranking
 */
function scoreTrack(track, query) {
  let score = 0;
  const q = query.toLowerCase();
  const title = (track.title || '').toLowerCase();
  const genre = (track.genre || '').toLowerCase();
  
  // Exact title match = highest
  if (title === q) score += 100;
  // Title starts with query
  else if (title.startsWith(q)) score += 80;
  // Title contains query as a word
  else if (title.includes(q)) score += 60;
  // Genre match
  if (genre.includes(q)) score += 20;
  // Popularity boost
  score += Math.min(track.playCount || 0, 100) * 0.1;
  // Likes boost  
  score += Math.min((track.likes || []).length, 50) * 0.2;
  // Recency boost (newer = higher)
  const ageInDays = (Date.now() - new Date(track.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  score += Math.max(0, 30 - ageInDays * 0.1);
  
  return score;
}

/**
 * Score an artist result for relevance ranking
 */
function scoreArtist(artist, query) {
  let score = 0;
  const q = query.toLowerCase();
  const name = (artist.name || '').toLowerCase();
  
  if (name === q) score += 100;
  else if (name.startsWith(q)) score += 80;
  else if (name.includes(q)) score += 60;
  // Followers boost
  score += Math.min((artist.followers || []).length, 100) * 0.3;
  
  return score;
}

/**
 * @desc    Advanced search with grouped results, scoring, and fuzzy matching
 * @route   GET /api/search?q=&type=&genre=&limit=&page=
 */
exports.search = async (req, res) => {
  try {
    const { q, type, genre, limit = 10, page = 1 } = req.query;
    if (!q || !q.trim()) return res.status(400).json({ message: 'Search query is required' });

    const query = q.trim();
    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const fuzzyRegex = buildFuzzyRegex(query);
    const limitInt = Math.min(parseInt(limit) || 10, 50);
    const skip = (Math.max(parseInt(page) || 1, 1) - 1) * limitInt;

    const results = {};

    // ─── Tracks / Songs ───
    if (!type || type === 'all' || type === 'tracks') {
      const trackQuery = { isPublic: true };
      const orConditions = [
        { title: regex },
        { genre: regex },
        { mood: regex },
        { tags: { $elemMatch: { $regex: query, $options: 'i' } } },
        // Fuzzy fallback
        { title: fuzzyRegex }
      ];
      
      if (genre) {
        trackQuery.genre = { $regex: genre, $options: 'i' };
      }
      trackQuery.$or = orConditions;

      let tracks = await Track.find(trackQuery)
        .populate('artist', 'name avatar')
        .limit(limitInt * 2) // fetch extra to allow scoring reorder
        .skip(skip)
        .lean();

      // Score and sort by relevance
      tracks = tracks
        .map(t => ({ ...t, _score: scoreTrack(t, query) }))
        .sort((a, b) => b._score - a._score)
        .slice(0, limitInt);

      const totalTracks = await Track.countDocuments(trackQuery);
      results.tracks = { items: tracks, total: totalTracks };
    }

    // ─── Artists ───
    if (!type || type === 'all' || type === 'artists') {
      const artistQuery = {
        $or: [{ name: regex }, { name: fuzzyRegex }],
        role: { $in: ['artist', 'podcaster', 'company'] }
      };

      let artists = await User.find(artistQuery)
        .select('name avatar role bio followers')
        .limit(limitInt * 2)
        .skip(skip)
        .lean();

      artists = artists
        .map(a => ({ ...a, _score: scoreArtist(a, query), followersCount: (a.followers || []).length }))
        .sort((a, b) => b._score - a._score)
        .slice(0, limitInt);

      // Remove heavy fields from response
      artists = artists.map(({ followers, ...rest }) => rest);

      const totalArtists = await User.countDocuments(artistQuery);
      results.artists = { items: artists, total: totalArtists };
    }

    // ─── Playlists ───
    if (!type || type === 'all' || type === 'playlists') {
      const playlistQuery = {
        isPublic: true,
        $or: [{ name: regex }, { description: regex }, { name: fuzzyRegex }]
      };

      const playlists = await Playlist.find(playlistQuery)
        .populate('owner', 'name avatar')
        .limit(limitInt)
        .skip(skip)
        .lean();

      // Add track count
      const enriched = playlists.map(p => ({ ...p, trackCount: (p.tracks || []).length }));

      const totalPlaylists = await Playlist.countDocuments(playlistQuery);
      results.playlists = { items: enriched, total: totalPlaylists };
    }

    // ─── Podcasts ───
    if (!type || type === 'all' || type === 'podcasts') {
      const podcastQuery = {
        $or: [{ title: regex }, { category: regex }, { title: fuzzyRegex }]
      };

      const podcasts = await Podcast.find(podcastQuery)
        .populate('host', 'name avatar')
        .limit(limitInt)
        .skip(skip)
        .lean();

      const totalPodcasts = await Podcast.countDocuments(podcastQuery);
      results.podcasts = { items: podcasts, total: totalPodcasts };
    }

    // ─── Top result (best match across all categories) ───
    if (!type || type === 'all') {
      let topResult = null;
      let topScore = -1;

      if (results.tracks?.items?.length) {
        const best = results.tracks.items[0];
        if (best._score > topScore) { topResult = { ...best, _type: 'track' }; topScore = best._score; }
      }
      if (results.artists?.items?.length) {
        const best = results.artists.items[0];
        if (best._score > topScore) { topResult = { ...best, _type: 'artist' }; topScore = best._score; }
      }
      results.topResult = topResult;
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get trending search terms (based on most played tracks)
 * @route   GET /api/search/trending
 */
exports.getTrending = async (req, res) => {
  try {
    const trending = await Track.find({ isPublic: true })
      .sort('-playCount')
      .limit(8)
      .select('title genre artist')
      .populate('artist', 'name')
      .lean();

    const terms = trending.map(t => ({
      term: t.title,
      genre: t.genre,
      artist: t.artist?.name || 'Unknown'
    }));

    res.json(terms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get search suggestions (lightweight, for autocomplete)
 * @route   GET /api/search/suggestions?q=
 */
exports.getSuggestions = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.json([]);

    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const [tracks, artists] = await Promise.all([
      Track.find({ isPublic: true, title: regex })
        .select('title genre')
        .sort('-playCount')
        .limit(5)
        .lean(),
      User.find({ name: regex, role: { $in: ['artist', 'podcaster'] } })
        .select('name role')
        .limit(3)
        .lean()
    ]);

    const suggestions = [
      ...tracks.map(t => ({ type: 'track', text: t.title, subtext: t.genre })),
      ...artists.map(a => ({ type: 'artist', text: a.name, subtext: a.role }))
    ];

    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
