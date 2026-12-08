const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { apiError } = require('../utils/api');

function credentials(body) {
  const { email, password } = body;
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || !password) {
    throw apiError(400, 'Enter a valid email and password.');
  }
  return { email: email.trim().toLowerCase(), password };
}

async function register(req, res, next) {
  try {
    const { email, password } = credentials(req.body);
    const { name } = req.body;
    if (typeof name !== 'string' || !name.trim() || Buffer.byteLength(password) > 72) {
      throw apiError(400, 'Enter a name and a password of at most 72 bytes.');
    }
    if (await User.exists({ email })) throw apiError(409, 'Email is already registered.');
    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ name, email, passwordHash });
    res.status(201).json({ message: 'User registered successfully.' });
  } catch (error) { next(error); }
}

async function login(req, res, next) {
  try {
    const { email, password } = credentials(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !await bcrypt.compare(password, user.passwordHash)) {
      throw apiError(401, 'Invalid email or password.');
    }
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });
    res.json({ message: 'Login successful', token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) { next(error); }
}

module.exports = { register, login };
