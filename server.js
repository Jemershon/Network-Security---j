require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const helmet = require('helmet');
const bcrypt = require('bcrypt');
const path = require('path');
const validator = require('validator');

const User = require('./models/User');

const app = express();
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/simple-auth';
mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true }).then(()=>{
  console.log('Connected to MongoDB');
}).catch(err=>{
  console.error('MongoDB connection error:', err.message);
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'change_this',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: MONGO_URI }),
  cookie: { httpOnly: true, secure: false, maxAge: 1000 * 60 * 60 }
}));

// Log API requests for debugging (helps ensure API routes are hit)
app.use('/api', (req, res, next) => {
  console.log('[API]', req.method, req.originalUrl);
  next();
});

const PASSWORD_REGEX = /^(?=.{8,})(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-={}\[\]|;:'",.<>/?]).*$/;
const SALT_ROUNDS = 12;
const MAX_FAILED = 3;
const LOCK_TIME = 15 * 60 * 1000; // 15 minutes

const USERNAME_REGEX = /^[A-Za-z0-9_-]{3,30}$/;

function stripEmojiAndControl(s) {
  if (!s) return '';
  try {
    // remove many emoji ranges and variation selectors, and control chars
    return String(s)
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}]/gu, '')
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  } catch (e) {
    return String(s).replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
  }
}

function sanitizeName(s, maxLen = 100) {
  const stripped = stripEmojiAndControl(s || '');
  const trimmed = validator.trim(String(stripped));
  // escape HTML
  const escaped = validator.escape(trimmed);
  return escaped.slice(0, maxLen);
}

function sanitizeUsername(u) {
  if (!u) return '';
  const t = String(u).trim();
  // remove control chars and emojis (though username regex will validate allowed chars)
  const stripped = stripEmojiAndControl(t);
  return stripped.slice(0, 30);
}

function validatePassword(pw){
  return PASSWORD_REGEX.test(pw);
}

app.post('/api/register', async (req, res) => {
  try {
    const { username, password, name } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
    if (!validatePassword(password)) return res.status(400).json({ error: 'Password does not meet complexity requirements' });

    const uname = sanitizeUsername(username);
    if (!USERNAME_REGEX.test(uname)) return res.status(400).json({ error: 'Invalid username format' });

    const existing = await User.findOne({ username: uname });
    if (existing) return res.status(400).json({ error: 'Username already in use' });

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const cleanName = name ? sanitizeName(name) : undefined;
    const user = new User({ username: uname, passwordHash: hash, name: cleanName });
    await user.save();
    req.session.userId = user._id.toString();
    return res.json({ success: true, message: 'Account created' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
    const uname = sanitizeUsername(username);

    const user = await User.findOne({ username: uname });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    if (user.lockUntil && user.lockUntil > Date.now()) {
      return res.status(403).json({ error: 'Account temporarily locked due to failed attempts. Try later.', lockUntil: user.lockUntil });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      user.failedAttempts = (user.failedAttempts || 0) + 1;
      let attemptsLeft = Math.max(0, MAX_FAILED - user.failedAttempts);
      if (user.failedAttempts >= MAX_FAILED) {
        user.lockUntil = Date.now() + LOCK_TIME;
        await user.save();
        return res.status(403).json({ error: 'Account temporarily locked due to failed attempts. Try later.', lockUntil: user.lockUntil });
      }
      await user.save();
      return res.status(400).json({ error: 'Invalid credentials', attemptsLeft });
    }

    // success
    user.failedAttempts = 0;
    user.lockUntil = null;
    await user.save();
    req.session.userId = user._id.toString();
    return res.json({ success: true, message: 'Logged in' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(()=>{
    res.json({ success: true });
  });
});

app.get('/api/me', async (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = await User.findById(req.session.userId).select('username name createdAt');
  return res.json({ user });
});

// Update current user's profile (username, name)
app.patch('/api/me', async (req, res) => {
  try {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const { username, name } = req.body;
    if (!username && (name === undefined)) return res.status(400).json({ error: 'No changes provided' });

    const updates = {};
    if (username) {
      const uname = sanitizeUsername(username);
      if (!USERNAME_REGEX.test(uname)) {
        return res.status(400).json({ error: 'Username must be 3-30 chars, letters/numbers/_/- only' });
      }
      // ensure uniqueness if changing
      const existing = await User.findOne({ username: uname });
      const meId = String(req.session.userId);
      if (existing && String(existing._id) !== meId) {
        return res.status(400).json({ error: 'Username already in use' });
      }
      updates.username = uname;
    }

    if (name !== undefined) {
      updates.name = sanitizeName(name);
    }

    const user = await User.findByIdAndUpdate(req.session.userId, { $set: updates }, { new: true }).select('username name createdAt');
    return res.json({ user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// catch-all for unknown API routes -> return JSON 404 instead of HTML
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve static frontend (after API routes so they aren't shadowed)
app.use('/', express.static(path.join(__dirname, 'public')));

// Error handler: return JSON for API errors to avoid HTML responses
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err && err.stack ? err.stack : err);
  if (req.originalUrl && req.originalUrl.startsWith('/api')) {
    if (!res.headersSent) return res.status(500).json({ error: 'Server error' });
  }
  next(err);
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(PORT, HOST, ()=> console.log(`Server running on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));

process.on('uncaughtException', (err) => {
  console.error('UncaughtException:', err && err.stack ? err.stack : err);
});
process.on('unhandledRejection', (reason) => {
  console.error('UnhandledRejection:', reason);
});
