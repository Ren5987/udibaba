import mongoose from 'mongoose';
import { unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const uploadDir = fileURLToPath(new URL('./uploads/', import.meta.url));
const docDir = fileURLToPath(new URL('./documents/', import.meta.url));
const bucket = (bucketName) => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName });

const remove = async (bucketName, dir, name) => {
  await unlink(dir + name).catch(() => {});
  try {
    const b = bucket(bucketName);
    for (const file of await b.find({ filename: name }).toArray()) await b.delete(file._id);
  } catch (e) { console.error('Could not delete file:', e.message); }
};
export const removeMedia = (url) => url?.startsWith('/uploads/') && remove('media', uploadDir, url.slice(9));
export const removeDoc = (name) => name && remove('documents', docDir, name);

export const saveDoc = (name, buffer, contentType) => new Promise((resolve, reject) => {
  bucket('documents').openUploadStream(name, { metadata: { contentType } })
    .on('finish', resolve).on('error', reject).end(buffer);
});

export const sendDoc = async (res, name) => {
  const b = bucket('documents');
  const [file] = await b.find({ filename: name }).toArray();
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
  // older documents are still on disk
  if (!file) return res.sendFile(docDir + name, (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: 'Document not found' });
  });
  res.type(file.metadata.contentType);
  b.openDownloadStream(file._id).on('error', () => res.destroy()).pipe(res);
};