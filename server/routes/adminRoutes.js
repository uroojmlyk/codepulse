import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';
import { isMongoConnected } from '../config/db.js';

const router = express.Router();

const sanitizeUser = (u) => {
  const { password, ...rest } = u;
  return rest;
};

router.get('/overview', protect, async (req, res) => {
  try {
    const [users, services, projects, tasks, leads, activities] = await Promise.all([
      store.find('users', {}, 'name'),
      store.find('services', {}, 'order'),
      store.find('projects', {}, '-createdAt'),
      store.find('tasks', {}, '-createdAt'),
      store.find('leads', {}, '-createdAt'),
      store.find('activities', {}, '-createdAt'),
    ]);

    const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    const totalCollected = projects.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
    const totalLoggedHours = tasks.reduce((sum, t) => sum + (Number(t.loggedHours) || 0), 0);

    const categoryMap = {};
    for (const p of projects) {
      const cat = p.serviceCategory || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + (Number(p.budget) || 0);
    }
    const revenueByCategory = Object.entries(categoryMap).map(([category, value]) => ({
      category,
      value,
    }));

    const monthlyRevenue = [
      { month: 'Jul', revenue: 0, target: 10000 },
      { month: 'Aug', revenue: 0, target: 15000 },
      { month: 'Sep', revenue: 0, target: 20000 },
      { month: 'Oct', revenue: 0, target: 25000 },
      { month: 'Nov', revenue: 0, target: 30000 },
      { month: 'Dec', revenue: totalCollected, target: Math.max(totalBudget, 10000) },
    ];

    res.json({
      storageMode: isMongoConnected() ? 'mongodb' : 'local-json-fallback',
      kpis: {
        totalProjects: projects.length,
        activeProjects: projects.filter((p) => p.status !== 'Completed').length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === 'Done').length,
        totalLeads: leads.length,
        newLeads: leads.filter((l) => l.status === 'New').length,
        activeTeam: users.filter((u) => u.status === 'active').length,
        activeServices: services.filter((s) => s.active).length,
        totalBudget,
        totalCollected,
        totalLoggedHours,
      },
      revenueByCategory,
      monthlyRevenue,
      activities: activities.slice(0, 15),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Owner & Co-Founder User & Role Management
router.get('/users', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const users = await store.find('users', {}, 'name');
    res.json(users.map(sanitizeUser));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/users', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const { name, email, phone, password, role, title, specialty, hourlyRate, avatarColor, photoUrl } = req.body;
    if (!name || !password) {
      return res.status(400).json({ message: 'Name and password are required' });
    }
    if (req.user.role === 'cofounder' && role === 'owner') {
      return res.status(403).json({ message: 'Co-Founder cannot create an Owner account' });
    }
    const cleanEmail = email && email.trim()
      ? email.toLowerCase().trim()
      : `${(role || 'member')}.${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.${Date.now().toString(36).slice(-4)}@codepulse.studio`;

    const existing = await store.findOne('users', { email: cleanEmail });
    if (existing) {
      return res.status(409).json({ message: 'A team member with this email already exists' });
    }
    const created = await store.create('users', {
      name: name.trim(),
      email: cleanEmail,
      phone: (phone || '').trim(),
      password,
      role: role || 'developer',
      title: title || 'Engineer',
      specialty: specialty || 'Full Stack',
      hourlyRate: Number(hourlyRate) || 75,
      avatarColor: avatarColor || '#facc15',
      photoUrl: photoUrl || '',
      status: 'active',
    });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: `Onboarded Team Member (${created.role})`,
      entityType: 'user',
      entityTitle: created.name,
    });
    res.status(201).json(sanitizeUser(created));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/users/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const targetUser = await store.findById('users', req.params.id);
    if (!targetUser) return res.status(404).json({ message: 'User not found' });

    if (req.user.role === 'cofounder') {
      if (targetUser.role === 'owner' || req.body.role === 'owner') {
        return res.status(403).json({ message: 'Co-Founder cannot modify or assign Owner role' });
      }
    }

    if (req.params.id === req.user._id) {
      if (req.body.role && !['owner', 'cofounder'].includes(req.body.role)) {
        return res.status(400).json({ message: 'Executive cannot downgrade their own role' });
      }
      if (req.body.status === 'inactive') {
        return res.status(400).json({ message: 'Executive cannot deactivate their own account' });
      }
    }
    const updated = await store.updateById('users', req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'User not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Team Access / Role',
      entityType: 'user',
      entityTitle: `${updated.name} (${updated.role})`,
    });
    res.json(sanitizeUser(updated));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/users/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    if (req.params.id === req.user._id) {
      return res.status(400).json({ message: 'Executive cannot delete their own active account' });
    }
    const targetUser = await store.findById('users', req.params.id);
    if (!targetUser) return res.status(404).json({ message: 'User not found' });
    if (req.user.role === 'cofounder' && targetUser.role === 'owner') {
      return res.status(403).json({ message: 'Co-Founder cannot remove an Owner account' });
    }
    const removed = await store.deleteById('users', req.params.id);
    if (!removed) return res.status(404).json({ message: 'User not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Removed Team Member',
      entityType: 'user',
      entityTitle: removed.name,
    });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Clear all operational data (projects, tasks, leads, activities, messages, invoices, deliverables) for a clean workspace
router.post('/clear-data', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const [projects, tasks, leads, activities, messages, invoices, deliverables] = await Promise.all([
      store.find('projects'),
      store.find('tasks'),
      store.find('leads'),
      store.find('activities'),
      store.find('messages'),
      store.find('invoices'),
      store.find('deliverables'),
    ]);
    await Promise.all([
      ...projects.map((p) => store.deleteById('projects', p._id)),
      ...tasks.map((t) => store.deleteById('tasks', t._id)),
      ...leads.map((l) => store.deleteById('leads', l._id)),
      ...activities.map((a) => store.deleteById('activities', a._id)),
      ...messages.map((m) => store.deleteById('messages', m._id)),
      ...invoices.map((i) => store.deleteById('invoices', i._id)),
      ...deliverables.map((d) => store.deleteById('deliverables', d._id)),
    ]);
    res.json({ message: 'All admin panel operational data cleared cleanly' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
