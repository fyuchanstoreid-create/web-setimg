// api/admin-login.js
// Password admin dicek DI SERVER dengan environment variable Vercel (ADMIN_PASSWORD).
// Password tidak pernah dikirim ke browser. Browser hanya menerima token sesi bertanda tangan.
//
// Environment Variables (Vercel > Project > Settings > Environment Variables):
//   ADMIN_PASSWORD        (wajib)  password admin
//   ADMIN_SESSION_SECRET  (opsional, disarankan) string acak panjang untuk menandatangani token;
//                         kalau kosong, dipakai turunan dari ADMIN_PASSWORD

import crypto from 'node:crypto';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // sesi berlaku 12 jam
const MAX_FAILS = 5;                        // maks salah password per IP
const FAIL_WINDOW_MS = 5 * 60 * 1000;       // dalam 5 menit
const fails = new Map();                    // best-effort (memori instance serverless)

const sendJson = (res, status, body) => res.status(status).json(body);

function getSecret() {
    return process.env.ADMIN_SESSION_SECRET || ('session:' + process.env.ADMIN_PASSWORD);
}

function sign(payload) {
    return crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

function safeEqual(a, b) {
    // bandingkan hash agar panjang sama & tahan timing attack
    const ha = crypto.createHash('sha256').update(String(a)).digest();
    const hb = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(ha, hb);
}

function createToken() {
    const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_MS })).toString('base64url');
    return payload + '.' + sign(payload);
}

function verifyToken(token) {
    if (typeof token !== 'string' || !token.includes('.')) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig || !safeEqual(sig, sign(payload))) return false;
    try {
        const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        return typeof exp === 'number' && Date.now() < exp;
    } catch (_) {
        return false;
    }
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    // Batasi hanya dari domain sendiri (sama seperti feedback.js)
    const host = String(req.headers.host || '').split(':')[0].toLowerCase();
    const origin = req.headers.origin;
    const allowedHosts = ['faizcraftmc.vercel.app', 'localhost', '127.0.0.1'];
    if (origin) {
        let originHost = '';
        try { originHost = new URL(origin).hostname.toLowerCase(); } catch (_) {}
        if (!allowedHosts.includes(originHost) || originHost !== host) {
            return sendJson(res, 403, { success: false, error: 'Origin not allowed' });
        }
    } else if (!allowedHosts.includes(host)) {
        return sendJson(res, 403, { success: false, error: 'Host not allowed' });
    }

    if (req.method === 'OPTIONS') {
        res.setHeader('Allow', 'POST, OPTIONS');
        return res.status(204).end();
    }
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST, OPTIONS');
        return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    }

    if (!process.env.ADMIN_PASSWORD) {
        console.error('Missing ADMIN_PASSWORD environment variable');
        return sendJson(res, 500, { success: false, error: 'ADMIN_PASSWORD is not configured' });
    }

    let body = req.body || {};
    if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch (_) {
            return sendJson(res, 400, { success: false, error: 'Invalid JSON' });
        }
    }

    // Cek sesi yang tersimpan di browser
    if (typeof body.token === 'string') {
        return verifyToken(body.token)
            ? sendJson(res, 200, { valid: true })
            : sendJson(res, 401, { valid: false, error: 'Session expired' });
    }

    // Login dengan password
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const now = Date.now();
    const rec = fails.get(ip);
    if (rec && now - rec.first < FAIL_WINDOW_MS && rec.count >= MAX_FAILS) {
        return sendJson(res, 429, { success: false, error: 'Too many attempts' });
    }

    const password = typeof body.password === 'string' ? body.password : '';
    if (!password || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
        if (!rec || now - rec.first >= FAIL_WINDOW_MS) fails.set(ip, { first: now, count: 1 });
        else rec.count++;
        await new Promise(r => setTimeout(r, 600)); // perlambat brute force
        return sendJson(res, 401, { success: false, error: 'Wrong password' });
    }

    fails.delete(ip);
    return sendJson(res, 200, { success: true, token: createToken() });
}
