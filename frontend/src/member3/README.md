# Member 3 — Transport Admin Trip & Route Control UI
**Module:** Group 2 — Bus, Route & Trip/Schedule Management (Booking Layer)

## What I Did
1. **Transport Admin Control Panel (`AdminTripControlPanel.jsx`):**
   - Built route-level and trip-level seat booking toggle controls connected to `PATCH /api/g2/admin/trips/*` (`FR-G2-02`).
   - Surfaced clear validation alerts when an admin tries to enable booking on a trip whose bus (`BUS-103`) lacks a seat map (`FR-G2-08`).
   - Built inline configuration inputs for trip booking window open/close offsets in minutes prior to departure (`FR-G2-03`).
   - Implemented one-click trip cancellation with custom reason input (`FR-G2-05`) and same-route alternate trip booking reassignment (`FR-G2-06`).
2. **Admin Interface Styling (`AdminTripControlPanel.css`):**
   - Designed structured route cards, responsive management tables, and status badges using standard external CSS.