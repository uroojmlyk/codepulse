import dotenv from 'dotenv';
import { connectDB, isMongoConnected } from './config/db.js';
import User from './models/User.js';
import Service from './models/Service.js';
import Project from './models/Project.js';
import Task from './models/Task.js';
import Lead from './models/Lead.js';
import Activity from './models/Activity.js';
import Portfolio from './models/Portfolio.js';
import BankSetting from './models/BankSetting.js';
import {
  seedUsers,
  seedServices,
  seedProjects,
  seedTasks,
  seedLeads,
  seedActivities,
  seedPortfolios,
  seedBankSettings,
} from './data/seedData.js';

dotenv.config();

const stripIds = (items) => items.map(({ _id, ...rest }) => rest);

async function runSeed() {
  await connectDB();
  if (!isMongoConnected()) {
    console.log('MongoDB is not running; local db.json auto-seeds on first server boot.');
    process.exit(0);
  }
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Lead.deleteMany({}),
    Activity.deleteMany({}),
    Portfolio.deleteMany({}),
    BankSetting.deleteMany({}),
  ]);
  await User.insertMany(stripIds(seedUsers));
  if (seedServices.length) await Service.insertMany(stripIds(seedServices));
  if (seedProjects.length) await Project.insertMany(stripIds(seedProjects));
  if (seedTasks.length) await Task.insertMany(stripIds(seedTasks));
  if (seedLeads.length) await Lead.insertMany(stripIds(seedLeads));
  if (seedActivities.length) await Activity.insertMany(stripIds(seedActivities));
  if (seedPortfolios.length) await Portfolio.insertMany(stripIds(seedPortfolios));
  if (seedBankSettings.length) await BankSetting.insertMany(stripIds(seedBankSettings));
  console.log('✅ CodePulse MongoDB database re-seeded successfully.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
