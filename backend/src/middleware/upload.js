const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { pipeline } = require('stream');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
  timeout: 60000, 
});

const storage = {
  _handleFile(_req, file, callback) {
    let completed = false;
    const complete = (error, info) => {
      if (completed) return;
      completed = true;
      callback(error, info);
    };
    const options = {
      folder: 'food-delivery-uploads',
      resource_type: 'auto',
      ...(file.mimetype === 'application/pdf'
        ? {}
        : { transformation: [{ width: 800, height: 800, crop: 'limit', quality: 'auto' }] }),
    };
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return complete(error);
      if (!result?.secure_url || !result.public_id) {
        return complete(new Error('Cloudinary returned an incomplete upload result'));
      }
      complete(null, {
        path: result.secure_url,
        filename: result.public_id,
        public_id: result.public_id,
        resource_type: result.resource_type,
        size: result.bytes,
        format: result.format,
      });
    });

    pipeline(file.stream, uploadStream, (error) => {
      if (error) complete(error);
    });
  },
  _removeFile(_req, file, callback) {
    if (!file.public_id) return callback(null);
    cloudinary.uploader.destroy(file.public_id, {
      resource_type: file.resource_type || 'image',
    }, (error) => callback(error));
  },
};

function fileFilter(_req, file, callback) {
  const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
  const isLicensePdf = file.fieldname === 'license' && file.mimetype === 'application/pdf';
  if (!isImage && !isLicensePdf) {
    return callback(new Error('Only JPEG, PNG, WebP images or PDF licenses are allowed'), false);
  }
  callback(null, true);
}

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

module.exports = { upload };