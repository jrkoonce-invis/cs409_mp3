let mongoose = require('mongoose');

// Task database schema
let TaskSchema = new mongoose.Schema({
	name: { type: String, required: true },
	description: { type: String, default: '' },
	deadline: { type: Date, required: true },
	completed: { type: Boolean, default: false },
	assignedUser: { type: String, default: '' },
	assignedUserName: { type: String, default: 'unassigned' },
}, { timestamps: { createdAt: 'dateCreated', updatedAt: false } });

module.exports = mongoose.model('Task', TaskSchema);


