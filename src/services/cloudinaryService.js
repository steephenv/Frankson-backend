import { loadEnv } from '../config/env.js';
import { getCloudinary } from '../config/cloudinary.js';

/** The API secret signs the request here on the server, so the browser never holds a credential. */
export async function uploadToCloudinary(file, folder) {
  const isImage = file.kind === 'image';
  const result = await getCloudinary().uploader.upload(file.path, {
    folder: `${loadEnv().CLOUDINARY_FOLDER}/${folder}`,
    resource_type: isImage ? 'image' : 'video', // Cloudinary files audio under "video"
    timeout: 120_000,
    // Re-encoding on the way in caps the size and strips GPS and camera metadata.
    ...(isImage && { transformation: [{ width: 2400, height: 2400, crop: 'limit', quality: 'auto:best' }] }),
  });
  return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
}

export const removeFromCloudinary = (publicId, mediaType) =>
  getCloudinary().uploader.destroy(publicId, { resource_type: mediaType, invalidate: true });
