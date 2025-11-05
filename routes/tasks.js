let User = require('../models/user');
let Task = require('../models/task');

// Updates user pending tasks based on changes to tasks
async function updateTasks(task, prevUserId) {
	let userId = task.assignedUser;
	let taskIdStr = String(task._id);
	
	// if user changed, remove from previous user's pendingTasks
	if (prevUserId && prevUserId !== '' && prevUserId !== userId) {
		await User.updateOne({ _id: prevUserId }, { $pull: { pendingTasks: taskIdStr } });
	}

	// if task complete, remove from pedingTasks of assigned user
	if (task.completed) {
		if (userId && userId !== '') {
			await User.updateOne({ _id: userId }, { $pull: { pendingTasks: taskIdStr } });
		}
		return;
	}

	// If task is unassigned (empty userId), ensure it's removed from any user's pendingTasks
	if (!userId || userId === '') {
		// Already handled above if prevUserId existed
		return;
	}

	// Add task to user pendingTasks (only if not completed and has assigned user)
	await User.updateOne({ _id: userId }, { $addToSet: { pendingTasks: taskIdStr } });
}

module.exports = function (router) {
	// GET /api/tasks
	router.get('/', async function (req, res) {
		try {
			let tasks = await Task.find();
			return res.status(200).json({ message: 'OK', data: tasks });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to fetch tasks' });
		}
	});

	// POST /api/tasks
	router.post('/', async function (req, res) {
		try {
			let body = req.body || {};

			// only check for name and deadline, rest have default
			if (!body.name || !body.deadline) {
				return res.status(400).json({ message: 'Task requires name and deadline', data: 'status 400' });
			}

			let task = new Task({
				name: body.name,
				description: body.description || '',
				deadline: body.deadline,
				completed: body.completed || false,
				assignedUser: body.assignedUser || '',
				assignedUserName: body.assignedUserName || 'unassigned'
			});

			await task.save();
			await updateTasks(task, null);
			return res.status(201).json({ message: 'Created', data: task });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to create task' });
		}
	});

	// GET /api/tasks/:id
	router.get('/:id', async function (req, res) {
		try {
			let task = await Task.findById(req.params.id);
			if (!task) {
				return res.status(404).json({ message: 'Task Not Found', data: 'Task not found.' });
			}
			return res.status(200).json({ message: 'OK', data: task });
		} catch (e) {
			return res.status(404).json({ message: 'Task Not Found', data: 'Task not found.' });
		}
	});

	// PUT /api/tasks/:id
	router.put('/:id', async function (req, res) {
		let body = req.body || {};

		// only check for name and deadline, rest have default
		if (!body.name || !body.deadline) {
			return res.status(400).json({ message: 'Task requires name and deadline', data: 'status 400' });
		}

		try {
			let task = await Task.findById(req.params.id);
			if (!task) {
				return res.status(404).json({ message: 'Task Not Found', data: 'Task not found.' });
			}

			let prevUserId = task.assignedUser;

			task.name = body.name;
			task.description = body.description || '';
			task.deadline = body.deadline;
			task.completed = body.completed !== undefined ? body.completed : false;
			task.assignedUser = body.assignedUser || '';

			// change assignedUserName based on put req
			if (task.assignedUser) {
				let assignedUser = await User.findById(task.assignedUser);
				task.assignedUserName = assignedUser ? assignedUser.name : 'unassigned';
			} else {
				task.assignedUserName = 'unassigned';
			}

			await task.save();
			await updateTasks(task, prevUserId);
			return res.status(200).json({ message: 'OK', data: task });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to update task' });
		}
	});

	// DELETE /api/tasks/:id
	router.delete('/:id', async function (req, res) {
		try {
			let task = await Task.findById(req.params.id);
			if (!task) {
				return res.status(404).json({ message: 'Task Not Found', data: 'Task not found.' });
			}
			let prevUserId = task.assignedUser;
			await Task.deleteOne({ _id: task._id });	// delete task

			// remove task from user's pendingTasks
			if (prevUserId && prevUserId !== '') {	
				await User.updateOne({ _id: prevUserId }, { $pull: { pendingTasks: String(task._id) } });
			}
			return res.status(204).json({ message: 'No Content', data: 'status 204' });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to delete task' });
		}
	});

	return router;
};
