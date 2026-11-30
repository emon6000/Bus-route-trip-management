const express = require('express');
const router = express.Router();
const pool = require('../db');

function requireAdmin(req, res, next) {
  if (req.user.role !== 'TRANSPORT_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: 'Access denied. Transport Admin role required.' });
  }
  next();
}

router.post('/routes', requireAdmin, async (req, res) => {
  try {
    const { route_id, route_name, route_name_bn, booking_enabled } = req.body;
    if (!route_id || !route_name || !route_name_bn) {
      return res.status(400).json({ error: 'Route ID, English Name, and Bengali Name are required.' });
    }
    const inserted = await pool.query(
      `INSERT INTO routes (route_id, route_name, route_name_bn, booking_enabled)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [route_id.trim(), route_name.trim(), route_name_bn.trim(), booking_enabled !== false]
    );
    res.status(201).json({ message: `Route ${route_id} added successfully.`, route: inserted.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/buses', requireAdmin, async (req, res) => {
  try {
    const { bus_id, reg_no, model, total_capacity, seat_map_id } = req.body;
    if (!bus_id || !reg_no || !model || !total_capacity) {
      return res.status(400).json({ error: 'Bus ID, Registration No, Model, and Capacity are required.' });
    }
    const cleanSeatMap = seat_map_id && seat_map_id.trim() !== '' ? seat_map_id.trim() : null;
    const inserted = await pool.query(
      `INSERT INTO buses (bus_id, reg_no, model, total_capacity, seat_map_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [bus_id.trim(), reg_no.trim(), model.trim(), Number(total_capacity), cleanSeatMap]
    );
    res.status(201).json({ message: `Bus ${bus_id} added to fleet.`, bus: inserted.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const {
      trip_id,
      route_id,
      bus_id,
      day_of_week,
      direction,
      departure_time,
      booking_enabled,
      booking_open_offset_mins,
      booking_close_offset_mins
    } = req.body;

    if (!trip_id || !route_id || !bus_id || !day_of_week || !direction || !departure_time) {
      return res.status(400).json({ error: 'All trip fields (Trip ID, Route, Bus, Day, Direction, Departure) are required.' });
    }

    const busRes = await pool.query(`SELECT seat_map_id FROM buses WHERE bus_id = $1`, [bus_id]);
    if (busRes.rows.length === 0) return res.status(404).json({ error: 'Selected bus not found.' });

    if (booking_enabled === true && !busRes.rows[0].seat_map_id) {
      return res.status(400).json({
        error: 'Cannot enable seat booking on creation: Assigned bus has no seat map configured (FR-G2-08).'
      });
    }

    const openMins = Number(booking_open_offset_mins) || 1440;
    const closeMins = Number(booking_close_offset_mins) || 30;
    if (openMins <= closeMins) {
      return res.status(400).json({ error: 'Open offset must be greater than close offset before departure.' });
    }

    const inserted = await pool.query(
      `INSERT INTO trips (
        trip_id, route_id, bus_id, day_of_week, direction, departure_time,
        trip_status, booking_enabled, booking_open_offset_mins, booking_close_offset_mins, booked_seats
      ) VALUES ($1, $2, $3, $4, $5, $6, 'SCHEDULED', $7, $8, $9, 0) RETURNING *`,
      [
        trip_id.trim(),
        route_id,
        bus_id,
        day_of_week,
        direction.toUpperCase(),
        departure_time,
        Boolean(booking_enabled),
        openMins,
        closeMins
      ]
    );

    res.status(201).json({ message: `Trip ${trip_id} scheduled successfully.`, trip: inserted.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:tripId/schedule', requireAdmin, async (req, res) => {
  try {
    const { bus_id, day_of_week, departure_time } = req.body;
    const tripRes = await pool.query(`SELECT * FROM trips WHERE trip_id = $1`, [req.params.tripId]);
    if (tripRes.rows.length === 0) return res.status(404).json({ error: 'Trip not found' });

    const current = tripRes.rows[0];
    const nextBusId = bus_id || current.bus_id;
    const nextDay = day_of_week || current.day_of_week;
    const nextDep = departure_time || current.departure_time;

    const busRes = await pool.query(`SELECT total_capacity, seat_map_id FROM buses WHERE bus_id = $1`, [nextBusId]);
    if (busRes.rows.length === 0) return res.status(404).json({ error: 'Assigned bus not found' });

    if (current.booked_seats > busRes.rows[0].total_capacity) {
      return res.status(400).json({
        error: `Cannot assign bus ${nextBusId}: capacity (${busRes.rows[0].total_capacity}) is less than booked seats (${current.booked_seats}).`
      });
    }

    const shouldDisable = current.booking_enabled && !busRes.rows[0].seat_map_id;
    const updated = await pool.query(
      `UPDATE trips
       SET bus_id = $1, day_of_week = $2, departure_time = $3, booking_enabled = $4
       WHERE trip_id = $5 RETURNING *`,
      [nextBusId, nextDay, nextDep, shouldDisable ? false : current.booking_enabled, req.params.tripId]
    );

    res.json({
      message: shouldDisable
        ? `Trip ${req.params.tripId} updated, and booking auto-disabled because ${nextBusId} lacks a seat map (FR-G2-08).`
        : `Schedule and bus updated for ${req.params.tripId}.`,
      trip: updated.rows[0]
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.patch('/:tripId/booking-status', requireAdmin, async (req, res) => {
  try {
    const { booking_enabled } = req.body;
    const tripRes = await pool.query(
      `SELECT t.*, b.seat_map_id FROM trips t JOIN buses b ON t.bus_id = b.bus_id WHERE t.trip_id = $1`,
      [req.params.tripId]
    );

    if (tripRes.rows.length === 0) return res.status(404).json({ error: 'Trip not found' });
    const trip = tripRes.rows[0];

    if (booking_enabled === true && !trip.seat_map_id) {
      return res.status(400).json({
        error: 'Cannot enable seat booking: Assigned bus has no seat map configured (FR-G2-08).'
      });
    }

    const updated = booking_enabled === true
      ? await pool.query(
          `UPDATE trips SET booking_enabled = TRUE, trip_status = 'SCHEDULED' WHERE trip_id = $1 RETURNING *`,
          [req.params.tripId]
        )
      : await pool.query(
          `UPDATE trips SET booking_enabled = FALSE WHERE trip_id = $1 RETURNING *`,
          [req.params.tripId]
        );

    res.json({
      message: `Trip ${req.params.tripId} booking_enabled updated to ${Boolean(booking_enabled)}`,
      trip: updated.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/routes/:routeId/booking-status', requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { booking_enabled } = req.body;
    await client.query('BEGIN');

    const routeRes = await client.query(
      `UPDATE routes SET booking_enabled = $1 WHERE route_id = $2 RETURNING *`,
      [Boolean(booking_enabled), req.params.routeId]
    );
    if (routeRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Route not found' });
    }

    let updatedTrips;
    if (booking_enabled === true) {
      updatedTrips = await client.query(
        `UPDATE trips t SET booking_enabled = TRUE, trip_status = 'SCHEDULED'
         FROM buses b
         WHERE t.bus_id = b.bus_id AND t.route_id = $1 AND b.seat_map_id IS NOT NULL
         RETURNING t.trip_id`,
        [req.params.routeId]
      );
    } else {
      updatedTrips = await client.query(
        `UPDATE trips SET booking_enabled = FALSE WHERE route_id = $1 RETURNING trip_id`,
        [req.params.routeId]
      );
    }

    await client.query('COMMIT');
    res.json({
      message: `Route ${req.params.routeId} booking updated`,
      route: routeRes.rows[0],
      updated_trip_ids: updatedTrips.rows.map(r => r.trip_id)
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.patch('/:tripId/booking-window', requireAdmin, async (req, res) => {
  try {
    const openMins = Number(req.body.booking_open_offset_mins);
    const closeMins = Number(req.body.booking_close_offset_mins);

    if (openMins <= closeMins) {
      return res.status(400).json({ error: 'Open offset must be greater than close offset before departure.' });
    }

    const updated = await pool.query(
      `UPDATE trips SET booking_open_offset_mins = $1, booking_close_offset_mins = $2
       WHERE trip_id = $3 RETURNING *`,
      [openMins, closeMins, req.params.tripId]
    );
    if (updated.rows.length === 0) return res.status(404).json({ error: 'Trip not found' });

    res.json({ message: `Booking window updated for ${req.params.tripId}`, trip: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:tripId/cancel', requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { reason } = req.body;
    await client.query('BEGIN');

    const tripRes = await client.query(
      `UPDATE trips SET trip_status = 'CANCELLED', booking_enabled = FALSE
       WHERE trip_id = $1 RETURNING *`,
      [req.params.tripId]
    );
    if (tripRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trip not found' });
    }

    const ridersRes = await client.query(
      `SELECT rider_id FROM trip_bookings WHERE trip_id = $1 AND status = 'CONFIRMED'`,
      [req.params.tripId]
    );

    const msg = `Trip ${req.params.tripId} has been cancelled. Reason: ${reason || 'Operational schedule change'}`;
    for (const row of ridersRes.rows) {
      await client.query(
        `INSERT INTO trip_notification_logs (trip_id, rider_id, event_type, message)
         VALUES ($1, $2, 'TRIP_CANCELLED', $3)`,
        [req.params.tripId, row.rider_id, msg]
      );
    }

    await client.query('COMMIT');
    res.json({
      message: `Trip ${req.params.tripId} cancelled and ${ridersRes.rows.length} riders notified.`,
      trip: tripRes.rows[0],
      notified_count: ridersRes.rows.length
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.post('/:tripId/reassign', requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { target_trip_id } = req.body;
    await client.query('BEGIN');

    const srcRes = await client.query(`SELECT * FROM trips WHERE trip_id = $1`, [req.params.tripId]);
    const tgtRes = await client.query(
      `SELECT t.*, b.total_capacity FROM trips t JOIN buses b ON t.bus_id = b.bus_id WHERE t.trip_id = $1`,
      [target_trip_id]
    );

    if (srcRes.rows.length === 0 || tgtRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Source or target trip not found.' });
    }

    const sourceTrip = srcRes.rows[0];
    const targetTrip = tgtRes.rows[0];

    if (sourceTrip.trip_status !== 'CANCELLED') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Source trip must be CANCELLED before reassigning bookings.' });
    }
    if (sourceTrip.route_id !== targetTrip.route_id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Alternate trip must be on the same route (FR-G2-06).' });
    }
    if (targetTrip.trip_status !== 'SCHEDULED') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Target trip is not active.' });
    }

    const bookingsRes = await client.query(
      `SELECT booking_id, rider_id FROM trip_bookings WHERE trip_id = $1 AND status = 'CONFIRMED'`,
      [sourceTrip.trip_id]
    );
    const countToMove = bookingsRes.rows.length;
    const availableSeats = targetTrip.total_capacity - targetTrip.booked_seats;

    if (countToMove > availableSeats) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Not enough seats on alternate trip (${availableSeats} available, ${countToMove} needed).`
      });
    }

    await client.query(
      `UPDATE trip_bookings SET trip_id = $1, status = 'REASSIGNED' WHERE trip_id = $2 AND status = 'CONFIRMED'`,
      [targetTrip.trip_id, sourceTrip.trip_id]
    );
    await client.query(`UPDATE trips SET booked_seats = 0 WHERE trip_id = $1`, [sourceTrip.trip_id]);
    await client.query(`UPDATE trips SET booked_seats = booked_seats + $1 WHERE trip_id = $2`, [
      countToMove,
      targetTrip.trip_id
    ]);

    for (const row of bookingsRes.rows) {
      await client.query(
        `INSERT INTO trip_notification_logs (trip_id, rider_id, event_type, message)
         VALUES ($1, $2, 'BOOKING_REASSIGNED', $3)`,
        [
          targetTrip.trip_id,
          row.rider_id,
          `Your booking ${row.booking_id} was reassigned from ${sourceTrip.trip_id} to ${targetTrip.trip_id}.`
        ]
      );
    }

    await client.query('COMMIT');
    res.json({
      message: `Reassigned ${countToMove} confirmed bookings from ${sourceTrip.trip_id} to ${targetTrip.trip_id}.`
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;