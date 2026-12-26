import { open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import multer from 'multer';
import { ApiError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const MB = 1024 * 1024;

/** Identifies a file by its contents; the browser-supplied name and type are not trusted. */
export function detectType(bytes) {
  const ascii = (from, to) => bytes.subarray(from, to).toString('latin1');
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { kind: 'image', ext: 'jpg' };
  if (ascii(1, 4) === 'PNG') return { kind: 'image', ext: 'png' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { kind: 'image', ext: 'webp' };
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (brand === 'M4A ') return { kind: 'audio', ext: 'm4a' };
    if (/^(isom|iso\d|mp4\d|avc1|M4V |qt  |MSNV|dash)$/.test(brand)) return { kind: 'video', ext: 'mp4' };
    return null;
  }
  if (bytes.readUInt32BE(0) === 0x1a45dfa3) return { kind: 'video', ext: 'webm' };
  if (ascii(0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe6) === 0xe2)) return { kind: 'audio', ext: 'mp3' };
  return null;
}

/**
 * Accepts one optional file into the temp directory, checks its real type,
 * and always removes the temp copy once the response has finished.
 */
function singleFile(field, { kinds, maxSize }) {
  const receive = multer({ dest: tmpdir(), limits: { fileSize: maxSize, files: 1, fields: 20, fieldSize: 20_000 } }).single(field);
  const inspect = asyncHandler(async (req, res, next) => {
    if (!req.file) return next();
    const { path } = req.file;
    res.on('close', () => rm(path, { force: true }).catch(() => {}));
    const handle = await open(path);
    const bytes = Buffer.alloc(16);
    await handle.read(bytes, 0, 16, 0).finally(() => handle.close());
    const type = detectType(bytes);
    if (!type || !kinds.includes(type.kind)) {
      throw new ApiError(415, kinds.length === 1 ? 'Please choose a JPG, PNG or WebP photo.' : 'That file type is not supported.');
    }
    req.upload = { path, ...type };
    return next();
  });
  return [receive, inspect];
}

export const wishPhotoUpload = singleFile('photo', { kinds: ['image'], maxSize: 8 * MB });
export const galleryUpload = singleFile('file', { kinds: ['image', 'video'], maxSize: 95 * MB });
export const mediaUpload = singleFile('file', { kinds: ['image', 'video', 'audio'], maxSize: 95 * MB });
