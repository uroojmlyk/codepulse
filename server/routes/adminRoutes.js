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
    const [users, services, projects, tasks, leads, activities, invoices] = await Promise.all([
      store.find('users', {}, 'name'),
      store.find('services', {}, 'order'),
      store.find('projects', {}, '-createdAt'),
      store.find('tasks', {}, '-createdAt'),
      store.find('leads', {}, '-createdAt'),
      store.find('activities', {}, '-createdAt'),
      store.find('invoices', {}, '-createdAt'),
    ]);

    const clientInvoices = invoices.filter((inv) => inv.invoiceCategory !== 'payout');
    const payoutSlips = invoices.filter((inv) => inv.invoiceCategory === 'payout');

    const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    const projectCollected = projects.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
    const directPaid = clientInvoices
      .filter((inv) => inv.status === 'Paid' && (!inv.projectId || inv.projectId === 'direct'))
      .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const totalCollected = projectCollected + directPaid;
    const totalLoggedHours = tasks.reduce((sum, t) => sum + (Number(t.loggedHours) || 0), 0);

    const paidDevCost = payoutSlips
      .filter((s) => s.recipientRole === 'developer')
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const paidPmCost = payoutSlips
      .filter((s) => s.recipientRole === 'pm')
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

    const allocatedDevCost = projects.reduce((sum, p) => {
      const taskDevSum = tasks
        .filter((t) => t.projectId === p._id)
        .reduce((ts, t) => ts + (Number(t.devMilestoneAmount) || 0), 0);
      return sum + Math.max(Number(p.developerBudget) || 0, taskDevSum);
    }, 0);

    const allocatedPmCost = projects.reduce((sum, p) => {
      const taskPmSum = tasks
        .filter((t) => t.projectId === p._id)
        .reduce((ts, t) => ts + (Number(t.pmMilestoneAmount) || 0), 0);
      return sum + Math.max(Number(p.pmBudget) || 0, taskPmSum);
    }, 0);

    const totalDeveloperCost = Math.max(paidDevCost, allocatedDevCost);
    const totalPmCost = Math.max(paidPmCost, allocatedPmCost);
    const grossRevenue = totalCollected > 0 ? totalCollected : totalBudget;
    const netProfit = Math.max(grossRevenue - totalDeveloperCost - totalPmCost, 0);

    const projectFinancials = projects.map((p) => {
      const taskDevSum = tasks
        .filter((t) => t.projectId === p._id)
        .reduce((ts, t) => ts + (Number(t.devMilestoneAmount) || 0), 0);
      const taskPmSum = tasks
        .filter((t) => t.projectId === p._id)
        .reduce((ts, t) => ts + (Number(t.pmMilestoneAmount) || 0), 0);
      const projPaidDev = payoutSlips
        .filter((s) => s.projectId === p._id && s.recipientRole === 'developer')
        .reduce((ts, s) => ts + (Number(s.amount) || 0), 0);
      const projPaidPm = payoutSlips
        .filter((s) => s.projectId === p._id && s.recipientRole === 'pm')
        .reduce((ts, s) => ts + (Number(s.amount) || 0), 0);

      const originalBudget = Number(p.budget) || 0;
      const collected = Number(p.paidAmount) || 0;
      const developerCost = Math.max(projPaidDev, Number(p.developerBudget) || 0, taskDevSum);
      const pmCost = Math.max(projPaidPm, Number(p.pmBudget) || 0, taskPmSum);
      const baseRev = collected > 0 ? collected : originalBudget;
      return {
        _id: p._id,
        title: p.title,
        clientName: p.clientName,
        originalBudget,
        collected,
        developerCost,
        pmCost,
        profit: Math.max(baseRev - developerCost - pmCost, 0),
      };
    });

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
      { month: 'Jul', revenue: 0, profit: 0, developerCost: 0, pmCost: 0, target: 10000 },
      { month: 'Aug', revenue: 0, profit: 0, developerCost: 0, pmCost: 0, target: 15000 },
      { month: 'Sep', revenue: 0, profit: 0, developerCost: 0, pmCost: 0, target: 20000 },
      { month: 'Oct', revenue: 0, profit: 0, developerCost: 0, pmCost: 0, target: 25000 },
      { month: 'Nov', revenue: 0, profit: 0, developerCost: 0, pmCost: 0, target: 30000 },
      {
        month: 'Dec',
        revenue: grossRevenue,
        profit: netProfit,
        developerCost: totalDeveloperCost,
        pmCost: totalPmCost,
        target: Math.max(totalBudget, 10000),
      },
    ];

    res.json({
      storageMode: isMongoConnected() ? 'mongodb' : 'local-json-fallback',
      kpis: {
        totalProjects: projects.length,
        activeProjects: projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled').length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === 'Done').length,
        totalLeads: leads.length,
        newLeads: leads.filter((l) => l.status === 'New').length,
        activeTeam: users.filter((u) => u.status === 'active').length,
        activeServices: services.filter((s) => s.active).length,
        totalBudget,
        totalCollected,
        grossRevenue,
        totalDeveloperCost,
        totalPmCost,
        paidDevCost,
        paidPmCost,
        allocatedDevCost,
        allocatedPmCost,
        netProfit,
        totalLoggedHours,
      },
      revenueByCategory,
      monthlyRevenue,
      projectFinancials,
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

const updateTeamUserHandler = async (req, res) => {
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

    const payload = { ...req.body };
    if (!payload.password || !String(payload.password).trim()) {
      delete payload.password;
    }
    if (payload.email === undefined || !String(payload.email).trim()) {
      delete payload.email;
    } else {
      payload.email = String(payload.email).toLowerCase().trim();
      const dup = await store.findOne('users', { email: payload.email });
      if (dup && dup._id !== req.params.id) {
        return res.status(409).json({ message: 'Another team member already uses this email' });
      }
    }
    if (payload.hourlyRate !== undefined) {
      payload.hourlyRate = Number(payload.hourlyRate) || 0;
    }

    const updated = await store.updateById('users', req.params.id, payload);
    if (!updated) return res.status(404).json({ message: 'User not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Team Member / Role',
      entityType: 'user',
      entityTitle: `${updated.name} (${updated.role})`,
    });
    res.json(sanitizeUser(updated));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

router.patch('/users/:id', protect, authorizeRoles('owner', 'cofounder'), updateTeamUserHandler);
router.put('/users/:id', protect, authorizeRoles('owner', 'cofounder'), updateTeamUserHandler);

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

    const allProjects = await store.find('projects');
    await Promise.all(
      allProjects
        .filter((p) => (p.assignedDevs || []).includes(req.params.id))
        .map((p) =>
          store.updateById('projects', p._id, {
            assignedDevs: (p.assignedDevs || []).filter((id) => id !== req.params.id),
          })
        )
    );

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
