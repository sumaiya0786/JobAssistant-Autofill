const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { OAuth2Client } = require("google-auth-library");
const { randomBytes } = require("node:crypto");
const googleClient = new OAuth2Client();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function publicUser(user) {
  return { id: user._id, email: user.email, name: user.name };
}

async function register(req, res, next) {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ error: "Valid email is required" });
    if (!password || password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });

    const normalized = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalized });
    if (existing) return res.status(409).json({ error: "An account with this email already exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: normalized,
      passwordHash,
      name: name || "",
      profile: { personal: { email: normalized, fullName: name || "" } },
    });

    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

    const normalized = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalized });
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

async function googleLogin(req, res, next) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return res.status(503).json({ error: "Google sign-in is not configured." });
  const { credential, password } = req.body || {};
  if (typeof credential !== "string" || credential.length > 8192) return res.status(400).json({ error: "Google credential is required." });

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: "Google sign-in could not be verified. Please try again." });
  }
  if (!payload?.sub || !payload.email_verified || !EMAIL_RE.test(payload.email || "")) {
    return res.status(401).json({ error: "A verified Google email is required." });
  }
  const email = payload.email.toLowerCase().trim();
  try {
    let user = await User.findOne({ googleSub: payload.sub });
    if (!user) {
      const existing = await User.findOne({ email });
      if (existing) {
        if (existing.googleSub && existing.googleSub !== payload.sub) return res.status(409).json({ error: "This email is associated with another Google account." });
        // Never attach an external identity to an existing account based on email alone.
        if (!password) return res.status(409).json({ code: "GOOGLE_LINK_REQUIRED", error: "Enter your existing JobAssist password to connect Google." });
        if (typeof password !== "string" || !await bcrypt.compare(password, existing.passwordHash)) {
          return res.status(401).json({ error: "Incorrect JobAssist password." });
        }
        user = await User.findOneAndUpdate({ _id: existing._id, $or: [{ googleSub: { $exists: false } }, { googleSub: payload.sub }] }, { $set: { googleSub: payload.sub } }, { new: true });
        if (!user) return res.status(409).json({ error: "Unable to link this account. Please sign in with your password." });
      } else {
        const name = typeof payload.name === "string" ? payload.name : "";
        user = await User.create({
          email, name, googleSub: payload.sub,
          passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
          profile: { personal: { email, fullName: name } }
        });
      }
    }
    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "Account already exists. Please try signing in again." });
    return next(err);
  }
}

async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

module.exports = { register, login, me, googleLogin };
