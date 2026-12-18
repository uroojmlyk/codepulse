import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { isMongoConnected } from './db.js';
import User from '../models/User.js';
import Service from '../models/Service.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Lead from '../models/Lead.js';
import Activity from '../models/Activity.js';
import Portfolio from '../models/Portfolio.js';
import Message from '../models/Message.js';
import Invoice from '../models/Invoice.js';
import Deliverable from '../models/Deliverable.js';
import BankSetting from '../models/BankSetting.js';
import {
  seedUsers,
  seedServices,
  seedProjects,
  seedTasks,
  seedLeads,
  seedActivities,
  seedPortfolios,
  seedMessages,
  seedInvoices,
  seedDeliverables,
  seedBankSettings,
} from '../data/seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');
const TMP_DB_FILE = '/tmp/codepulse-db.json';

const modelMap = {
  users: User,
  services: Service,
  projects: Project,
  tasks: Task,
  leads: Lead,
  activities: Activity,
  portfolios: Portfolio,
  messages: Message,
  invoices: Invoice,
  deliverables: Deliverable,
  banksettings: BankSetting,
};

let memoryDb = null;

function ensureCollectionDefaults(db) {
  const now = new Date().toISOString();
  const stamp = (items) =>
    items.map((x) => ({ ...x, createdAt: x.createdAt || now, updatedAt: x.updatedAt || now }));
  let changed = false;
  const defaults = {
    users: seedUsers,
    services: seedServices,
    projects: seedProjects,
    tasks: seedTasks,
    leads: seedLeads,
    activities: seedActivities,
    portfolios: seedPortfolios,
    messages: seedMessages,
    invoices: seedInvoices,
    deliverables: seedDeliverables,
    banksettings: seedBankSettings,
  };
  for (const [key, seedVal] of Object.entries(defaults)) {
    if (!Array.isArray(db[key])) {
      db[key] = stamp(seedVal);
      changed = true;
    }
  }
  if (db.banksettings.length === 0) {
    db.banksettings = stamp(seedBankSettings);
    changed = true;
  } else {
    const def = seedBankSettings[0];
    for (const k of ['trc20Address', 'binanceId', 'cryptoEmail', 'payoneerEmail', 'payoneerId']) {
      if (db.banksettings[0][k] === undefined) {
        db.banksettings[0][k] = def[k];
        changed = true;
      }
    }
  }
  return changed;
}

function ensureLocalDb() {
  if (memoryDb) return memoryDb;
  const candidateFiles = process.env.VERCEL ? [TMP_DB_FILE, DB_FILE] : [DB_FILE];
  for (const file of candidateFiles) {
    if (fs.existsSync(file)) {
      try {
        memoryDb = JSON.parse(fs.readFileSync(file, 'utf-8'));
        if (ensureCollectionDefaults(memoryDb)) {
          saveLocalDb();
        }
        return memoryDb;
      } catch {
        // try next source
      }
    }
  }
  const now = new Date().toISOString();
  const stamp = (items) => items.map((x) => ({ ...x, createdAt: x.createdAt || now, updatedAt: x.updatedAt || now }));
  memoryDb = {
    users: stamp(seedUsers),
    services: stamp(seedServices),
    projects: stamp(seedProjects),
    tasks: stamp(seedTasks),
    leads: stamp(seedLeads),
    activities: stamp(seedActivities),
    portfolios: stamp(seedPortfolios),
    messages: stamp(seedMessages),
    invoices: stamp(seedInvoices),
    deliverables: stamp(seedDeliverables),
    banksettings: stamp(seedBankSettings),
  };
  saveLocalDb();
  return memoryDb;
}

function saveLocalDb() {
  const target = process.env.VERCEL ? TMP_DB_FILE : DB_FILE;
  try {
    const dir = path.dirname(target);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(target, JSON.stringify(memoryDb, null, 2));
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

function matchesQuery(item, query = {}) {
  return Object.entries(query).every(([key, val]) => {
    if (val === undefined) return true;
    if (Array.isArray(item[key])) return item[key].includes(val);
    return item[key] === val;
  });
}

const normalizeDoc = (doc) => {
  if (!doc) return null;
  return { ...doc, _id: String(doc._id) };
};

// Old local records use ids like "usr_owner_1", which MongoDB rejects (it needs an ObjectId).
// The same old id always becomes the same ObjectId, so running the import twice never duplicates.
function toObjectIdHex(id) {
  const value = String(id);
  return /^[a-f0-9]{24}$/i.test(value)
    ? value
    : crypto.createHash('md5').update(value).digest('hex').slice(0, 24);
}

function remapIds(value, idMap) {
  if (typeof value === 'string') return idMap.get(value) || value;
  if (Array.isArray(value)) return value.map((v) => remapIds(v, idMap));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, remapIds(v, idMap)]));
  }
  return value;
}

// First run on an empty MongoDB: copy the current panel data (server/data/db.json) into it
async function importLocalDataIntoMongo() {
  const source = ensureLocalDb();
  const idMap = new Map();
  for (const key of Object.keys(modelMap)) {
    for (const item of source[key] || []) idMap.set(item._id, toObjectIdHex(item._id));
  }
  // Users go last: if anything fails midway, the next start sees 0 users and simply retries
  const order = [...Object.keys(modelMap).filter((k) => k !== 'users'), 'users'];
  for (const key of order) {
    const Model = modelMap[key];
    const operations = [];
    for (const item of source[key] || []) {
      const doc = new Model(remapIds(item, idMap));
      const error = doc.validateSync();
      if (error) {
        console.warn(`Skipped invalid ${key} record during import: ${error.message}`);
        continue;
      }
      const { _id, ...fields } = doc.toObject();
      operations.push({
        updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true },
      });
    }
    // Uses the raw collection so that already-hashed passwords are not hashed a second time
    if (operations.length > 0) await Model.collection.bulkWrite(operations);
  }
}

export async function ensureSeededMongo() {
  if (!isMongoConnected()) return;
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await importLocalDataIntoMongo();
    console.log('🌱 Seeded MongoDB with initial CodePulse data');
  } else {
    const bankCount = await BankSetting.countDocuments();
    if (bankCount === 0 && seedBankSettings.length) {
      await BankSetting.insertMany(seedBankSettings.map(({ _id, ...rest }) => rest));
    }
  }
}

// Big base64 uploads. Lists only need to know that a file exists, not its contents.
const HEAVY_FIELDS = { deliverables: 'fileData', invoices: 'slipData' };

async function findWithoutFileContents(Model, field, query, sortField) {
  const [docs, withFile, withImage] = await Promise.all([
    Model.find(query).select(`-${field}`).sort(sortField).lean(),
    Model.distinct('_id', { [field]: /^data:/ }),
    Model.distinct('_id', { [field]: /^data:image\// }),
  ]);
  const files = new Set(withFile.map(String));
  const images = new Set(withImage.map(String));
  return docs.map((doc) => {
    const item = normalizeDoc(doc);
    const marker = images.has(item._id) ? 'data:image/' : 'data:';
    return { ...item, [field]: files.has(item._id) ? marker : '' };
  });
}

// The panels receive a download link instead of the file. If a form sends that link back,
// it must not overwrite the real file.
function dropFileLinks(collection, payload) {
  const field = HEAVY_FIELDS[collection];
  if (field && String(payload[field] || '').startsWith('/api/files/')) delete payload[field];
}

export const store = {
  async find(collection, query = {}, sortField = '-createdAt') {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      if (HEAVY_FIELDS[collection]) {
        return findWithoutFileContents(Model, HEAVY_FIELDS[collection], query, sortField);
      }
      const docs = await Model.find(query).sort(sortField).lean();
      return docs.map(normalizeDoc);
    }
    const db = ensureLocalDb();
    const list = (db[collection] || []).filter((item) => matchesQuery(item, query));
    const desc = sortField.startsWith('-');
    const field = desc ? sortField.slice(1) : sortField;
    return [...list].sort((a, b) => {
      if (a[field] === b[field]) return 0;
      if (a[field] === undefined) return 1;
      if (b[field] === undefined) return -1;
      return desc ? (a[field] < b[field] ? 1 : -1) : (a[field] > b[field] ? 1 : -1);
    });
  },

  async findById(collection, id) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      try {
        const doc = await Model.findById(id).lean();
        return normalizeDoc(doc);
      } catch {
        return null;
      }
    }
    const db = ensureLocalDb();
    return (db[collection] || []).find((item) => item._id === id) || null;
  },

  async findOne(collection, query = {}) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      const doc = await Model.findOne(query).lean();
      return normalizeDoc(doc);
    }
    const db = ensureLocalDb();
    return (db[collection] || []).find((item) => matchesQuery(item, query)) || null;
  },

  async create(collection, data) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      const payload = { ...data };
      delete payload._id;
      const doc = await Model.create(payload);
      return normalizeDoc(doc.toObject());
    }
    const db = ensureLocalDb();
    const payload = { ...data };
    if (collection === 'users' && payload.password && !payload.password.startsWith('$2')) {
      payload.password = bcrypt.hashSync(payload.password, 10);
    }
    const now = new Date().toISOString();
    const item = {
      _id: `${collection.slice(0, 3)}_${crypto.randomBytes(5).toString('hex')}`,
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    db[collection].unshift(item);
    saveLocalDb();
    return item;
  },

  async updateById(collection, id, updates) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      const payload = { ...updates };
      delete payload._id;
      delete payload.createdAt;
      delete payload.updatedAt;
      delete payload.__v;
      dropFileLinks(collection, payload);
      if (collection === 'users' && payload.password) {
        payload.password = bcrypt.hashSync(payload.password, 10);
      } else if (collection === 'users') {
        delete payload.password;
      }
      const doc = await Model.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
      return normalizeDoc(doc);
    }
    const db = ensureLocalDb();
    const idx = (db[collection] || []).findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const payload = { ...updates };
    delete payload._id;
    dropFileLinks(collection, payload);
    if (collection === 'users' && payload.password) {
      payload.password = bcrypt.hashSync(payload.password, 10);
    } else if (collection === 'users') {
      delete payload.password;
    }
    db[collection][idx] = {
      ...db[collection][idx],
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    saveLocalDb();
    return db[collection][idx];
  },

  async deleteById(collection, id) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      try {
        const doc = await Model.findByIdAndDelete(id).lean();
        return normalizeDoc(doc);
      } catch {
        return null;
      }
    }
    const db = ensureLocalDb();
    const idx = (db[collection] || []).findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const [removed] = db[collection].splice(idx, 1);
    saveLocalDb();
    return removed;
  },
};

export async function logActivity({ actorName, actorRole, action, entityType, entityTitle, details = '' }) {
  try {
    await store.create('activities', {
      actorName,
      actorRole,
      action,
      entityType,
      entityTitle,
      details,
    });
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
}