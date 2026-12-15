# CodePulse — Agency Website & 3-Role MERN Admin Platform

Full-stack **MERN** (MongoDB, Express.js, React, Node.js) agency flagship website and triple-role command center for **CodePulse**.

## Services Included
- Game Development (Unreal Engine 5, Unity, WebGL)
- App Development (iOS, Android, React Native, Flutter)
- Website Development (MERN, Next.js, SaaS)
- UI/UX Design (Figma Motion, Design Systems)
- AutoCAD & 3D CAD Engineering
- AI Agents & Multi-Agent Swarms
- AI Workflow Automation
- Python Automation & ETL Pipelines
- Algorithmic Trading Bots
- Full-Spectrum IT & Cloud Solutions

## 3 Role-Based Admin Panels (`/login`)
1. **Developer Team Panel** (`/admin/developer`) — `dev@codepulse.io` / `codepulse123`
2. **Project Manager Panel** (`/admin/pm`) — `pm@codepulse.io` / `codepulse123`
3. **Owner / Founder Panel** (`/admin/owner`) — `founder@codepulse.io` / `codepulse123`

## Setup & Run
1. Install dependencies in root, `server/`, and `client/`:
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   ```
2. Configure `server/.env` (optional `MONGO_URI` for MongoDB; if local MongoDB is not running, the backend automatically uses `server/data/db.json` fallback so all features work immediately).
3. Run both backend (`:5000`) and frontend (`:5173`):
   ```bash
   npm run dev
   ```
