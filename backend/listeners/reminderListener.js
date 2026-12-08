const appointmentEvents = require('../events/appointmentEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function handleAppointmentBooked(payload) {
  try {
    const startTime = new Date().toISOString();
    console.log(
      `[REMINDER] start ${startTime} | appointmentNo=${payload?.appointmentNo} doctor=${payload?.doctorName} slot=${payload?.timeSlot}`
    );

    if (!payload || !payload.appointmentNo) {
      throw new Error('Missing appointment payload for SMS reminder');
    }

    // Simulate 2-second SMS gateway delay
    await delay(2000);

    const formattedDate = payload.date ? new Date(payload.date).toISOString().slice(0, 10) : 'N/A';
    const doneTime = new Date().toISOString();
    console.log(
      `[REMINDER] done ${doneTime} | appointmentNo=${payload.appointmentNo} date=${formattedDate} slot=${payload.timeSlot}`
    );
  } catch (err) {
    console.error(`[REMINDER] error ${new Date().toISOString()} | ${err.message}`);
  }
}

if (appointmentEvents.listenerCount('appointment-booked') === 0) {
  appointmentEvents.on('appointment-booked', handleAppointmentBooked);
}

module.exports = {
  handleAppointmentBooked,
};
