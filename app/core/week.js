/* week.js — chia quỹ tháng thành mức tiêu theo tuần (dùng chung cho màn Hôm nay và tab Chi tiêu)
   - Tuần: thứ 2 → chủ nhật, cắt theo tháng (không mang tiền sang tháng khác).
   - Mức mỗi tuần = tiền quỹ còn lại đầu tuần ÷ số ngày còn lại của tháng × số ngày của tuần.
     Tuần trước tiêu lố → các tuần sau tự giảm; tiêu ít hơn → các tuần sau tăng nhẹ.
   - Chỉ đọc dữ liệu, không ghi gì. */
(function () {
  'use strict';
  const DEF = ['sinhhoat', 'dilai', 'vuichoi', 'muasam'];
  const p2 = n => String(n).padStart(2, '0');
  const isWeekly = f => !!f && !f.fixed && f.kind !== 'debt' && (typeof f.weekly === 'boolean' ? f.weekly : DEF.includes(f.id));
  const sum = a => a.reduce((s, x) => s + (+x.amount || 0), 0);
  function weeksOf(m) {
    const [y, mo] = m.split('-').map(Number), n = new Date(y, mo, 0).getDate(), out = [];
    let a = 1;
    while (a <= n) {
      const wd = (new Date(y, mo - 1, a).getDay() + 6) % 7, b = Math.min(n, a + 6 - wd);
      out.push({ from: m + '-' + p2(a), to: m + '-' + p2(b), days: b - a + 1, rest: n - a + 1 });
      a = b + 1;
    }
    return out;
  }
  function allocFor(f, plan) {
    if (plan && plan.items && Array.isArray(plan.items[f.id]) && plan.items[f.id].length) return sum(plan.items[f.id]);
    if (plan && plan.alloc) return +plan.alloc[f.id] || 0; // plan đã chốt: quỹ không có trong plan là 0đ
    return Array.isArray(f.items) && f.items.length ? sum(f.items) : (+f.plan || 0);
  }
  function calc(cfg, plan, tx, m, today) {
    const all = (cfg && Array.isArray(cfg.funds) && cfg.funds) || [];
    const catFund = c => {
      const f = all.find(f => (f.cats || []).includes(c)) || all.find(f => f.id === 'linhhoat') || all.filter(f => f.kind !== 'debt').slice(-1)[0];
      return f ? f.id : null;
    };
    const outs = tx.filter(t => t.type === 'out' && t.date.slice(0, 7) === m);
    const weeks = weeksOf(m).map(w => ({ ...w, funds: [], budget: 0, spent: 0, left: 0, state: today > w.to ? 'past' : today < w.from ? 'next' : 'now' }));
    all.filter(isWeekly).forEach(f => {
      const a = allocFor(f, plan), mine = outs.filter(t => (t.fund || catFund(t.cat)) === f.id);
      let rem = a;
      weeks.forEach(w => {
        const spent = sum(mine.filter(t => t.date >= w.from && t.date <= w.to));
        const budget = Math.floor(Math.max(0, rem) * w.days / w.rest / 1000) * 1000;
        rem -= w.state === 'past' ? spent : Math.max(spent, budget);
        if (!a && !spent) return;
        w.funds.push({ f, budget, spent, left: budget - spent });
        w.budget += budget; w.spent += spent; w.left += budget - spent;
      });
    });
    const cur = weeks.find(w => w.state === 'now') || null;
    return { weeks, cur, daysLeft: cur ? +cur.to.slice(8) - +today.slice(8) + 1 : 0 };
  }
  /* Mức của một ngày = mức tuần còn lại tính tới hôm trước ÷ số ngày còn lại của tuần (cùng công thức với thẻ Ngày trong tab Tiền) */
  function day(cfg, plan, tx, d, today) {
    const w = calc(cfg, plan, tx, d.slice(0, 7), today).weeks.find(x => d >= x.from && d <= x.to); if (!w || !w.funds.length) return null;
    const all = cfg.funds || [], of = t => t.fund || (all.find(f => (f.cats || []).includes(t.cat)) || {}).id, n = +w.to.slice(8) - +d.slice(8) + 1, r = { budget: 0, spent: 0, left: 0 };
    w.funds.forEach(x => {
      const mine = tx.filter(t => t.type === 'out' && of(t) === x.f.id);
      r.budget += Math.floor(Math.max(0, x.budget - sum(mine.filter(t => t.date >= w.from && t.date < d))) / n / 1000) * 1000;
      r.spent += sum(mine.filter(t => t.date === d));
    });
    r.left = r.budget - r.spent; return r;
  }
  /* Tháng 12/2026 chạy nháp như thật: sổ chính thức từ 1/1/2027 nhưng mức tiêu và cảnh báo bật từ 1/12.
     Không ghi đè dữ liệu gốc, chỉ đổi khi đọc. */
  const live = cfg => cfg && cfg.start === '2027-01-01' ? { ...cfg, start: '2026-12-01', real: '2027-01-01' } : cfg;
  window.WeekBudget = { calc, day, isWeekly, live };
})();
