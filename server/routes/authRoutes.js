import express from 'express';
import bcrypt from 'bcryptjs';
import { store, logActivity } from '../config/store.js';
import { protect, authorizeRoles, signToken } from '../middleware/auth.js';

const router = express.Router();

const sanitizeUser = (u) => {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
};

const sanitizePublicMember = (u) => ({
  _id: u._id,
  name: u.name,
  role: u.role,
  title: u.title,
  specialty: u.specialty,
  avatarColor: u.avatarColor,
  photoUrl: u.photoUrl || '',
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email/Name and password are required' });
    }
    const identifier = email.toLowerCase().trim();
    const allUsers = await store.find('users');
    const user = allUsers.find(
      (u) =>
        (u.email && u.email.toLowerCase() === identifier) ||
        (u.name && u.name.toLowerCase() === identifier)
    );
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    if (user.status === 'inactive') {
      return res.status(403).json({ message: 'This account has been deactivated by the Founder' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = signToken(user);
    await logActivity({
      actorName: user.name,
      actorRole: user.role,
      action: 'Signed into Portal',
      entityType: 'auth',
      entityTitle: `${user.role.toUpperCase()} Panel`,
    });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public endpoint for website Team & Owner showcase
router.get('/public-team', async (req, res) => {
  try {
    const users = await store.find('users', { status: 'active' }, 'name');
    res.json(users.map(sanitizePublicMember));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

// Update own profile name, title, specialty, or photo from ANY admin panel
router.patch('/me/profile', protect, async (req, res) => {
  try {
    const allowed = {};
    if (req.body.photoUrl !== undefined) allowed.photoUrl = req.body.photoUrl;
    if (req.body.name !== undefined && req.body.name.trim()) allowed.name = req.body.name.trim();
    if (req.body.title !== undefined) allowed.title = req.body.title;
    if (req.body.specialty !== undefined) allowed.specialty = req.body.specialty;
    if (req.body.phone !== undefined) allowed.phone = req.body.phone;

    const updated = await store.updateById('users', req.user._id, allowed);
    await logActivity({
      actorName: updated.name,
      actorRole: updated.role,
      action: 'Updated Profile & Picture',
      entityType: 'user',
      entityTitle: updated.name,
    });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/team', protect, async (req, res) => {
  try {
    const users = await store.find('users', {}, 'name');
    res.json(users.map(sanitizeUser));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Allow PM, Owner, or Developer (or specifically PM/Owner for any dev/pm, and any user for themselves) to update team member photos
router.patch('/team/:id/photo', protect, async (req, res) => {
  try {
    const target = await store.findById('users', req.params.id);
    if (!target) return res.status(404).json({ message: 'Team member not found' });

    const isSelf = req.params.id === req.user._id;
    const isManager =
      req.user.role === 'owner' ||
      req.user.role === 'cofounder' ||
      (req.user.role === 'pm' && target.role !== 'owner' && target.role !== 'cofounder');
    if (!isSelf && !isManager) {
      return res.status(403).json({ message: 'Not authorized to update this member photo' });
    }

    const patch = {};
    if (req.body.photoUrl !== undefined) patch.photoUrl = req.body.photoUrl;
    if (req.body.name !== undefined && req.body.name.trim()) patch.name = req.body.name.trim();
    if (req.body.title !== undefined) patch.title = req.body.title;
    if (req.body.specialty !== undefined) patch.specialty = req.body.specialty;

    const updated = await store.updateById('users', req.params.id, patch);
    await logActivity({
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'Updated Team Member Picture',
      entityType: 'user',
      entityTitle: updated.name,
    });
    res.json(sanitizeUser(updated));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
