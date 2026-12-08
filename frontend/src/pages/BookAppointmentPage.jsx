import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      setLoadingDoctors(true);
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors');
        }
        if (active) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render from selected doctor and visitType (no separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to book appointment');
      }

      setBookedAppointmentNo(data.appointment.appointmentNo);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h2>Book Appointment</h2>

      {loadingDoctors && <p>Loading doctors...</p>}
      {error && <div className="alert-error">{error}</div>}
      {bookedAppointmentNo && (
        <div className="alert-success">
          Appointment booked successfully! Reference No: <strong>{bookedAppointmentNo}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label>
          Doctor
          <select
            className="select"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            required
          >
            <option value="">-- Select Doctor --</option>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}{' '}
                {doc.isAvailable ? '' : '[Unavailable]'}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input
            className="input"
            type="date"
            value={date}
            min={getTodayISO()}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label>
          Time Slot
          <select
            className="select"
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            required
          >
            {ALLOWED_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>

        <label>
          Visit Type
          <select
            className="select"
            value={visitType}
            onChange={(e) => setVisitType(e.target.value)}
          >
            <option value="in-person">in-person</option>
            <option value="video">video (20% discount)</option>
          </select>
        </label>

        <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.5rem 0 1rem 0' }}>
          Payable fee: ₹{payableFee}
        </p>

        <button type="submit" className="btn btn-primary" disabled={submitting || !doctorId}>
          {submitting ? 'Booking...' : 'Confirm Booking'}
        </button>
      </form>
    </section>
  );
}
