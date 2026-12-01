import React, { useState, useEffect } from 'react';
import './AdminTripControlPanel.css';

const toLocalDatetimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
};

const AdminTripControlPanel = ({ apiBase = 'http://localhost:5002/api/g2' }) => {
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [bannerMsg, setBannerMsg] = useState({ type: '', text: '' });

  const [newRoute, setNewRoute] = useState({
    route_id: '',
    route_name: '',
    route_name_bn: '',
    booking_enabled: true
  });

  const [newBus, setNewBus] = useState({
    bus_id: '',
    reg_no: '',
    model: '',
    total_capacity: 40,
    seat_map_id: 'SM-40-STD'
  });

  const [newTrip, setNewTrip] = useState({
    trip_id: '',
    route_id: '',
    bus_id: '',
    day_of_week: 'Sunday',
    direction: 'UP',
    departure_time: '',
    booking_enabled: true,
    booking_open_offset_mins: 1440,
    booking_close_offset_mins: 30
  });

  const [scheduleEdits, setScheduleEdits] = useState({});
  const [windowInputs, setWindowInputs] = useState({});
  const [reassignTargets, setReassignTargets] = useState({});
  const [cancelReasons, setCancelReasons] = useState({});

  const adminHeaders = {
    'Content-Type': 'application/json',
    'x-user-id': 'admin-01',
    'x-user-role': 'TRANSPORT_ADMIN'
  };

  const fetchAll = async () => {
    try {
      const [tripsRes, routesRes, busesRes] = await Promise.all([
        fetch(`${apiBase}/trips`),
        fetch(`${apiBase}/trips/routes`),
        fetch(`${apiBase}/trips/buses`)
      ]);
      const tripsData = await tripsRes.json();
      const routesData = await routesRes.json();
      const busesData = await busesRes.json();

      setTrips(tripsData.trips || []);
      setRoutes(routesData.routes || []);
      setBuses(busesData.buses || []);
    } catch {
      setBannerMsg({ type: 'error', text: 'Failed to connect to Member 1 backend on port 5002.' });
    }
  };

  useEffect(() => {
    fetchAll();
  }, [apiBase]);

  const handleAddRoute = async (e) => {
    e.preventDefault();
    setBannerMsg({ type: '', text: '' });
    const res = await fetch(`${apiBase}/admin/trips/routes`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(newRoute)
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      setNewRoute({ route_id: '', route_name: '', route_name_bn: '', booking_enabled: true });
      fetchAll();
    }
  };

  const handleAddBus = async (e) => {
    e.preventDefault();
    setBannerMsg({ type: '', text: '' });
    const res = await fetch(`${apiBase}/admin/trips/buses`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(newBus)
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      setNewBus({ bus_id: '', reg_no: '', model: '', total_capacity: 40, seat_map_id: 'SM-40-STD' });
      fetchAll();
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setBannerMsg({ type: '', text: '' });
    const res = await fetch(`${apiBase}/admin/trips`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(newTrip)
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      setNewTrip({
        trip_id: '',
        route_id: '',
        bus_id: '',
        day_of_week: 'Sunday',
        direction: 'UP',
        departure_time: '',
        booking_enabled: true,
        booking_open_offset_mins: 1440,
        booking_close_offset_mins: 30
      });
      fetchAll();
    }
  };

  const handleUpdateSchedule = async (trip) => {
    setBannerMsg({ type: '', text: '' });
    const edit = scheduleEdits[trip.trip_id] || {};
    const payload = {
      bus_id: edit.bus_id || trip.bus_id,
      day_of_week: edit.day_of_week || trip.day_of_week,
      departure_time: edit.departure_time ? new Date(edit.departure_time).toISOString() : trip.departure_time
    };
    const res = await fetch(`${apiBase}/admin/trips/${trip.trip_id}/schedule`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      fetchAll();
    }
  };

  const handleToggleRoute = async (route) => {
    setBannerMsg({ type: '', text: '' });
    const res = await fetch(`${apiBase}/admin/trips/routes/${route.route_id}/booking-status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ booking_enabled: !route.booking_enabled })
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({
        type: 'success',
        text: `${data.message} (Active trips updated: ${data.updated_trip_ids.join(', ') || 'None'})`
      });
      fetchAll();
    }
  };

  const handleToggleTrip = async (trip) => {
    setBannerMsg({ type: '', text: '' });
    const res = await fetch(`${apiBase}/admin/trips/${trip.trip_id}/booking-status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ booking_enabled: !trip.booking_enabled })
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      fetchAll();
    }
  };

  const handleSaveWindow = async (trip) => {
    setBannerMsg({ type: '', text: '' });
    const edits = windowInputs[trip.trip_id] || {};
    const openMins = edits.open ?? trip.booking_open_offset_mins;
    const closeMins = edits.close ?? trip.booking_close_offset_mins;

    const res = await fetch(`${apiBase}/admin/trips/${trip.trip_id}/booking-window`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({
        booking_open_offset_mins: Number(openMins),
        booking_close_offset_mins: Number(closeMins)
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      fetchAll();
    }
  };

  const handleCancelTrip = async (tripId) => {
    setBannerMsg({ type: '', text: '' });
    const reason = cancelReasons[tripId] || 'Schedule adjustment by CoU Transport Office';
    const res = await fetch(`${apiBase}/admin/trips/${tripId}/cancel`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      fetchAll();
    }
  };

  const handleReassignBookings = async (sourceTripId) => {
    setBannerMsg({ type: '', text: '' });
    const targetTripId = reassignTargets[sourceTripId];
    if (!targetTripId) {
      setBannerMsg({ type: 'error', text: 'Please pick an alternate trip on the same route first.' });
      return;
    }

    const res = await fetch(`${apiBase}/admin/trips/${sourceTripId}/reassign`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ target_trip_id: targetTripId })
    });
    const data = await res.json();
    if (!res.ok) {
      setBannerMsg({ type: 'error', text: data.error });
    } else {
      setBannerMsg({ type: 'success', text: data.message });
      fetchAll();
    }
  };

  return (
    <div className="g2-admin-wrapper">
      <header className="g2-admin-banner">
        <div>
          <h2>Transport Admin — Fleet, Route & Trip Booking Control</h2>
          <p>Add routes, register buses with seat maps, schedule trips, edit departure times, and manage bookings.</p>
        </div>
        <span className="g2-admin-tag">FR-G2-01 to FR-G2-09</span>
      </header>

      {bannerMsg.text && (
        <div className={`g2-feedback ${bannerMsg.type}`}>
          {bannerMsg.text}
        </div>
      )}

      <div className="g2-create-grid">
        <section className="g2-admin-card">
          <h3>+ Add New Route</h3>
          <form className="g2-form-stack" onSubmit={handleAddRoute}>
            <input
              type="text"
              placeholder="Route ID (e.g., R-04)"
              value={newRoute.route_id}
              onChange={e => setNewRoute({ ...newRoute, route_id: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="English Name (e.g., Campus - Shashongacha)"
              value={newRoute.route_name}
              onChange={e => setNewRoute({ ...newRoute, route_name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Bengali Name (যেমন: ক্যাম্পাস - শাসনগাছা)"
              value={newRoute.route_name_bn}
              onChange={e => setNewRoute({ ...newRoute, route_name_bn: e.target.value })}
              required
            />
            <button type="submit" className="g2-btn-primary">Add Route</button>
          </form>
        </section>

        <section className="g2-admin-card">
          <h3>+ Add New Bus to Fleet</h3>
          <form className="g2-form-stack" onSubmit={handleAddBus}>
            <input
              type="text"
              placeholder="Bus ID (e.g., BUS-104)"
              value={newBus.bus_id}
              onChange={e => setNewBus({ ...newBus, bus_id: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Reg No (e.g., CoU-Metro-11-0024)"
              value={newBus.reg_no}
              onChange={e => setNewBus({ ...newBus, reg_no: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Bus Model (e.g., Hino AK1J)"
              value={newBus.model}
              onChange={e => setNewBus({ ...newBus, model: e.target.value })}
              required
            />
            <div className="g2-inline-row">
              <input
                type="number"
                placeholder="Capacity (e.g., 40)"
                value={newBus.total_capacity}
                onChange={e => setNewBus({ ...newBus, total_capacity: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Seat Map ID (leave blank for None)"
                value={newBus.seat_map_id}
                onChange={e => setNewBus({ ...newBus, seat_map_id: e.target.value })}
              />
            </div>
            <button type="submit" className="g2-btn-primary">Register Bus</button>
          </form>
        </section>

        <section className="g2-admin-card">
          <h3>+ Schedule New Trip</h3>
          <form className="g2-form-stack" onSubmit={handleCreateTrip}>
            <input
              type="text"
              placeholder="Trip ID (e.g., TRP-2026-006)"
              value={newTrip.trip_id}
              onChange={e => setNewTrip({ ...newTrip, trip_id: e.target.value })}
              required
            />
            <select
              value={newTrip.route_id}
              onChange={e => setNewTrip({ ...newTrip, route_id: e.target.value })}
              required
            >
              <option value="">Select Route...</option>
              {routes.map(r => (
                <option key={r.route_id} value={r.route_id}>{r.route_id} — {r.route_name}</option>
              ))}
            </select>
            <select
              value={newTrip.bus_id}
              onChange={e => setNewTrip({ ...newTrip, bus_id: e.target.value })}
              required
            >
              <option value="">Assign Bus...</option>
              {buses.map(b => (
                <option key={b.bus_id} value={b.bus_id}>
                  {b.bus_id} ({b.reg_no} • {b.total_capacity} seats • {b.seat_map_id || 'No Map'})
                </option>
              ))}
            </select>
            <div className="g2-inline-row">
              <select
                value={newTrip.day_of_week}
                onChange={e => setNewTrip({ ...newTrip, day_of_week: e.target.value })}
              >
                <option value="Sunday">Sunday</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Saturday">Saturday</option>
              </select>
              <select
                value={newTrip.direction}
                onChange={e => setNewTrip({ ...newTrip, direction: e.target.value })}
              >
                <option value="UP">UP (To Campus)</option>
                <option value="DOWN">DOWN (From Campus)</option>
              </select>
            </div>
            <input
              type="datetime-local"
              value={newTrip.departure_time}
              onChange={e => setNewTrip({ ...newTrip, departure_time: e.target.value })}
              required
            />
            <label className="g2-check-inline">
              <input
                type="checkbox"
                checked={newTrip.booking_enabled}
                onChange={e => setNewTrip({ ...newTrip, booking_enabled: e.target.checked })}
              />
              Enable Seat Booking Immediately
            </label>
            <button type="submit" className="g2-btn-primary">Create Trip</button>
          </form>
        </section>
      </div>

      <section className="g2-admin-card">
        <h3>1. Route-Level Seat Booking Controls (FR-G2-02)</h3>
        <div className="g2-route-grid">
          {routes.map(route => (
            <div key={route.route_id} className="g2-route-box">
              <div>
                <strong>{route.route_id}</strong> — {route.route_name}
                <div className="g2-bn-sub">{route.route_name_bn}</div>
              </div>
              <button
                type="button"
                className={route.booking_enabled ? 'g2-btn-warn' : 'g2-btn-primary'}
                onClick={() => handleToggleRoute(route)}
              >
                {route.booking_enabled ? 'Disable Entire Route' : 'Enable Entire Route'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="g2-admin-card">
        <h3>2. Trip Schedule, Bus Assignment, Booking Windows & Cancellation</h3>
        <div className="g2-table-scroll">
          <table className="g2-table">
            <thead>
              <tr>
                <th>Trip & Schedule Time</th>
                <th>Assigned Bus & Seat Map</th>
                <th>Capacity</th>
                <th>Booking Window (Mins Before)</th>
                <th>Booking Status</th>
                <th>Cancellation & Reassignment</th>
              </tr>
            </thead>
            <tbody>
              {trips.map(trip => {
                const isCancelled = trip.trip_status === 'CANCELLED';
                const edit = scheduleEdits[trip.trip_id] || {};
                const sameRouteAlternates = trips.filter(
                  t =>
                    t.route_id === trip.route_id &&
                    t.trip_id !== trip.trip_id &&
                    t.trip_status === 'SCHEDULED'
                );

                return (
                  <tr key={trip.trip_id} className={isCancelled ? 'row-cancelled' : ''}>
                    <td>
                      <strong>{trip.trip_id}</strong> ({trip.route_id} • {trip.direction})
                      <div className="g2-edit-stack">
                        <select
                          value={edit.day_of_week ?? trip.day_of_week}
                          onChange={e =>
                            setScheduleEdits(prev => ({
                              ...prev,
                              [trip.trip_id]: { ...prev[trip.trip_id], day_of_week: e.target.value }
                            }))
                          }
                        >
                          <option value="Sunday">Sunday</option>
                          <option value="Monday">Monday</option>
                          <option value="Tuesday">Tuesday</option>
                          <option value="Wednesday">Wednesday</option>
                          <option value="Thursday">Thursday</option>
                          <option value="Saturday">Saturday</option>
                        </select>
                        <input
                          type="datetime-local"
                          defaultValue={toLocalDatetimeInput(trip.departure_time)}
                          onChange={e =>
                            setScheduleEdits(prev => ({
                              ...prev,
                              [trip.trip_id]: { ...prev[trip.trip_id], departure_time: e.target.value }
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="g2-btn-secondary"
                          onClick={() => handleUpdateSchedule(trip)}
                        >
                          Update Time / Bus
                        </button>
                      </div>
                    </td>

                    <td>
                      <select
                        value={edit.bus_id ?? trip.bus_id}
                        onChange={e =>
                          setScheduleEdits(prev => ({
                            ...prev,
                            [trip.trip_id]: { ...prev[trip.trip_id], bus_id: e.target.value }
                          }))
                        }
                      >
                        {buses.map(b => (
                          <option key={b.bus_id} value={b.bus_id}>
                            {b.bus_id} ({b.reg_no})
                          </option>
                        ))}
                      </select>
                      <div>
                        <span className={`g2-map-pill ${trip.has_seat_map ? 'ok' : 'missing'}`}>
                          {trip.has_seat_map ? `Map: ${trip.seat_map_id}` : 'No Seat Map'}
                        </span>
                      </div>
                    </td>

                    <td>
                      <strong>{trip.booked_seats}</strong> / {trip.total_capacity}
                      <div className="g2-sub">{trip.remaining_seats} free</div>
                    </td>

                    <td>
                      <div className="g2-window-inputs">
                        <label>
                          Opens:
                          <input
                            type="number"
                            defaultValue={trip.booking_open_offset_mins}
                            onChange={e =>
                              setWindowInputs(prev => ({
                                ...prev,
                                [trip.trip_id]: { ...prev[trip.trip_id], open: e.target.value }
                              }))
                            }
                          />
                        </label>
                        <label>
                          Closes:
                          <input
                            type="number"
                            defaultValue={trip.booking_close_offset_mins}
                            onChange={e =>
                              setWindowInputs(prev => ({
                                ...prev,
                                [trip.trip_id]: { ...prev[trip.trip_id], close: e.target.value }
                              }))
                            }
                          />
                        </label>
                        <button
                          type="button"
                          className="g2-btn-secondary"
                          onClick={() => handleSaveWindow(trip)}
                        >
                          Save
                        </button>
                      </div>
                    </td>

                    <td>
                      <button
                        type="button"
                        className={trip.booking_enabled ? 'g2-btn-warn' : 'g2-btn-primary'}
                        onClick={() => handleToggleTrip(trip)}
                      >
                        {trip.booking_enabled ? 'Disable Booking' : 'Enable Booking'}
                      </button>
                    </td>

                    <td>
                      {!isCancelled ? (
                        <div className="g2-cancel-box">
                          <input
                            type="text"
                            placeholder="Reason to cancel..."
                            value={cancelReasons[trip.trip_id] || ''}
                            onChange={e =>
                              setCancelReasons(prev => ({ ...prev, [trip.trip_id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="g2-btn-danger"
                            onClick={() => handleCancelTrip(trip.trip_id)}
                          >
                            Cancel & Notify
                          </button>
                        </div>
                      ) : trip.booked_seats > 0 ? (
                        <div className="g2-reassign-box">
                          <select
                            value={reassignTargets[trip.trip_id] || ''}
                            onChange={e =>
                              setReassignTargets(prev => ({ ...prev, [trip.trip_id]: e.target.value }))
                            }
                          >
                            <option value="">Move {trip.booked_seats} riders to...</option>
                            {sameRouteAlternates.map(alt => (
                              <option key={alt.trip_id} value={alt.trip_id}>
                                {alt.trip_id} ({alt.remaining_seats} free seats)
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="g2-btn-primary"
                            onClick={() => handleReassignBookings(trip.trip_id)}
                          >
                            Reassign ({trip.booked_seats})
                          </button>
                        </div>
                      ) : (
                        <span className="g2-map-pill ok">All Riders Reassigned</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AdminTripControlPanel;