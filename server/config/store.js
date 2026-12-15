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

export async function ensureSeededMongo() {
  if (!isMongoConnected()) return;
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    // Insert raw hashed passwords directly via insertMany to avoid double-hashing pre-save hook
    await User.insertMany(seedUsers);
    await Service.insertMany(seedServices);
    await Project.insertMany(seedProjects);
    await Task.insertMany(seedTasks);
    await Lead.insertMany(seedLeads);
    await Activity.insertMany(seedActivities);
    await Portfolio.insertMany(seedPortfolios);
    await BankSetting.insertMany(seedBankSettings);
    console.log('🌱 Seeded MongoDB with initial CodePulse data');
  }
}

export const store = {
  async find(collection, query = {}, sortField = '-createdAt') {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      return Model.find(query).sort(sortField).lean();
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
      return Model.findById(id).lean();
    }
    const db = ensureLocalDb();
    return (db[collection] || []).find((item) => item._id === id) || null;
  },

  async findOne(collection, query = {}) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      return Model.findOne(query).lean();
    }
    const db = ensureLocalDb();
    return (db[collection] || []).find((item) => matchesQuery(item, query)) || null;
  },

  async create(collection, data) {
    if (isMongoConnected()) {
      const Model = modelMap[collection];
      const doc = await Model.create(data);
      return doc.toObject();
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
      if (collection === 'users' && payload.password) {
        payload.password = bcrypt.hashSync(payload.password, 10);
      } else if (collection === 'users') {
        delete payload.password;
      }
      return Model.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
    }
    const db = ensureLocalDb();
    const idx = (db[collection] || []).findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const payload = { ...updates };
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
      return Model.findByIdAndDelete(id).lean();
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
