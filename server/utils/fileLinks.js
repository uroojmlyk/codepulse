import crypto from 'crypto';
import { store } from '../config/store.js';

// Vercel rejects any response above 4.5 MB, and one uploaded source file can be that big.
// So API lists never carry the file itself, only a signed link that downloads it.
const FILE_FIELDS = {
  deliverables: { data: 'fileData', name: 'fileName' },
  invoices: { data: 'slipData', name: 'slipFileName' },
};
const LINK_LIFETIME_MS = 12 * 60 * 60 * 1000;
const INLINE_IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const getSecret = () => process.env.JWT_SECRET || 'codepulse_jwt_secret_dev_2026_change_me';

const sign = (collection, id, expires) =>
  crypto.createHmac('sha256', getSecret()).update(`${collection}:${id}:${expires}`).digest('hex');

function withFileLink(collection, item) {
  const { data } = FILE_FIELDS[collection];
  if (!item || typeof item[data] !== 'string' || !item[data].startsWith('data:')) return item;
  const expires = Date.now() + LINK_LIFETIME_MS;
  const kind = item[data].startsWith('data:image/') ? 'image' : 'file';
  const sig = sign(collection, item._id, expires);
  return {
    ...item,
    [data]: `/api/files/${collection}/${item._id}?kind=${kind}&expires=${expires}&sig=${sig}`,
  };
}

// Router middleware: swaps file contents for links in everything the router sends back
export const sendFilesAsLinks = (collection) => (req, res, next) => {
  const sendJson = res.json.bind(res);
  res.json = (body) =>
    sendJson(
      Array.isArray(body)
        ? body.map((item) => withFileLink(collection, item))
        : withFileLink(collection, body)
    );
  next();
};

// GET /api/files/:collection/:id
export async function downloadFile(req, res) {
  try {
    const { collection, id } = req.params;
    const fields = Object.hasOwn(FILE_FIELDS, collection) ? FILE_FIELDS[collection] : null;
    if (!fields) return res.status(404).json({ message: 'File not found' });

    const expires = Number(req.query.expires);
    const given = Buffer.from(String(req.query.sig || ''));
    const expected = Buffer.from(sign(collection, id, expires));
    const valid = given.length === expected.length && crypto.timingSafeEqual(given, expected);
    if (!valid || !(expires > Date.now())) {
      return res.status(403).json({ message: 'This file link has expired. Refresh the page and try again.' });
    }

    const item = await store.findById(collection, id);
    const match = /^data:([^;,]*)[^,]*?(;base64)?,/.exec(item?.[fields.data] || '');
    if (!match) return res.status(404).json({ message: 'File not found' });

    const raw = item[fields.data].slice(match[0].length);
    const content = match[2] ? Buffer.from(raw, 'base64') : Buffer.from(decodeURIComponent(raw));
    const isImage = INLINE_IMAGES.includes(match[1]);
    const name = encodeURIComponent(item[fields.name] || 'file');
    res.set('Content-Type', isImage ? match[1] : 'application/octet-stream');
    res.set('Content-Disposition', `${isImage ? 'inline' : 'attachment'}; filename*=UTF-8''${name}`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(content);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}