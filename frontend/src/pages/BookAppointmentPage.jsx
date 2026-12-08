import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookAppointment, fetchDoctors } from '../services/api';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = [
  { value: 'in-person', label: 'In-Person Consultation' },
  { value: 'video', label: 'Video Consultation (20% off)' },
];

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const data = await fetchDoctors();
        if (!active) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((doc) => doc.isAvailable);
        setDoctorId(firstAvailable ? firstAvailable._id : '');
      } catch (err) {
        if (!active) return;
        setDoctorsError(err.message || 'Unable to load doctors.');
      } finally {
        if (active) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from selected doctor and visit type (never stored in state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setConfirmation(null);

    if (!selectedDoctor) {
      setError('Please select an available doctor.');
      return;
    }

    if (!selectedDoctor.isAvailable) {
      setError('Selected doctor is currently unavailable. Please choose another doctor.');
      return;
    }

    if (!date) {
      setError('Please select an appointment date.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await bookAppointment(
        {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
        token
      );
      setConfirmation({
        appointmentNo: data.appointment.appointmentNo,
        doctorName: selectedDoctor.name,
        date: data.appointment.date,
        timeSlot: data.appointment.timeSlot,
        visitType: data.appointment.visitType,
        fee: data.appointment.fee,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p>Select an available specialist, date, time slot, and visit mode.</p>
      </div>

      <div className="booking-grid">
        <form onSubmit={handleSubmit} className="card form-stack">
          <div className="form-field">
            <label htmlFor="book-doctor">Doctor</label>
            {loadingDoctors ? (
              <p className="loading-text" role="status">
                Loading doctors...
              </p>
            ) : doctorsError ? (
              <p className="alert alert-error" role="alert">
                {doctorsError}
              </p>
            ) : (
              <select
                id="book-doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                disabled={doctors.length === 0}
              >
                <option value="">-- Choose an Available Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                    {doc.name} ({doc.specialization}) — ₹{doc.consultationFee} —{' '}
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="book-date">Appointment Date</label>
              <input
                id="book-date"
                type="date"
                value={date}
                min={getTodayDateString()}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="book-slot">Time Slot</label>
              <select
                id="book-slot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
              >
                {ALLOWED_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="book-visit-type">Visit Type</label>
            <select
              id="book-visit-type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              {VISIT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="fee-banner" aria-live="polite">
            <span>Payable fee:</span>
            <strong>₹{payableFee}</strong>
          </div>

          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          {confirmation && (
            <div className="alert alert-success" role="status">
              <strong>Appointment Booked! Appointment No: {confirmation.appointmentNo}</strong>
              <div>
                {confirmation.doctorName} on {String(confirmation.date).slice(0, 10)} at{' '}
                {confirmation.timeSlot} ({confirmation.visitType}) — ₹{confirmation.fee}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || loadingDoctors || Boolean(doctorsError)}
          >
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </form>

        <aside className="card summary-card">
          <h2>Fee &amp; Slot Rules</h2>
          <ul className="summary-list">
            <li>
              <strong>Morning Clinic Hours:</strong> 09:00 to 12:30 in 30-minute intervals.
            </li>
            <li>
              <strong>In-Person Fee:</strong> Full doctor consultation fee.
            </li>
            <li>
              <strong>Video Visit Fee:</strong> 80% of consultation fee, rounded to the nearest
              rupee.
            </li>
          </ul>
          {selectedDoctor && (
            <div className="selected-doc-box">
              <span className="eyebrow">Selected Specialist</span>
              <h3>{selectedDoctor.name}</h3>
              <p>{selectedDoctor.specialization}</p>
              <p>
                Standard Fee: <strong>₹{selectedDoctor.consultationFee}</strong>
              </p>
              <p>
                Status:{' '}
                <strong className={selectedDoctor.isAvailable ? 'text-teal' : 'text-muted'}>
                  {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                </strong>
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
