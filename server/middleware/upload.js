const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const audioStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'musicverse/audio',
    resource_type: 'auto',
    allowed_formats: ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'webm', 'mp4']
  }
});

const imageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'musicverse/images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    transformation: [{ width: 500, height: 500, crop: 'limit' }]
  }
});

const uploadAudio = multer({ storage: audioStorage, limits: { fileSize: 50 * 1024 * 1024 } });
const uploadImage = multer({ storage: imageStorage, limits: { fileSize: 5 * 1024 * 1024 } });

const memoryStorage = multer.memoryStorage();
const uploadMemory = multer({ storage: memoryStorage });

module.exports = { uploadAudio, uploadImage, uploadMemory, cloudinary };