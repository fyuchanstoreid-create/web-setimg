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

    // layers  = elemen latar (gaya di events.css) | strips = hiasan di bawah navbar
    // hang    = [jenis, posisi kiri %, panjang tali px, warna]
    // meteors = jumlah bintang jatuh | glow = partikel bercahaya
    var FX = {
        natal: {
            layers: ['scene', 'aurora'], strips: ['w', 'a', 'b'], meteors: 2, sleigh: true,
            mode: 'fall', n: 44, glow: true, chars: ['❄', '❅', '❆'], colors: ['#ffffff', '#dff3ff'], size: [9, 24],
            hang: [['bell', 5, 26], ['star', 14, 44], ['wreath', 86, 34], ['bauble', 95, 22, '#e63946']]
        },
        tahunbaru: {
            layers: ['scene'], strips: [''], bokeh: 9,
            mode: 'fall', n: 30, confetti: ['#f5b700', '#ff4d6d', '#4cc9f0', '#b5179e', '#ffffff'],
            fireworks: { palette: GOLD_FW, every: [800, 1500] },
            hang: [['star', 6, 30], ['bauble', 14, 44, '#f5b700'], ['bauble', 86, 40, '#c77dff'], ['star', 94, 28]]
        },
        ramadhan: {
            layers: ['pattern', 'scene', 'orb'], strips: [''], meteors: 3,
            mode: 'twinkle', n: 36, glow: true, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#f6d365', '#ffffff'], size: [8, 18],
            hang: [['lantern', 5, 28], ['crescent', 14, 46], ['crescent', 86, 44], ['lantern', 95, 30]]
        },
        idulfitri: {
            layers: ['pattern', 'scene', 'orb'], strips: [''], meteors: 2,
            mode: 'twinkle', n: 34, glow: true, chars: ['✦', '✧', '★'], colors: ['#ffe9a0', '#ffd75e', '#9af0c4'], size: [8, 18],
            fireworks: { palette: ['#ffd75e', '#3ddc97', '#ffffff', '#ffb627'], every: [1800, 3000] },
            hang: [['lantern', 5, 28], ['crescent', 14, 46], ['crescent', 86, 44], ['lantern', 95, 30]]
        },
        iduladha: {
            layers: ['pattern', 'scene', 'orb'], strips: [''], meteors: 3,
            mode: 'twinkle', n: 34, glow: true, chars: ['✦', '✧', '★'], colors: ['#ffffff', '#ffe08a', '#9af0c4'], size: [8, 18],
            hang: [['crescent', 8, 34], ['lantern', 15, 28], ['lantern', 85, 30], ['crescent', 92, 40]]
        },
        halloween: {
            layers: ['scene', 'orb', 'fog'], strips: [''], bats: 4,
            mode: 'rise', n: 28, confetti: ['#ff9a2e', '#ff7a00', '#a855f7'], round: true,
            hang: [['spider', 6, 60], ['pumpkin', 15, 22], ['ghost', 85, 34], ['spider', 94, 48]]
        },
        valentine: {
            layers: ['bloom'], strips: [''], bokeh: 10,
            mode: 'rise', n: 32, glow: true, chars: ['♥', '❤', '♡'], colors: ['#ff4d8d', '#ff9ec4', '#ffffff'], size: [10, 28],
            hang: [['heart', 6, 30], ['heart', 15, 50], ['heart', 85, 46], ['heart', 94, 28]]
        },
        kemerdekaan: {
            layers: ['scene'], strips: [''], bokeh: 6,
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

    var NOANIM = false, uidN = 0;
    function uid(p) { return p + (++uidN); }

    var ART = {
        lantern: function () {
            var g = uid('evLg'), l = uid('evLl');
            return "<svg viewBox='0 0 30 52' width='30' height='52'><defs>" +
                "<linearGradient id='" + g + "' x1='0' x2='1'><stop offset='0' stop-color='#b8741a'/><stop offset='.5' stop-color='#ffe08a'/><stop offset='1' stop-color='#b8741a'/></linearGradient>" +
                "<radialGradient id='" + l + "' cx='.5' cy='.5' r='.55'><stop offset='0' stop-color='#fffbe6'/><stop offset='.6' stop-color='#ffd36b'/><stop offset='1' stop-color='#f0a020'/></radialGradient></defs>" +
                "<circle cx='15' cy='2.6' r='2.2' fill='none' stroke='#c9902a' stroke-width='1.2'/>" +
                "<path d='M9 9.4Q15 2.6 21 9.4Z' fill='url(#" + g + ")' stroke='#8a5a12' stroke-width='.8'/><rect x='8' y='9.4' width='14' height='2.4' rx='1.2' fill='#b8741a'/>" +
                "<path d='M9 11.8h12l3.2 9-3.2 12H9L5.8 20.8z' fill='url(#" + l + ")' stroke='#8a5a12' stroke-width='.9'/>" +
                "<path d='M15 11.8v21M12 11.8Q6.6 21 12 32.8M18 11.8Q23.4 21 18 32.8M6.4 21h17.200' stroke='#a9690f' stroke-width='.8' fill='none' opacity='.75'/>" +
                "<rect x='8' y='32.8' width='14' height='2.6' rx='1.3' fill='#b8741a'/>" +
                "<path d='M15 35.4v2.600M15 38l-2.600 8.200M15 38v10M15 38l2.600 8.200' stroke='#e8b04a' stroke-width='1.1' stroke-linecap='round'/></svg>";
        },
        crescent: function () {
            var m = uid('evCm'), g = uid('evCg');
            return "<svg viewBox='0 0 34 38' width='32' height='36'><defs><mask id='" + m + "'><rect width='34' height='38' fill='#fff'/><circle cx='23' cy='15' r='12' fill='#000'/></mask>" +
                "<linearGradient id='" + g + "' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff2b8'/><stop offset='1' stop-color='#f0b429'/></linearGradient></defs>" +
                "<circle cx='15' cy='19' r='14' fill='url(#" + g + ")' mask='url(#" + m + ")'/>" +
                "<path d='M26 8.500l1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.500-1.500-2.500 1.500.6-2.800-2.100-1.900 2.800-.3z' fill='#fff'/></svg>";
        },
        star: function () {
            var g = uid('evSg');
            return "<svg viewBox='0 0 30 30' width='28' height='28'><defs><linearGradient id='" + g + "' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff3a6'/><stop offset='1' stop-color='#ffa800'/></linearGradient></defs>" +
                "<path d='M15 2l3.900 8.300 9.100 1.100-6.700 6.200 1.800 9L15 22l-8.100 4.600 1.800-9L2 11.400l9.100-1.100z' fill='url(#" + g + ")' stroke='#e0a800' stroke-width='.8' stroke-linejoin='round'/>" +
                "<path d='M15 2L18.900 10.300 28 11.400 21.300 17.600 23.100 26.600 15 22z' fill='#b36b00' opacity='.16'/>" +
                "<path d='M12 9l3-5' stroke='#fff' stroke-opacity='.8' stroke-width='1.200' stroke-linecap='round'/></svg>";
        },
        bauble: function (c) {
            var h = uid('evBh');
            return "<svg viewBox='0 0 26 36' width='24' height='33'><defs><radialGradient id='" + h + "' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#fff' stop-opacity='.6'/><stop offset='.45' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.38'/></radialGradient></defs>" +
                "<circle cx='13' cy='2.600' r='1.800' fill='none' stroke='#c9a24a' stroke-width='1'/><rect x='10' y='3.600' width='6' height='5' rx='1' fill='#d9b45a'/>" +
                "<circle cx='13' cy='22' r='12' fill='" + c + "'/><path d='M2.600 19Q13 26 23.400 19' stroke='#fff' stroke-opacity='.5' stroke-width='2.200' fill='none'/>" +
                "<circle cx='7.500' cy='26' r='1' fill='#fff' fill-opacity='.5'/><circle cx='13' cy='29' r='1' fill='#fff' fill-opacity='.5'/><circle cx='18.500' cy='26' r='1' fill='#fff' fill-opacity='.5'/>" +
                "<circle cx='13' cy='22' r='12' fill='url(#" + h + ")'/></svg>";
        },
        bell: function () {
            var g = uid('evBg');
            return "<svg viewBox='0 0 28 36' width='26' height='34'><defs><linearGradient id='" + g + "' x1='0' x2='1'><stop offset='0' stop-color='#c98a14'/><stop offset='.45' stop-color='#ffe28a'/><stop offset='1' stop-color='#c98a14'/></linearGradient></defs>" +
                "<path d='M14 4c-4.400 0-7 3.200-7 8v6c0 3-1.800 4.600-3.200 6.200h20.400C22.800 22.600 21 21 21 18v-6c0-4.800-2.600-8-7-8z' fill='url(#" + g + ")' stroke='#9a6a10' stroke-width='.8'/>" +
                "<rect x='3' y='24' width='22' height='2.600' rx='1.300' fill='#d99a1c'/><circle cx='14' cy='30' r='2.600' fill='#c98a14'/>" +
                "<path d='M10 11c.5-2.600 2-4 4-4.400' stroke='#fff' stroke-opacity='.65' stroke-width='1.300' fill='none' stroke-linecap='round'/>" +
                "<path d='M14 5L9 2v6zM14 5l5-3v6z' fill='#e63946'/><circle cx='14' cy='5' r='1.600' fill='#c92a38'/></svg>";
        },
        spider: function () {
            return "<svg viewBox='0 0 30 30' width='28' height='28'><path d='M9 16l-7-5M9 18l-8 1M9 20l-7 6M21 16l7-5M21 18l8 1M21 20l7 6' stroke='#3a2a52' stroke-width='1.6' fill='none' stroke-linecap='round'/>" +
                "<circle cx='15' cy='19' r='6' fill='#17101f' stroke='#6b4a96'/><circle cx='15' cy='11' r='4' fill='#17101f' stroke='#6b4a96'/><circle cx='13.5' cy='10.5' r='1' fill='#ff3b3b'/><circle cx='16.5' cy='10.5' r='1' fill='#ff3b3b'/></svg>";
        },
        pumpkin: function () {
            var g = uid('evPg');
            return "<svg viewBox='0 0 30 30' width='32' height='32'><defs><radialGradient id='" + g + "' cx='.4' cy='.35' r='.8'><stop offset='0' stop-color='#ffa133'/><stop offset='1' stop-color='#d95f00'/></radialGradient></defs>" +
                "<ellipse cx='15' cy='17' rx='13' ry='11' fill='url(#" + g + ")'/><path d='M15 6v22M9 7c-4 6-4 15 0 21M21 7c4 6 4 15 0 21' stroke='#b04500' stroke-opacity='.7' fill='none'/>" +
                "<rect x='13' y='2' width='4' height='6' rx='1' fill='#3a7d2c'/><path d='M8 14h4l-2 4zM22 14h-4l2 4zM9 22q6 5 12 0l-2-2-2 1-2-1z' fill='#ffe27a'/></svg>";
        },
        ghost: function () {
            return "<svg viewBox='0 0 30 36' width='28' height='34'><path d='M15 2C8 2 4 7.500 4 14v18l3.500-3.500L11 32l4-3.500L19 32l3.500-3.500L26 32V14C26 7.500 22 2 15 2z' fill='#f3eefc' fill-opacity='.93'/>" +
                "<ellipse cx='11.500' cy='14' rx='2' ry='3' fill='#2b1747'/><ellipse cx='18.500' cy='14' rx='2' ry='3' fill='#2b1747'/><ellipse cx='15' cy='21' rx='2.600' ry='3.200' fill='#2b1747'/>" +
                "<circle cx='7.800' cy='18.500' r='1.600' fill='#ffb3d1' fill-opacity='.65'/><circle cx='22.200' cy='18.500' r='1.600' fill='#ffb3d1' fill-opacity='.65'/></svg>";
        },
        heart: function () {
            var g = uid('evHg');
            return "<svg viewBox='0 0 30 28' width='26' height='24'><defs><linearGradient id='" + g + "' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ff8fb5'/><stop offset='1' stop-color='#e0245e'/></linearGradient></defs>" +
                "<path d='M15 26S2 17 2 9a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-13 17-13 17z' fill='url(#" + g + ")'/><path d='M8 8a4 4 0 0 1 4-2' stroke='#fff' stroke-opacity='.7' stroke-width='1.600' fill='none' stroke-linecap='round'/></svg>";
        },
        // Bendera: kain bergelombang sungguhan (bentuk berubah), tiang tetap
        flag: function () {
            function stripe(yT, yB, p) {
                return 'M4.5 ' + yT + ' Q14.4 ' + (yT - p) + ' 24.25 ' + yT + ' Q34.1 ' + (yT + p) + ' 44 ' + yT +
                       ' L44 ' + yB + ' Q34.1 ' + (yB + p) + ' 24.25 ' + yB + ' Q14.4 ' + (yB - p) + ' 4.5 ' + yB + ' Z';
            }
            function wave(yT, yB) {
                if (NOANIM) return '';
                return "<animate attributeName='d' dur='2.4s' repeatCount='indefinite' calcMode='spline' keyTimes='0;.5;1' keySplines='.4 0 .6 1;.4 0 .6 1' values='" +
                    stripe(yT, yB, 2.4) + ';' + stripe(yT, yB, -2.4) + ';' + stripe(yT, yB, 2.4) + "'/>";
            }
            return "<svg viewBox='0 0 46 56' width='46' height='56'><rect x='2' y='0' width='2.5' height='56' rx='1.200' fill='#d8d8d8'/><circle cx='3.200' cy='1.800' r='2.400' fill='#ffd447'/>" +
                "<path d='" + stripe(4, 16, 2.4) + "' fill='#e11d2e'>" + wave(4, 16) + "</path>" +
                "<path d='" + stripe(16, 28, 2.4) + "' fill='#ffffff'>" + wave(16, 28) + "</path></svg>";
        },
        wreath: function () {
            var dots = '';
            [[17, 6, 0], [26.5, 10, 0], [28, 21, 0], [20, 27, 0], [8, 24, 0], [6.5, 12, 0]].forEach(function (b) {
                dots += "<circle cx='" + b[0] + "' cy='" + b[1] + "' r='1.6' fill='#e63946'/>";
            });
            return "<svg viewBox='0 0 34 38' width='32' height='36'>" +
                "<circle cx='17' cy='16' r='11' fill='none' stroke='#165c30' stroke-width='7'/>" +
                "<circle cx='17' cy='16' r='11' fill='none' stroke='#2fae5c' stroke-width='3.200' stroke-dasharray='3 2.200'/>" + dots +
                "<path d='M17 28l-6 7 2-8zM17 28l6 7-2-8z' fill='#c92a38'/><path d='M17 27c-5-4-8-1-6 1.500zM17 27c5-4 8-1 6 1.500z' fill='#e63946'/><circle cx='17' cy='27.500' r='1.800' fill='#a81f2c'/></svg>";
        },
        sleigh: function () {
            function deer(cx, lead) {
                return "<ellipse cx='" + cx + "' cy='27' rx='11' ry='5' fill='#9a6330'/>" +
                    "<path d='M" + (cx + 8) + ' 24l5-7M' + (cx - 11) + " 25l-3 2' stroke='#9a6330' stroke-width='3.500' stroke-linecap='round' fill='none'/>" +
                    "<circle cx='" + (cx + 14) + "' cy='17' r='3.600' fill='#a8693a'/>" +
                    "<path d='M" + (cx + 13) + ' 14l-1-6m1 3l-3-2M' + (cx + 16) + " 14l1-6m-1 3l3-2' stroke='#e0bb7a' stroke-width='1' fill='none' stroke-linecap='round'/>" +
                    "<path d='M" + (cx - 7) + ' 31l-5 7M' + (cx - 4) + ' 31l3 8M' + (cx + 5) + ' 31l5 6M' + (cx + 8) + " 31l-2 8' stroke='#7a4a20' stroke-width='1.800' stroke-linecap='round' fill='none'/>" +
                    (lead ? "<circle cx='" + (cx + 17.600) + "' cy='18.500' r='4' fill='#ff3030' opacity='.35'/><circle cx='" + (cx + 17.600) + "' cy='18.500' r='1.700' fill='#ff3b3b'/>" : '');
            }
            return "<svg viewBox='0 0 150 48' width='150' height='48'>" +
                "<path d='M42 29L78 27M78 27L112 27' stroke='#c9a24a' stroke-width='.9' fill='none'/>" +
                deer(78, false) + deer(112, true) +
                "<path d='M4 41q20 4 40 0M4 41q-4-4 0-9' stroke='#e8c25a' stroke-width='2' fill='none' stroke-linecap='round'/>" +
                "<path d='M8 24h34q0 12-8 14H16q-8-2-8-14z' fill='#d62839'/><path d='M8 24h34' stroke='#ffd447' stroke-width='1.600'/>" +
                "<path d='M17 24q3-9 12 0z' fill='#e63946'/><circle cx='25' cy='17.500' r='4.300' fill='#ffd9b3'/><circle cx='25' cy='20.500' r='2.800' fill='#fff'/>" +
                "<path d='M20.500 16q5-9 11-1z' fill='#e63946'/><circle cx='32' cy='14.500' r='1.700' fill='#fff'/>" +
                "<rect x='30' y='29' width='9' height='7' rx='1' fill='#2ecc71'/><path d='M34.500 29v7M30 32.500h9' stroke='#ffd447' stroke-width='1'/></svg>";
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
                if (fx.glow) p.style.textShadow = '0 0 ' + Math.round(4 + 8 * z) + 'px ' + p.style.color;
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

    // Bintang jatuh: lewat sesekali, lintasannya diacak lagi tiap putaran
    function buildMeteors(n) {
        function place(m) {
            m.style.left = rand(40, 105) + '%';
            m.style.top = rand(1, 34) + 'vh';
        }
        for (var i = 0; i < n; i++) {
            var m = hidden(el('span', 'ev-meteor'));
            place(m);
            m.style.animationDuration = rand(12, 22) + 's';
            m.style.animationDelay = '-' + rand(0, 18) + 's';
            m.addEventListener('animationiteration', (function (node) { return function () { place(node); }; })(m));
            document.body.appendChild(m);
        }
    }

    // Kereta Santa: melintas sesekali, tinggi lintasan diacak lagi tiap putaran
    function buildSleigh() {
        var s = hidden(el('div', 'ev-sleigh')), inner = el('span', 'ev-sleigh-in');
        function place() { s.style.top = rand(9, 26) + 'vh'; }
        place();
        s.style.animationDelay = '-47s';                     // muncul pertama kali sekitar 5 detik setelah halaman dibuka
        s.addEventListener('animationiteration', place);
        inner.innerHTML = ART.sleigh();
        s.appendChild(inner);
        document.body.appendChild(s);
    }

    function buildHang(items) {
        if (!items || !items.length) return;
        var wrap = hidden(el('div', 'ev-hang'));
        items.forEach(function (it, i) {
            var h = el('div', 'ev-hang-item t-' + it[0]);
            h.style.left = it[1] + '%';
            h.style.setProperty('--ev-len', it[2] + 'px');
            h.style.animationDelay = '-' + (i * 0.7) + 's';
            h.style.setProperty('--ev-dur', rand(3.0, 4.6).toFixed(2) + 's');
            h.style.setProperty('--ev-ang', rand(4, 7.5).toFixed(1) + 'deg');
            h.innerHTML = ART[it[0]](it[3]);   // SVG statis dari ART di atas
            wrap.appendChild(h);
        });
        document.body.appendChild(wrap);
    }

    // Kembang api: roket naik, meledak (bola / cincin / willow / hati),
    // percikan berjejak, berkelip di ujung, dan kilatan cahaya saat meledak
    function fireworks(cfg) {
        var c = hidden(el('canvas', 'ev-fireworks'));
        var ctx = c.getContext && c.getContext('2d');
        if (!ctx) return;
        document.body.appendChild(c);
        var W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
        var rockets = [], sparks = [], flashes = [], next = 0, G = 0.12;
        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            c.width = W * dpr; c.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function launch() {
            var h = rand(0.35, 0.7) * H;
            rockets.push({ x: rand(0.12, 0.88) * W, y: H, vx: rand(-0.5, 0.5), vy: -Math.sqrt(2 * G * h), col: pick(cfg.palette) });
        }
        function spark(x, y, vx, vy, col, o) {
            o = o || {};
            sparks.push({ x: x, y: y, vx: vx, vy: vy, col: col, life: o.life || 1,
                          decay: o.decay || rand(0.010, 0.018), size: o.size || rand(1.2, 2.2),
                          g: o.g === undefined ? 0.035 : o.g, fr: o.fr || 0.985 });
        }
        function burst(r) {
            var n = W < 600 ? 40 : 72, roll = Math.random(), col2 = pick(cfg.palette), i, a, s;
            flashes.push({ x: r.x, y: r.y, life: 1, col: r.col });
            if (roll < 0.28) {                       // cincin
                for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; spark(r.x, r.y, Math.cos(a) * 3, Math.sin(a) * 3, r.col); }
            } else if (roll < 0.5) {                 // willow: jatuh pelan, jejak panjang
                for (i = 0; i < n; i++) {
                    a = Math.PI * 2 * i / n; s = rand(1.2, 2.8);
                    spark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, i % 2 ? '#ffd98a' : r.col,
                          { decay: rand(0.005, 0.009), g: 0.06, fr: 0.975, size: rand(1, 1.8) });
                }
            } else if (roll < 0.58) {                // hati (jarang)
                for (i = 0; i < n; i++) {
                    a = Math.PI * 2 * i / n;
                    spark(r.x, r.y, 0.17 * 16 * Math.pow(Math.sin(a), 3),
                          -0.17 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
                          r.col, { decay: 0.012, g: 0.02 });
                }
            } else {                                 // bola, sebagian warna kedua
                for (i = 0; i < n; i++) {
                    a = Math.PI * 2 * i / n; s = rand(0.8, 3.8);
                    spark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, i % 3 === 0 ? col2 : r.col);
                }
            }
        }
        function tick(t) {
            requestAnimationFrame(tick);
            if (document.hidden) return;
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'lighter';
            if (t > next) {
                launch();
                if (Math.random() < 0.3) launch();
                next = t + rand(cfg.every[0], cfg.every[1]);
            }
            var i, p, g;
            for (i = rockets.length - 1; i >= 0; i--) {
                p = rockets[i];
                p.x += p.vx; p.y += p.vy; p.vy += G;
                spark(p.x, p.y, rand(-0.2, 0.2), rand(0, 0.4), '#ffe9b0', { life: 0.5, decay: 0.05, size: 1.3 });
                if (p.vy >= -0.4) { burst(p); rockets.splice(i, 1); }
            }
            for (i = flashes.length - 1; i >= 0; i--) {
                p = flashes[i]; p.life -= 0.07;
                if (p.life <= 0) { flashes.splice(i, 1); continue; }
                g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 150);
                g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.globalAlpha = 0.22 * p.life;
                ctx.fillStyle = g;
                ctx.fillRect(p.x - 150, p.y - 150, 300, 300);
            }
            for (i = sparks.length - 1; i >= 0; i--) {
                p = sparks[i];
                p.vx *= p.fr; p.vy = p.vy * p.fr + p.g;
                p.x += p.vx; p.y += p.vy; p.life -= p.decay;
                if (p.life <= 0) { sparks.splice(i, 1); continue; }
                ctx.globalAlpha = Math.max(p.life, 0) * (p.life < 0.45 ? 0.5 + Math.random() * 0.5 : 1);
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
        var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        NOANIM = calm;
        html.classList.add('ev-on', 'ev-' + ev.id);
        setNavHeight();
        window.addEventListener('resize', setNavHeight);

        layer('ev-layer ev-vignette');                       // paling bawah: kedalaman & cahaya dari atas
        fx.layers.forEach(function (n) { layer('ev-layer ev-' + n); });
        fx.strips.forEach(function (s) { layer('ev-strip' + (s ? ' s-' + s : '')); });
        buildHang(fx.hang);
        // hiasan muncul pelan-pelan, bukan mendadak
        setTimeout(function () { html.classList.add('ev-ready'); }, 60);

        if (calm) { html.classList.add('ev-calm'); return; }
        buildParticles(fx);
        if (fx.bokeh) buildBokeh(fx.bokeh);
        if (fx.bats) buildBats(fx.bats);
        if (fx.meteors) buildMeteors(window.innerWidth < 600 ? 1 : fx.meteors);
        if (fx.sleigh) buildSleigh();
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
