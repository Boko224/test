const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const db = require('./db');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// Serve static frontend files from project root
app.use(express.static(path.join(__dirname)));

// Helper queries
const getUsers = () => db.prepare('SELECT id,name,email,role,hospitalId,ambulanceId,createdAt FROM users').all();
const findUserByEmail = (email) => db.prepare('SELECT id,name,email,password,role,hospitalId,ambulanceId,createdAt FROM users WHERE email = ?').get(email);

// Auth endpoints
app.post('/api/register', (req, res) => {
  const { name, email, password, role, hospitalId, ambulanceId } = req.body;
  if (!email || !password || !name || !role) {
    return res.status(400).json({ success: false, message: 'Missing fields' });
  }

  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
  if (exists) return res.status(400).json({ success: false, message: 'Email already exists' });

  const stmt = db.prepare('INSERT INTO users (name,email,password,role,hospitalId,ambulanceId,createdAt) VALUES (?,?,?,?,?,?,?)');
  const now = new Date().toISOString();
  const info = stmt.run(name, email, password, role, hospitalId || null, ambulanceId || null, now);
  const user = db.prepare('SELECT id,name,email,role,hospitalId,ambulanceId,createdAt FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.json({ success: true, user });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Missing credentials' });

  const user = findUserByEmail(email);
  if (!user || user.password !== password) return res.status(401).json({ success: false, message: 'Invalid credentials' });

  // Return safe user session
  const session = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    hospitalId: user.hospitalId,
    ambulanceId: user.ambulanceId
  };

  res.json({ success: true, user: session });
});

app.get('/api/users', (req, res) => {
  res.json(getUsers());
});

// Hospitals
app.get('/api/hospitals', (req, res) => {
  const rows = db.prepare('SELECT * FROM hospitals').all();
  const hospitals = rows.map(r => ({
    id: r.id,
    name: r.name,
    lat: r.lat,
    lng: r.lng,
    departments: {
      intensive: { total: r.intensive_total, available: r.intensive_available },
      emergency: { total: r.emergency_total, available: r.emergency_available }
    }
  }));
  res.json(hospitals);
});

app.put('/api/hospitals/:id/beds', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { department, change } = req.body;
  if (!['intensive', 'emergency'].includes(department)) return res.status(400).json({ success: false });

  const row = db.prepare('SELECT * FROM hospitals WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ success: false });

  const totalCol = department === 'intensive' ? 'intensive_total' : 'emergency_total';
  const availCol = department === 'intensive' ? 'intensive_available' : 'emergency_available';

  const total = row[totalCol];
  let available = row[availCol] + (change || 0);
  available = Math.max(0, Math.min(total, available));

  db.prepare(`UPDATE hospitals SET ${availCol} = ? WHERE id = ?`).run(available, id);
  res.json({ success: true });
});

// Ambulances
app.get('/api/ambulances', (req, res) => {
  const rows = db.prepare('SELECT * FROM ambulances').all();
  res.json(rows);
});

app.put('/api/ambulances/:id/status', (req, res) => {
  const id = req.params.id;
  const { status } = req.body;
  db.prepare('UPDATE ambulances SET status = ? WHERE id = ?').run(status, id);
  res.json({ success: true });
});

// Incidents
app.get('/api/incidents', (req, res) => {
  const rows = db.prepare('SELECT * FROM incidents ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/incidents', (req, res) => {
  const { lat, lng, location, priority, type, comment, time } = req.body;
  const stmt = db.prepare('INSERT INTO incidents (lat,lng,location,priority,type,comment,time) VALUES (?,?,?,?,?,?,?)');
  const info = stmt.run(lat, lng, location, priority, type, comment, time);
  const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(info.lastInsertRowid);
  res.json({ success: true, incident });
});

// Assign an ambulance to an incident
app.put('/api/incidents/:id/assign', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { ambulanceId } = req.body;
  if (!ambulanceId) return res.status(400).json({ success: false, message: 'ambulanceId required' });

  const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
  if (!incident) return res.status(404).json({ success: false, message: 'Incident not found' });
  if (incident.assignedTo) return res.status(400).json({ success: false, message: 'Already assigned' });

  // Update incident
  db.prepare('UPDATE incidents SET assignedTo = ? WHERE id = ?').run(ambulanceId, id);

  // Update ambulance status and destination (destination stored as JSON string)
  const amb = db.prepare('SELECT * FROM ambulances WHERE id = ?').get(ambulanceId);
  if (amb) {
    const destination = JSON.stringify({ lat: incident.lat, lng: incident.lng });
    db.prepare('UPDATE ambulances SET status = ?, destination = ? WHERE id = ?').run('busy', destination, ambulanceId);
  }

  const updated = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
  res.json({ success: true, incident: updated });
});

// Start server and bind to all interfaces so devices on the LAN can connect
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
