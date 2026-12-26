import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../config/env.js';
import { getCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/apiResponse.js';

export const LOCAL_UPLOAD_DIR = fileURLToPath(new URL('../../uploads', import.meta.url));

/** Outside production, files go to ./uploads when Cloudinary has not been configured. */
export const isLocalStorage = () => !isCloudinaryConfigured() && loadEnv().NODE_ENV !== 'production';
export const canUpload = () => isCloudinaryConfigured() || isLocalStorage();

/**
 * Stores a checked temp file. The API secret signs the request here on the server,
 * so the browser never holds a Cloudinary credential.
 */
export async function storeMedia(file, folder) {
  if (!canUpload()) throw new ApiError(503, 'Uploads are not configured on the server yet.');

  if (isLocalStorage()) {
    const name = `${randomUUID()}.${file.ext}`;
    await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    await copyFile(file.path, path.join(LOCAL_UPLOAD_DIR, name));
    return { url: `http://localhost:${loadEnv().PORT}/uploads/${name}`, publicId: name, storage: 'local' };
  }

  const isImage = file.kind === 'image';
  let result;
  try {
    result = await getCloudinary().uploader.upload(file.path, {
      folder: `${loadEnv().CLOUDINARY_FOLDER}/${folder}`,
      resource_type: isImage ? 'image' : 'video', // Cloudinary files audio under "video"
      timeout: 120_000,
      // Re-encoding on the way in caps the size and strips GPS and camera metadata.
      ...(isImage && { transformation: [{ width: 2400, height: 2400, crop: 'limit', quality: 'auto:best' }] }),
    });
  } catch (error) {
    console.error('Cloudinary upload failed:', error?.message ?? error);
    throw new ApiError(502, 'The file could not be stored. Please try again.');
  }
  return {
    url: result.secure_url, publicId: result.public_id, storage: 'cloudinary', width: result.width, height: result.height,
  };
}

/** Best effort: a leftover file must not block removing the record that points to it. */
export async function removeMedia({ storage, publicId, mediaType = 'image' } = {}) {
  if (!publicId) return;
  try {
    if (storage === 'local') await rm(path.join(LOCAL_UPLOAD_DIR, path.basename(publicId)), { force: true });
    if (storage === 'cloudinary' && isCloudinaryConfigured()) {
      await getCloudinary().uploader.destroy(publicId, { resource_type: mediaType, invalidate: true });
    }
  } catch (error) {
    console.error('Could not remove stored media:', error?.message ?? error);
  }
}
