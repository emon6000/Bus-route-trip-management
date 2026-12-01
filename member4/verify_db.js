const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.PGUSER || 'postgres',
  host: process.env.PGHOST || 'localhost',
  database: process.env.PGDATABASE || 'cou_bus_group2',
  password: process.env.PGPASSWORD || 'postgres',
  port: process.env.PGPORT || 5432,
});

async function verifySeedData() {
  try {
    const routes = await pool.query('SELECT route_id, route_name, booking_enabled FROM routes');
    const trips = await pool.query(`
      SELECT t.trip_id, t.route_id, b.reg_no, b.seat_map_id, t.booking_enabled,
             b.total_capacity, t.booked_seats, (b.total_capacity - t.booked_seats) AS remaining_seats
      FROM trips t
      JOIN buses b ON t.bus_id = b.bus_id
      ORDER BY t.trip_id
    `);
    const bookings = await pool.query('SELECT COUNT(*) FROM trip_bookings');

    console.log('--- ROUTES ---');
    console.table(routes.rows);
    console.log('--- TRIPS & SEAT CAPACITY ---');
    console.table(trips.rows);
    console.log(`Total Dummy Bookings Loaded: ${bookings.rows[0].count}`);
  } catch (err) {
    console.error('Database verification failed:', err.message);
  } finally {
    await pool.end();
  }
}

verifySeedData();