import express from 'express';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Get inbox + sent instructions/messages for the logged-in user
router.get('/', protect, async (req, res) => {
  try {
    const all = await store.find('messages', {}, '-createdAt');
    const role = req.user.role;
    const uid = req.user._id;

    if (role === 'owner' || role === 'cofounder') {
      return res.json(all);
    }

    const visible = all.filter((m) => {
      if (m.senderId === uid) return true;
      if (m.recipientId && m.recipientId === uid) return true;
      if (!m.recipientId && m.recipientRole === role) return true;
      if (m.recipientRole === 'all') return true;
      if (m.recipientRole === 'both' && (role === 'cofounder' || role === 'owner')) return true;
      return false;
    });

    res.json(visible);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Send instruction, update, or message across Developer, PM, Co-Founder, and Owner
router.post(
  '/',
  protect,
  authorizeRoles('developer', 'pm', 'cofounder', 'owner'),
  async (req, res) => {
    try {
      const {
        recipientRole = 'both',
        recipientId = '',
        projectId = '',
        type = 'Instruction',
        subject,
        body,
      } = req.body;

      if (!subject?.trim() || !body?.trim()) {
        return res.status(400).json({ message: 'Subject and message body are required' });
      }
      if (!['developer', 'pm', 'cofounder', 'owner', 'both', 'all'].includes(recipientRole)) {
        return res.status(400).json({ message: 'Invalid recipient role' });
      }

      let recipientName = '';
      if (recipientId) {
        const recUser = await store.findById('users', recipientId);
        recipientName = recUser?.name || '';
      }

      let projectTitle = '';
      if (projectId) {
        const proj = await store.findById('projects', projectId);
        projectTitle = proj?.title || '';
      }

      const created = await store.create('messages', {
        senderId: req.user._id,
        senderName: req.user.name,
        senderRole: req.user.role,
        recipientRole,
        recipientId,
        recipientName,
        projectId,
        projectTitle,
        type,
        subject: subject.trim(),
        body: body.trim(),
        status: 'Unread',
        replyText: '',
        repliedByName: '',
        repliedByRole: '',
        repliedAt: '',
      });

      const roleLabelMap = {
        developer: 'Developer Team',
        pm: 'Project Manager',
        cofounder: 'Co-Founder',
        owner: 'Founder / Owner',
        both: 'Co-Founder & Founder',
        all: 'All Studio Team',
      };

      await logActivity({
        actorName: req.user.name,
        actorRole: req.user.role,
        action: `Sent ${type} to ${recipientName || roleLabelMap[recipientRole]}`,
        entityType: 'message',
        entityTitle: created.subject,
        details: projectTitle ? `Project: ${projectTitle}` : '',
      });

      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  }
);

// Recipient (or Owner/Co-Founder) marks Read/Acknowledged or sends reply
router.patch('/:id', protect, async (req, res) => {
  try {
    const existing = await store.findById('messages', req.params.id);
    if (!existing) return res.status(404).json({ message: 'Message not found' });

    const patch = {};
    if (req.body.status && ['Unread', 'Read', 'Acknowledged'].includes(req.body.status)) {
      patch.status = req.body.status;
    }
    if (req.body.replyText !== undefined) {
      patch.replyText = String(req.body.replyText).trim();
      patch.repliedByName = req.user.name;
      patch.repliedByRole = req.user.role;
      patch.repliedAt = new Date().toISOString();
      if (!patch.status) patch.status = 'Acknowledged';
    }
    if (req.user.role === 'owner' || req.user.role === 'cofounder') {
      if (req.body.subject !== undefined) patch.subject = String(req.body.subject).trim();
      if (req.body.body !== undefined) patch.body = String(req.body.body).trim();
    }

    const updated = await store.updateById('messages', req.params.id, patch);

    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: patch.replyText ? 'Replied to Instruction / Message' : `Updated Message (${updated.status})`,
      entityType: 'message',
      entityTitle: updated.subject,
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, authorizeRoles('owner', 'cofounder'), async (req, res) => {
  try {
    const removed = await store.deleteById('messages', req.params.id);
    if (!removed) return res.status(404).json({ message: 'Message not found' });
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Deleted Message',
      entityType: 'message',
      entityTitle: removed.subject,
    });
    res.json({ message: 'Message deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
