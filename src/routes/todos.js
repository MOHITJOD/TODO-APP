const express = require('express');
const Todo = require('../models/Todo');
const auth = require('../middleware/auth');

const router = express.Router();

// All routes require auth
router.use(auth);

// List todos
router.get('/', async (req, res) => {
	const todos = await Todo.find({ user: req.userId }).sort({ createdAt: -1 });
	return res.json(todos);
});

// Create todo
router.post('/', async (req, res) => {
	const { title } = req.body;
	if (!title) return res.status(400).json({ message: 'Title required' });
	const todo = await Todo.create({ user: req.userId, title });
	return res.status(201).json(todo);
});

// Toggle/Update todo
router.patch('/:id', async (req, res) => {
	const { id } = req.params;
	const { title, completed } = req.body;
	const todo = await Todo.findOne({ _id: id, user: req.userId });
	if (!todo) return res.status(404).json({ message: 'Not found' });
	if (typeof title === 'string') todo.title = title;
	if (typeof completed === 'boolean') todo.completed = completed;
	await todo.save();
	return res.json(todo);
});

// Delete todo
router.delete('/:id', async (req, res) => {
	const { id } = req.params;
	const todo = await Todo.findOneAndDelete({ _id: id, user: req.userId });
	if (!todo) return res.status(404).json({ message: 'Not found' });
	return res.json({ success: true });
});

module.exports = router;


