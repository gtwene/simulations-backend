require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(','), credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));

app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'baobab-simulations' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/platform', require('./routes/admin'));
app.use('/api/simulations', require('./routes/simulations'));
app.use('/api/rooms', require('./routes/rooms'));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

const port = process.env.PORT || 5002;
app.listen(port, () => console.log(`Baobab Simulations API on :${port}`));
