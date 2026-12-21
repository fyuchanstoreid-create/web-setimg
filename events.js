/* ============================================================
   events.js - SISTEM EVENT OTOMATIS FaizCraftMC Marketplace
   Dekorasi web berubah sendiri sesuai tanggal. Hanya tampilan,
   tanpa teks ucapan, dan warna pink utama web TIDAK diubah.
   Gaya visual ada di events.css.

   TES TANPA MENUNGGU HARI H (tambahkan di URL):
     ?event=natal | tahunbaru | ramadhan | idulfitri | iduladha |
            halloween | valentine | kemerdekaan | off
     ?tanggal=2027-02-10   (pura-pura hari ini tanggal segitu)
   ============================================================ */
(function (root) {
    'use strict';

    /* ================= PENGATURAN ================= */

    // Ramadhan, Idul Fitri, Idul Adha dihitung otomatis dari kalender Hijriah
    // browser (patokan Arab Saudi). Pemerintah Indonesia kadang beda 1 hari.
    //   Kalau di Indonesia mulai 1 hari LEBIH TELAT -> isi -1
    //   Kalau 1 hari LEBIH CEPAT -> isi 1
    var HIJRI_OFFSET = 0;

    // Cara paling pasti: tulis tanggal resmi. Format ['mulai','selesai'].
    // Contoh: ramadhan: [['2027-02-09', '2027-03-09']]
    var MANUAL = { ramadhan: [], idulfitri: [], iduladha: [] };

    // Urutan = prioritas kalau tanggal bentrok.
    // from/to = [bulan, tanggal]. Boleh lintas tahun (Tahun Baru: 28 Des - 2 Jan).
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

    var GOLD_FW = ['#ffd447', '#ff9f1c', '#ff4d6d', '#4cc9f0', '#c77dff', '#ffffff'];

    // layers = elemen latar (gaya di events.css) | strips = hiasan di bawah navbar
    // hang = [jenis, posisi kiri %, panjang tali px, warna]
    var FX = {
        natal: {
            layers: ['scene', 'aurora'], strips: ['w', 'a', 'b'],
            mode: 'fall', n: 44, chars: ['❄', '❅', '❆'], colors: ['#ffffff', '#dff3ff'], size: [9, 24],
            hang: [['bauble', 5, 24, '#e63946'], ['star', 14, 44], ['bauble', 86, 36, '#2ecc71'], ['bauble', 95, 22, '#f5b700']]
        },
        tahunbaru: {
            layers: ['scene'], strips: [''], bokeh: 9,
            mode: 'fall', n: 30, confetti: ['#f5b700', '#ff4d6d', '#4cc9f0', '#b5179e', '#ffffff'],
            fireworks: { palette: GOLD_FW, every: [800, 1500] },
            hang: [['star', 6, 30], ['bauble', 14, 44, '#f5b700'], ['bauble', 86, 40, '#c77dff'], ['star', 94, 28]]
        },
        ramadhan: {
            layers: ['scene', 'orb'], strips: [''],
            mode: 'twinkle', n: 36, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#f6d365', '#ffffff'], size: [8, 18],
            hang: [['lantern', 5, 28], ['crescent', 14, 46], ['crescent', 86, 44], ['lantern', 95, 30]]
        },
        idulfitri: {
            layers: ['scene', 'orb'], strips: [''],
            mode: 'twinkle', n: 34, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#ffd75e', '#9af0c4'], size: [8, 18],
            fireworks: { palette: ['#ffd75e', '#3ddc97', '#ffffff', '#ffb627'], every: [1800, 3000] },
            hang: [['lantern', 5, 28], ['crescent', 14, 46], ['crescent', 86, 44], ['lantern', 95, 30]]
        },
        iduladha: {
            layers: ['scene', 'orb'], strips: [''],
            mode: 'twinkle', n: 34, chars: ['✦', '✧', '★'], colors: ['#ffffff', '#ffe08a', '#9af0c4'], size: [8, 18],
            hang: [['crescent', 8, 34], ['lantern', 15, 28], ['lantern', 85, 30], ['crescent', 92, 40]]
        },
        halloween: {
            layers: ['scene', 'orb', 'fog'], strips: [''], bats: 4,
            mode: 'rise', n: 28, confetti: ['#ff9a2e', '#ff7a00', '#a855f7'], round: true,
            hang: [['spider', 6, 60], ['pumpkin', 15, 22], ['pumpkin', 85, 26], ['spider', 94, 48]]
        },
        valentine: {
            layers: [], strips: [''], bokeh: 10,
            mode: 'rise', n: 32, chars: ['♥', '❤', '♡'], colors: ['#ff4d8d', '#ff9ec4', '#ffffff'], size: [10, 28],
            hang: [['heart', 6, 30], ['heart', 15, 50], ['heart', 85, 46], ['heart', 94, 28]]
        },
        kemerdekaan: {
            layers: [], strips: [''],
            mode: 'fall', n: 40, confetti: ['#e11d2e', '#ffffff'],
            fireworks: { palette: ['#e11d2e', '#ff6b6b', '#ffffff', '#ffd1d1'], every: [1200, 2200] },
            hang: [['flag', 1, 0], ['flag', 95, 0]]
        }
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
    // (supaya tanggal Masehi tidak salah dibaca sebagai Hijriah).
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

    var api = { detect: detect };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof document === 'undefined') return;

    /* ================= GAMBAR HIASAN (SVG) ================= */

    var ART = {
        lantern: function () {
            return "<svg viewBox='0 0 28 46' width='28' height='46'><defs><linearGradient id='evLg' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffe08a'/><stop offset='1' stop-color='#d98a1a'/></linearGradient></defs>" +
                "<rect x='11' y='0' width='6' height='5' rx='1' fill='#b8741a'/><path d='M6 8h16l3 8-3 14H6L3 16z' fill='url(#evLg)' stroke='#8a5a12' stroke-width='1'/>" +
                "<path d='M14 8v22M9 9l-2 21M19 9l2 21' stroke='#8a5a12' stroke-width='.8' opacity='.6'/><ellipse cx='14' cy='19' rx='4' ry='7' fill='#fff6c9' opacity='.8'/>" +
                "<rect x='7' y='30' width='14' height='3' rx='1' fill='#b8741a'/><path d='M12 33l-1 8M14 33v10M16 33l1 8' stroke='#e8b04a' stroke-width='1'/></svg>";
        },
        crescent: function () {
            return "<svg viewBox='0 0 30 34' width='30' height='34'><defs><mask id='evCm'><rect width='30' height='34' fill='#fff'/><circle cx='21' cy='13' r='11' fill='#000'/></mask></defs>" +
                "<circle cx='14' cy='17' r='13' fill='#ffe08a' mask='url(#evCm)'/><path d='M24 8l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.5-2.5 1.5.6-2.8-2.1-1.9 2.8-.3z' fill='#fff'/></svg>";
        },
        star: function () {
            return "<svg viewBox='0 0 30 30' width='28' height='28'><path d='M15 2l3.9 8.3 9.1 1.1-6.7 6.2 1.8 9L15 22l-8.1 4.6 1.8-9L2 11.4l9.1-1.1z' fill='#ffd447' stroke='#e0a800' stroke-width='1'/></svg>";
        },
        bauble: function (c) {
            return "<svg viewBox='0 0 26 34' width='24' height='32'><rect x='10' y='0' width='6' height='5' rx='1' fill='#c9a24a'/><circle cx='13' cy='21' r='12' fill='" + c + "'/>" +
                "<circle cx='9' cy='16' r='4' fill='#fff' opacity='.35'/><path d='M3 21a10 10 0 0 0 20 0' stroke='#fff' stroke-opacity='.25' fill='none'/></svg>";
        },
        spider: function () {
            return "<svg viewBox='0 0 30 30' width='28' height='28'><path d='M9 16l-7-5M9 18l-8 1M9 20l-7 6M21 16l7-5M21 18l8 1M21 20l7 6' stroke='#3a2a52' stroke-width='1.6' fill='none' stroke-linecap='round'/>" +
                "<circle cx='15' cy='19' r='6' fill='#17101f' stroke='#6b4a96'/><circle cx='15' cy='11' r='4' fill='#17101f' stroke='#6b4a96'/><circle cx='13.5' cy='10.5' r='1' fill='#ff3b3b'/><circle cx='16.5' cy='10.5' r='1' fill='#ff3b3b'/></svg>";
        },
        pumpkin: function () {
            return "<svg viewBox='0 0 30 30' width='30' height='30'><ellipse cx='15' cy='17' rx='13' ry='11' fill='#ff7a00'/><path d='M15 6v22M9 7c-4 6-4 15 0 21M21 7c4 6 4 15 0 21' stroke='#c75400' fill='none'/>" +
                "<rect x='13' y='2' width='4' height='6' rx='1' fill='#3a7d2c'/><path d='M8 14h4l-2 4zM22 14h-4l2 4zM9 22q6 5 12 0l-2-2-2 1-2-1-2 1z' fill='#2b1200'/></svg>";
        },
        heart: function () {
            return "<svg viewBox='0 0 30 28' width='26' height='24'><path d='M15 26S2 17 2 9a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-13 17-13 17z' fill='#ff4d8d'/><path d='M8 8a4 4 0 0 1 4-2' stroke='#fff' stroke-opacity='.6' stroke-width='1.6' fill='none' stroke-linecap='round'/></svg>";
        },
        flag: function () {
            return "<svg viewBox='0 0 46 52' width='46' height='52'><rect x='2' y='0' width='2.5' height='52' rx='1' fill='#d8d8d8'/><circle cx='3.2' cy='1.5' r='2.2' fill='#ffd447'/>" +
                "<g style='transform-origin:4px 4px;animation:evWave 2.2s ease-in-out infinite alternate'><rect x='4.5' y='4' width='38' height='12' fill='#e11d2e'/><rect x='4.5' y='16' width='38' height='12' fill='#ffffff'/></g></svg>";
        },
        bat: function () {
            return "<svg viewBox='0 0 40 20' width='38' height='19'><path d='M20 8c-3-5-8-7-16-6 3 2 4 5 4 8 2-2 5-2 7 1 1-2 3-3 5-3s4 1 5 3c2-3 5-3 7-1 0-3 1-6 4-8-8-1-13 1-16 6z' fill='#2b1747' stroke='#a855f7' stroke-opacity='.7' stroke-width='.8'/></svg>";
        }
    };

    /* ================= TAMPILAN ================= */

    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
    function hidden(node) { node.setAttribute('aria-hidden', 'true'); return node; }
    function layer(cls) { var d = hidden(el('div', cls)); document.body.appendChild(d); return d; }

    function setNavHeight() {
        var nav = document.querySelector('.navbar');
        document.documentElement.style.setProperty('--ev-nav-h', (nav ? nav.offsetHeight : 70) + 'px');
    }

    function buildParticles(fx) {
        var back = document.getElementById('particles');
        if (back) back.textContent = ''; // buang partikel bawaan
        var front = layer('ev-front');
        var n = window.innerWidth < 600 ? Math.round(fx.n * 0.65) : fx.n;
        for (var i = 0; i < n; i++) {
            var z = rand(0.35, 1);                       // kedalaman: kecil = jauh
            var inFront = fx.mode !== 'twinkle' && Math.random() < 0.25;
            var box = inFront ? front : back;
            if (!box) continue;
            var p = el('span', 'ev-p ev-p-' + fx.mode);
            p.style.left = rand(0, 100) + '%';
            p.style.setProperty('--ev-sway', Math.round(rand(-40, 40)) + 'px');
            p.style.setProperty('--ev-op', (inFront ? 0.55 : 0.35 + 0.6 * z).toFixed(2));
            if (!inFront && z < 0.55) p.style.filter = 'blur(1.2px)';
            if (fx.chars) {
                p.textContent = pick(fx.chars);
                p.style.fontSize = Math.round(fx.size[0] + (fx.size[1] - fx.size[0]) * z) + 'px';
                p.style.color = pick(fx.colors);
            } else if (fx.round) {
                var s = Math.round(rand(3, 6) * (0.6 + z * 0.6)), c = pick(fx.confetti);
                p.style.width = p.style.height = s + 'px';
                p.style.background = c; p.style.borderRadius = '50%';
                p.style.boxShadow = '0 0 8px ' + c;
            } else {
                p.style.width = Math.round(rand(5, 9) * (0.7 + z * 0.3)) + 'px';
                p.style.height = Math.round(rand(8, 14) * (0.7 + z * 0.3)) + 'px';
                p.style.background = pick(fx.confetti);
            }
            if (fx.mode === 'twinkle') {
                p.style.top = rand(0, 100) + '%';
                p.style.animationDuration = rand(2.5, 6) + 's';
                p.style.animationDelay = '-' + rand(0, 6) + 's';
            } else {
                p.style.animationDuration = (18 - 9 * z + rand(0, 3)) + 's';
                p.style.animationDelay = '-' + rand(0, 18) + 's';
            }
            box.appendChild(p);
        }
    }

    function buildBokeh(n) {
        for (var i = 0; i < n; i++) {
            var b = hidden(el('span', 'ev-bokeh')), s = Math.round(rand(50, 130));
            b.style.width = b.style.height = s + 'px';
            b.style.left = rand(0, 95) + '%'; b.style.top = rand(0, 90) + '%';
            b.style.animationDuration = rand(10, 20) + 's';
            b.style.animationDelay = '-' + rand(0, 20) + 's';
            document.body.appendChild(b);
        }
    }

    function buildBats(n) {
        for (var i = 0; i < n; i++) {
            var fly = hidden(el('div', 'ev-bat')), bob = el('span', 'ev-bat-in');
            fly.style.top = rand(12, 55) + 'vh';
            fly.style.animationDuration = rand(14, 26) + 's';
            fly.style.animationDelay = '-' + rand(0, 24) + 's';
            fly.style.transform = 'scale(' + rand(0.7, 1.2).toFixed(2) + ')';
            bob.style.animationDelay = '-' + rand(0, 3) + 's';
            bob.innerHTML = ART.bat();
            fly.appendChild(bob);
            document.body.appendChild(fly);
        }
    }

    function buildHang(items) {
        if (!items || !items.length) return;
        var wrap = hidden(el('div', 'ev-hang'));
        items.forEach(function (it, i) {
            var h = el('div', 'ev-hang-item t-' + it[0]);
            h.style.left = it[1] + '%';
            h.style.setProperty('--ev-len', it[2] + 'px');
            h.style.animationDelay = '-' + (i * 0.7) + 's';
            h.innerHTML = ART[it[0]](it[3]);   // SVG statis dari ART di atas
            wrap.appendChild(h);
        });
        document.body.appendChild(wrap);
    }

    // Kembang api: roket naik, meledak (bola / cincin), percikan berjejak
    function fireworks(cfg) {
        var c = hidden(el('canvas', 'ev-fireworks'));
        var ctx = c.getContext && c.getContext('2d');
        if (!ctx) return;
        document.body.appendChild(c);
        var W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
        var rockets = [], sparks = [], next = 0, G = 0.12;
        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            c.width = W * dpr; c.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function launch() {
            var h = rand(0.35, 0.7) * H;
            rockets.push({ x: rand(0.12, 0.88) * W, y: H, vx: rand(-0.5, 0.5), vy: -Math.sqrt(2 * G * h), col: pick(cfg.palette) });
        }
        function burst(r) {
            var n = W < 600 ? 40 : 70, ring = Math.random() < 0.4, col2 = pick(cfg.palette);
            for (var i = 0; i < n; i++) {
                var a = Math.PI * 2 * i / n, s = ring ? 3 : rand(0.8, 3.8);
                sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1,
                              decay: rand(0.010, 0.018), col: (!ring && i % 3 === 0) ? col2 : r.col, size: rand(1.2, 2.2) });
            }
        }
        function tick(t) {
            requestAnimationFrame(tick);
            if (document.hidden) return;
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'lighter';
            if (t > next) { launch(); next = t + rand(cfg.every[0], cfg.every[1]); }
            var i, p;
            for (i = rockets.length - 1; i >= 0; i--) {
                p = rockets[i];
                p.x += p.vx; p.y += p.vy; p.vy += G;
                sparks.push({ x: p.x, y: p.y, vx: rand(-0.2, 0.2), vy: rand(0, 0.4), life: 0.5, decay: 0.05, col: '#ffe9b0', size: 1.3 });
                if (p.vy >= -0.4) { burst(p); rockets.splice(i, 1); }
            }
            for (i = sparks.length - 1; i >= 0; i--) {
                p = sparks[i];
                p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035;
                p.x += p.vx; p.y += p.vy; p.life -= p.decay;
                if (p.life <= 0) { sparks.splice(i, 1); continue; }
                ctx.globalAlpha = Math.max(p.life, 0);
                ctx.fillStyle = p.col;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
        resize();
        window.addEventListener('resize', resize);
        requestAnimationFrame(tick);
    }

    function apply(ev) {
        var fx = FX[ev.id], html = document.documentElement;
        html.classList.add('ev-on', 'ev-' + ev.id);
        setNavHeight();
        window.addEventListener('resize', setNavHeight);

        fx.layers.forEach(function (n) { layer('ev-layer ev-' + n); });
        fx.strips.forEach(function (s) { layer('ev-strip' + (s ? ' s-' + s : '')); });
        buildHang(fx.hang);

        var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (calm) { html.classList.add('ev-calm'); return; }
        buildParticles(fx);
        if (fx.bokeh) buildBokeh(fx.bokeh);
        if (fx.bats) buildBats(fx.bats);
        if (fx.fireworks) fireworks(fx.fireworks);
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
        if (ev) apply(ev);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})(this);
