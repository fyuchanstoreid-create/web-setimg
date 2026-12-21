/* ============================================================
   events.js - SISTEM EVENT OTOMATIS FaizCraftMC Marketplace
   Tema web berubah sendiri sesuai tanggal (Natal, Tahun Baru,
   Ramadhan, Idul Fitri, 17 Agustus). Tampilan ada di events.css.

   TES TANPA MENUNGGU HARI H (tambahkan di URL):
     ?event=natal | tahunbaru | ramadhan | idulfitri | kemerdekaan | off
     ?tanggal=2027-02-10   (pura-pura hari ini tanggal segitu)
   ============================================================ */
(function (root) {
    'use strict';

    /* ================= PENGATURAN ================= */

    // Ramadhan & Idul Fitri dihitung otomatis dari kalender Hijriah browser
    // (Umm al-Qura, patokan Arab Saudi). Pemerintah Indonesia kadang beda 1 hari.
    //   Kalau di Indonesia mulai 1 hari LEBIH TELAT -> isi -1
    //   Kalau 1 hari LEBIH CEPAT -> isi 1
    var HIJRI_OFFSET = 0;

    // Cara paling pasti: tulis tanggal resmi dari sidang isbat. Format ['mulai','selesai'].
    // Contoh: ramadhan: [['2027-02-09', '2027-03-09']]
    // Kalau tahun itu diisi di sini, perhitungan otomatis tidak dipakai untuk tahun tersebut.
    var MANUAL = {
        ramadhan: [],
        idulfitri: [],
        iduladha: []
    };

    // Urutan = prioritas kalau ada tanggal yang bentrok.
    // from/to = [bulan, tanggal]. Boleh lintas tahun (contoh Tahun Baru: 28 Des - 2 Jan).
    var EVENTS = [
        { id: 'idulfitri',   hijri: { month: 10, from: 1, to: 3 } },
        { id: 'iduladha',    hijri: { month: 12, from: 10, to: 12 } },
        { id: 'ramadhan',    hijri: { month: 9,  from: 1, to: 30 } },
        { id: 'kemerdekaan', from: [8, 10],  to: [8, 18] },
        { id: 'halloween',   from: [10, 28], to: [10, 31] },
        { id: 'valentine',   from: [2, 12],  to: [2, 14] },
        { id: 'natal',       from: [12, 20], to: [12, 27] },
        { id: 'tahunbaru',   from: [12, 28], to: [1, 2] }
    ];

    // Teks sapaan. c = { year, hijriYear }
    var TEXT = {
        natal: function (c) {
            return { title: '🎄 Selamat Natal ' + c.year, sub: 'Semoga damai dan sukacita menyertai kita semua.' };
        },
        tahunbaru: function (c) {
            return { title: '🎆 Selamat Tahun Baru ' + c.newYear, sub: 'Tahun baru, pack baru! Makin seru bareng FaizCraftMC.' };
        },
        ramadhan: function (c) {
            return { title: '🌙 Marhaban Ya Ramadhan' + (c.hijriYear ? ' ' + c.hijriYear + ' H' : ''), sub: 'Selamat menunaikan ibadah puasa.' };
        },
        idulfitri: function (c) {
            return { title: '🕌 Selamat Hari Raya Idul Fitri' + (c.hijriYear ? ' ' + c.hijriYear + ' H' : ''), sub: 'Taqabbalallahu minna wa minkum. Mohon maaf lahir dan batin.' };
        },
        iduladha: function (c) {
            return { title: '🕌 Selamat Hari Raya Idul Adha' + (c.hijriYear ? ' ' + c.hijriYear + ' H' : ''), sub: 'Semoga ibadah kurban kita diterima Allah SWT.' };
        },
        halloween: function () {
            return { title: '🎃 Happy Halloween!', sub: 'Hati-hati, banyak pack seram nongol malam ini.' };
        },
        valentine: function () {
            return { title: '💝 Happy Valentine\'s Day', sub: 'Download pack favorit bareng orang tersayang.' };
        },
        kemerdekaan: function (c) {
            return { title: 'Dirgahayu Republik Indonesia', sub: 'HUT RI ke-' + (c.year - 1945) + ' • Merdeka!' };
        }
    };

    // Efek partikel + hiasan gantung per event
    var FX = {
        natal:       { mode: 'fall',    n: 40, chars: ['❄', '❅', '❆'], colors: ['#ffffff', '#dff3ff'], size: [10, 22],
                       hang: [['🔔', 6, 26], ['⭐', 15, 44], ['⭐', 85, 40], ['🔔', 94, 28]] },
        tahunbaru:   { mode: 'fall',    n: 34, confetti: ['#f5b700', '#ff4d6d', '#4cc9f0', '#b5179e', '#ffffff'], fireworks: true,
                       hang: [['🎊', 6, 30], ['🎈', 94, 42]] },
        ramadhan:    { mode: 'twinkle', n: 34, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#f6d365', '#ffffff'], size: [8, 18],
                       hang: [['🏮', 6, 30], ['🌙', 15, 46], ['🌙', 85, 44], ['🏮', 94, 32]] },
        idulfitri:   { mode: 'twinkle', n: 34, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#ffd75e', '#9af0c4'], size: [8, 18],
                       hang: [['🏮', 6, 30], ['🌙', 15, 46], ['🌙', 85, 44], ['🏮', 94, 32]] },
        iduladha:    { mode: 'twinkle', n: 34, chars: ['✦', '✧', '★'], colors: ['#ffffff', '#ffe08a', '#9af0c4'], size: [8, 18],
                       hang: [['🌙', 8, 34], ['🏮', 15, 28], ['🏮', 85, 30], ['🌙', 92, 40]] },
        halloween:   { mode: 'fall',    n: 24, chars: ['🦇', '🎃', '👻'], colors: ['#ffffff'], size: [16, 28],
                       hang: [['🕸️', 5, 18], ['🎃', 15, 34], ['🦇', 85, 40], ['🕸️', 95, 18]] },
        valentine:   { mode: 'rise',    n: 32, chars: ['♥', '❤', '♡'], colors: ['#ff4d8d', '#ff9ec4', '#ffffff'], size: [10, 26],
                       hang: [['💝', 7, 30], ['💌', 93, 36]] },
        kemerdekaan: { mode: 'fall',    n: 40, confetti: ['#e11d2e', '#ffffff'], hang: [] }
    };

    /* ================= LOGIKA TANGGAL ================= */

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

    function inFixed(ev, d) {
        var v = (d.getMonth() + 1) * 100 + d.getDate();
        var f = ev.from[0] * 100 + ev.from[1];
        var t = ev.to[0] * 100 + ev.to[1];
        return f <= t ? (v >= f && v <= t) : (v >= f || v <= t);
    }

    // Tanggal Hijriah dari browser. Return null kalau browser tidak mendukung
    // (supaya tidak salah membaca tanggal Masehi sebagai Hijriah).
    function hijri(d) {
        try {
            var s = new Date(d.getFullYear(), d.getMonth(), d.getDate() + HIJRI_OFFSET, 12);
            var fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
            if (String(fmt.resolvedOptions().calendar).indexOf('islamic') === -1) return null;
            var o = {};
            fmt.formatToParts(s).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
            if (!o.year || o.year < 1300 || !o.month || !o.day) return null;
            return { d: o.day, m: o.month, y: o.year };
        } catch (e) { return null; }
    }

    // true / false kalau tahun ini diatur manual, null kalau pakai hitungan otomatis
    function manualState(id, d) {
        var list = MANUAL[id] || [], key = ymd(d), yr = String(d.getFullYear()), sameYear = false;
        for (var i = 0; i < list.length; i++) {
            if (key >= list[i][0] && key <= list[i][1]) return true;
            if (list[i][0].slice(0, 4) === yr || list[i][1].slice(0, 4) === yr) sameYear = true;
        }
        return sameYear ? false : null;
    }

    function isActive(ev, d) {
        if (ev.hijri) {
            var m = manualState(ev.id, d);
            if (m !== null) return m;
            var h = hijri(d);
            return !!h && h.m === ev.hijri.month && h.d >= ev.hijri.from && h.d <= ev.hijri.to;
        }
        return inFixed(ev, d);
    }

    function detect(d) {
        for (var i = 0; i < EVENTS.length; i++) {
            if (isActive(EVENTS[i], d)) return EVENTS[i];
        }
        return null;
    }

    function context(d) {
        var h = hijri(d);
        return {
            year: d.getFullYear(),
            newYear: d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(),
            hijriYear: h ? h.y : null
        };
    }

    var api = { detect: detect, context: context, text: function (id, d) { return TEXT[id](context(d)); } };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof document === 'undefined') return;

    /* ================= TAMPILAN ================= */

    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

    function setNavHeight() {
        var nav = document.querySelector('.navbar');
        document.documentElement.style.setProperty('--ev-nav-h', (nav ? nav.offsetHeight : 70) + 'px');
    }

    function buildParticles(fx) {
        var box = document.getElementById('particles');
        if (!box) return;
        box.textContent = ''; // buang partikel merah bawaan
        var n = window.innerWidth < 600 ? Math.round(fx.n * 0.65) : fx.n;
        for (var i = 0; i < n; i++) {
            var p = el('span', 'ev-p ev-p-' + fx.mode);
            p.style.left = rand(0, 100) + '%';
            p.style.setProperty('--ev-sway', Math.round(rand(-40, 40)) + 'px');
            if (fx.chars) {
                p.textContent = pick(fx.chars);
                p.style.fontSize = Math.round(rand(fx.size[0], fx.size[1])) + 'px';
                p.style.color = pick(fx.colors);
            } else {
                p.style.width = Math.round(rand(5, 9)) + 'px';
                p.style.height = Math.round(rand(8, 14)) + 'px';
                p.style.background = pick(fx.confetti);
            }
            if (fx.mode === 'twinkle') {
                p.style.top = rand(0, 100) + '%';
                p.style.animationDuration = rand(2.5, 6) + 's';
                p.style.animationDelay = '-' + rand(0, 6) + 's';
            } else {
                p.style.animationDuration = rand(9, 18) + 's';
                p.style.animationDelay = '-' + rand(0, 16) + 's';
            }
            box.appendChild(p);
        }
    }

    function buildHang(items) {
        if (!items || !items.length) return;
        var wrap = el('div', 'ev-hang');
        wrap.setAttribute('aria-hidden', 'true');
        items.forEach(function (it, i) {
            var h = el('div', 'ev-hang-item');
            h.style.left = it[1] + '%';
            h.style.setProperty('--ev-len', it[2] + 'px');
            h.style.animationDelay = '-' + (i * 0.7) + 's';
            h.textContent = it[0];
            wrap.appendChild(h);
        });
        document.body.appendChild(wrap);
    }

    function fireworks() {
        var c = el('canvas', 'ev-fireworks');
        c.setAttribute('aria-hidden', 'true');
        var ctx = c.getContext && c.getContext('2d');
        if (!ctx) return;
        document.body.appendChild(c);
        var W, H, dpr = Math.min(window.devicePixelRatio || 1, 2), sparks = [], next = 0;
        var colors = ['#ffd447', '#ff4d6d', '#4cc9f0', '#c77dff', '#ffffff', '#7CFFB2'];
        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            c.width = W * dpr; c.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function burst() {
            var x = rand(0.15, 0.85) * W, y = rand(0.1, 0.45) * H, col = pick(colors), n = W < 600 ? 34 : 56;
            for (var i = 0; i < n; i++) {
                var a = Math.PI * 2 * i / n, s = rand(1.2, 3.4);
                sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: col });
            }
        }
        function tick(t) {
            requestAnimationFrame(tick);
            if (document.hidden) return;
            ctx.clearRect(0, 0, W, H);
            if (t > next) { burst(); next = t + rand(900, 1800); }
            for (var i = sparks.length - 1; i >= 0; i--) {
                var p = sparks[i];
                p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.04;
                p.x += p.vx; p.y += p.vy; p.life -= 0.014;
                if (p.life <= 0) { sparks.splice(i, 1); continue; }
                ctx.globalAlpha = p.life; ctx.fillStyle = p.col;
                ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
        resize();
        window.addEventListener('resize', resize);
        requestAnimationFrame(tick);
    }

    function buildBadge(t) {
        var host = document.querySelector('.hero-content');
        if (!host) return;
        var b = el('div', 'ev-badge');
        var a = el('span', 'ev-badge-title'); a.textContent = t.title;
        var s = el('span', 'ev-badge-sub'); s.textContent = t.sub;
        b.appendChild(a); b.appendChild(s);
        host.insertBefore(b, host.firstChild);
    }

    function showToast(id, t, d) {
        var key = 'fcmc_ev_' + id + '_' + ymd(d);
        try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { /* abaikan */ }
        var box = el('div', 'ev-toast');
        box.setAttribute('role', 'status');
        var a = el('strong'); a.textContent = t.title;
        var s = el('span'); s.textContent = t.sub;
        box.appendChild(a); box.appendChild(s);
        function close() { box.classList.remove('show'); setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 500); }
        box.addEventListener('click', close);
        document.body.appendChild(box);
        setTimeout(function () { box.classList.add('show'); }, 600);
        setTimeout(close, 8000);
    }

    function apply(ev, d) {
        var id = ev.id, fx = FX[id], t = TEXT[id](context(d));
        var html = document.documentElement;
        html.classList.add('ev-on', 'ev-' + id);
        setNavHeight();
        window.addEventListener('resize', setNavHeight);

        var strip = el('div', 'ev-strip');
        strip.setAttribute('aria-hidden', 'true');
        document.body.appendChild(strip);

        buildBadge(t);
        showToast(id, t, d);

        var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (calm) { html.classList.add('ev-calm'); return; }
        buildParticles(fx);
        buildHang(fx.hang);
        if (fx.fireworks) fireworks();
    }

    function init() {
        var d = new Date(), forced = null;
        try {
            var q = new URLSearchParams(window.location.search);
            var tg = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q.get('tanggal') || '');
            if (tg) d = new Date(+tg[1], +tg[2] - 1, +tg[3], 12);
            forced = q.get('event');
        } catch (e) { /* abaikan */ }

        if (forced === 'off') return;
        var ev = null;
        if (forced) EVENTS.forEach(function (e) { if (e.id === forced) ev = e; });
        if (!ev) ev = detect(d);
        if (ev) apply(ev, d);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})(this);
