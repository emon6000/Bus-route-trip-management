# Member 2 — Rider Schedule Filtering & Seat Availability UI
**Module:** Group 2 — Bus, Route & Trip/Schedule Management (Booking Layer)

## What I Did
1. **Rider Schedule View (`RiderTripScheduleView.jsx`):**
   - Built a Bengali-first and English responsive trip discovery interface connected to `GET /api/g2/trips`.
   - Displayed real-time booking status badges (`Booking Open`, `Window Closed`, `Booking Disabled`, `Trip Cancelled`) for every scheduled trip (`FR-G2-01`, `FR-G2-04`).
   - Rendered live seat capacity metrics (`Total`, `Booked`, `Remaining`) with a visual occupancy progress bar (`FR-G2-07`).
   - Added schedule filters for Route, Day of Week, Direction (`UP`/`DOWN`), Departure Time, and Bookable-Only toggle (`FR-G2-09`).
2. **Custom Responsive Styling (`RiderTripScheduleView.css`):**
   - Styled cards, filter panels, and status indicators using a clean sky-blue theme consistent with CoU Bus Tracker.