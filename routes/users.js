let User = require('../models/user');
let Task = require('../models/task');

async function updateTasks(user) {
	let userId = String(user._id);
	let pending = Array.isArray(user.pendingTasks) ? user.pendingTasks.map(String) : [];

	// grab current tasks asscigned with user (in pendingTasks)
	let tasksToAssign = await Task.find({ _id: { $in: pending } });

	for (let i = 0; i < tasksToAssign.length; i++) {
		let task = tasksToAssign[i];
		let prevUserId = task.assignedUser;

		// assign task
		task.assignedUser = userId;
		task.assignedUserName = user.name;
		await task.save();

		// remove task from old user
		if (prevUserId && prevUserId !== '' && prevUserId !== userId) {
			await User.updateOne({ _id: prevUserId }, { $pull: { pendingTasks: String(task._id) } });
		}
	}


	// grab tasks associated with user (not in pendingTasks)
	let tasksToUnassign = await Task.find({ assignedUser: userId, _id: { $nin: pending } });

	for (let i = 0; i < tasksToUnassign.length; i++) {
		let tas = tasksToUnassign[i];
		tas.assignedUser = '';
		tas.assignedUserName = 'unassigned';
		await tas.save();
	}
}


module.exports = function (router) {

	// GET /api/users
	router.get('/', async function (req, res) {
		try {
			let users = await User.find();
			return res.status(200).json({ message: 'OK', data: users });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to fetch users' });
		}
	});

	// POST /api/users
	router.post('/', async function (req, res) {
		try {
			let body = req.body || {};
			if (!body.name || !body.email) {
				return res.status(400).json({ message: 'User requires name and email', data: 'status 400' });
			}

			let user = new User({
				name: body.name,
				email: body.email,
				pendingTasks: Array.isArray(body.pendingTasks) ? body.pendingTasks.map(String) : []
			});
			
			await user.save();
			await updateTasks(user);

			return res.status(201).json({ message: 'Created', data: user });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to create user - don\'t forget a unique email' });
		}
	});

	// GET /api/users/:id
	router.get('/:id', async function (req, res) {
		try {
			let user = await User.findById(req.params.id);
			if (!user) {
				return res.status(404).json({ message: 'User Not Found', data: 'User not found.' });
			}
			return res.status(200).json({ message: 'OK', data: user });
		} catch (e) {
			return res.status(404).json({ message: 'User Not Found', data: 'User not found.' });
		}
	});

	// PUT /api/users/:id
	router.put('/:id', async function (req, res) {
		let body = req.body || {};
		if (!body.name || !body.email) {
			return res.status(400).json({ message: 'User requires name and email', data: null });
		}

		try {
			let user = await User.findById(req.params.id);
			if (!user) {
				return res.status(404).json({ message: 'User Not Found', data: 'User not found.' });
			}

			user.name = body.name;
			user.email = body.email;
			user.pendingTasks = Array.isArray(body.pendingTasks) ? body.pendingTasks.map(String) : [];
			
			await user.save();
			await updateTasks(user);

			return res.status(200).json({ message: 'OK', data: user });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to create user - don\'t forget a unique email' });
		}
	});

	// DELETE /api/users/:id
	router.delete('/:id', async function (req, res) {
		try {
			let user = await User.findById(req.params.id);
			if (!user) {
				return res.status(404).json({ message: 'User Not Found', data: 'User not found.' });
			}

			let userId = String(user._id);
			// remove user tasks
			await Task.updateMany({ assignedUser: userId }, { $set: { assignedUser: '', assignedUserName: 'unassigned' } });
			// delte user
			await User.deleteOne({ _id: userId });
			return res.status(204).json({ message: 'No Content', data: 'status 204' });
		} catch (e) {
			return res.status(500).json({ message: 'Internal Server Error', data: 'Unable to delete user' });
		}
	});

	return router;
};
