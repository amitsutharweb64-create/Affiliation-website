import multer from 'multer';
import { ApiError } from '../utils/http.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } }).single('image');

// Reads the first bytes, because a file name or type can be faked.
const isImage = (b) =>
  b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) || b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) || (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') || (b.toString('ascii', 4, 8) === 'ftyp' && /avi[fs]/.test(b.toString('ascii', 8, 12)));

export const imageUpload = [
  upload,
  (req, _res, next) => {
    if (!req.file) throw new ApiError(400, 'Choose an image to upload');
    if (!isImage(req.file.buffer)) throw new ApiError(400, 'Use a JPG, PNG, WebP or AVIF image');
    next();
  }
];
