# Member 4 — PostgreSQL Database Schema & Dummy Seed Data
**Module:** Group 2 — Bus, Route & Trip/Schedule Management (Booking Layer)

## What I Did
1. **Designed the PostgreSQL Schema (`group2_schema_and_seed.sql`):**
   - Created `routes`, `buses`, `trips`, `trip_bookings`, and `trip_notification_logs` tables tailored for Group 2's standalone booking layer.
   - Added `booking_enabled` flags at both route and trip levels (`FR-G2-01`, `FR-G2-02`).
   - Added `booking_open_offset_mins` and `booking_close_offset_mins` columns with a database `CHECK` constraint (`FR-G2-03`, `FR-G2-04`).
   - Linked `seat_map_id` in `buses` so trips using buses without a seat map (`BUS-103`) cannot enable booking (`FR-G2-08`).
2. **Created Realistic Comilla University Dummy Data:**
   - Populated 3 university bus routes (`R-01` to `R-03`), 3 buses (`BUS-101` to `BUS-103`), 5 scheduled trips covering active, expired-window, and missing-seat-map scenarios, and 6 confirmed student bookings.
3. **Database Verification Script (`verify_db.js`):**
   - Added a Node.js `pg` verification script that joins `trips` and `buses` to verify `total_capacity`, `booked_seats`, and `remaining_seats` (`FR-G2-07`).

## How to Run
```bash
psql -U postgres -d cou_bus_group2 -f group2_schema_and_seed.sql
npm install pg
node verify_db.js