const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function registerUser(payload) {
  return apiRequest('/auth/register', { method: 'POST', body: payload });
}

export function loginUser(payload) {
  return apiRequest('/auth/login', { method: 'POST', body: payload });
}

export function fetchDoctors() {
  return apiRequest('/doctors');
}

export function fetchDoctorProfile(token) {
  return apiRequest('/doctors/me', { token });
}

export function toggleDoctorAvailability(doctorId, token) {
  return apiRequest(`/doctors/${doctorId}`, {
    method: 'PATCH',
    token,
  });
}

export function bookAppointment(payload, token) {
  return apiRequest('/appointments', { method: 'POST', body: payload, token });
}

export function fetchMyAppointments(token) {
  return apiRequest('/appointments/my', { token });
}

export function fetchDoctorAppointments(token) {
  return apiRequest('/appointments/doctor', { token });
}

export function cancelAppointmentById(appointmentId, token) {
  return apiRequest(`/appointments/${appointmentId}/cancel`, {
    method: 'PATCH',
    token,
  });
}

export function advanceAppointmentStatus(appointmentId, status, token) {
  return apiRequest(`/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
}
