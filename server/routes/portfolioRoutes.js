import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Public endpoint: live portfolio cards on CodePulse Studio website
router.get('/', async (req, res) => {
  try {
    const includeHidden = req.query.all === 'true';
    const items = await store.find('portfolios', includeHidden ? {} : { active: true }, 'order');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const { title, domain, metric, projectCost, image, summary, stack, liveUrl, active, order } = req.body;
    if (!title || !domain || !summary) {
      return res.status(400).json({ message: 'Title, domain, and summary are required' });
    }
    const created = await store.create('portfolios', {
      title,
      domain,
      metric: metric || 'Production Ready',
      projectCost: projectCost || '',
      image: image || '/images/portfolio-ai.jpg',
      summary,
      stack: Array.isArray(stack) ? stack : [],
      liveUrl: liveUrl || '',
      active: active !== undefined ? active : true,
      order: Number(order) || 0,
    });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Published Custom Portfolio Item',
      entityType: 'portfolio',
      entityTitle: created.title,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const updated = await store.updateById('portfolios', req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Portfolio item not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Portfolio Item',
      entityType: 'portfolio',
      entityTitle: updated.title,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('portfolios', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Portfolio item not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Removed Portfolio Item',
      entityType: 'portfolio',
      entityTitle: removed.title,
    });
    res.json({ message: 'Portfolio item deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
