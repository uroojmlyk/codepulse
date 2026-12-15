import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const includeInactive = req.query.all === 'true';
    const services = await store.find('services', includeInactive ? {} : { active: true }, 'order');
    res.json(services);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const payload = {
      ...req.body,
      slug:
        req.body.slug ||
        req.body.title
          ?.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
    };
    const created = await store.create('services', payload);
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Added Service Offering',
      entityType: 'service',
      entityTitle: created.title,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const updated = await store.updateById('services', req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Service not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Service Offering',
      entityType: 'service',
      entityTitle: updated.title,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('services', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Service not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Removed Service Offering',
      entityType: 'service',
      entityTitle: removed.title,
    });
    res.json({ message: 'Service deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
