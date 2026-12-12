'use strict';

/* ---------- expenses ---------- */

VIEWS.expenses = function () {
    var now = new Date();
    var thisMonth = expensesInMonth(now.getFullYear(), now.getMonth());
    var lastM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    var prevMonth = expensesInMonth(lastM.getFullYear(), lastM.getMonth());
    var total = expenseSum(thisMonth);
    var prevTotal = expenseSum(prevMonth);
    var diff = total - prevTotal;
    var cats = expensesByCategory(thisMonth);
    var months = lastMonths(6).map(function (m) {
        return { label: m.label, value: expenseSum(expensesInMonth(m.y, m.m)) };
    });
    var list = S.expenses.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });

    var html = '<section class="sec"><div class="sec-head"><div><h2>Expenses</h2><div class="sub">' +
        'Where the money goes &middot; ' + esc(MONTHS[now.getMonth()]) + ': ' + esc(money(total, S.settings.base)) +
        ' &middot; ' + thisMonth.length + ' entries</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="expenses">Add expense</button></div>';

    var looseM = unassignedNote(monthLedger(now.getFullYear(), now.getMonth()));
    html += stats([
        ['This month', money(total, S.settings.base)],
        ['Last month', money(prevTotal, S.settings.base)],
        ['Change', (diff > 0 ? '+' : '') + compact(diff, S.settings.base)]
    ]);

    if (looseM) {
        html += '<div class="small muted" style="margin-top:10px">This month, ' + esc(looseM.text) + ' with no account chosen. ' +
            (looseM.plural ? 'They count' : 'It counts') + ' in the totals here but not in an account balance.</div>';
    }
    if (cats.length) {
        var top = cats[0];
        var share = total > 0 ? Math.round(top.value / total * 100) : 0;
        var next = cats[1];
        html += '<div class="drain"><div class="eyebrow">Biggest drain this month</div>' +
            '<div class="drain-name">' + esc(top.label) + '</div>' +
            '<div class="drain-amt">' + esc(money(top.value, S.settings.base)) + '</div>' +
            '<div class="small muted">' + share + '% of everything you spent in ' + esc(MONTHS[now.getMonth()]) +
            (next ? ' &middot; next is ' + esc(next.label) + ' at ' + esc(money(next.value, S.settings.base)) : '') +
            '</div></div>';
    }

    html += '<div class="sec-head" style="margin-top:18px"><div><h2 style="font-size:16px">' +
        (list.length ? 'Where it goes' : 'No expenses yet') + '</h2>' +
        '<div class="sub">' + (cats.length ? cats.length + ' categories this month, biggest first' : 'Add your first one') + '</div></div></div>';
    if (!cats.length) {
        html += '<div class="empty">Fuel, food, transport, rent, anything. Each expense is dated and categorised, and the charts fill in from there.</div>';
    } else {
        html += '<div class="panel">' + bars(cats, { fmt: function (v) { return money(v, S.settings.base); } }) + '</div>';
    }

    if (list.length) {
        html += '<div class="sec-head" style="margin-top:18px"><div><h2 style="font-size:16px">Last 6 months</h2></div></div>' +
            '<div class="panel">' + cols(months, { fmt: function (v) { return num(v) ? compact(v) : '-'; } }) + '</div>';
    }

    html += '<div class="sec-head" style="margin-top:18px"><div><h2 style="font-size:16px">All expenses</h2>' +
        '<div class="sub">' + list.length + ' recorded</div></div>' +
        '<button class="btn small" data-act="add" data-coll="expenses">Add expense</button></div>';
    if (!list.length) {
        html += '<div class="empty">Nothing recorded yet.</div>';
    } else {
        html += '<div class="list">' + list.slice(0, 60).map(function (e) {
            return '<button class="item" data-act="edit" data-coll="expenses" data-id="' + e.id + '">' +
                '<span class="grow"><b>' + esc(e.title || e.category || 'Expense') + '</b><div class="sub">' +
                esc(shortDate(e.date)) + (e.category ? ' &middot; ' + esc(e.category) : '') +
                ' &middot; ' + esc(e.account ? (acctById(e.account) ? acctLabel(acctById(e.account)) : 'deleted account') : 'no account') +
                (e.note ? ' &middot; ' + esc(e.note) : '') + '</div></span>' +
                '<span class="pill">' + esc(money(e.amount, e.currency)) + '</span></button>';
        }).join('') + '</div>';
        if (list.length > 60) html += '<div class="small muted" style="margin-top:8px">Showing the newest 60 of ' + list.length + '.</div>';
    }
    return html + '</section>';
};


/* ---------- وِرد: الورد اليومي (Arabic, inside Self) ---------- */

var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

var WIRD_PERIODS = [
    { id: 'daily', label: 'يومي', every: 'كل يوم' },
    { id: 'weekly', label: 'أسبوعي', every: 'كل أسبوع' },
    { id: 'monthly', label: 'شهري', every: 'كل شهر' },
    { id: 'yearly', label: 'سنوي', every: 'كل سنة' }
];

/* Latin digits are jarring next to the Arabic labels */
function wirdNum(n) {
    var d = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
    return String(n).replace(/[0-9]/g, function (c) { return d.charAt(+c); });
}

function wirdName() { return (S.settings && S.settings.wirdName) || 'وِرد'; }

function wirdPeriodLabel(p) {
    for (var i = 0; i < WIRD_PERIODS.length; i++) if (WIRD_PERIODS[i].id === p) return WIRD_PERIODS[i].label;
    return 'يومي';
}

/* one key per period: the day, the week (from Monday) or the month */
function wirdKey(period) {
    var d = new Date();
    if (period === 'weekly') {
        var t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
        return 'w' + iso(t);
    }
    if (period === 'monthly') return 'm' + d.getFullYear() + '-' + (d.getMonth() + 1);
    if (period === 'yearly') return 'y' + d.getFullYear();
    return iso(d);
}

/* the period this check is being counted in right now, in Arabic */
function wirdNowLabel(p) {
    var d = new Date();
    if (p === 'weekly') return 'هذا الأسبوع';
    if (p === 'monthly') return AR_MONTHS[d.getMonth()];
    if (p === 'yearly') return String(d.getFullYear());
    return '';
}

function wirdIsDone(x) { return !!(x && x.done && x.done[wirdKey(x.period || 'daily')]); }

/* the calendar date a stored period key points at */
function wirdKeyDate(k) {
    var s = String(k || '');
    var m;
    if ((m = /^y(\d{4})$/.exec(s))) return new Date(+m[1], 0, 1);
    if ((m = /^m(\d{4})-(\d{1,2})$/.exec(s))) return new Date(+m[1], +m[2] - 1, 1);
    if ((m = /^w(\d{4}-\d{2}-\d{2})$/.exec(s))) return new Date(m[1] + 'T12:00:00');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(s + 'T12:00:00');
    return null;
}

/* when this check started: set on creation, or the earliest tick already recorded */
function wirdSince(x) {
    if (x && x.since) return x.since;
    var best = '';
    var done = (x && x.done) || {};
    Object.keys(done).forEach(function (k) {
        var d = wirdKeyDate(k);
        if (!d) return;
        var s = iso(d);
        if (!best || s < best) best = s;
    });
    if (best) return best;
    return (x && x.at) ? String(x.at).slice(0, 10) : today();
}

function wirdMonday(d) {
    var t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return t;
}

/* one entry per period, oldest first: done | missed | current | before */
function wirdUnits(x, n) {
    var p = (x && x.period) || 'daily';
    var done = (x && x.done) || {};
    var start = wirdSince(x);
    var sd = new Date(start + 'T12:00:00');
    var now = new Date();
    var out = [];
    var i, d, key, state;

    if (p === 'daily') {
        for (i = n - 1; i >= 0; i--) {
            d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            d.setDate(d.getDate() - i);
            key = iso(d);
            if (key < start) state = 'before';
            else if (done[key]) state = 'done';
            else state = i === 0 ? 'current' : 'missed';
            out.push({ key: key, label: shortDate(key), state: state });
        }
        return out;
    }

    if (p === 'weekly') {
        var startMon = iso(wirdMonday(sd));
        for (i = n - 1; i >= 0; i--) {
            d = wirdMonday(now);
            d.setDate(d.getDate() - i * 7);
            key = 'w' + iso(d);
            if (iso(d) < startMon) state = 'before';
            else if (done[key]) state = 'done';
            else state = i === 0 ? 'current' : 'missed';
            out.push({ key: key, label: shortDate(iso(d)), state: state });
        }
        return out;
    }

    if (p === 'monthly') {
        var startM = sd.getFullYear() * 12 + sd.getMonth();
        for (i = n - 1; i >= 0; i--) {
            d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            key = 'm' + d.getFullYear() + '-' + (d.getMonth() + 1);
            if (d.getFullYear() * 12 + d.getMonth() < startM) state = 'before';
            else if (done[key]) state = 'done';
            else state = i === 0 ? 'current' : 'missed';
            out.push({ key: key, label: MONTHS[d.getMonth()].slice(0, 3), state: state });
        }
        return out;
    }

    for (i = n - 1; i >= 0; i--) {
        var y = now.getFullYear() - i;
        key = 'y' + y;
        if (y < sd.getFullYear()) state = 'before';
        else if (done[key]) state = 'done';
        else state = i === 0 ? 'current' : 'missed';
        out.push({ key: key, label: String(y), state: state });
    }
    return out;
}

function wirdUnitCount(p) {
    if (p === 'weekly') return 12;
    if (p === 'monthly') return 6;
    if (p === 'yearly') return 3;
    return 30;
}

function wirdCellLabel(p, key) {
    var d = wirdKeyDate(key);
    if (!d) return String(key);
    if (p === 'yearly') return wirdNum(d.getFullYear());
    if (p === 'monthly') return AR_MONTHS[d.getMonth()] + ' ' + wirdNum(d.getFullYear());
    if (p === 'weekly') return 'أسبوع ' + wirdNum(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()];
    return wirdNum(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()];
}

function wirdDateAr(day) {
    var d = new Date(day + 'T12:00:00');
    if (isNaN(d.getTime())) return day;
    return wirdNum(d.getDate()) + ' ' + AR_MONTHS[d.getMonth()];
}

function wirdHistoryRow(x) {
    var p = x.period || 'daily';
    var full = wirdUnitCount(p);
    var units = wirdUnits(x, full);
    /* no fake empty squares: the strip starts the day the check was added */
    while (units.length > 1 && units[0].state === 'before') units.shift();
    var missed = units.filter(function (u) { return u.state === 'missed'; }).length;
    var doneN = units.filter(function (u) { return u.state === 'done'; }).length;
    var running = units.filter(function (u) { return u.state === 'current'; }).length;
    var counted = missed + doneN + running;
    var cells = units.map(function (u) {
        var word = u.state === 'done' ? 'تم' : (u.state === 'missed' ? 'لم يتم' : (u.state === 'current' ? 'لم ينتهِ بعد' : 'قبل الإضافة'));
        var lab = wirdCellLabel(p, u.key);
        return '<button class="wh-cell ' + u.state + '" data-act="wird-cell" data-t="' +
            esc(lab + ' — ' + word) + '" aria-label="' + esc(lab + ' ' + word) + '"></button>';
    }).join('');
    var note;
    if (!missed && !doneN) note = 'لسه مفيش سجل';
    else if (missed) note = wirdNum(missed) + ' لم يتم من ' + wirdNum(counted);
    else note = running ? wirdNum(doneN) + ' من ' + wirdNum(counted) : 'كله تم';
    var span;
    if (units.length < full) span = 'من ' + wirdDateAr(wirdSince(x));
    else span = p === 'weekly' ? 'آخر ١٢ أسبوع' : (p === 'monthly' ? 'آخر ٦ أشهر' : (p === 'yearly' ? 'آخر ٣ سنوات' : 'آخر ٣٠ يوم'));
    return '<div class="wh-row">' +
        '<div class="wh-head"><b>' + esc(x.name) + '</b>' +
        '<span class="wh-miss"><i>' + span + '</i> &middot; ' + note + '</span></div>' +
        '<div class="wh-cells" dir="ltr">' + cells + '</div></div>';
}


function seedWird() {
    if (!Array.isArray(S.wird)) S.wird = [];
    if (S.settings.wirdSeeded) return false;
    /* never add the starters when the account already holds checks: a backup restore or a
       second device that brings rows back must not leave a second copy behind */
    if (typeof SYNC !== 'undefined' && (SYNC.remoteWird || 0) > 0) return false;
    if (!S.wird.length) {
        S.wird = [
            { id: uid('wird'), name: 'الصلاة', period: 'daily', done: {} },
            { id: uid('wird'), name: 'الأذكار', period: 'daily', done: {} },
            { id: uid('wird'), name: 'القرآن', period: 'daily', done: {} },
            { id: uid('wird'), name: 'الصدقة', period: 'monthly', done: {} }
        ];
    }
    S.settings.wirdSeeded = true;
    return true;
}

VIEWS.wird = function () {
    var items = Array.isArray(S.wird) ? S.wird : [];
    var doneCount = items.filter(wirdIsDone).length;
    var total = items.length;
    var pct = total ? Math.round(doneCount * 100 / total) : 0;

    var html = '<section class="sec wird" dir="rtl">' +
        '<div class="sec-head"><div><h2>' + esc(wirdName()) + '</h2>' +
        '<div class="sub">' + (total ? doneCount + ' من ' + total + ' تم' : 'متابعة الورد اليومي') + '</div></div>' +
        '<div style="display:flex;gap:6px">' +
        '<button class="btn small primary" data-act="wird-add">إضافة</button>' +
        '<button class="btn small ghost" data-act="wird-rename" aria-label="تغيير الاسم">&#9998;</button>' +
        '</div></div>' +
        (total ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '');

    if (!total) {
        return html + '<div class="empty" style="margin-top:14px"><b>لا يوجد ورد بعد</b>' +
            'أضف الصلاة أو الأذكار أو القرآن أو الصدقة، وحدد لكل بند إن كان يومي أو أسبوعي أو شهري أو سنوي.</div>' +
            '<div style="margin-top:12px"><button class="btn primary block" data-act="wird-add">إضافة أول بند</button></div></section>';
    }

    WIRD_PERIODS.forEach(function (p) {
        var list = items.filter(function (x) { return (x.period || 'daily') === p.id; });
        if (!list.length) return;
        html += '<div class="wird-sec-head"><span class="eyebrow">' + esc(p.label) + ' &middot; ' + wirdNum(list.length) + '</span><i></i></div>' +
            '<div class="list">' + list.map(function (x) {
                var done = wirdIsDone(x);
                return '<div class="item wird-row">' +
                    '<span class="tick ' + (done ? 'on' : '') + '" data-act="wird-toggle" data-id="' + x.id + '" role="button" aria-label="تم">&#10003;</span>' +
                    '<span class="grow" data-act="wird-edit" data-id="' + x.id + '"><b>' + esc(x.name) + '</b>' +
                    '<div class="sub">' + esc(p.every) + (wirdNowLabel(p.id) ? ' &middot; ' + esc(wirdNowLabel(p.id)) : '') + '</div></span>' +
                    '<button class="btn small ghost" data-act="wird-edit" data-id="' + x.id + '">تعديل</button>' +
                    '</div>';
            }).join('') + '</div>';
    });

    html += '<div class="wird-hist">' +
        '<div class="wh-title">السجل <span>كل مربع فترة — الأحمر يوم لم تُكمله</span></div>' +
        items.map(wirdHistoryRow).join('') +
        '<div class="wh-legend" dir="ltr">' +
        '<span class="wh-cell done"></span><span class="wh-lg">تم</span>' +
        '<span class="wh-cell missed"></span><span class="wh-lg">لم يتم</span>' +
        '<span class="wh-cell current"></span><span class="wh-lg">لم ينتهِ</span>' +
        '</div></div>';

    return html + '</section>';
};
