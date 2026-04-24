const router = require('express').Router();
const Collaboration = require('../models/Collaboration');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

// Create collaboration request
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, skillsNeeded, genre } = req.body;
    const collab = await Collaboration.create({
      title, description, genre,
      skillsNeeded: skillsNeeded || [],
      creator: req.user._id
    });
    await collab.populate('creator', 'name avatar role');
    res.status(201).json(collab);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all collaborations
router.get('/', async (req, res) => {
  try {
    const { status = 'open', genre, skill } = req.query;
    const query = { status };
    if (genre) query.genre = genre;
    if (skill) query.skillsNeeded = { $in: [skill] };
    const collabs = await Collaboration.find(query)
      .populate('creator', 'name avatar role')
      .sort('-createdAt');
    res.json(collabs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single collaboration
router.get('/:id', async (req, res) => {
  try {
    const collab = await Collaboration.findById(req.params.id)
      .populate('creator', 'name avatar role bio')
      .populate('applicants.user', 'name avatar role bio');
    if (!collab) return res.status(404).json({ message: 'Collaboration not found' });
    res.json(collab);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Apply to collaboration
router.post('/:id/apply', auth, async (req, res) => {
  try {
    const collab = await Collaboration.findById(req.params.id);
    if (!collab) return res.status(404).json({ message: 'Collaboration not found' });
    if (collab.creator.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot apply to your own collaboration' });
    }
    const alreadyApplied = collab.applicants.some(a => a.user.toString() === req.user._id.toString());
    if (alreadyApplied) return res.status(400).json({ message: 'Already applied' });

    collab.applicants.push({ user: req.user._id, message: req.body.message || '' });
    await collab.save();

    await Notification.create({
      recipient: collab.creator, sender: req.user._id,
      type: 'collab_request', message: `${req.user.name} applied to your collaboration "${collab.title}"`,
      reference: collab._id, referenceModel: 'Collaboration'
    });
    const io = req.app.get('io');
    if (io) io.to(collab.creator.toString()).emit('notification', { type: 'collab_request', from: req.user.name });

    res.json({ message: 'Application submitted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept/Reject applicant
router.put('/:id/applicants/:applicantId', auth, async (req, res) => {
  try {
    const collab = await Collaboration.findById(req.params.id);
    if (!collab) return res.status(404).json({ message: 'Collaboration not found' });
    if (collab.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const applicant = collab.applicants.id(req.params.applicantId);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    applicant.status = req.body.status; // 'accepted' or 'rejected'
    await collab.save();

    if (req.body.status === 'accepted') {
      await Notification.create({
        recipient: applicant.user, sender: req.user._id,
        type: 'collab_accepted', message: `Your application to "${collab.title}" was accepted!`,
        reference: collab._id, referenceModel: 'Collaboration'
      });
      const io = req.app.get('io');
      if (io) io.to(applicant.user.toString()).emit('notification', { type: 'collab_accepted' });
    }
    res.json(collab);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete collaboration
router.delete('/:id', auth, async (req, res) => {
  try {
    const collab = await Collaboration.findById(req.params.id);
    if (!collab) return res.status(404).json({ message: 'Not found' });
    if (collab.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await collab.deleteOne();
    res.json({ message: 'Collaboration removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
