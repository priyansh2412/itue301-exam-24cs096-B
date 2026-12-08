const appointmentEvents = require('../events/appointmentEvents');

let registered = false;

function registerReminderListener() {
  if (registered) return;
  registered = true;

  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const startTime = new Date().toISOString();
      console.log(
        `[REMINDER] start ${startTime} | Sending SMS reminder for ${payload.appointmentNo} (${payload.doctorName}, ${payload.date} at ${payload.timeSlot})`
      );

      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(
            `[REMINDER] done ${doneTime} | SMS reminder sent for ${payload.appointmentNo}`
          );
        } catch (innerErr) {
          console.error('[REMINDER] error in timer callback:', innerErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[REMINDER] error handling appointment-booked:', err.message);
    }
  });

  appointmentEvents.on('error', (err) => {
    console.error('[REMINDER] EventEmitter error:', err.message);
  });
}

registerReminderListener();

module.exports = registerReminderListener;
