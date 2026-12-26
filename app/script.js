/* ==========================================================================
   V1 Finance — Complete Application Logic (localStorage + SVG Neon Charts)
   Zero external dependencies, runs cleanly on Android browsers & desktop
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'v1_finance_neon_v1';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const CATEGORIES = {
    expense: [
      { id: 'makanan', name: 'Makanan & Minuman', emoji: '🍜', color: '#ff5ca8' },
      { id: 'transportasi', name: 'Transportasi', emoji: '🛵', color: '#c084fc' },
      { id: 'tagihan', name: 'Tagihan & Kuota', emoji: '⚡', color: '#f472b6' },
      { id: 'belanja', name: 'Belanja', emoji: '🛍️', color: '#a855f7' },
      { id: 'hiburan', name: 'Hiburan', emoji: '🎮', color: '#e879f9' },
      { id: 'kesehatan', name: 'Kesehatan', emoji: '💊', color: '#818cf8' },
      { id: 'pendidikan', name: 'Pendidikan', emoji: '📚', color: '#d946ef' },
      { id: 'tabungan', name: 'Setoran Target', emoji: '🎯', color: '#9333ea' },
      { id: 'lainnya_keluar', name: 'Lainnya', emoji: '📦', color: '#94a3b8' }
    ],
    income: [
      { id: 'gaji', name: 'Gaji', emoji: '💼', color: '#a855f7' },
      { id: 'freelance', name: 'Freelance', emoji: '💻', color: '#c084fc' },
      { id: 'bonus', name: 'Bonus', emoji: '🎁', color: '#e879f9' },
      { id: 'investasi', name: 'Investasi', emoji: '📈', color: '#8b5cf6' },
      { id: 'usaha', name: 'Usaha', emoji: '🏪', color: '#f472b6' },
      { id: 'lainnya_masuk', name: 'Lainnya', emoji: '💰', color: '#d8b4fe' }
    ]
  };

  const VIEW_SUBTITLES = {
    home: 'Dashboard Keuangan',
    transactions: 'Daftar Transaksi',
    stats: 'Grafik Statistik',
    goals: 'Target Tabungan'
  };

  const ICON_EYE = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>';
  const ICON_EYE_OFF = '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="m1 1 22 22"/>';
  const SVG_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const SVG_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';

  // Utilities
  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function dateOffset(monthOffset, day) {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, maxDay));
    return toISODate(d);
  }

  function monthKeyOf(year, monthIdx) {
    return year + '-' + pad2(monthIdx + 1);
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRpRaw(num) {
    const n = Math.round(Number(num) || 0);
    const sign = n < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(n).toLocaleString('id-ID');
  }

  function formatMoney(num) {
    if (state.privacy) return 'Rp ••••••';
    return formatRpRaw(num);
  }

  function formatCompact(num) {
    const abs = Math.abs(num);
    if (abs >= 1e9) return (num / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + 'M';
    if (abs >= 1e6) return (num / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'jt';
    if (abs >= 1e3) return Math.round(num / 1e3) + 'rb';
    return String(Math.round(num));
  }

  function formatDateID(iso) {
    if (!iso || typeof iso !== 'string') return '-';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const mIdx = Number(parts[1]) - 1;
    return Number(parts[2]) + ' ' + (MONTHS_SHORT[mIdx] || '') + ' ' + parts[0];
  }

  function findCategory(catId) {
    const all = CATEGORIES.expense.concat(CATEGORIES.income);
    return all.find(function (c) { return c.id === catId; }) || { id: 'lainnya', name: 'Lainnya', emoji: '💳', color: '#94a3b8' };
  }

  // Sample & Empty State
  function createSampleState() {
    return {
      privacy: false,
      transactions: [
        // 5 months ago
        { id: 't_51', type: 'income', amount: 6500000, category: 'gaji', date: dateOffset(-5, 25), note: 'Gaji bulanan' },
        { id: 't_52', type: 'expense', amount: 1850000, category: 'makanan', date: dateOffset(-5, 12), note: 'Makan & kopi bulanan' },
        { id: 't_53', type: 'expense', amount: 950000, category: 'tagihan', date: dateOffset(-5, 18), note: 'Listrik, Wi-Fi & kuota' },
        { id: 't_54', type: 'expense', amount: 620000, category: 'transportasi', date: dateOffset(-5, 21), note: 'Bensin & ojek online' },
        // 4 months ago
        { id: 't_41', type: 'income', amount: 6800000, category: 'gaji', date: dateOffset(-4, 25), note: 'Gaji bulanan' },
        { id: 't_42', type: 'income', amount: 1200000, category: 'freelance', date: dateOffset(-4, 14), note: 'Desain konten sosmed' },
        { id: 't_43', type: 'expense', amount: 2100000, category: 'makanan', date: dateOffset(-4, 11), note: 'Belanja dapur & makan' },
        { id: 't_44', type: 'expense', amount: 1250000, category: 'belanja', date: dateOffset(-4, 19), note: 'Pakaian & aksesoris' },
        // 3 months ago
        { id: 't_31', type: 'income', amount: 6800000, category: 'gaji', date: dateOffset(-3, 25), note: 'Gaji bulanan' },
        { id: 't_32', type: 'expense', amount: 1740000, category: 'makanan', date: dateOffset(-3, 10), note: 'Kebutuhan makan' },
        { id: 't_33', type: 'expense', amount: 880000, category: 'hiburan', date: dateOffset(-3, 16), note: 'Game & streaming' },
        { id: 't_34', type: 'expense', amount: 720000, category: 'tagihan', date: dateOffset(-3, 22), note: 'Tagihan bulanan' },
        // 2 months ago
        { id: 't_21', type: 'income', amount: 7000000, category: 'gaji', date: dateOffset(-2, 25), note: 'Gaji bulanan' },
        { id: 't_22', type: 'income', amount: 1750000, category: 'freelance', date: dateOffset(-2, 9), note: 'Landing page klien' },
        { id: 't_23', type: 'expense', amount: 1920000, category: 'makanan', date: dateOffset(-2, 13), note: 'Belanja bulanan' },
        { id: 't_24', type: 'expense', amount: 980000, category: 'pendidikan', date: dateOffset(-2, 17), note: 'Kelas online UI/UX' },
        { id: 't_25', type: 'expense', amount: 650000, category: 'transportasi', date: dateOffset(-2, 20), note: 'BBM & servis motor' },
        // Last month
        { id: 't_11', type: 'income', amount: 7200000, category: 'gaji', date: dateOffset(-1, 25), note: 'Gaji bulanan' },
        { id: 't_12', type: 'income', amount: 900000, category: 'investasi', date: dateOffset(-1, 16), note: 'Imbal hasil reksadana' },
        { id: 't_13', type: 'expense', amount: 2050000, category: 'makanan', date: dateOffset(-1, 12), note: 'Groceries & kuliner' },
        { id: 't_14', type: 'expense', amount: 1100000, category: 'belanja', date: dateOffset(-1, 19), note: 'Perlengkapan kerja' },
        { id: 't_15', type: 'expense', amount: 740000, category: 'tagihan', date: dateOffset(-1, 22), note: 'Internet & listrik' },
        // Current month
        { id: 't_01', type: 'income', amount: 7500000, category: 'gaji', date: dateOffset(0, 1), note: 'Gaji pokok bulanan' },
        { id: 't_02', type: 'income', amount: 1850000, category: 'freelance', date: dateOffset(0, 8), note: 'Proyek website klien' },
        { id: 't_03', type: 'income', amount: 650000, category: 'bonus', date: dateOffset(0, 15), note: 'Bonus performa' },
        { id: 't_04', type: 'expense', amount: 1150000, category: 'makanan', date: dateOffset(0, 4), note: 'Belanja bulanan supermarket' },
        { id: 't_05', type: 'expense', amount: 680000, category: 'tagihan', date: dateOffset(0, 6), note: 'Wi-Fi, listrik & kuota' },
        { id: 't_06', type: 'expense', amount: 420000, category: 'transportasi', date: dateOffset(0, 10), note: 'BBM & transportasi online' },
        { id: 't_07', type: 'expense', amount: 780000, category: 'belanja', date: dateOffset(0, 14), note: 'Sepatu & kaos baru' },
        { id: 't_08', type: 'expense', amount: 340000, category: 'hiburan', date: dateOffset(0, 18), note: 'Bioskop & langganan musik' },
        { id: 't_09', type: 'expense', amount: 290000, category: 'makanan', date: dateOffset(0, 20), note: 'Kopi & makan malam' },
        { id: 't_10', type: 'expense', amount: 500000, category: 'tabungan', date: dateOffset(0, 22), note: 'Setoran: Dana Darurat' }
      ],
      goals: [
        { id: 'g_1', name: 'Dana Darurat', target: 20000000, saved: 12500000, deadline: dateOffset(7, 28), emoji: '🛡️' },
        { id: 'g_2', name: 'Laptop Baru', target: 15000000, saved: 9200000, deadline: dateOffset(4, 15), emoji: '💻' },
        { id: 'g_3', name: 'Liburan Bali', target: 8000000, saved: 3400000, deadline: dateOffset(9, 10), emoji: '✈️' }
      ]
    };
  }

  function createEmptyState() {
    return {
      privacy: false,
      transactions: [],
      goals: []
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return createSampleState();
    const txs = Array.isArray(raw.transactions) ? raw.transactions.filter(function (t) {
      return t && (t.type === 'income' || t.type === 'expense') && Number(t.amount) > 0;
    }) : [];
    const goals = Array.isArray(raw.goals) ? raw.goals.filter(function (g) {
      return g && g.name && Number(g.target) > 0;
    }) : [];
    return {
      privacy: Boolean(raw.privacy),
      transactions: txs,
      goals: goals
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSampleState();
        saveState(seeded);
        return seeded;
      }
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return createSampleState();
    }
  }

  function saveState(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      showToast('Penyimpanan lokal penuh atau tidak tersedia.', 'error');
    }
  }

  // Runtime State
  let state = loadState();
  let activeView = 'home';
  const todayRef = new Date();
  let viewYear = todayRef.getFullYear();
  let viewMonth = todayRef.getMonth();
  let txFormType = 'expense';
  let txListTypeFilter = 'all';
  let confirmCallback = null;

  // Calculation Helpers
  function getTotalBalanceAllTime() {
    let total = 0;
    for (let i = 0; i < state.transactions.length; i++) {
      const t = state.transactions[i];
      const amt = Number(t.amount) || 0;
      total += t.type === 'income' ? amt : -amt;
    }
    return total;
  }

  function getMonthTotals(mKey) {
    let income = 0;
    let expense = 0;
    for (let i = 0; i < state.transactions.length; i++) {
      const t = state.transactions[i];
      if (!t.date || t.date.indexOf(mKey) !== 0) continue;
      const amt = Number(t.amount) || 0;
      if (t.type === 'income') income += amt;
      else expense += amt;
    }
    return { income: income, expense: expense, net: income - expense };
  }

  function getLast6MonthsSeries() {
    const out = [];
    for (let i = -5; i <= 0; i++) {
      const d = new Date(viewYear, viewMonth + i, 1);
      const key = monthKeyOf(d.getFullYear(), d.getMonth());
      const totals = getMonthTotals(key);
      out.push({
        label: MONTHS_SHORT[d.getMonth()],
        fullLabel: MONTHS_ID[d.getMonth()] + ' ' + d.getFullYear(),
        income: totals.income,
        expense: totals.expense
      });
    }
    return out;
  }

  function getExpenseByCategory(mKey) {
    const map = {};
    for (let i = 0; i < state.transactions.length; i++) {
      const t = state.transactions[i];
      if (t.type !== 'expense' || !t.date || t.date.indexOf(mKey) !== 0) continue;
      map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0);
    }
    return Object.keys(map).map(function (catId) {
      const cat = findCategory(catId);
      return { id: catId, name: cat.name, emoji: cat.emoji, color: cat.color, amount: map[catId] };
    }).sort(function (a, b) { return b.amount - a.amount; });
  }

  // Tooltip & Toast
  function showTooltip(html, evt) {
    const tip = document.getElementById('chartTooltip');
    if (!tip) return;
    tip.innerHTML = html;
    tip.classList.remove('hidden');
    const rect = tip.getBoundingClientRect();
    let x = evt.clientX + 12;
    let y = evt.clientY - rect.height - 12;
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - 12;
    if (y < 10) y = evt.clientY + 14;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }

  function hideTooltip() {
    const tip = document.getElementById('chartTooltip');
    if (tip) tip.classList.add('hidden');
  }

  function showToast(msg, variant) {
    const host = document.getElementById('toastHost');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast' + (variant ? ' ' + variant : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    }, 2600);
  }

  // SVG Neon Charts
  function renderNeonBarChart(container, series, compact) {
    if (!container) return;
    const w = 480;
    const h = compact ? 175 : 225;
    const pad = { top: 18, right: 10, bottom: 28, left: 46 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    let maxVal = 1000000;
    series.forEach(function (d) {
      if (d.income > maxVal) maxVal = d.income;
      if (d.expense > maxVal) maxVal = d.expense;
    });
    const step = Math.pow(10, Math.floor(Math.log10(maxVal / 3)));
    maxVal = Math.ceil((maxVal * 1.15) / step) * step;

    const uidSvg = compact ? 'mini' : 'full';
    let grid = '';
    const tickCount = compact ? 3 : 4;
    for (let i = 0; i <= tickCount; i++) {
      const ratio = i / tickCount;
      const y = pad.top + plotH * ratio;
      const val = maxVal * (1 - ratio);
      grid += '<line x1="' + pad.left + '" y1="' + y + '" x2="' + (w - pad.right) + '" y2="' + y +
        '" stroke="rgba(168,85,247,0.16)" stroke-dasharray="' + (i === tickCount ? 'none' : '4 4') + '"/>';
      grid += '<text x="' + (pad.left - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#8f88a8" font-size="10.5" font-weight="600">' +
        (state.privacy ? '••' : escapeHtml(formatCompact(val))) + '</text>';
    }

    const groupW = plotW / series.length;
    const barW = Math.min(18, Math.max(9, groupW * 0.28));
    const gap = 4;
    let bars = '';

    series.forEach(function (d, idx) {
      const cx = pad.left + groupW * idx + groupW / 2;
      const incH = d.income > 0 ? Math.max(4, (d.income / maxVal) * plotH) : 0;
      const expH = d.expense > 0 ? Math.max(4, (d.expense / maxVal) * plotH) : 0;
      const incY = pad.top + plotH - incH;
      const expY = pad.top + plotH - expH;

      bars += '<g class="bar-group" data-idx="' + idx + '" style="cursor:pointer;">' +
        '<rect class="bar-bg" x="' + (pad.left + groupW * idx + 2) + '" y="' + pad.top + '" width="' + (groupW - 4) + '" height="' + plotH + '" rx="8" fill="transparent"/>' +
        '<rect x="' + (cx - barW - gap / 2) + '" y="' + incY + '" width="' + barW + '" height="' + incH + '" rx="5" fill="url(#gradPurple_' + uidSvg + ')"/>' +
        '<rect x="' + (cx + gap / 2) + '" y="' + expY + '" width="' + barW + '" height="' + expH + '" rx="5" fill="url(#gradPink_' + uidSvg + ')"/>' +
        '<text x="' + cx + '" y="' + (h - 8) + '" text-anchor="middle" fill="#a8a1c0" font-size="11" font-weight="600">' + escapeHtml(d.label) + '</text>' +
      '</g>';
    });

    container.innerHTML =
      '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik arus kas 6 bulan terakhir">' +
        '<defs>' +
          '<linearGradient id="gradPurple_' + uidSvg + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#c084fc"/>' +
            '<stop offset="100%" stop-color="#7e22ce"/>' +
          '</linearGradient>' +
          '<linearGradient id="gradPink_' + uidSvg + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#ff6bb5"/>' +
            '<stop offset="100%" stop-color="#be185d"/>' +
          '</linearGradient>' +
        '</defs>' +
        grid + bars +
      '</svg>';

    container.querySelectorAll('.bar-group').forEach(function (g) {
      const d = series[Number(g.getAttribute('data-idx'))];
      const bg = g.querySelector('.bar-bg');
      function onMove(evt) {
        bg.setAttribute('fill', 'rgba(168,85,247,0.1)');
        showTooltip(
          '<strong>' + escapeHtml(d.fullLabel) + '</strong><br>' +
          'Masuk: <span style="color:#d8b4fe;font-weight:700;">' + escapeHtml(formatMoney(d.income)) + '</span><br>' +
          'Keluar: <span style="color:#f9a8d4;font-weight:700;">' + escapeHtml(formatMoney(d.expense)) + '</span>',
          evt
        );
      }
      function onLeave() {
        bg.setAttribute('fill', 'transparent');
        hideTooltip();
      }
      g.addEventListener('pointerenter', onMove);
      g.addEventListener('pointermove', onMove);
      g.addEventListener('pointerleave', onLeave);
    });
  }

  function renderDonutChart(container, items, totalExpense) {
    if (!container) return;
    if (!items.length || totalExpense <= 0) {
      container.innerHTML =
        '<div class="empty-state">' +
          '<div class="empty-state-icon">📊</div>' +
          '<p>Belum ada pengeluaran pada bulan ini.</p>' +
        '</div>';
      return;
    }

    const size = 188;
    const cx = size / 2;
    const cy = size / 2;
    const r = 70;
    const strokeW = 22;
    const circ = 2 * Math.PI * r;
    const top = items.slice(0, 5);
    if (items.length > 5) {
      const rest = items.slice(5).reduce(function (sum, x) { return sum + x.amount; }, 0);
      top.push({ name: 'Lainnya', emoji: '📦', color: '#64748b', amount: rest });
    }

    let offset = 0;
    let segs = '';
    top.forEach(function (item, i) {
      const pct = item.amount / totalExpense;
      const segLen = Math.max(pct * circ, 3);
      const drawLen = Math.max(segLen - (top.length > 1 ? 3 : 0), 1);
      segs += '<circle class="donut-seg" data-idx="' + i + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' +
        'fill="none" stroke="' + escapeHtml(item.color) + '" stroke-width="' + strokeW + '" ' +
        'stroke-dasharray="' + drawLen + ' ' + (circ - drawLen) + '" stroke-dashoffset="' + (-offset) + '" ' +
        'transform="rotate(-90 ' + cx + ' ' + cy + ')" style="cursor:pointer;transition:stroke-width 0.16s ease;"/>';
      offset += segLen;
    });

    const legend = top.map(function (item) {
      const pct = Math.round((item.amount / totalExpense) * 100);
      return '<div class="donut-row">' +
        '<div class="donut-row-left">' +
          '<span class="do
