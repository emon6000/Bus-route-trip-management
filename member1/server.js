const express = require('express');
const cors = require('cors');
const tripRoutes = require('./routes/tripRoutes');
const adminTripRoutes = require('./routes/adminTripRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Standalone Group 2 Mock Auth Middleware (no dependency on Group 1)
app.use((req, res, next) => {
  req.user = {
    id: req.headers['x-user-id'] || 'admin-01',
    role: req.headers['x-user-role'] || 'TRANSPORT_ADMIN'
  };
  next();
});

app.use('/api/g2/trips', tripRoutes);
app.use('/api/g2/admin/trips', adminTripRoutes);

app.get('/api/g2/health', (req, res) => {
  res.json({ module: 'Group 2 - Bus, Route & Trip/Schedule Management', status: 'OK' });
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => {
  console.log(`Group 2 Backend running on http://localhost:${PORT}`);
});