import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctorDashboard() {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/doctors`),
          fetch(`${API_URL}/api/v1/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const docData = await docRes.json();
        const apptData = await apptRes.json();
        if (active) {
          setDoctors(docData.doctors || []);
          setAppointments(apptData.appointments || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDoctorDashboard();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleToggleAvailability(doctorId) {
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update availability');

      setDoctors((prev) => prev.map((d) => (d._id === doctorId ? data.doctor : d)));
      setMessage(`Updated availability for ${data.doctor.name} (cache invalidated)`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdvanceStatus(appointmentId) {
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to advance status');

      setAppointments((prev) =>
        prev.map((a) => (a._id === appointmentId ? data.appointment : a))
      );
      setMessage(`Appointment ${data.appointment.appointmentNo} moved to ${data.appointment.status}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="card">
        <h2>Doctor Panel — Patient Visit &amp; Status Updates</h2>
        <p>
          Lazy-loaded module for clinic doctors to advance appointment statuses (booked →
          checked-in → in-consultation → completed) and toggle doctor availability.
        </p>

        {message && <div className="alert-success">{message}</div>}
        {error && <div className="alert-error">{error}</div>}
        {loading && <p>Loading doctor tools...</p>}
      </div>

      <div className="card">
        <h3>Doctor Availability</h3>
        {doctors.map((doc) => (
          <div
            key={doc._id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.6rem 0',
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <div>
              <strong>{doc.name}</strong> ({doc.specialization}) —{' '}
              <span>{doc.isAvailable ? 'Available' : 'Unavailable'}</span>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => handleToggleAvailability(doc._id)}
            >
              Toggle Availability
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Clinic Appointments (Status Workflow)</h3>
        {appointments.length === 0 ? (
          <p>No appointments booked yet.</p>
        ) : (
          appointments.map((appt) => (
            <div
              key={appt._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem 0',
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <div>
                <strong>{appt.appointmentNo}</strong> | {appt.doctorId?.name} |{' '}
                {appt.timeSlot} | Status: <strong>{appt.status}</strong>
              </div>
              {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleAdvanceStatus(appt._id)}
                >
                  Advance Status
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
