import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import mongoose from 'mongoose';
import { ApiError } from '../utils/apiResponse.js';

const MB = 1024 * 1024;
const MAX_FILE = 40 * MB;
const MAX_TOTAL = 400 * MB; // Atlas's free cluster holds 512 MB, and the rest of the site needs room too
const TYPES = {
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4',
};

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'media' });

export async function saveToDatabase(file) {
  const { size } = await stat(file.path);
  if (size > MAX_FILE) throw new ApiError(413, 'Please choose a file smaller than 40 MB.');
  const [used] = await mongoose.connection.db.collection('media.files')
    .aggregate([{ $group: { _id: null, total: { $sum: '$length' } } }]).toArray();
  if ((used?.total ?? 0) + size > MAX_TOTAL) {
    throw new ApiError(507, 'The photo storage is full. Delete some photographs or videos first.');
  }
  const name = `${randomUUID()}.${file.ext}`; // random, so a letter waiting for approval cannot be guessed
  await pipeline(createReadStream(file.path), bucket().openUploadStream(name, { metadata: { type: TYPES[file.ext] } }));
  return { url: `media/${name}`, publicId: name };
}

export async function removeFromDatabase(name) {
  for await (const file of bucket().find({ filename: name })) await bucket().delete(file._id);
}

/** Sends a stored file, in parts when asked: Safari will not play video without that. */
export async function sendFromDatabase(req, res) {
  const [file] = await bucket().find({ filename: req.params.name }).limit(1).toArray();
  if (!file) throw new ApiError(404, 'Not found');
  res.set({
    'Content-Type': file.metadata.type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', ETag: `"${file._id}"`,
  });
  if (req.fresh) { res.status(304).end(); return; }

  let start = 0;
  let end = file.length; // exclusive
  const ranges = req.range(file.length, { combine: true });
  if (ranges === -1) { res.status(416).set('Content-Range', `bytes */${file.length}`).end(); return; }
  if (Array.isArray(ranges) && ranges.type === 'bytes' && ranges.length === 1) {
    start = ranges[0].start;
    end = ranges[0].end + 1;
    res.status(206).set('Content-Range', `bytes ${start}-${end - 1}/${file.length}`);
  }
  res.set('Content-Length', String(end - start));
  if (req.method === 'HEAD') { res.end(); return; }
  try {
    await pipeline(bucket().openDownloadStream(file._id, { start, end }), res);
  } catch (error) {
    // Visitors leave mid-video all the time; anything else is a real fault.
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw error;
  }
}
