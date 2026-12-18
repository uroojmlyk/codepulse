import mongoose from 'mongoose';

let lastDbError = '';

const isLocalUri = (uri) => /\/\/([^@/]*@)?(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(uri);

// Accepts MONGO_URI (our name) or MONGODB_URI (the name Vercel's Atlas integration creates).
// On Vercel a leftover localhost value is skipped when the other one is a real database.
export const getMongoUri = () => {
  const uris = [process.env.MONGO_URI, process.env.MONGODB_URI]
    .map((uri) => (uri || '').trim())
    .filter(Boolean);
  if (process.env.VERCEL) return uris.find((uri) => !isLocalUri(uri)) || uris[0] || '';
  return uris[0] || '';
};

// Turns a raw driver error into a short, safe hint (never contains the URI, user or password)
function explainError(err) {
  const msg = `${err?.name || ''} ${err?.message || ''}`;
  if (/bad auth|authentication failed|auth error/i.test(msg)) {
    return 'Database username or password inside MONGO_URI is wrong';
  }
  if (/ENOTFOUND|querySrv|EBADNAME|ENODATA/i.test(msg)) {
    return 'Cluster address inside MONGO_URI is wrong';
  }
  if (/invalid scheme|parse|must be escaped|unescaped/i.test(msg)) {
    return 'MONGO_URI format is invalid (special characters in the password must be URL-encoded)';
  }
  if (/whitelist|ServerSelection|timed out|ECONNREFUSED|ReplicaSetNoPrimary/i.test(msg)) {
    return 'Cluster not reachable: allow 0.0.0.0/0 in MongoDB Atlas > Network Access';
  }
  return 'MongoDB connection failed, check the server logs';
}

export const isMongoConnected = () => mongoose.connection.readyState === 1;

export const getDbError = () => (isMongoConnected() ? '' : lastDbError);

export const connectDB = async () => {
  if (isMongoConnected()) return true;
  const configured = getMongoUri();

  if (process.env.VERCEL) {
    if (!configured) {
      lastDbError = 'MONGO_URI is not set in Vercel Environment Variables';
      console.warn(`⚠️  ${lastDbError}`);
      return false;
    }
    if (isLocalUri(configured)) {
      lastDbError =
        'MONGO_URI points to localhost. On Vercel it must be a MongoDB Atlas mongodb+srv:// URI';
      console.warn(`⚠️  ${lastDbError}`);
      return false;
    }
  }

  const uri = configured || 'mongodb://127.0.0.1:27017/codepulse';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isLocalUri(uri) ? 3000 : 7000,
    });
    lastDbError = '';
    console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
    return true;
  } catch (err) {
    lastDbError = explainError(err);
    // Reset so that the next attempt starts clean
    await mongoose.disconnect().catch(() => {});
    console.warn(
      `⚠️  MongoDB not reachable (${err.message}). Running with local JSON persistence (server/data/db.json). Start mongod or set MONGO_URI to use MongoDB.`
    );
    return false;
  }
};