/*
 * Connect all of your endpoints together here.
 */

var express = require('express');

module.exports = function (app, router) {
    app.use('/api', require('./home.js')(router));

    // using express router for /users /tasks enpoints
    app.use('/api/users', require('./users.js')(express.Router()));
    app.use('/api/tasks', require('./tasks.js')(express.Router()));
};
