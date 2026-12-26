import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/apiResponse.js';
import { removeFromCloudinary, uploadToCloudinary } from './cloudinaryService.js';
import { removeFromDatabase, saveToDatabase } from './databaseStorage.js';

/** Stores a checked upload in Cloudinary if it is configured, otherwise in MongoDB. */
export async function storeMedia(file, folder) {
  if (!isCloudinaryConfigured()) return { ...await saveToDatabase(file), storage: 'database' };
  try {
    return { ...await uploadToCloudinary(file, folder), storage: 'cloudinary' };
  } catch (error) {
    console.error('Cloudinary upload failed:', error?.message ?? error);
    throw new ApiError(502, 'The file could not be stored. Please try again.');
  }
}

/** Best effort: a leftover file must not block removing the record that points to it. */
export async function removeMedia({ storage, publicId, mediaType = 'image' } = {}) {
  if (!publicId) return;
  try {
    if (storage === 'database') await removeFromDatabase(publicId);
    if (storage === 'cloudinary' && isCloudinaryConfigured()) await removeFromCloudinary(publicId, mediaType);
  } catch (error) {
    console.error('Could not remove stored media:', error?.message ?? error);
  }
}
