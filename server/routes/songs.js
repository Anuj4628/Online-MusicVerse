const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { uploadAudio } = require('../middleware/upload');
const {
  createSong,
  getSongs,
  getSongById,
  updateSong,
  deleteSong
} = require('../controllers/songController');

// Search and generic listing are handled by getSongs logic.
// /api/songs/search?q=XYZ and /api/songs/filter?genre=XYZ all map to getSongs correctly.
router.route('/')
  .get(getSongs)
  .post(auth, uploadAudio ? uploadAudio.single('audio') : (req, res, next) => next(), createSong);

router.route('/:id')
  .get(getSongById)
  .put(auth, updateSong)
  .delete(auth, deleteSong);

module.exports = router;
