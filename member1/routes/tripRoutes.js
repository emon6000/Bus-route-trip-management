const express = require('express');
const router = express.Router();
const pool = require('../db');

function evaluateBookingWindow(trip) {
  const dep = new Date(trip.departure_time).getTime();
  const openAt = dep - trip.booking_open_offset_mins * 60 * 1000;
  const closeAt = dep - trip.booking_close_offset_mins * 60 * 1000;
  const now = Date.now();

  const isWindowOpen = now >= openAt && now <= closeAt;
  return {
    window_open_time: new Date(openAt).toISOString(),
    window_close_time: new Date(closeAt).toISOString(),
    is_window_open: isWindowOpen,
    accepting_new_bookings:
      trip.booking_enabled &&
      trip.route_booking_enabled &&
      trip.trip_status === 'SCHEDULED' &&
      isWindowOpen
  };
}

router.get('/', async (req, res) => {
  try {
    const { route_id, day_of_week, direction, departure_after, bookable_only } = req.query;

    const conditions = [];
    const values = [];

    if (route_id) {
      values.push(route_id);
      conditions.push(`t.route_id = $${values.length}`);
    }
    if (day_of_week) {
      values.push(day_of_week);
      conditions.push(`LOWER(t.day_of_week) = LOWER($${values.length})`);
    }
    if (direction) {
      values.push(direction);
      conditions.push(`UPPER(t.direction) = UPPER($${values.length})`);
    }
    if (departure_after) {
      values.push(departure_after);
      conditions.push(`t.departure_time >= $${values.length}`);
    }
    if (bookable_only === 'true') {
      conditions.push(`t.booking_enabled = TRUE AND r.booking_enabled = TRUE`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        t.*,
        r.route_name,
        r.route_name_bn,
        r.booking_enabled AS route_booking_enabled,
        b.reg_no AS bus_reg_no,
        b.model AS bus_model,
        b.total_capacity,
        b.seat_map_id
      FROM trips t
      JOIN routes r ON t.route_id = r.route_id
      JOIN buses b ON t.bus_id = b.bus_id
      ${whereClause}
      ORDER BY t.departure_time ASC
    `;

    const { rows } = await pool.query(query, values);

    const formatted = rows.map(row => {
      const windowInfo = evaluateBookingWindow(row);
      const remaining_seats = Math.max(0, row.total_capacity - row.booked_seats);
      return {
        ...row,
        has_seat_map: Boolean(row.seat_map_id),
        remaining_seats,
        ...windowInfo
      };
    });

    res.json({ count: formatted.length, trips: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/routes', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM routes ORDER BY route_id');
    res.json({ routes: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/buses', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM buses ORDER BY bus_id');
    res.json({ buses: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:tripId/bookings', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM trip_bookings WHERE trip_id = $1 ORDER BY booked_at ASC',
      [req.params.tripId]
    );
    res.json({ bookings: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;