# CoU Bus Seat Allocation System — Group 2 Final Report
**Module:** Group 2 — Bus, Route & Trip/Schedule Management (Booking Layer)  
**Department:** Department of Computer Science and Engineering, Comilla University (CoU)  
**Tech Stack:** PostgreSQL (Supabase) • Node.js & Express • React (Vite)  
**Requirements Covered:** `FR-G2-01` through `FR-G2-09` (Standalone Implementation)

---

## 1. Executive Summary — What Group 2 Did
Rather than duplicating the existing **CoU Bus Tracker** master fleet and schedule records, Group 2 designed and implemented the **Trip & Route Booking Control Layer** on top of university buses, routes, and scheduled trips. Operating as a standalone module with realistic Comilla University seed data, our system provides:

1. **Rider Schedule Discovery & Seat Availability (`FR-G2-01`, `FR-G2-07`, `FR-G2-09`):** A Bengali-first and English web portal allowing students, teachers, and staff to filter scheduled trips by route, day of week, direction (`UP`/`DOWN`), and date/time, while viewing real-time `Total`, `Booked`, and `Remaining` seat counts.
2. **Automated Booking Time Windows (`FR-G2-03`, `FR-G2-04`):** Configurable open and close offsets (in minutes prior to departure) that automatically close new bookings once the cutoff arrives without affecting already-confirmed bookings.
3. **Transport Admin Fleet, Route & Trip Controls (`FR-G2-02`, `FR-G2-08`):** A dedicated Transport Office control panel to register routes, add buses, schedule or update trip times, and toggle seat booking ON/OFF per route or per trip—strictly blocking activation if an assigned bus lacks a configured seat map (`seat_map_id IS NULL`).
4. **Transactional Trip Cancellation & Same-Route Reassignment (`FR-G2-05`, `FR-G2-06`):** One-click trip cancellation that automatically logs rider notifications and allows admins to transfer confirmed bookings to an alternate active trip on the same route subject to available seat capacity.

---

## 2. Team Contributions — Which Member Did What

### Member 1 (Group Leader) — Backend REST API & Core Business Logic (`member1/`)
* **Deliverables:** `member1/server.js`, `member1/db.js`, `member1/routes/tripRoutes.js`, `member1/routes/adminTripRoutes.js`, `member1/package.json`, `member1/README.md`
* **What Member 1 Built:**
  * Configured the Express REST API server on port `5002` connected to cloud PostgreSQL (Supabase) via an SSL-enabled `pg` connection pool (`db.js`).
  * Implemented `GET /api/g2/trips`, `GET /api/g2/trips/routes`, `GET /api/g2/trips/buses`, and `GET /api/g2/trips/:tripId/bookings` (`tripRoutes.js`) with dynamic SQL filtering (`FR-G2-09`), live remaining seat calculation (`FR-G2-07`), and real-time booking window evaluation (`FR-G2-03`, `FR-G2-04`).
  * Implemented administrative endpoints (`adminTripRoutes.js`) for adding routes/buses, scheduling and updating trips, toggling route-level and trip-level booking statuses (`FR-G2-02`), enforcing seat-map presence before enabling bookings (`FR-G2-08`), updating booking window offsets (`FR-G2-03`), and executing atomic SQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) for trip cancellations (`FR-G2-05`) and same-route booking reassignments (`FR-G2-06`).

---

### Member 2 — Rider Schedule & Seat Availability Frontend (`member2/`)
* **Deliverables:** `member2/RiderTripScheduleView.jsx`, `member2/RiderTripScheduleView.css`, `member2/README.md`
* **What Member 2 Built:**
  * Developed a responsive, Bengali-first and English trip discovery portal (`RiderTripScheduleView.jsx`) integrated with `GET /api/g2/trips`.
  * Built a multi-criteria filter panel supporting Route, Day of Week, Direction (`UP` to campus / `DOWN` from campus), Calendar Date & Time pickers, and a `Bookable Only` filter (`FR-G2-09`).
  * Designed clear visual status indicators (`Booking Open`, `Window Closed`, `Booking Disabled`, `Trip Cancelled`) (`FR-G2-01`, `FR-G2-04`) alongside real-time capacity meters (`Total`, `Booked`, `Remaining`) and occupancy progress bars (`FR-G2-07`).

---

### Member 3 — Transport Admin Control Panel Frontend (`member3/`)
* **Deliverables:** `member3/AdminTripControlPanel.jsx`, `member3/AdminTripControlPanel.css`, `member3/README.md`
* **What Member 3 Built:**
  * Built the administrative dashboard (`AdminTripControlPanel.jsx`) connected to `/api/g2/admin/trips/*` for Transport Office staff.
  * Created management forms to add new university routes, register buses (with or without seat maps), schedule new trips, and update existing trip departure times and bus assignments inline.
  * Implemented route-level and trip-level booking toggle controls (`FR-G2-02`) with clear error banners when a bus lacks a seat map (`FR-G2-08`), inline `Opens`/`Closes` window offset editors (`FR-G2-03`), trip cancellation controls with reason logging (`FR-G2-05`), and same-route alternate trip rider reassignment (`FR-G2-06`).

---

### Member 4 — PostgreSQL Database Schema & Dummy Seed Data (`member4/`)
* **Deliverables:** `member4/group2_schema_and_seed.sql`, `member4/verify_db.js`, `member4/README.md`
* **What Member 4 Built:**
  * Designed the 5-table relational PostgreSQL schema (`routes`, `buses`, `trips`, `trip_bookings`, `trip_notification_logs`) with foreign keys and `CHECK` constraints (`booking_open_offset_mins > booking_close_offset_mins`).
  * Authored Comilla University dummy seed data covering routes (`R-01` to `R-03`), fleet buses (`BUS-101` to `BUS-103`), 6 confirmed student bookings, and 5 engineered test trips (`TRP-2026-001` through `TRP-2026-005`) including a bus without a seat map (`BUS-103`) and an expired booking window (`TRP-2026-004`).
  * Created `verify_db.js` to validate table creation, seed counts, and remaining capacity calculations.

---

## 3. Requirements Traceability Matrix

| Requirement ID | Functional Specification | Backend (`member1`) | Frontend (`member2` / `member3`) | Database (`member4`) |
| :--- | :--- | :--- | :--- | :--- |
| **`FR-G2-01`** | Display whether seat booking is enabled for each scheduled trip | `GET /api/g2/trips` | `RiderTripScheduleView.jsx` status badges | `trips.booking_enabled` |
| **`FR-G2-02`** | Admin can enable/disable booking per trip or entire route | `PATCH /admin/trips/:id/booking-status` & `/routes/:id/booking-status` | `AdminTripControlPanel.jsx` toggles | `routes.booking_enabled`, `trips.booking_enabled` |
| **`FR-G2-03`** | Admin defines booking open & close window offsets per trip | `PATCH /admin/trips/:id/booking-window` | `AdminTripControlPanel.jsx` window inputs | `booking_open_offset_mins`, `booking_close_offset_mins` |
| **`FR-G2-04`** | Auto-close new bookings when window elapses; keep confirmed seats | `evaluateBookingWindow()` in `tripRoutes.js` | `Window Closed` badge & disabled button | `trips.departure_time` + offset columns |
| **`FR-G2-05`** | Admin cancels trip & triggers automatic rider notifications | `POST /admin/trips/:id/cancel` | `Cancel & Notify` action in Admin Panel | `trips.trip_status`, `trip_notification_logs` |
| **`FR-G2-06`** | Reassign cancelled trip's bookings to same-route alternate trip | `POST /admin/trips/:id/reassign` | Same-route `Reassign` selector in Admin Panel | `trip_bookings` transactional update |
| **`FR-G2-07`** | Display total capacity, booked seats, and remaining seats | `remaining_seats` computed in `tripRoutes.js` | Seat capacity bar & table columns | `buses.total_capacity`, `trips.booked_seats` |
| **`FR-G2-08`** | Prevent enabling booking on a trip with no seat map assigned | `seat_map_id` validation in `adminTripRoutes.js` | `No Seat Map` pill & error alert banner | `buses.seat_map_id` (`NULL` on `BUS-103`) |
| **`FR-G2-09`** | Filter bookable trips by route, day, direction, and departure time | Parameterized SQL filters in `GET /api/g2/trips` | Filter bar in `RiderTripScheduleView.jsx` | Indexed `route_id`, `day_of_week`, `direction` |

---

## 4. End-to-End Integration & Execution Flow
1. **Database Layer (`member4`):** `group2_schema_and_seed.sql` initializes all tables and seed records in Supabase PostgreSQL.
2. **API Layer (`member1`):** Express listens on `http://localhost:5002`, reading/writing PostgreSQL via `DATABASE_URL` with SSL.
3. **Frontend Layer (`member2` + `member3` + `App.jsx`):** React (Vite) runs on `http://localhost:5173`, allowing seamless switching between the **Rider Schedule View** and the **Transport Admin Panel**.