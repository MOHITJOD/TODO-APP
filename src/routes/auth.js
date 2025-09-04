const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

router.post('/register', async (req, res) => {
	try {
		const { email, password, username } = req.body;
		if (!email || !password || !username) {
			return res.status(400).json({ message: 'Email, password and username required' });
		}
		const existing = await User.findOne({ email: email.toLowerCase() });
		if (existing) {
			return res.status(409).json({ message: 'Email already registered' });
		}
		const existingUsername = await User.findOne({ username: username.trim() });
		if (existingUsername) {
			return res.status(409).json({ message: 'Username already taken' });
		}
		const passwordHash = await bcrypt.hash(password, 10);
		const user = await User.create({ username: username.trim(), email: email.toLowerCase(), passwordHash });
		return res.status(201).json({ id: user._id, email: user.email, username: user.username });
	} catch (err) {
		return res.status(500).json({ message: 'Server error' });
	}
});

router.post('/login', async (req, res) => {
	try {
		const { email, password } = req.body;
		if (!email || !password) {
			return res.status(400).json({ message: 'Email and password required' });
		}
		const user = await User.findOne({ email: email.toLowerCase() });
		if (!user) {
			return res.status(401).json({ message: 'Invalid credentials' });
		}
		const valid = await bcrypt.compare(password, user.passwordHash);
		if (!valid) {
			return res.status(401).json({ message: 'Invalid credentials' });
		}
		const token = jwt.sign(
			{ userId: user._id },
			process.env.JWT_SECRET || 'dev_secret',
			{ expiresIn: '7d' }
		);
		return res.json({ token, user: { id: user._id, email: user.email, username: user.username } });
	} catch (err) {
		return res.status(500).json({ message: 'Server error' });
	}
});

module.exports = router;


