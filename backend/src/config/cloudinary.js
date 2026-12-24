import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export const cloudinaryReady = Boolean(env.cloudinary.cloud && env.cloudinary.key && env.cloudinary.secret);

if (cloudinaryReady) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloud,
    api_key: env.cloudinary.key,
    api_secret: env.cloudinary.secret,
    secure: true
  });
}

export const uploadBuffer = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `taraju/${folder}`, resource_type: 'image' },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

export const destroyImage = (publicId) => cloudinary.uploader.destroy(publicId);
