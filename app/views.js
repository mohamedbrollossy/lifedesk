'use strict';

/* ---------- small pieces ---------- */

function ring(pct, value, label) {
    var r = 26, c = 2 * Math.PI * r;
    var p = Math.max(0, Math.min(1, pct || 0));
    var off = c * (1 - p);
    return '<div class="ringcard"><svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle class="ringbg" cx="32" cy="32" r="' + r + '"/>' +
        '<circle class="ringfg" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 32 32)"/>' +
        '</svg><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>';
}

function moneyLine(now) {
    var ml = monthLedger(now.getFullYear(), now.getMonth());
    var inT = toBase(ml.inByCur).total, outT = toBase(ml.outByCur).total;
    if (!inT && !outT) return '';
    return ' &middot; ' + compact(inT, S.settings.base) + ' in, ' + compact(outT, S.settings.base) + ' out this month';
}

function tile(tab, label, value, note) {
    return '<button class="tile" data-act="tab" data-tab="' + tab + '">' +
        '<div class="t-label">' + esc(label) + '</div>' +
        '<div class="t-value">' + esc(value) + '</div>' +
        (note ? '<div class="t-note">' + esc(note) + '</div>' : '') + '</button>';
}

function emptyBox(title, text, coll) {
    return '<div class="empty"><b>' + esc(title) + '</b>' + esc(text) +
        (coll ? '<div style="margin-top:12px"><button class="btn small" data-act="add" data-coll="' + coll + '">Add</button></div>' : '') +
        '</div>';
}

function compact(v, cur) {
    var n = Math.abs(num(v));
    var s;
    if (n >= 1000000) s = (n / 1000000).toFixed(n >= 10000000 ? 0 : 1) + 'M';
    else if (n >= 1000) s = (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
    else s = String(Math.round(n));
    return (num(v) < 0 ? '-' : '') + s + (cur ? ' ' + cur : '');
}

function calGrid(y, m, opts) {
    opts = opts || {};
    var first = new Date(y, m, 1);
    var startDow = (first.getDay() + 6) % 7;
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var prevDays = new Date(y, m, 0).getDate();
    var cells = [], i;
    for (i = 0; i < startDow; i++) cells.push({ d: prevDays - startDow + 1 + i, out: true, date: iso(new Date(y, m - 1, prevDays - startDow + 1 + i)) });
    for (i = 1; i <= daysInMonth; i++) cells.push({ d: i, out: false, date: iso(new Date(y, m, i)) });
    var extra = 1;
    while (cells.length % 7 !== 0) cells.push({ d: extra, out: true, date: iso(new Date(y, m + 1, extra++)) });
    var html = '<div class="cal-grid">';
    DOW.forEach(function (d) { html += '<div class="cal-dow">' + d + '</div>'; });
    var t = today();
    cells.forEach(function (c) {
        var cls = 'cal-day' + (c.out ? ' out' : '') + (c.date === t ? ' today' : '');
        if (opts.selected && c.date === opts.selected) cls += ' sel';
        var has = opts.dots && dayHasItems(c.date);
        html += '<button class="' + cls + '" data-act="' + (opts.readonly ? 'tab' : 'pick-day') + '" data-date="' + c.date + '"' +
            (opts.readonly ? ' data-tab="month"' : '') + '>' + c.d + (has ? '<i class="dot"></i>' : '') + '</button>';
    });
    return html + '</div>';
}

/* ---------- analysis pieces ---------- */

function chartEmpty(opts) {
    var text = (opts && opts.empty) || 'No data yet. Add a few entries and this fills in.';
    return '<div class="chart-empty">' + esc(text) + '</div>';
}

function bars(list, opts) {
    opts = opts || {};
    list = (list || []).filter(function (x) { return x && x.label !== ''; });
    if (!list.length) return chartEmpty(opts);
    var max = 0;
    list.forEach(function (x) { max = Math.max(max, Math.abs(num(x.value))); });
    if (!max) return chartEmpty(opts);
    var fmt = opts.fmt || function (v) { return String(Math.round(num(v))); };
    return '<div class="bars">' + list.map(function (x) {
        var p = Math.max(2, Math.round(Math.abs(num(x.value)) / max * 100));
        return '<div class="bar-row"><div class="bar-lab">' + esc(x.label) + '</div>' +
            '<div class="bar-track"><i style="width:' + p + '%"></i></div>' +
            '<div class="bar-val">' + esc(fmt(x.value)) + '</div></div>';
    }).join('') + '</div>';
}

function cols(list, opts) {
    opts = opts || {};
    list = list || [];
    if (!list.length) return chartEmpty(opts);
    var max = 0;
    list.forEach(function (x) { max = Math.max(max, Math.abs(num(x.value))); });
    if (!max) return chartEmpty(opts);
    var fmt = opts.fmt || function (v) { return String(Math.round(num(v))); };
    return '<div class="cols">' + list.map(function (x) {
        var h = Math.max(3, Math.round(Math.abs(num(x.value)) / max * 62));
        return '<div class="col"><span class="col-v">' + esc(fmt(x.value)) + '</span>' +
            '<i style="height:' + h + 'px"></i><span class="col-x">' + esc(x.label) + '</span></div>';
    }).join('') + '</div>';
}

function stats(items) {
    return '<div class="statrow">' + items.map(function (i) {
        return '<div class="st"><b>' + esc(i[1]) + '</b><span>' + esc(i[0]) + '</span></div>';
    }).join('') + '</div>';
}

function secBlock(title, sub, inner, btn) {
    return '<section class="sec"><div class="sec-head"><div><h2 style="font-size:16px">' + esc(title) + '</h2>' +
        (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>' + (btn || '') + '</div>' +
        '<div class="panel">' + inner + '</div></section>';
}

/* ---------- shell ---------- */

function render() {
    var g = currentGroup();
    var subId = currentSub();
    var tabs = document.getElementById('tabs');
    tabs.innerHTML = GROUPS.map(function (x) {
        return '<button class="tab" role="tab" aria-selected="' + (g.id === x.id) + '" data-act="group" data-group="' + x.id + '">' + x.label + '</button>';
    }).join('');

    var subBar = document.getElementById('subtabs');
    if (subBar) {
        var toolsRow = document.getElementById('subtabs-tools');
        if (g.subs.length > 1) {
            subBar.hidden = false;
            subBar.innerHTML = subOrder(g.id).map(function (x) {
                var lab = (x.id === 'wird' && typeof wirdName === 'function') ? wirdName() : x.label;
                return '<button class="subtab" role="tab" aria-selected="' + (subId === x.id) + '" data-act="sub" data-sub="' + x.id + '">' + esc(lab) + '</button>';
            }).join('');
            if (toolsRow) {
                toolsRow.hidden = false;
                toolsRow.innerHTML = '<button class="order-pill" data-act="reorder-subs" aria-label="Change the order of these tabs">' +
                    '<span aria-hidden="true">&#8645;</span> Order</button>';
            }
        } else {
            subBar.hidden = true;
            subBar.innerHTML = '';
            if (toolsRow) { toolsRow.hidden = true; toolsRow.innerHTML = ''; }
        }
    }

    var d = new Date();
    var brandSub = document.getElementById('brand-sub');
    brandSub.textContent = d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

    document.getElementById('view').innerHTML = (VIEWS[subId] || VIEWS.today)();
    if (typeof paintSyncBar === 'function') paintSyncBar();

    var active = tabs.querySelector('[aria-selected="true"]');
    if (active) {
        var left = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
        tabs.scrollLeft = Math.max(0, left);
    }

    /* the strip inside Work can overflow once there are five tabs: keep the open one in view */
    var inner = document.querySelector('.subtabs.inner');
    var innerActive = inner && inner.querySelector('[aria-selected="true"]');
    if (innerActive) {
        var l2 = innerActive.offsetLeft - (inner.clientWidth - innerActive.offsetWidth) / 2;
        inner.scrollLeft = Math.max(0, l2);
    }
}

var VIEWS = {};

/* ---------- today ---------- */

/* ---------- today: cards he controls ---------- */

var TODAY_CARD_CATALOG = [
    { id: 'rings', name: 'Habit rings', size: 'w' },
    { id: 'goals', name: 'Goals', size: 's' },
    { id: 'work', name: 'Work', size: 's' },
    { id: 'month', name: 'Month', size: 's' },
    { id: 'money', name: 'Money', size: 's' },
    { id: 'self', name: 'Self', size: 's' },
    { id: 'expenses', name: 'Expenses', size: 's' },
    { id: 'debts', name: 'Debts', size: 's' },
    { id: 'habits', name: 'Habit chain', size: 's' },
    { id: 'reminders', name: 'Reminders', size: 'w' },
    { id: 'agenda', name: 'Today', size: 'w' },
    { id: 'calendar', name: 'This month', size: 'f' },
    { id: 'moneyTotal', name: 'Money total', size: 'w' }
];

/* the useful ones only: no duplicate tiles, nothing that just repeats another tab */
var DEFAULT_TODAY_CARDS = [
    { id: 'rings', size: 'w' },
    { id: 'goals', size: 's' },
    { id: 'work', size: 's' },
    { id: 'month', size: 's' },
    { id: 'self', size: 's' },
    { id: 'reminders', size: 'w' },
    { id: 'agenda', size: 'w' },
    { id: 'calendar', size: 'w' },
    { id: 'moneyTotal', size: 'w' }
];

function cardMeta(id) {
    for (var i = 0; i < TODAY_CARD_CATALOG.length; i++) if (TODAY_CARD_CATALOG[i].id === id) return TODAY_CARD_CATALOG[i];
    return null;
}

function todayCards() {
    var saved = S.settings.todayCards;
    var list = Array.isArray(saved) ? saved : DEFAULT_TODAY_CARDS;
    return list.filter(function (c) { return c && cardMeta(c.id); }).map(function (c) {
        return { id: c.id, size: (c.size === 'w' || c.size === 'f') ? c.size : 's' };
    });
}

function saveTodayCards(list) {
    S.settings.todayCards = list;
    saveState();
}

VIEWS.today = function () {
    var now = new Date();
    var h = now.getHours();
    var greet = h < 12 ? 'Good morning' : (h < 18 ? 'Good afternoon' : 'Good evening');
    var name = S.settings.name || 'there';
    var t = today();
    var doneHabits = habitsDoneOn(t);
    var dueWork = workDueToday();
    var dueDebts = debtsDueOn(t);
    var rems = upcomingReminders(4);
    var evs = eventsOn(t).sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
    var by = totals();
    var base = toBase(by);
    var activeGoals = S.goals.filter(function (g) { return g.status !== 'Done'; });
    var bestStreak = 0;
    S.habits.forEach(function (x) { bestStreak = Math.max(bestStreak, habitStreak(x)); });
    var devOpen = S.dev.filter(function (x) { return num(x.progress) < 100; });
    var monthSpend = expenseSum(expensesInMonth(now.getFullYear(), now.getMonth()));
    var dt = debtTotals();

    var hero = '<section class="hero">' +
        '<div class="date">' + now.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }) + '</div>' +
        '<h1>' + greet + ', ' + esc(name) + '.</h1>' +
        '<div class="line">' + (dueWork.length ? dueWork.length + ' work item' + (dueWork.length > 1 ? 's' : '') + ' due today' : 'Nothing due at work today') +
        ' &middot; ' + (S.habits.length ? doneHabits + ' of ' + S.habits.length + ' habit' + (S.habits.length === 1 ? '' : 's') + ' done' : 'no habits yet') +
        (dueDebts.length ? ' &middot; ' + dueDebts.length + ' debt' + (dueDebts.length > 1 ? 's' : '') + ' due' : '') +
        moneyLine(now) + '</div>' +
        '<div class="hero-stats">' +
        '<div class="stat"><b>' + activeGoals.length + '</b><span>Active goals</span></div>' +
        '<div class="stat"><b>' + workOpen().length + '</b><span>Open tasks</span></div>' +
        '<div class="stat"><b>' + compact(base.total) + '</b><span>' + esc(S.settings.base) + ' on hand</span></div>' +
        '</div></section>';

    var rings = '<div class="rings">' +
        ring(S.habits.length ? doneHabits / S.habits.length : 0, doneHabits + '/' + S.habits.length, 'Habits today') +
        ring(habitsWeekPct() / 100, habitsWeekPct() + '%', 'This week') +
        ring(bestStreak ? Math.min(1, bestStreak / 30) : 0, bestStreak + 'd', 'Best chain') +
        '</div>';

    var cards = todayCards();
    var hasRings = cards.some(function (c) { return c.id === 'rings'; });

    var html = '<div class="today-top' + (hasRings ? '' : ' solo') + '">' + hero + (hasRings ? rings : '') + '</div>';

    html += '<div class="today-tools"><button class="order-pill" data-act="today-cards" aria-label="Choose what shows on Today">' +
        '<span aria-hidden="true">&#9776;</span> Cards</button></div>';

    var R = {
        goals: function () {
            return tile('goals', 'Goals', String(activeGoals.length), activeGoals.length ? 'in progress' : 'none yet');
        },
        work: function () {
            return tile('work', 'Work', String(workOpen().length), 'open tasks');
        },
        month: function () {
            return tile('month', 'Month', String(eventsInMonth(now.getFullYear(), now.getMonth()).length), 'events this month');
        },
        money: function () {
            var n = Object.keys(by).length;
            return tile('money', 'Money', compact(base.total, S.settings.base), n + (n === 1 ? ' currency' : ' currencies'));
        },
        self: function () {
            return tile('dev', 'Self', String(devOpen.length), 'active');
        },
        expenses: function () {
            return tile('expenses', 'Expenses', compact(monthSpend, S.settings.base), 'this month');
        },
        debts: function () {
            return tile('debts', 'Debts', String(openDebts().length), dt.owe ? compact(dt.owe, S.settings.base) + ' owed' : 'all clear');
        },
        habits: function () {
            return tile('habits', 'Habit chain', String(S.habits.length), bestStreak ? bestStreak + ' day best' : (S.habits.length ? 'no streak yet' : 'start one'));
        },
        reminders: function () {
            return '<section class="ccard"><div class="ccard-head"><div><h2>Reminders</h2>' +
                '<div class="sub">' + (rems.length ? 'Next: ' + esc(dateTimeLabel(rems[0].at)) : 'Nothing scheduled') + '</div></div>' +
                '<button class="btn small" data-act="add" data-coll="reminders">Add</button></div>' +
                (!rems.length
                    ? '<div class="empty">No reminders yet. Add one and your phone will notify you at that time.</div>'
                    : '<div class="list">' + rems.map(function (r) {
                        var late = new Date(r.at).getTime() < Date.now();
                        return '<button class="item" data-act="edit" data-coll="reminders" data-id="' + r.id + '">' +
                            '<span class="tick ' + (r.done ? 'on' : '') + '" data-act="toggle-reminder" data-id="' + r.id + '">&#10003;</span>' +
                            '<span class="grow"><b>' + esc(r.title) + '</b><div class="sub">' + esc(dateTimeLabel(r.at)) +
                            (r.repeat && r.repeat !== 'none' ? ' &middot; ' + esc(r.repeat) : '') + '</div></span>' +
                            (late ? '<span class="pill late">Due</span>' : '') + '</button>';
                    }).join('') + '</div>') + '</section>';
        },
        agenda: function () {
            var items = evs.map(function (e) {
                return '<button class="item" data-act="edit" data-coll="events" data-id="' + e.id + '">' +
                    '<span class="grow"><b>' + esc(e.title) + '</b><div class="sub">' + esc(e.time || 'All day') +
                    (e.kind ? ' &middot; ' + esc(e.kind) : '') + '</div></span></button>';
            }).join('') + dueDebts.map(function (d) {
                return '<button class="item" data-act="edit" data-coll="debts" data-id="' + d.id + '">' +
                    '<span class="grow"><b>' + esc(d.party) + '</b><div class="sub">Debt &middot; ' +
                    esc(d.direction || 'I owe') + ' &middot; ' + esc(money(d.amount, d.currency)) + '</div></span>' +
                    '<span class="pill late">Due</span></button>';
            }).join('');
            return '<section class="ccard"><div class="ccard-head"><div><h2>Today</h2>' +
                '<div class="sub">' + (evs.length + dueDebts.length ? (evs.length + dueDebts.length) + ' on the calendar' : 'Nothing on the calendar') + '</div></div>' +
                '<button class="btn small" data-act="add" data-coll="events">Add event</button></div>' +
                (items ? '<div class="list">' + items + '</div>' : '<div class="empty">Nothing on the calendar today.</div>') + '</section>';
        },
        calendar: function () {
            return '<section class="ccard"><div class="ccard-head"><div><h2>This month</h2>' +
                '<div class="sub">' + MONTHS[now.getMonth()] + ' ' + now.getFullYear() + '</div></div>' +
                '<button class="btn small ghost" data-act="tab" data-tab="month">Open</button></div>' +
                '<div class="cal mini">' + calGrid(now.getFullYear(), now.getMonth(), { dots: true, readonly: true }) + '</div></section>';
        },
        moneyTotal: function () {
            var n = S.accounts.length + S.investments.length;
            return '<section class="ccard"><div class="ccard-head"><div><h2>Money</h2>' +
                '<div class="sub">Across ' + n + ' accounts and holdings</div></div>' +
                '<button class="btn small ghost" data-act="tab" data-tab="money">Open</button></div>' +
                '<div class="money-total"><div class="big">' + money(base.total, S.settings.base) + ' <span>total</span></div>' +
                '<div class="cur-rows">' + Object.keys(by).sort().map(function (c) {
                    return '<div class="cur-row"><span>' + esc(c) + '</span><span>' + money(by[c], c) + '</span></div>';
                }).join('') + '</div></div></section>';
        }
    };

    var body = cards.filter(function (c) { return c.id !== 'rings'; }).map(function (c) {
        var fn = R[c.id];
        if (!fn) return '';
        return '<div class="card-slot ' + c.size + '" data-card="' + c.id + '">' + fn() + '</div>';
    }).join('');

    if (!body) {
        body = '<div class="empty" style="grid-column:1/-1"><b>Nothing on Today</b>Every card is hidden. Open Cards above to add the ones you want.</div>';
    }

    html += '<div class="cards">' + body + '</div>';
    html += '<div style="height:12px"></div>';
    return html;
};

/* ---------- goals ---------- */

VIEWS.goals = function () {
    var list = S.goals.slice().sort(function (a, b) {
        var sa = a.status === 'Done' ? 1 : 0, sb = b.status === 'Done' ? 1 : 0;
        if (sa !== sb) return sa - sb;
        return num(b.progress) - num(a.progress);
    });
    var active = S.goals.filter(function (g) { return g.status !== 'Done'; });
    var avg = active.length ? Math.round(active.reduce(function (s, g) { return s + num(g.progress); }, 0) / active.length) : 0;
    var byArea = {};
    active.forEach(function (g) { var a = g.area || 'Unassigned'; byArea[a] = (byArea[a] || 0) + 1; });
    var areaList = Object.keys(byArea).map(function (k) { return { label: k, value: byArea[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
    var closest = active.slice().sort(function (a, b) { return num(b.progress) - num(a.progress); }).slice(0, 5)
        .map(function (g) { return { label: g.title, value: num(g.progress) }; });

    var html = '<section class="sec"><div class="sec-head"><div><h2>Goals</h2><div class="sub">' +
        active.length + ' active</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="goals">Add goal</button></div>' +
        '<div class="sub" style="margin:-4px 0 12px">What you are working towards, and how far you are.</div>';

    if (!list.length) return html + emptyBox('No goals yet', 'Write down what you are working towards, with a target date.', 'goals') + '</section>';

    html += '</section>' + secBlock('Where they stand', active.length + ' active &middot; ' + S.goals.filter(function (g) { return g.status === 'Done'; }).length + ' done',
        stats([['Active', String(active.length)], ['Average progress', avg + '%'], ['Done', String(S.goals.filter(function (g) { return g.status === 'Done'; }).length)]]) +
        (areaList.length ? '<div class="eyebrow" style="margin:16px 0 8px">Active by area</div>' + bars(areaList) : '') +
        (closest.length ? '<div class="eyebrow" style="margin:16px 0 8px">Closest to done</div>' + bars(closest, { fmt: function (v) { return Math.round(num(v)) + '%'; } }) : ''));

    html += '<div class="stack" style="padding:0 16px 8px">' + list.map(function (g) {
        var p = Math.max(0, Math.min(100, num(g.progress)));
        var tag = g.status === 'Done' ? '<span class="tag teal">Done</span>' : (g.status === 'On hold' ? '<span class="tag amber">On hold</span>' : (g.area ? '<span class="tag">' + esc(g.area) + '</span>' : ''));
        return '<button class="card" data-act="edit" data-coll="goals" data-id="' + g.id + '">' +
            '<div class="row-between"><h3>' + esc(g.title) + '</h3>' + tag + '</div>' +
            '<div class="bar"><i style="width:' + p + '%"></i></div>' +
            '<div class="meta">' + p + '%' + (g.target ? ' &middot; by ' + esc(shortDate(g.target)) : '') + '</div>' +
            (g.note ? '<div class="body">' + esc(g.note) + '</div>' : '') + '</button>';
    }).join('') + '</div>';
    return html;
};

/* ---------- month ---------- */

VIEWS.month = function () {
    if (!S.settings.calY) { var n = new Date(); S.settings.calY = n.getFullYear(); S.settings.calM = n.getMonth(); }
    var y = S.settings.calY, m = S.settings.calM;
    var sel = S.settings.calSel || today();
    var evs = eventsOn(sel).sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
    var dbt = debtsDueOn(sel);
    var monthEvents = eventsInMonth(y, m);
    var monthCount = monthEvents.length;
    var monthRem = S.reminders.filter(function (r) { return !r.done && r.at && String(r.at).indexOf(y + '-' + String(m + 1).padStart(2, '0')) === 0; });

    var html = '<section class="sec"><div class="sec-head"><div><h2>Month</h2><div class="sub">' +
        'Your calendar: events and debts due &middot; ' + monthCount + ' event' + (monthCount === 1 ? '' : 's') + ' this month</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="events">Add event</button></div>' +
        '<div class="cal"><div class="cal-head"><b>' + MONTHS[m] + ' ' + y + '</b>' +
        '<div class="cal-nav"><button data-act="cal-prev" aria-label="Previous month">&#8249;</button>' +
        '<button data-act="cal-next" aria-label="Next month">&#8250;</button></div></div>' +
        calGrid(y, m, { dots: true, selected: sel }) + '</div>';

    html += '<div class="sec-head" style="margin-top:20px"><div><h2 style="font-size:16px">' + esc(relDay(sel)) + '</h2>' +
        '<div class="sub">' + ((evs.length + dbt.length) ? (evs.length + dbt.length) + ' planned' : 'Nothing planned') + '</div></div></div>';
    if (!evs.length && !dbt.length) {
        html += '<div class="empty">Nothing on this day. Tap Add event to put something in.</div>';
    } else {
        html += '<div class="list">' + evs.map(function (e) {
            return '<button class="item" data-act="edit" data-coll="events" data-id="' + e.id + '">' +
                '<span class="grow"><b>' + esc(e.title) + '</b><div class="sub">' + esc(e.time || 'All day') +
                (e.kind ? ' &middot; ' + esc(e.kind) : '') + (e.note ? ' &middot; ' + esc(e.note) : '') + '</div></span></button>';
        }).join('') + dbt.map(function (d) {
            return '<button class="item" data-act="edit" data-coll="debts" data-id="' + d.id + '">' +
                '<span class="grow"><b>' + esc(d.party) + '</b><div class="sub">Debt due &middot; ' +
                esc(d.direction || 'I owe') + ' &middot; ' + esc(money(d.amount, d.currency)) + '</div></span>' +
                '<span class="pill late">Due</span></button>';
        }).join('') + '</div>';
    }

    if (monthRem.length) {
        html += '<div class="sec-head" style="margin-top:20px"><div><h2 style="font-size:16px">Reminders</h2></div>' +
            '<button class="btn small ghost" data-act="add" data-coll="reminders">Add reminder</button></div><div class="list">' +
            monthRem.map(function (r) {
                return '<button class="item" data-act="edit" data-coll="reminders" data-id="' + r.id + '">' +
                    '<span class="grow"><b>' + esc(r.title) + '</b><div class="sub">' + esc(dateTimeLabel(r.at)) + '</div></span></button>';
            }).join('') + '</div>';
    }

    var byKind = {};
    monthEvents.forEach(function (e) { var k = e.kind || 'Other'; byKind[k] = (byKind[k] || 0) + 1; });
    var kindList = Object.keys(byKind).map(function (k) { return { label: k, value: byKind[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
    var perDay = {};
    monthEvents.forEach(function (e) { perDay[e.date] = (perDay[e.date] || 0) + 1; });
    var busiest = Object.keys(perDay).sort(function (a, b) { return perDay[b] - perDay[a]; })[0];
    var dueDebtCount = S.debts.filter(function (d) {
        return !d.settled && String(d.due || '').indexOf(y + '-' + String(m + 1).padStart(2, '0')) === 0;
    }).length;

    html += '</section>' + secBlock('The month at a glance', MONTHS[m] + ' ' + y,
        stats([['Events', String(monthCount)], ['Reminders', String(monthRem.length)], ['Debts due', String(dueDebtCount)]]) +
        (kindList.length ? '<div class="eyebrow" style="margin:16px 0 8px">Events by type</div>' + bars(kindList) : '') +
        (busiest ? '<div class="small muted" style="margin-top:12px">Busiest day: ' + esc(shortDate(busiest)) + ' with ' + perDay[busiest] + ' item' + (perDay[busiest] > 1 ? 's' : '') + '.</div>' : ''));

    return html;
};
