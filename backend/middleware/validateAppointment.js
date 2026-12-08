const mongoose = require('mongoose');
const { ALLOWED_SLOTS, VISIT_TYPES } = require('../models/Appointment');

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId',
    });
  }

  if (!date || typeof date !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required (YYYY-MM-DD)',
    });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date format',
    });
  }

  // Normalize incoming date and today's UTC midnight for date comparison
  const normalizedDate = new Date(
    Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate())
  );
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  if (normalizedDate < todayUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType || 'in-person';
  if (!VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be in-person or video',
    });
  }

  req.normalizedDate = normalizedDate;
  next();
}

module.exports = validateAppointment;
