import React, { useState, useEffect } from 'react';
import './RiderTripScheduleView.css';

const RiderTripScheduleView = ({ apiBase = 'http://localhost:5002/api/g2' }) => {
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [filters, setFilters] = useState({
    route_id: '',
    day_of_week: '',
    direction: '',
    date: '',
    time: '',
    bookable_only: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${apiBase}/trips/routes`)
      .then(res => res.json())
      .then(data => setRoutes(data.routes || []))
      .catch(() => setError('Could not load routes from backend.'));
  }, [apiBase]);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (filters.route_id) params.append('route_id', filters.route_id);
    if (filters.day_of_week) params.append('day_of_week', filters.day_of_week);
    if (filters.direction) params.append('direction', filters.direction);
    if (filters.date) {
      const timePart = filters.time || '00:00';
      params.append('departure_after', `${filters.date}T${timePart}`);
    }
    if (filters.bookable_only) params.append('bookable_only', 'true');

    fetch(`${apiBase}/trips?${params.toString()}`)
      .then(res => res.json())
      .then(data => setTrips(data.trips || []))
      .catch(() => setError('Failed to fetch scheduled trips. Ensure Member 1 backend is running.'))
      .finally(() => setLoading(false));
  }, [filters, apiBase]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const resetFilters = () => {
    setFilters({
      route_id: '',
      day_of_week: '',
      direction: '',
      date: '',
      time: '',
      bookable_only: false
    });
  };

  return (
    <div className="g2-rider-wrapper">
      <header className="g2-rider-banner">
        <div>
          <h2>কুমিল্লা বিশ্ববিদ্যালয় বাস সময়সূচী ও আসন প্রাপ্যতা</h2>
          <p>CoU Bus Schedule & Seat Availability (Group 2 — Rider Portal)</p>
        </div>
        <span className="g2-module-tag">FR-G2-01 • FR-G2-04 • FR-G2-07 • FR-G2-09</span>
      </header>

      {/* FR-G2-09: Clean Schedule Filters */}
      <section className="g2-filter-panel">
        <div className="g2-filter-group">
          <label>Route (রুট)</label>
          <select name="route_id" value={filters.route_id} onChange={handleFilterChange}>
            <option value="">All Routes</option>
            {routes.map(r => (
              <option key={r.route_id} value={r.route_id}>
                {r.route_id} — {r.route_name}
              </option>
            ))}
          </select>
        </div>

        <div className="g2-filter-group">
          <label>Day (বার)</label>
          <select name="day_of_week" value={filters.day_of_week} onChange={handleFilterChange}>
            <option value="">All Days</option>
            <option value="Sunday">Sunday</option>
            <option value="Monday">Monday</option>
            <option value="Tuesday">Tuesday</option>
            <option value="Wednesday">Wednesday</option>
            <option value="Thursday">Thursday</option>
            <option value="Saturday">Saturday</option>
          </select>
        </div>

        <div className="g2-filter-group">
          <label>Direction (দিক)</label>
          <select name="direction" value={filters.direction} onChange={handleFilterChange}>
            <option value="">Both Directions</option>
            <option value="UP">UP (To Campus)</option>
            <option value="DOWN">DOWN (From Campus)</option>
          </select>
        </div>

        <div className="g2-filter-group">
          <label>Travel Date (তারিখ)</label>
          <input type="date" name="date" value={filters.date} onChange={handleFilterChange} />
        </div>

        <div className="g2-filter-group">
          <label>From Time (সময়)</label>
          <input type="time" name="time" value={filters.time} onChange={handleFilterChange} />
        </div>

        <div className="g2-filter-actions">
          <label className="g2-checkbox-label">
            <input
              type="checkbox"
              name="bookable_only"
              checked={filters.bookable_only}
              onChange={handleFilterChange}
            />
            Bookable Only
          </label>
          <button type="button" className="g2-reset-btn" onClick={resetFilters}>
            Reset
          </button>
        </div>
      </section>

      {error && <div className="g2-error-box">{error}</div>}

      {loading ? (
        <p className="g2-loading">Loading university bus schedules...</p>
      ) : trips.length === 0 ? (
        <p className="g2-empty">No trips match your selected filters.</p>
      ) : (
        <div className="g2-trips-grid">
          {trips.map(trip => {
            const bookedPct = Math.min(100, Math.round((trip.booked_seats / trip.total_capacity) * 100));

            let badgeText = 'Booking Disabled';
            let badgeClass = 'disabled';
            if (trip.trip_status === 'CANCELLED') {
              badgeText = 'Trip Cancelled';
              badgeClass = 'cancelled';
            } else if (trip.accepting_new_bookings) {
              badgeText = 'Booking Open';
              badgeClass = 'open';
            } else if (trip.booking_enabled && !trip.is_window_open) {
              badgeText = 'Window Closed';
              badgeClass = 'closed';
            }

            return (
              <article key={trip.trip_id} className={`g2-card ${trip.trip_status === 'CANCELLED' ? 'is-cancelled' : ''}`}>
                <div className="g2-card-header">
                  <span className="g2-trip-code">{trip.trip_id} • {trip.direction}</span>
                  <span className={`g2-status-pill ${badgeClass}`}>{badgeText}</span>
                </div>

                <h3 className="g2-route-title">{trip.route_name_bn}</h3>
                <p className="g2-route-subtitle">{trip.route_name}</p>

                <div className="g2-details-list">
                  <div><strong>Bus:</strong> {trip.bus_reg_no} ({trip.bus_model})</div>
                  <div><strong>Day:</strong> {trip.day_of_week}</div>
                  <div><strong>Departure:</strong> {new Date(trip.departure_time).toLocaleString()}</div>
                  <div>
                    <strong>Booking Closes:</strong> {new Date(trip.window_close_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                <div className="g2-seat-meter">
                  <div className="g2-seat-numbers">
                    <span>Total: <strong>{trip.total_capacity}</strong></span>
                    <span>Booked: <strong>{trip.booked_seats}</strong></span>
                    <span className="g2-rem">Remaining: <strong>{trip.remaining_seats}</strong></span>
                  </div>
                  <div className="g2-bar-track">
                    <div className="g2-bar-fill" style={{ width: `${bookedPct}%` }} />
                  </div>
                </div>

                <button
                  type="button"
                  className="g2-book-btn"
                  disabled={!trip.accepting_new_bookings || trip.remaining_seats === 0}
                  onClick={() => alert(`Trip ${trip.trip_id} selected! Ready for Seat Selection.`)}
                >
                  {trip.accepting_new_bookings && trip.remaining_seats > 0
                    ? 'আসন নির্বাচন করুন (Select Seat)'
                    : 'Booking Unavailable'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RiderTripScheduleView;