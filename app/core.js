'use strict';

/* ---------- constants ---------- */

var CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED'];
var AREAS = ['Work', 'Money', 'Health', 'Learning', 'Personal', 'Family'];
var GROUPS = [
    { id: 'today', label: 'Today', subs: [{ id: 'today', label: 'Overview' }] },
    { id: 'plan', label: 'Agenda', subs: [
        { id: 'month', label: 'Calendar' }, { id: 'goals', label: 'Goals' },
        { id: 'reminders', label: 'Reminders' }, { id: 'work', label: 'Work' }
    ] },
    { id: 'money', label: 'Money', subs: [
        { id: 'money', label: 'Overview' }, { id: 'accounts', label: 'Accounts' },
        { id: 'investments', label: 'Investments' }, { id: 'debts', label: 'Debts' },
        { id: 'income', label: 'Money in' }, { id: 'expenses', label: 'Expenses' },
        { id: 'months', label: 'Months' }
    ] },
    { id: 'growth', label: 'Self', subs: [
        { id: 'dev', label: 'Development' }, { id: 'habits', label: 'Habits' },
        { id: 'wird', label: 'وِرد' }, { id: 'log', label: 'Log' }
    ] }
];
var DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* ---------- state ---------- */

function defaults() {
    return {
        v: 1,
        settings: {
            name: 'Mohamed',
            base: 'EGP',
            rates: {},
            tab: 'today',
            subs: {},
            permAsked: false,
            syncMap: {},
            workTabs: null,
            workTab: 'Tasks',
            todayCards: null,
            wirdName: 'وِرد',
            wirdSeeded: false,
            deleted: {}
        },
        goals: [], events: [], dev: [], work: [],
        accounts: [], investments: [], snapshots: [],
        habits: [], log: [], followups: [], reminders: [],
        debts: [], expenses: [], sessions: [], income: [], workExtra: [], wird: [],
        categories: null
    };
}

var S = loadState();

function loadState() {
    var raw = '';
    try {
        if (window.Android && Android.readData) raw = Android.readData() || '';
        else raw = localStorage.getItem('lifedesk.v1') || '';
    } catch (e) { raw = ''; }
    if (!raw) { var d0 = defaults(); d0.categories = defaultCategories(); return d0; }
    try {
        var d = JSON.parse(raw);
        var base = defaults();
        for (var k in base) if (!(k in d)) d[k] = base[k];
        for (var s in base.settings) if (!(s in d.settings)) d.settings[s] = base.settings[s];
        if (!d.categories) d.categories = defaultCategories();
        return d;
    } catch (e) { return defaults(); }
}

function saveLocal() {
    var json = JSON.stringify(S);
    try {
        if (window.Android && Android.writeData) Android.writeData(json);
        else localStorage.setItem('lifedesk.v1', json);
    } catch (e) { toast('Could not save on this device'); }
}

function saveState() {
    saveLocal();
    syncReminders();
    if (typeof pushWidgets === 'function') pushWidgets();
    if (typeof queuePush === 'function') queuePush();
}

/* ---------- home-screen widgets ---------- */

function widgetSnapshot() {
    try {
        var d = new Date();
        var t = today();
        var by = totals();
        var base = toBase(by);
        var rems = (typeof upcomingReminders === 'function') ? upcomingReminders(1) : [];
        var remAll = (typeof upcomingReminders === 'function') ? upcomingReminders() : [];
        var remNext = remAll.length ? remAll[0] : null;
        var items = (S.wird || []).map(function (x) {
            return {
                id: x.id, name: x.name, period: x.period || 'daily', done: wirdIsDone(x),
                /* the raw period keys, so the widget can work out "today" on the phone itself
                   and a new day shows the new day without the app being opened */
                doneKeys: Object.keys(x.done || {})
            };
        });
        var done = items.filter(function (x) { return x.done; }).length;
        return JSON.stringify({
            v: 2,
            day: t,
            date: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' }),
            habitsDone: habitsDoneOn(t),
            habitsTotal: S.habits.length,
            openTasks: workOpen().length,
            goals: S.goals.filter(function (g) { return g.status !== 'Done'; }).length,
            money: compact(base.total),
            moneyCur: S.settings.base,
            next: rems.length ? rems[0].title : '',
            nextAt: rems.length ? shortDate(iso(new Date(rems[0].at))) + ', ' +
                new Date(rems[0].at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
            events: eventsOn(t).length,
            remCount: remAll.length,
            remNext: remNext ? remNext.title : '',
            remAt: remNext ? new Date(remNext.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
            wirdName: wirdName(),
            wirdDone: done,
            wirdTotal: items.length,
            wird: items,
            /* raw dates for the parts that change with the day */
            habitDays: S.habits.map(function (h) { return Object.keys(h.days || {}).slice(-120); }),
            eventDates: S.events.map(function (e) { return e.date; }).filter(Boolean).slice(-400),
            remList: S.reminders.filter(function (r) { return !r.done && r.at; })
                .map(function (r) { return { title: r.title, at: new Date(r.at).getTime() }; })
                .filter(function (r) { return isFinite(r.at); })
                .sort(function (a, b) { return a.at - b.at; })
                .slice(0, 60)
        });
    } catch (e) { return '{}'; }
}

function pushWidgets() {
    try {
        if (window.Android && Android.pushWidgetData) Android.pushWidgetData(widgetSnapshot());
    } catch (e) { }
}

function applyWidgetAction(a) {
    if (!a) return;
    if (a.op === 'wird-set' && a.id) {
        var x = (S.wird || []).filter(function (i) { return i.id === a.id; })[0];
        if (!x) return;
        if (!x.done) x.done = {};
        var k = wirdKey(x.period || 'daily');
        if (a.done) x.done[k] = 1; else delete x.done[k];
    }
}

/* the app applies anything ticked on the home screen since it last ran */
window.__checkWidgetActions = function () {
    try {
        if (!window.Android || !Android.takeWidgetActions) return;
        var raw = Android.takeWidgetActions();
        if (!raw || raw === '[]') return;
        var list = JSON.parse(raw);
        if (!list.length) return;
        list.forEach(applyWidgetAction);
        saveState();
        render();
    } catch (e) { }
};

/* a widget button opened the app on a specific add form */
window.__quickAdd = function (coll) {
    var subs = { work: 'work', reminders: 'reminders', expenses: 'expenses', events: 'month', income: 'income', goals: 'goals' };
    if (typeof SCHEMA === 'undefined' || !SCHEMA[coll]) return false;
    setView(subs[coll] || coll);
    openForm(coll);
    return true;
};

/* ---------- navigation ---------- */

function groupById(id) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i];
    return GROUPS[0];
}
function groupOfSub(subId) {
    for (var i = 0; i < GROUPS.length; i++) {
        for (var j = 0; j < GROUPS[i].subs.length; j++) if (GROUPS[i].subs[j].id === subId) return GROUPS[i];
    }
    return null;
}
function currentGroup() {
    var g = groupById(S.settings.tab || 'today');
    if (!S.settings.subs) S.settings.subs = {};
    return g;
}
function currentSub() {
    var g = currentGroup();
    var wanted = (S.settings.subs || {})[g.id];
    var list = subOrder(g.id);
    for (var i = 0; i < list.length; i++) if (list[i].id === wanted) return wanted;
    return list[0].id;
}

/* the tabs inside a group, in the order he set, falling back to the built-in order */
function subOrder(groupId) {
    var g = groupById(groupId);
    if (!g) return [];
    var saved = (S.settings.subOrder || {})[groupId] || [];
    var out = [];
    saved.forEach(function (id) {
        var hit = g.subs.filter(function (s) { return s.id === id; })[0];
        if (hit && out.indexOf(hit) < 0) out.push(hit);
    });
    g.subs.forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); });
    return out;
}

/* the tabs inside Work: Tasks and Emails use their own records, the rest share one list */
function workTabs() {
    var saved = S.settings.workTabs;
    if (saved && saved.length) {
        /* Follow-ups was added after he may have arranged his own tabs: keep his order, add it once */
        var has = saved.some(function (t) { return t.name === 'Follow-ups'; });
        return has ? saved : saved.concat([{ name: 'Follow-ups', coll: 'followups' }]);
    }
    return [
        { name: 'Tasks', coll: 'work' },
        { name: 'Emails', coll: 'followups' },
        { name: 'Follow-ups', coll: 'followups' },
        { name: 'Meetings', coll: 'extra' },
        { name: 'Calls', coll: 'extra' }
    ];
}
function workTab() {
    var want = S.settings.workTab || 'Tasks';
    var list = workTabs();
    for (var i = 0; i < list.length; i++) if (list[i].name === want) return list[i];
    return list[0];
}
function workTabByName(name) {
    var list = workTabs();
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    return null;
}
function workRows(name) {
    var t = workTabByName(name);
    if (!t) return [];
    if (t.coll === 'work') return S.work;
    if (t.coll === 'followups') return S.followups;
    return S.workExtra.filter(function (x) { return (x.tab || '') === name; });
}
function saveWorkTabs(list) {
    S.settings.workTabs = list;
    saveState();
}

function moveSubOrder(groupId, subId, dir) {
    var list = subOrder(groupId).map(function (s) { return s.id; });
    var i = list.indexOf(subId), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return false;
    var t = list[i]; list[i] = list[j]; list[j] = t;
    if (!S.settings.subOrder) S.settings.subOrder = {};
    S.settings.subOrder[groupId] = list;
    saveState();
    return true;
}
function setView(subId) {
    var g = groupOfSub(subId);
    if (!g) return;
    S.settings.tab = g.id;
    if (!S.settings.subs) S.settings.subs = {};
    S.settings.subs[g.id] = subId;
    saveState();
    render();
    window.scrollTo(0, 0);
}

/* ---------- utils ---------- */

function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}
function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
}
function iso(d) {
    var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
}
function today() { return iso(new Date()); }
function parseISO(s) { var p = String(s || '').split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
function daysFromNow(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
function money(v, cur) {
    var n = Math.round(num(v));
    var s = n.toLocaleString('en-US');
    return (cur ? cur + ' ' : '') + s;
}
function shortDate(s) {
    if (!s) return '';
    var d = parseISO(s);
    if (isNaN(d.getTime())) return String(s);
    return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear();
}
function dateTimeLabel(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d.getTime())) return String(v);
    var t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return shortDate(iso(d)) + ', ' + t;
}
function relDay(s) {
    if (!s) return '';
    if (s === today()) return 'Today';
    if (s === iso(daysFromNow(1))) return 'Tomorrow';
    if (s === iso(daysFromNow(-1))) return 'Yesterday';
    return shortDate(s);
}
function byKey(a, k) { return a.slice().sort(function (x, y) { return String(x[k] || '').localeCompare(String(y[k] || '')); }); }

var toastTimer = null;
function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
}

/* ---------- derived numbers ---------- */

function totals() {
    var by = {};
    var all = ledgerFor(null);
    S.accounts.forEach(function (a) {
        var c = acctCur(a);
        by[c] = (by[c] || 0) + accountNow(a, all);
    });
    return by;
}
function toBase(by) {
    var t = 0, missing = [];
    for (var c in by) {
        if (c === S.settings.base) { t += by[c]; continue; }
        var r = num(S.settings.rates[c]);
        if (r > 0) t += by[c] * r; else missing.push(c);
    }
    return { total: t, missing: missing };
}
function habitDone(h, day) { return !!(h.days && h.days[day]); }
function habitStreak(h) {
    var d = new Date(); d.setHours(12, 0, 0, 0);
    if (!habitDone(h, iso(d))) d.setDate(d.getDate() - 1);
    var n = 0;
    while (habitDone(h, iso(d)) && n < 400) { n++; d.setDate(d.getDate() - 1); }
    return n;
}
function habitsDoneOn(day) {
    var n = 0;
    S.habits.forEach(function (h) { if (habitDone(h, day)) n++; });
    return n;
}
function habitsWeekPct() {
    if (!S.habits.length) return 0;
    var done = 0;
    for (var i = 0; i < 7; i++) done += habitsDoneOn(iso(daysFromNow(-i)));
    return Math.round(done / (S.habits.length * 7) * 100);
}
function workOpen() { return S.work.filter(function (w) { return w.status !== 'Done'; }); }
function workDueToday() {
    var t = today();
    return S.work.filter(function (w) { return w.status !== 'Done' && w.due && w.due <= t; });
}
function eventsOn(day) { return S.events.filter(function (e) { return e.date === day; }); }
function eventsInMonth(y, m) {
    var pre = y + '-' + String(m + 1).padStart(2, '0');
    return S.events.filter(function (e) { return String(e.date || '').indexOf(pre) === 0; });
}
function upcomingReminders(limit) {
    var now = Date.now();
    var list = S.reminders.filter(function (r) { return !r.done && r.at && new Date(r.at).getTime() > now - 3600000; })
        .sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    return limit ? list.slice(0, limit) : list;
}


/* ---------- categories he names himself ---------- */

function defaultCategories() {
    return {
        dev: [{ name: 'Study', subs: ['Course', 'Book'] }, { name: 'Gym', subs: ['Workout'] }],
        accountType: ['Current', 'Savings', 'Wallet', 'Credit', 'Cash'],
        investKind: ['Stocks', 'Funds', 'Gold', 'Property', 'Crypto'],
        goalArea: ['Work', 'Money', 'Health', 'Learning', 'Personal', 'Family'],
        eventKind: ['Work', 'Personal', 'Health', 'Money', 'Family'],
        logMood: ['Good', 'Okay', 'Hard', 'Proud', 'Tired'],
        incomeSource: ['Salary', 'Client', 'Profit', 'Transfer', 'Gift']
    };
}

function catScope(scope) {
    if (!S.categories) S.categories = defaultCategories();
    if (!S.categories[scope]) S.categories[scope] = [];
    return S.categories[scope];
}

function catNames(scope) {
    return catScope(scope).map(function (x) { return typeof x === 'string' ? x : x.name; })
        .filter(function (x) { return x; });
}

function devCats() {
    /* older saves kept plain names here, newer ones keep {name, subs}: accept both */
    return catScope('dev').map(function (x) {
        if (typeof x === 'string') return { name: x, subs: [] };
        return x && x.name ? { name: x.name, subs: (x.subs || []).slice() } : null;
    }).filter(function (x) { return x && x.name; });
}

/* which category a development item or time entry belongs to.
   Old records were saved with a kind (often a sub-category name) and no cat. */
function resolveDevCat(x) {
    var cats = devCats();
    var has = function (n) { return cats.some(function (c) { return c.name === n; }); };
    var name = x && x.cat ? x.cat : '';
    if (name && has(name)) return name;
    var kind = (x && (x.kind || x.sub)) || '';
    if (kind && has(kind)) return kind;
    for (var i = 0; i < cats.length; i++) {
        if ((cats[i].subs || []).indexOf(kind) >= 0) return cats[i].name;
    }
    return name || (cats[0] ? cats[0].name : '');
}

function subsOf(catName) {
    var hit = devCats().filter(function (x) { return x.name === catName; })[0];
    return hit ? (hit.subs || []).slice() : [];
}

function firstDevCat() { var c = devCats()[0]; return c ? c.name : 'Study'; }

/* ---------- debts ---------- */

function openDebts() { return S.debts.filter(function (d) { return !d.settled; }); }
function debtsDueOn(day) { return S.debts.filter(function (d) { return !d.settled && d.due === day; }); }
function debtTotals() {
    var owe = 0, owed = 0, byCur = {};
    S.debts.forEach(function (d) {
        if (d.settled) return;
        var c = d.currency || S.settings.base, amt = num(d.amount);
        if (!byCur[c]) byCur[c] = { owe: 0, owed: 0 };
        if (d.direction === 'Owed to me') { owed += amt; byCur[c].owed += amt; }
        else { owe += amt; byCur[c].owe += amt; }
    });
    return { owe: owe, owed: owed, byCur: byCur };
}

/* ---------- expenses ---------- */

function monthKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function expensesInMonth(y, m) {
    var pre = y + '-' + String(m + 1).padStart(2, '0');
    return S.expenses.filter(function (e) { return String(e.date || '').indexOf(pre) === 0; });
}
function expenseSum(list) { var t = 0; list.forEach(function (e) { t += num(e.amount); }); return t; }
function expensesByCategory(list) {
    var by = {};
    list.forEach(function (e) { var c = e.category || 'Other'; by[c] = (by[c] || 0) + num(e.amount); });
    return Object.keys(by).map(function (k) { return { label: k, value: by[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
}
/* ---------- money that follows the accounts ---------- */

function acctLabel(a) { return (a && (a.label || a.bank)) || 'Account'; }
function acctCur(a) { return (a && a.currency) || S.settings.base; }
function acctById(id) {
    for (var i = 0; i < S.accounts.length; i++) if (S.accounts[i].id === id) return S.accounts[i];
    return null;
}
function acctNames() { return S.accounts.map(acctLabel); }

/* One pass over money in and expenses. month is 'YYYY-MM' or null for all time.
   Amounts in a different currency from their account are kept apart, never added silently. */
function ledgerFor(month) {
    var byId = {};
    S.accounts.forEach(function (a) { byId[a.id] = { in: 0, out: 0, otherIn: 0, otherOut: 0 }; });
    var inByCur = {}, outByCur = {}, unInByCur = {}, unOutByCur = {};
    var unInN = 0, unOutN = 0;

    function inScope(dateStr) { return !month || String(dateStr || '').indexOf(month) === 0; }
    function add(map, cur, amt) { map[cur] = (map[cur] || 0) + amt; }

    S.income.forEach(function (x) {
        if (!inScope(x.date)) return;
        var c = x.currency || S.settings.base, amt = num(x.amount);
        add(inByCur, c, amt);
        var a = x.account ? acctById(x.account) : null;
        if (!a) { add(unInByCur, c, amt); unInN++; return; }
        if (acctCur(a) === c) byId[a.id].in += amt; else byId[a.id].otherIn += amt;
    });
    S.expenses.forEach(function (x) {
        if (!inScope(x.date)) return;
        var c = x.currency || S.settings.base, amt = num(x.amount);
        add(outByCur, c, amt);
        var a = x.account ? acctById(x.account) : null;
        if (!a) { add(unOutByCur, c, amt); unOutN++; return; }
        if (acctCur(a) === c) byId[a.id].out += amt; else byId[a.id].otherOut += amt;
    });
    return {
        byId: byId, inByCur: inByCur, outByCur: outByCur,
        unInByCur: unInByCur, unOutByCur: unOutByCur, unInN: unInN, unOutN: unOutN
    };
}

function accountNow(a, ledger) {
    var row = ledger.byId[a.id] || { in: 0, out: 0 };
    return num(a.balance) + row.in - row.out;
}

/* Money in minus money out for each of the last n months, straight from the records. */
function netSeries(n) {
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) {
        var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        var ml = monthLedger(d.getFullYear(), d.getMonth());
        out.push({ label: MONTHS[d.getMonth()].slice(0, 3), value: toBase(ml.inByCur).total - toBase(ml.outByCur).total });
    }
    return out;
}

/* On hand at the end of each of the last n months, computed from the records. */
function onHandSeries(n) {
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) {
        var start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        var endKey = monthKey(new Date(now.getFullYear(), now.getMonth() - i + 1, 1));
        var by = {};
        S.accounts.forEach(function (a) { var c = acctCur(a); by[c] = (by[c] || 0) + num(a.balance); });
        S.income.forEach(function (x) {
            if (String(x.date || '') >= endKey) return;
            var a = x.account ? acctById(x.account) : null, c = x.currency || S.settings.base;
            if (a && acctCur(a) === c) by[c] = (by[c] || 0) + num(x.amount);
        });
        S.expenses.forEach(function (x) {
            if (String(x.date || '') >= endKey) return;
            var a = x.account ? acctById(x.account) : null, c = x.currency || S.settings.base;
            if (a && acctCur(a) === c) by[c] = (by[c] || 0) - num(x.amount);
        });
        out.push({ label: MONTHS[start.getMonth()].slice(0, 3), value: toBase(by).total });
    }
    return out;
}

/* Sub-categories belong to him: add one while logging, without leaving the form. */
function addSubToCat(catName, sub) {
    var cats = catScope('dev');
    for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        var nm = typeof c === 'string' ? c : c.name;
        if (nm !== catName) continue;
        if (typeof c === 'string') { cats[i] = { name: nm, subs: [] }; c = cats[i]; }
        if (!c.subs) c.subs = [];
        if (c.subs.indexOf(sub) < 0) c.subs.push(sub);
        saveState();
        return true;
    }
    cats.push({ name: catName, subs: [sub] });
    saveState();
    return true;
}

function monthLedger(y, m) {
    return ledgerFor(y + '-' + String(m + 1).padStart(2, '0'));
}

/* What is left out of the account balances, said plainly. */
function unassignedNote(led) {
    var bits = [], n = 0;
    var inTotal = toBase(led.unInByCur);
    var outTotal = toBase(led.unOutByCur);
    if (led.unInN) { bits.push(led.unInN + ' money in (' + money(inTotal.total, S.settings.base) + ')'); n += led.unInN; }
    if (led.unOutN) { bits.push(led.unOutN + ' expense' + (led.unOutN === 1 ? '' : 's') + ' (' + money(outTotal.total, S.settings.base) + ')'); n += led.unOutN; }
    return bits.length ? { text: bits.join(' and '), plural: n > 1 } : null;
}

function lastMonths(n) {
    var out = [], now = new Date();
    for (var i = n - 1; i >= 0; i--) {
        var x = new Date(now.getFullYear(), now.getMonth() - i, 1);
        out.push({ y: x.getFullYear(), m: x.getMonth(), key: monthKey(x), label: MONTHS[x.getMonth()].slice(0, 3) });
    }
    return out;
}

/* ---------- study and gym sessions ---------- */

function sessionsOf(kind) { return S.sessions.filter(function (s) { return (s.kind || 'Study') === kind; }); }
function sessionMinutes(list) { var t = 0; list.forEach(function (s) { t += num(s.minutes); }); return t; }
function mondayOf(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
}
function sessionsSince(kind, day) { return sessionsOf(kind).filter(function (s) { return String(s.date || '') >= day; }); }
function sessionsInMonth(kind, y, m) {
    var pre = y + '-' + String(m + 1).padStart(2, '0');
    return sessionsOf(kind).filter(function (s) { return String(s.date || '').indexOf(pre) === 0; });
}
function minutesLabel(m) {
    m = Math.round(num(m));
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return h + ' h' + (r ? ' ' + r + ' m' : '');
}
function lastWeeks(n) {
    var out = [], mon = mondayOf(new Date());
    for (var i = n - 1; i >= 0; i--) {
        var start = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - i * 7);
        var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
        out.push({ from: iso(start), to: iso(end), label: (start.getDate()) + '/' + (start.getMonth() + 1) });
    }
    return out;
}
function sessionsOfCat(cat) {
    return S.sessions.filter(function (x) { return resolveDevCat(x) === cat; });
}
function devOfCat(cat) {
    return S.dev.filter(function (x) { return resolveDevCat(x) === cat; });
}
function minutesBetween(list, from, to) {
    var t = 0;
    list.forEach(function (x) {
        var d = String(x.date || '');
        if (d >= from && (!to || d <= to)) t += num(x.minutes);
    });
    return t;
}
function sameMonth(dateStr, y, m) {
    return String(dateStr || '').indexOf(y + '-' + String(m + 1).padStart(2, '0')) === 0;
}
function dayHasItems(day) { return eventsOn(day).length > 0 || debtsDueOn(day).length > 0; }

/* ---------- reminders bridge ---------- */

function syncReminders() {
    if (!(window.Android && Android.scheduleReminders)) return;
    var list = S.reminders.filter(function (r) { return !r.done && r.at; }).map(function (r) {
        return { id: r.id, title: r.title || 'Reminder', at: new Date(r.at).getTime(), repeat: r.repeat || 'none' };
    }).filter(function (r) { return r.at > Date.now(); });
    try { Android.scheduleReminders(JSON.stringify(list)); } catch (e) { }
}
function askNotificationPermission() {
    if (!S.settings.permAsked && window.Android && Android.requestNotificationPermission) {
        S.settings.permAsked = true;
        try { Android.requestNotificationPermission(); } catch (e) { }
    }
}

/* ---------- backup ---------- */

function backupJson() {
    return JSON.stringify({ app: 'lifedesk', exported: new Date().toISOString(), data: S }, null, 2);
}
function restoreJson(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return 'That text is not valid JSON.'; }
    var d = parsed && parsed.data ? parsed.data : parsed;
    if (!d || typeof d !== 'object' || !('goals' in d) || !('settings' in d)) return 'This does not look like a Life Desk backup.';
    var base = defaults();
    for (var k in base) if (!(k in d)) d[k] = base[k];
    for (var s in base.settings) if (!(d.settings[s] === undefined)) continue; else d.settings[s] = base.settings[s];
    S = d;
    saveState();
    return '';
}
