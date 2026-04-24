const router = require('express').Router();
const { search, getTrending, getSuggestions } = require('../controllers/searchController');

// GET /api/search?q=query&type=all|tracks|artists|playlists|podcasts&genre=&limit=10&page=1
router.get('/', search);

// GET /api/search/trending — popular search terms
router.get('/trending', getTrending);

// GET /api/search/suggestions?q=partial — autocomplete suggestions
router.get('/suggestions', getSuggestions);

module.exports = router;
