import dotenv from 'dotenv';
import { connectDB, isMongoConnected } from './config/db.js';
import User from './models/User.js';
import Service from './models/Service.js';
import Project from './models/Project.js';
import Task from './models/Task.js';
import Lead from './models/Lead.js';
import Activity from './models/Activity.js';
import {
  seedUsers,
  seedServices,
  seedProjects,
  seedTasks,
  seedLeads,
  seedActivities,
} from './data/seedData.js';

dotenv.config();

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
  ]);
  await User.insertMany(seedUsers);
  await Service.insertMany(seedServices);
  await Project.insertMany(seedProjects);
  await Task.insertMany(seedTasks);
  await Lead.insertMany(seedLeads);
  await Activity.insertMany(seedActivities);
  console.log('✅ CodePulse MongoDB database re-seeded successfully.');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
