-- ============================================================================
-- Group 2: Bus, Route & Trip/Schedule Management (Booking Layer)
-- Database: PostgreSQL
-- Author: Member 4 (Database Schema & Dummy Seed Data)
-- ============================================================================

DROP TABLE IF EXISTS trip_notification_logs CASCADE;
DROP TABLE IF EXISTS trip_bookings CASCADE;
DROP TABLE IF EXISTS trips CASCADE;
DROP TABLE IF EXISTS buses CASCADE;
DROP TABLE IF EXISTS routes CASCADE;

-- 1. Routes Table (Extends CoU Bus Tracker routes with route-level booking toggle: FR-G2-02)
CREATE TABLE routes (
    route_id VARCHAR(20) PRIMARY KEY,
    route_name VARCHAR(150) NOT NULL,
    route_name_bn VARCHAR(150) NOT NULL,
    booking_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Buses Table (Includes seat_map_id reference to enforce FR-G2-08)
CREATE TABLE buses (
    bus_id VARCHAR(20) PRIMARY KEY,
    reg_no VARCHAR(30) UNIQUE NOT NULL,
    model VARCHAR(50) NOT NULL,
    total_capacity INT NOT NULL CHECK (total_capacity > 0),
    seat_map_id VARCHAR(30) NULL -- NULL means no seat map assigned yet
);

-- 3. Trips / Schedule Table (Core Group 2 Booking Layer: FR-G2-01 to FR-G2-09)
CREATE TABLE trips (
    trip_id VARCHAR(30) PRIMARY KEY,
    route_id VARCHAR(20) NOT NULL REFERENCES routes(route_id) ON DELETE CASCADE,
    bus_id VARCHAR(20) NOT NULL REFERENCES buses(bus_id) ON DELETE RESTRICT,
    day_of_week VARCHAR(15) NOT NULL,
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('UP', 'DOWN')),
    departure_time TIMESTAMPTZ NOT NULL,
    trip_status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' CHECK (trip_status IN ('SCHEDULED', 'CANCELLED', 'COMPLETED')),
    
    -- Group 2 Booking Controls
    booking_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    booking_open_offset_mins INT NOT NULL DEFAULT 1440, -- Opens 24 hours before departure (FR-G2-03)
    booking_close_offset_mins INT NOT NULL DEFAULT 30,  -- Closes 30 mins before departure (FR-G2-03)
    booked_seats INT NOT NULL DEFAULT 0 CHECK (booked_seats >= 0),

    CONSTRAINT chk_booking_window_order CHECK (booking_open_offset_mins > booking_close_offset_mins)
);

-- 4. Confirmed Bookings Reference Table (Needed for FR-G2-04, FR-G2-05, FR-G2-06 reassignment)
CREATE TABLE trip_bookings (
    booking_id VARCHAR(30) PRIMARY KEY,
    trip_id VARCHAR(30) NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    rider_id VARCHAR(30) NOT NULL,
    rider_name VARCHAR(100) NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED', 'REASSIGNED')),
    booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Notification Audit Log (Records automatic alerts triggered on trip cancellation: FR-G2-05)
CREATE TABLE trip_notification_logs (
    log_id SERIAL PRIMARY KEY,
    trip_id VARCHAR(30) NOT NULL REFERENCES trips(trip_id) ON DELETE CASCADE,
    rider_id VARCHAR(30) NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- DUMMY SEED DATA (Comilla University Routes, Buses, Trips & Bookings)
-- ============================================================================

INSERT INTO routes (route_id, route_name, route_name_bn, booking_enabled) VALUES
('R-01', 'Campus - Kotbari - Kandirpar - Tomchom Bridge', 'ক্যাম্পাস - কোটবাড়ি - কান্দিরপাড় - টমছম ব্রিজ', TRUE),
('R-02', 'Campus - Kotbari - Paduar Bazar Bishwa Road', 'ক্যাম্পাস - কোটবাড়ি - পদুয়ার বাজার বিশ্বরোড', TRUE),
('R-03', 'Campus - Cantonment - Mainamati', 'ক্যাম্পাস - ক্যান্টনমেন্ট - ময়নামতি', FALSE);

INSERT INTO buses (bus_id, reg_no, model, total_capacity, seat_map_id) VALUES
('BUS-101', 'CoU-Metro-11-0021', 'Hino AK1J', 40, 'SM-40-STD'),
('BUS-102', 'CoU-Metro-11-0022', 'Isuzu Mini Coach', 28, 'SM-28-MINI'),
('BUS-103', 'CoU-Metro-11-0023', 'Ashok Leyland', 40, NULL); -- Intentionally NULL to test FR-G2-08!

-- Trips covering all Group 2 test scenarios:
-- TRP-2026-001 & TRP-2026-002: Future active trips on R-01 (can test cancellation & reassignment FR-G2-05/06)
-- TRP-2026-003: Uses BUS-103 (no seat map) -> Admin enabling booking MUST be blocked (FR-G2-08)
-- TRP-2026-004: Departure in 15 mins -> Booking window already auto-closed (FR-G2-04)
-- TRP-2026-005: Route R-03 disabled trip
INSERT INTO trips (
    trip_id, route_id, bus_id, day_of_week, direction, departure_time,
    trip_status, booking_enabled, booking_open_offset_mins, booking_close_offset_mins, booked_seats
) VALUES
('TRP-2026-001', 'R-01', 'BUS-101', 'Tuesday', 'UP', NOW() + INTERVAL '6 hours', 'SCHEDULED', TRUE, 1440, 30, 3),
('TRP-2026-002', 'R-01', 'BUS-102', 'Tuesday', 'UP', NOW() + INTERVAL '8 hours', 'SCHEDULED', TRUE, 1440, 30, 1),
('TRP-2026-003', 'R-02', 'BUS-103', 'Wednesday', 'DOWN', NOW() + INTERVAL '1 day', 'SCHEDULED', FALSE, 720, 20, 0),
('TRP-2026-004', 'R-01', 'BUS-101', 'Tuesday', 'DOWN', NOW() + INTERVAL '15 minutes', 'SCHEDULED', TRUE, 1440, 30, 2),
('TRP-2026-005', 'R-03', 'BUS-102', 'Thursday', 'UP', NOW() + INTERVAL '2 days', 'SCHEDULED', FALSE, 1440, 30, 0);

INSERT INTO trip_bookings (booking_id, trip_id, rider_id, rider_name, seat_number, status) VALUES
('BK-1001', 'TRP-2026-001', '12208024', 'Abdullah Al Mahmud Emon', 'A1', 'CONFIRMED'),
('BK-1002', 'TRP-2026-001', '12208012', 'Md. Fahim Mia', 'A2', 'CONFIRMED'),
('BK-1003', 'TRP-2026-001', '12208018', 'Rifat Hasan', 'B1', 'CONFIRMED'),
('BK-1004', 'TRP-2026-002', '12208030', 'Shahed Hassan', 'A1', 'CONFIRMED'),
('BK-1005', 'TRP-2026-004', '12208005', 'Istiaque Ahmed', 'C1', 'CONFIRMED'),
('BK-1006', 'TRP-2026-004', '12208009', 'Saiful Islam', 'C2', 'CONFIRMED');