# Member 1 — Node.js & Express REST API (Booking Layer Core Logic)
**Module:** Group 2 — Bus, Route & Trip/Schedule Management (Booking Layer)

## What I Did
1. **PostgreSQL Connection Pool (`db.js`) & Express Server (`server.js`):**
   - Configured standalone REST API server on port `5002` with role-header simulation so Group 2 runs independently without blocking dependencies.
2. **Rider Schedule & Window Evaluation API (`routes/tripRoutes.js`):**
   - Implemented `GET /api/g2/trips` supporting query filters (`route_id`, `day_of_week`, `direction`, `departure_after`, `bookable_only`) (`FR-G2-09`).
   - Computed live `remaining_seats` (`total_capacity - booked_seats`) (`FR-G2-07`) and real-time booking window evaluation (`FR-G2-03`, `FR-G2-04`).
3. **Transport Admin Control API (`routes/adminTripRoutes.js`):**
   - Built trip-level and route-level booking toggles (`FR-G2-02`) with validation blocking trips whose bus has `seat_map_id = NULL` (`FR-G2-08`).
   - Built configurable open/close booking window offsets (`FR-G2-03`).
   - Built transactional trip cancellation (`FR-G2-05`) and same-route booking reassignment (`FR-G2-06`) with automatic notification logging.