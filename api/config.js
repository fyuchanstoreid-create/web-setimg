// api/config.js
// Hanya mengirim konfigurasi Firebase yang memang dibutuhkan browser.
// Token Telegram dan kredensial admin tidak boleh dikirim ke frontend.

export default function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const firebase = {
        apiKey: process.env.FIREBASE_API_KEY || "AIzaSyDxPsQio4A9LF7bCv5nWj10Et8_ekAsqis",
        authDomain: process.env.FIREBASE_AUTH_DOMAIN || "faizcraftmc-acc42.firebaseapp.com",
        databaseURL: process.env.FIREBASE_DATABASE_URL || "https://faizcraftmc-acc42-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: process.env.FIREBASE_PROJECT_ID || "faizcraftmc-acc42",
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "faizcraftmc-acc42.firebasestorage.app",
        messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "486094594414",
        appId: process.env.FIREBASE_APP_ID || "1:486094594414:web:181b2d433a4fb9759be17f"
    };

    return res.status(200).json({ firebase });
}
