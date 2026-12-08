import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  advanceAppointmentStatus,
  fetchDoctorAppointments,
  fetchDoctorProfile,
  toggleDoctorAvailability,
} from '../services/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const STATUS_COLOR_MAP = {
  booked: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    borderColor: '#93c5fd',
  },
  'checked-in': {
    backgroundColor: '#ccfbf1',
    color: '#0f766e',
    borderColor: '#5eead4',
  },
  'in-consultation': {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    borderColor: '#fdba74',
  },
  completed: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#86efac',
  },
  cancelled: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
  },
};

const NEXT_ACTION_MAP = {
  booked: { nextStatus: 'checked-in', label: 'Check In' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Complete Consultation' },
};

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '--/--/----';
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    const [year, month, day] = dateValue.slice(0, 10).split('-');
    return `${day}/${month}/${year}`;
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function getDateInputKey(dateValue) {
  if (!dateValue) return '';
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    return dateValue.slice(0, 10);
  }
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [profileRes, appointmentsRes] = await Promise.all([
          fetchDoctorProfile(token),
          fetchDoctorAppointments(token),
        ]);
        if (!active) return;
        setProfile(profileRes.doctor);
        setAppointments(appointmentsRes.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.message || 'Unable to load doctor dashboard. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleToggleAvailability() {
    if (!profile?._id) return;
    setActionMessage('');
    setActionError('');
    setTogglingAvailability(true);

    try {
      const data = await toggleDoctorAvailability(profile._id, token);
      setProfile((prev) => ({
        ...prev,
        isAvailable: data.doctor.isAvailable,
      }));
      setActionMessage(
        `Availability updated: you are now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'} for new bookings.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to update availability.');
    } finally {
      setTogglingAvailability(false);
    }
  }

  async function handleAdvanceStatus(appointment) {
    const action = NEXT_ACTION_MAP[appointment.status];
    if (!action) return;

    setActionMessage('');
    setActionError('');
    setUpdatingAppointmentId(appointment._id);

    try {
      const data = await advanceAppointmentStatus(appointment._id, action.nextStatus, token);
      const updated = data.appointment;

      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setActionMessage(
        `Appointment ${updated.appointmentNo} moved to "${updated.status}".`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.message || 'Unable to update appointment status.');
    } finally {
      setUpdatingAppointmentId('');
    }
  }

  const summary = {
    total: appointments.length,
    booked: appointments.filter((a) => a.status === 'booked').length,
    checkedIn: appointments.filter((a) => a.status === 'checked-in').length,
    inConsultation: appointments.filter((a) => a.status === 'in-consultation').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredAppointments = appointments.filter((appt) => {
    const matchesDate = !dateFilter || getDateInputKey(appt.date) === dateFilter;
    const matchesStatus = statusFilter === 'All' || appt.status === statusFilter;
    const patientName = (appt.patientId?.name || '').toLowerCase();
    const appointmentNo = (appt.appointmentNo || '').toLowerCase();
    const matchesSearch =
      !normalizedQuery ||
      patientName.includes(normalizedQuery) ||
      appointmentNo.includes(normalizedQuery);

    return matchesDate && matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <section className="page-container">
        <div className="page-header">
          <span className="eyebrow">Doctor Workspace</span>
          <h1>Doctor Panel</h1>
        </div>
        <div className="card loading-state" role="status">
          Loading doctor profile and appointments...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="page-container">
        <div className="page-header">
          <span className="eyebrow">Doctor Workspace</span>
          <h1>Doctor Panel</h1>
        </div>
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </section>
    );
  }

  return (
    <section className="page-container doctor-dashboard">
      <div className="page-header">
        <span className="eyebrow">Doctor Workspace</span>
        <h1>Doctor Panel</h1>
        <p>Manage your consultation availability and move patients through their visit.</p>
      </div>

      {actionMessage && (
        <p className="alert alert-success section-alert" role="status">
          {actionMessage}
        </p>
      )}
      {actionError && (
        <p className="alert alert-error section-alert" role="alert">
          {actionError}
        </p>
      )}

      {/* 1. Doctor Profile Section */}
      {profile && (
        <div className="card doctor-profile-card">
          <div className="doctor-profile-header">
            <div>
              <h2>{profile.name}</h2>
              <p className="text-muted">{profile.specialization}</p>
            </div>

            <div className="doctor-availability-actions">
              <span
                className={
                  profile.isAvailable
                    ? 'availability-badge availability-on'
                    : 'availability-badge availability-off'
                }
              >
                {profile.isAvailable ? 'Available' : 'Unavailable'}
              </span>
              <button
                type="button"
                className={profile.isAvailable ? 'btn btn-danger-outline' : 'btn btn-secondary'}
                onClick={handleToggleAvailability}
                disabled={togglingAvailability}
              >
                {togglingAvailability
                  ? 'Updating...'
                  : profile.isAvailable
                    ? 'Mark Unavailable'
                    : 'Mark Available'}
              </button>
            </div>
          </div>

          <dl className="doctor-profile-grid">
            <div>
              <dt>Email</dt>
              <dd>{profile.email || 'N/A'}</dd>
            </div>
            <div>
              <dt>Phone Number</dt>
              <dd>{profile.phone || 'N/A'}</dd>
            </div>
            <div>
              <dt>Specialization</dt>
              <dd>{profile.specialization}</dd>
            </div>
            <div>
              <dt>Consultation Fee</dt>
              <dd>₹{profile.consultationFee}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* 2. Dashboard Summary Cards */}
      <div className="summary-cards-grid" aria-label="Appointment summary">
        <div className="card stat-card stat-total">
          <span className="stat-label">Total Appointments</span>
          <strong className="stat-value">{summary.total}</strong>
        </div>
        <div className="card stat-card stat-booked">
          <span className="stat-label">Booked</span>
          <strong className="stat-value">{summary.booked}</strong>
        </div>
        <div className="card stat-card stat-checked-in">
          <span className="stat-label">Checked-in</span>
          <strong className="stat-value">{summary.checkedIn}</strong>
        </div>
        <div className="card stat-card stat-in-consultation">
          <span className="stat-label">In-consultation</span>
          <strong className="stat-value">{summary.inConsultation}</strong>
        </div>
        <div className="card stat-card stat-completed">
          <span className="stat-label">Completed</span>
          <strong className="stat-value">{summary.completed}</strong>
        </div>
        <div className="card stat-card stat-cancelled">
          <span className="stat-label">Cancelled</span>
          <strong className="stat-value">{summary.cancelled}</strong>
        </div>
      </div>

      {/* 3. Filters */}
      <div className="card doctor-filters-bar">
        <div className="form-field">
          <label htmlFor="doctor-filter-date">Filter by Date</label>
          <div className="date-filter-wrap">
            <input
              id="doctor-filter-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button
                type="button"
                className="btn btn-outline-teal btn-sm"
                onClick={() => setDateFilter('')}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="doctor-filter-status">Filter by Status</label>
          <select
            id="doctor-filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="doctor-search">Search Patient or Appointment No</label>
          <input
            id="doctor-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. Aarav or MS1796..."
          />
        </div>
      </div>

      {/* 4. Patient Appointment Management Table */}
      <div className="card table-card">
        <div className="table-card-header">
          <h2>Patient Appointments</h2>
          <span className="text-muted">
            Showing {filteredAppointments.length} of {appointments.length}
          </span>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="empty-state table-empty">
            <p>
              {appointments.length === 0
                ? 'No appointments have been booked for you yet.'
                : 'No appointments match your selected date, status, or search criteria.'}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="appointments-table">
              <thead>
                <tr>
                  <th>Appointment No</th>
                  <th>Patient Name</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Time Slot</th>
                  <th>Visit Type</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appt) => {
                  const action = NEXT_ACTION_MAP[appt.status];
                  const statusStyle = STATUS_COLOR_MAP[appt.status] || STATUS_COLOR_MAP.cancelled;
                  const isUpdating = updatingAppointmentId === appt._id;

                  return (
                    <tr key={appt._id}>
                      <td className="mono-cell">{appt.appointmentNo}</td>
                      <td>{appt.patientId?.name || 'Patient'}</td>
                      <td>{appt.patientId?.phone || 'N/A'}</td>
                      <td>{formatDateDDMMYYYY(appt.date)}</td>
                      <td>{appt.timeSlot}</td>
                      <td>
                        <span className="visit-cell">
                          {appt.visitType}
                          {appt.visitType === 'video' && <span className="video-tag">VIDEO</span>}
                        </span>
                      </td>
                      <td>₹{appt.fee}</td>
                      <td>
                        <span className="status-pill" style={statusStyle}>
                          {appt.status}
                        </span>
                      </td>
                      <td>
                        {action ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isUpdating}
                            onClick={() => handleAdvanceStatus(appt)}
                          >
                            {isUpdating ? 'Updating...' : action.label}
                          </button>
                        ) : (
                          <span className="no-action-text">No action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
