const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
