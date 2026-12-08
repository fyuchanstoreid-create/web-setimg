// api/feedback.js
// Token Telegram hanya digunakan di server, tidak pernah dikirim ke browser.

function sendJson(res, status, body) {
    return res.status(status).json(body);
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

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

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
        console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
        return sendJson(res, 500, { success: false, error: 'Server feedback is not configured' });
    }

    let body = req.body || {};
    if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch (_) {
            return sendJson(res, 400, { success: false, error: 'Invalid JSON' });
        }
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
    const rating = Number(body.rating);

    if (!name || !message || !Number.isInteger(rating) || rating < 1 || rating > 5) {
        return sendJson(res, 400, { success: false, error: 'Invalid feedback data' });
    }

    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
    const submittedAt = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' });
    const telegramText =
        '📢 FEEDBACK FaizCraftMC 📢\n\n' +
        '👤 Nama: ' + name + '\n' +
        '⭐ Rating: ' + stars + ' (' + rating + '/5)\n' +
        '💬 Pesan: ' + message + '\n' +
        '🕐 Waktu: ' + submittedAt;

    try {
        const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: telegramText.slice(0, 4096) })
        });
        const result = await telegramResponse.json();
        if (!telegramResponse.ok || !result.ok) {
            console.error('Telegram sendMessage failed:', result.description || telegramResponse.status);
            return sendJson(res, 502, { success: false, error: 'Telegram delivery failed' });
        }
        return sendJson(res, 200, { success: true });
    } catch (error) {
        console.error('Telegram request error:', error);
        return sendJson(res, 502, { success: false, error: 'Unable to contact Telegram' });
    }
}
