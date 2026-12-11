'use strict';

/* ---------- development: study, gym and learning items ---------- */

function sessionList(kind, limit) {
    var list = sessionsOf(kind).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    return limit ? list.slice(0, limit) : list;
}

function sessionRow(s) {
    return '<button class="item" data-act="edit" data-coll="sessions" data-id="' + s.id + '">' +
        '<span class="grow"><b>' + esc(s.subject || (s.kind === 'Gym' ? 'Gym session' : 'Study session')) + '</b>' +
        '<div class="sub">' + esc(shortDate(s.date)) + ' &middot; ' + esc(minutesLabel(s.minutes)) +
        (s.note ? ' &middot; ' + esc(s.note) : '') + '</div></span>' +
        '<span class="pill">' + esc(s.kind || 'Study') + '</span></button>';
}

function subjectBars(kind, days) {
    var from = days ? iso(daysFromNow(-days)) : '';
    var list = sessionsOf(kind).filter(function (s) { return !from || String(s.date || '') >= from; });
    var by = {};
    list.forEach(function (s) { var k = s.subject || 'Unlabelled'; by[k] = (by[k] || 0) + num(s.minutes); });
    return Object.keys(by).map(function (k) { return { label: k, value: by[k] }; })
        .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
}

function weeklyCols(kind, n) {
    return lastWeeks(n).map(function (w) {
        var mins = sessionMinutes(sessionsOf(kind).filter(function (s) {
            var d = String(s.date || '');
            return d >= w.from && d <= w.to;
        }));
        return { label: w.label, value: mins };
    });
}

VIEWS.dev = function () {
    var now = new Date();
    var cats = devCats();
    var weekFrom = iso(mondayOf(new Date()));
    var monthFrom = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    var weekMin = minutesBetween(S.sessions, weekFrom);
    var monthMin = minutesBetween(S.sessions, monthFrom);

    var html = '<section class="sec"><div class="sec-head"><div><h2>Development</h2>' +
        '<div class="sub">Your own categories, each with its own entries and chart</div></div>' +
        '<button class="btn small" data-act="edit-cats" data-scope="dev">Categories</button></div>' +
        stats([['This week', minutesLabel(weekMin)], ['This month', minutesLabel(monthMin)], ['Entries', String(S.sessions.length)]]) +
        '</section>';

    if (!cats.length) {
        return html + '<section class="sec">' + emptyBox('No categories yet',
            'Add your first category, like Study or Gym, then everything you log lives under it.', null) +
            '<div style="height:12px"></div><button class="btn primary block" data-act="edit-cats" data-scope="dev">Add a category</button></section>';
    }

    html += '<div class="cat-grid">';
    cats.forEach(function (cat) {
        var name = cat.name;
        var items = devOfCat(name);
        var sess = sessionsOfCat(name).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        var last30 = iso(daysFromNow(-30));
        var min30 = minutesBetween(sess, last30);
        var preset = encodeURIComponent(name);
        var subs = (cat.subs || []).slice();

        var bySub = subs.map(function (sub) {
            var mins = minutesBetween(sess.filter(function (x) { return (x.sub || '') === sub; }), last30);
            return { label: sub, value: mins };
        }).filter(function (x) { return x.value > 0; });
        var untagged = minutesBetween(sess.filter(function (x) { return !x.sub || subs.indexOf(x.sub) < 0; }), last30);
        if (untagged > 0) bySub.push({ label: 'Other', value: untagged });

        html += '<section class="sec"><div class="sec-head"><div><h2 style="font-size:17px">' + esc(name) + '</h2>' +
            '<div class="sub">' + items.length + ' item' + (items.length === 1 ? '' : 's') + ' &middot; ' +
            sess.length + ' entr' + (sess.length === 1 ? 'y' : 'ies') + ' &middot; ' + esc(minutesLabel(min30)) + ' in 30 days</div></div></div>' +
            '<div class="head-actions">' +
            '<button class="btn small" data-act="add" data-coll="dev" data-preset="cat=' + preset + '">Add item</button>' +
            '<button class="btn small primary" data-act="add" data-coll="sessions" data-preset="cat=' + preset + '">Add time</button>' +
            '</div>';

        if (items.length) {
            html += '<div class="stack" style="margin-top:12px">' + items.map(function (x) {
                var p = Math.max(0, Math.min(100, num(x.progress)));
                return '<button class="card" data-act="edit" data-coll="dev" data-id="' + x.id + '">' +
                    '<div class="row-between"><h3>' + esc(x.title) + '</h3>' + (x.sub ? '<span class="tag">' + esc(x.sub) + '</span>' : '') + '</div>' +
                    '<div class="bar"><i style="width:' + p + '%"></i></div>' +
                    '<div class="meta">' + p + '%' + (num(x.hours) ? ' &middot; ' + num(x.hours) + ' h logged' : '') + '</div>' +
                    (x.note ? '<div class="body">' + esc(x.note) + '</div>' : '') + '</button>';
            }).join('') + '</div>';
        }

        if (sess.length) {
            html += '<div class="eyebrow" style="margin:14px 0 8px">Recent time</div><div class="list">' +
                sess.slice(0, 5).map(function (x) {
                    return '<button class="item" data-act="edit" data-coll="sessions" data-id="' + x.id + '">' +
                        '<span class="grow"><b>' + esc(x.subject || 'Time entry') + '</b><div class="sub">' +
                        esc(shortDate(x.date)) + ' &middot; ' + esc(minutesLabel(x.minutes)) +
                        (x.sub ? ' &middot; ' + esc(x.sub) : '') + (x.note ? ' &middot; ' + esc(x.note) : '') +
                        '</div></span></button>';
                }).join('') + '</div>';
        }

        if (!items.length && !sess.length) {
            html += '<div class="empty" style="margin-top:12px">Nothing under ' + esc(name) + ' yet. Add an item to track, or log time you already spent.</div>';
        }

        html += '<div class="eyebrow" style="margin:16px 0 8px">Where the time went, last 30 days</div>' +
            (bySub.length ? bars(bySub, { fmt: function (v) { return minutesLabel(v); } })
                : chartEmpty({ empty: 'No time logged in ' + name + ' yet. Use Add time and this chart fills in.' })) +
            '</section>';
    });
    html += '</div>';

    /* anything filed under a category that is no longer in the list still shows here,
       so the count on Today and what he finds when he taps through always agree */
    var known = cats.map(function (c) { return c.name; });
    var stray = S.dev.filter(function (x) { return known.indexOf(resolveDevCat(x)) < 0; });
    var straySess = S.sessions.filter(function (x) { return known.indexOf(resolveDevCat(x)) < 0; });
    if (stray.length || straySess.length) {
        html += '<section class="sec"><div class="sec-head"><div><h2 style="font-size:17px">Not in a category</h2>' +
            '<div class="sub">' + stray.length + ' item' + (stray.length === 1 ? '' : 's') + ' filed under a category name that is not in your list any more. ' +
            'Open one and pick a category to put it back.</div></div></div>';
        if (stray.length) {
            html += '<div class="stack" style="margin-top:12px">' + stray.map(function (x) {
                var p = Math.max(0, Math.min(100, num(x.progress)));
                return '<button class="card" data-act="edit" data-coll="dev" data-id="' + x.id + '">' +
                    '<div class="row-between"><h3>' + esc(x.title) + '</h3>' + (x.cat || x.kind ? '<span class="tag">' + esc(x.cat || x.kind) + '</span>' : '') + '</div>' +
                    '<div class="bar"><i style="width:' + p + '%"></i></div>' +
                    '<div class="meta">' + p + '%</div></button>';
            }).join('') + '</div>';
        }
        if (straySess.length) {
            html += '<div class="list" style="margin-top:12px">' + straySess.slice(0, 10).map(function (x) {
                return '<button class="item" data-act="edit" data-coll="sessions" data-id="' + x.id + '">' +
                    '<span class="grow"><b>' + esc(x.subject || 'Time entry') + '</b><div class="sub">' +
                    esc(shortDate(x.date)) + ' &middot; ' + esc(minutesLabel(x.minutes)) + '</div></span></button>';
            }).join('') + '</div>';
        }
        html += '</section>';
    }

    return html;
};

/* ---------- work ---------- */

VIEWS.work = function () {
    var tabs = workTabs();
    var cur = workTab();
    var openTasks = workOpen().length;

    var strip = '<div class="subtabs inner" role="tablist" aria-label="Work tabs">' + tabs.map(function (t) {
        var n = t.name === 'Follow-ups'
            ? S.followups.filter(function (x) { return x.status === 'Waiting on them'; }).length
            : workRows(t.name).length;
        return '<button class="subtab" role="tab" aria-selected="' + (t.name === cur.name) + '" data-act="work-tab" data-name="' + esc(t.name) + '">' +
            esc(t.name) + ' <span class="tabcount">' + n + '</span></button>';
    }).join('') + '</div>' +
    '<div class="work-tools"><button class="order-pill" data-act="work-tabs-manage">' +
    '<span aria-hidden="true">&#9776;</span> Tabs</button></div>';

    var addBtn = cur.coll === 'work'
        ? '<button class="btn small primary" data-act="add" data-coll="work">Add task</button>'
        : (cur.name === 'Follow-ups'
            ? '<button class="btn small primary" data-act="add" data-coll="followups" data-preset="status=Waiting%20on%20them">Add follow-up</button>'
            : cur.coll === 'followups'
            ? '<button class="btn small primary" data-act="add" data-coll="followups">Add email</button>'
            : '<button class="btn small primary" data-act="add" data-coll="workExtra" data-preset="tab=' + encodeURIComponent(cur.name) + '">Add ' + esc(cur.name.toLowerCase().replace(/s$/, '')) + '</button>');

    var html = '<section class="sec"><div class="sec-head"><div><h2>Work</h2><div class="sub">' +
        'Everything work &middot; ' + openTasks + ' open task' + (openTasks === 1 ? '' : 's') + '</div></div>' + addBtn + '</div>' +
        strip + workTabBody(cur) + '</section>';

    if (cur.coll !== 'work') return html;

    var order = { 'Doing': 0, 'Next': 1, 'Waiting': 2, 'Done': 3 };
    var open = S.work.filter(function (w) { return w.status !== 'Done'; }).length;
    var done = S.work.filter(function (w) { return w.status === 'Done'; }).length;
    var late = S.work.filter(function (w) { return w.status !== 'Done' && w.due && w.due < today(); }).length;
    var byStatus = {};
    S.work.forEach(function (w) { var k = w.status || 'Next'; byStatus[k] = (byStatus[k] || 0) + 1; });
    var statusList = Object.keys(byStatus).map(function (k) { return { label: k, value: byStatus[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
    var byProject = {};
    S.work.forEach(function (w) {
        if (w.status === 'Done') return;
        var k = w.project || 'No project';
        byProject[k] = (byProject[k] || 0) + 1;
    });
    var projectList = Object.keys(byProject).map(function (k) { return { label: k, value: byProject[k] }; })
        .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);

    return html + secBlock('Workload', open + ' open items',
        (statusList.length ? '<div class="eyebrow" style="margin:0 0 8px">By status</div>' + bars(statusList) : '') +
        (projectList.length ? '<div class="eyebrow" style="margin:16px 0 8px">Open by project</div>' + bars(projectList) : '') +
        (late ? '<div class="small" style="margin-top:12px;color:var(--red)">' + late + ' item' + (late > 1 ? 's are' : ' is') + ' past the due date.</div>' : ''));
};

/* ---------- follow-ups: what he is waiting on someone else for ---------- */

function daysSince(s) {
    if (!s) return null;
    var a = new Date(s + 'T12:00:00'), b = new Date(today() + 'T12:00:00');
    if (isNaN(a.getTime())) return null;
    return Math.round((b - a) / 86400000);
}

function chaseLabel(due) {
    if (!due) return '';
    var t = today();
    if (due < t) {
        var d = Math.round((new Date(t + 'T12:00:00') - new Date(due + 'T12:00:00')) / 86400000);
        return d === 1 ? '1 day late' : d + ' days late';
    }
    if (due === t) return 'Chase today';
    if (due === iso(daysFromNow(1))) return 'Chase tomorrow';
    return 'Chase ' + shortDate(due);
}

function followupRow(x) {
    var late = x.due && x.due < today();
    var waited = daysSince(x.since);
    var bits = [];
    if (x.subject && x.subject !== x.who) bits.push(esc(x.subject));
    if (x.need) bits.push(esc(x.need));
    if (waited !== null && waited > 0) bits.push('waiting ' + waited + 'd');
    if (x.chased) bits.push('chased ' + shortDate(x.chased));
    return '<button class="item" data-act="edit" data-coll="followups" data-id="' + x.id + '">' +
        '<span class="grow"><b>' + esc(x.who || x.subject || 'Follow-up') + '</b>' +
        (bits.length ? '<div class="sub">' + bits.join(' &middot; ') + '</div>' : '') + '</span>' +
        (x.due ? '<span class="pill ' + (late ? 'late' : '') + '">' + esc(chaseLabel(x.due)) + '</span>' : '') +
        '<span class="pill chase" data-act="chase-followup" data-id="' + x.id + '">Chased</span></button>';
}

function followupGroup(title, list, late) {
    return '<div class="eyebrow" style="margin:18px 0 8px' + (late ? ';color:var(--red)' : '') + '">' +
        esc(title) + ' &middot; ' + list.length + '</div>' +
        '<div class="list">' + list.map(followupRow).join('') + '</div>';
}

function followupBoard(rows) {
    function byDue(a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); }
    var t = today(), week = iso(daysFromNow(7));
    var waiting = rows.filter(function (x) { return x.status === 'Waiting on them'; });
    var owed = rows.filter(function (x) { return x.status !== 'Done' && x.status !== 'Waiting on them'; });
    var overdue = waiting.filter(function (x) { return x.due && x.due < t; }).sort(byDue);
    var soon = waiting.filter(function (x) { return x.due && x.due >= t && x.due <= week; }).sort(byDue);
    var later = waiting.filter(function (x) { return !x.due || x.due > week; }).sort(byDue);

    var out = rows.length ? stats([['Waiting on others', String(waiting.length)], ['Past the date', String(overdue.length)], ['You owe', String(owed.length)]]) : '';

    if (!waiting.length) {
        out += '<div style="margin-top:14px">' + emptyBox(
            rows.length ? 'Nothing waiting on anyone' : 'Nothing you are waiting for yet',
            rows.length
                ? 'Everything on the list is done or waiting on you. Add what someone else owes you and the date you want to chase it.'
                : 'Add what you are waiting for, who has it, and the date you want to chase it. This list keeps the chasing in one place.',
            null) + '</div>' +
            '<div style="margin-top:12px"><button class="btn primary block" data-act="add" data-coll="followups" data-preset="status=Waiting%20on%20them">Add a follow-up</button></div>';
    } else {
        if (overdue.length) out += followupGroup('Past the date', overdue, true);
        if (soon.length) out += followupGroup('Chase this week', soon);
        if (later.length) out += followupGroup('Later', later);
    }

    if (owed.length) {
        out += '<div class="note-box" style="margin-top:14px">' + owed.length + (owed.length === 1 ? ' item is' : ' items are') +
            ' waiting on you rather than on them. Those stay under Emails.</div>';
    }
    return out;
}

function chaseFollowup(id) {
    var f = S.followups.filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    var next = iso(daysFromNow(7));
    f.chased = today();
    f.due = next;
    if (f.status !== 'Waiting on them') f.status = 'Waiting on them';
    saveState();
    render();
    toast('Chased · next ' + shortDate(next));
}

/* the list under whichever Work tab is open */
function workTabBody(cur) {
    var rows = workRows(cur.name);

    if (cur.coll === 'work') {
        var order = { 'Doing': 0, 'Next': 1, 'Waiting': 2, 'Done': 3 };
        var list = rows.slice().sort(function (a, b) {
            var oa = order[a.status] == null ? 1 : order[a.status], ob = order[b.status] == null ? 1 : order[b.status];
            if (oa !== ob) return oa - ob;
            return String(a.due || '9999').localeCompare(String(b.due || '9999'));
        });
        var open = rows.filter(function (w) { return w.status !== 'Done'; }).length;
        var done = rows.filter(function (w) { return w.status === 'Done'; }).length;
        var late = rows.filter(function (w) { return w.status !== 'Done' && w.due && w.due < today(); }).length;
        var out = stats([['Open', String(open)], ['Late', String(late)], ['Done', String(done)]]);
        if (!list.length) return out + emptyBox('No tasks yet', 'Add the things you have to do, with a due date and a status.', 'work');
        return out + '<div class="list" style="margin-top:14px">' + list.map(function (w) {
            var isLate = w.status !== 'Done' && w.due && w.due < today();
            var pill = w.status === 'Done' ? '<span class="pill done">Done</span>' : (isLate ? '<span class="pill late">Late</span>' : '<span class="pill">' + esc(w.status || 'Next') + '</span>');
            return '<button class="item" data-act="edit" data-coll="work" data-id="' + w.id + '">' +
                '<span class="grow"><b>' + esc(w.title) + '</b><div class="sub">' +
                (w.project ? esc(w.project) : 'No project') + (w.due ? ' &middot; ' + esc(relDay(w.due)) : '') +
                (w.priority && w.priority !== 'Normal' ? ' &middot; ' + esc(w.priority) : '') + '</div></span>' + pill + '</button>';
        }).join('') + '</div>';
    }

    if (cur.coll === 'followups' && cur.name === 'Follow-ups') return followupBoard(rows);

    if (cur.coll === 'followups') {
        var f = rows.slice().sort(function (a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); });
        if (!f.length) return emptyBox('No emails tracked', 'Who you owe a reply, what you are waiting for, and by when.', 'followups');
        return '<div class="list">' + f.map(function (x) {
            var pill = x.status === 'Done' ? '<span class="pill done">Done</span>' : '<span class="pill">' + esc(x.status || 'Waiting on me') + '</span>';
            return '<button class="item" data-act="edit" data-coll="followups" data-id="' + x.id + '">' +
                '<span class="grow"><b>' + esc(x.subject) + '</b><div class="sub">' +
                (x.who ? esc(x.who) : 'No name') + (x.need ? ' &middot; ' + esc(x.need) : '') +
                (x.due ? ' &middot; ' + esc(relDay(x.due)) : '') + '</div></span>' + pill + '</button>';
        }).join('') + '</div>';
    }

    var extra = rows.slice().sort(function (a, b) { return String(b.date || b.due || '').localeCompare(String(a.date || a.due || '')); });
    if (!extra.length) {
        return emptyBox('Nothing in ' + cur.name + ' yet',
            'Add a ' + cur.name.toLowerCase().replace(/s$/, '') + ' and it stays under this tab. Add more tabs with Tabs if you need them.',
            'workExtra');
    }
    return '<div class="list">' + extra.map(function (x) {
        var pill = x.status === 'Done' ? '<span class="pill done">Done</span>' : (x.status ? '<span class="pill">' + esc(x.status) + '</span>' : '');
        return '<button class="item" data-act="edit" data-coll="workExtra" data-id="' + x.id + '">' +
            '<span class="grow"><b>' + esc(x.title) + '</b><div class="sub">' +
            (x.who ? esc(x.who) : 'No name') +
            (x.date ? ' &middot; ' + esc(shortDate(x.date)) + (x.time ? ' ' + esc(x.time) : '') : '') +
            (x.note ? ' &middot; ' + esc(x.note) : '') + '</div></span>' + pill + '</button>';
    }).join('') + '</div>';
}

/* ---------- money ---------- */

function moneyMonth() {
    var now = new Date();
    var income = S.income.filter(function (x) { return sameMonth(x.date, now.getFullYear(), now.getMonth()); });
    var spend = expensesInMonth(now.getFullYear(), now.getMonth());
    var inTotal = 0, outTotal = 0;
    income.forEach(function (x) { inTotal += num(x.amount); });
    spend.forEach(function (x) { outTotal += num(x.amount); });
    return { income: income, spend: spend, inTotal: inTotal, outTotal: outTotal };
}

VIEWS.money = function () {
    var by = totals();
    var base = toBase(by);
    var cur = Object.keys(by).sort();
    var series = netSeries(8);
    var dt = debtTotals();
    var all = ledgerFor(null);
    var now = new Date();
    var ml = monthLedger(now.getFullYear(), now.getMonth());
    var inBase = toBase(ml.inByCur), outBase = toBase(ml.outByCur);
    var net = inBase.total - outBase.total;
    var loose = unassignedNote(all);

    var html = '<section class="sec"><div class="sec-head"><div><h2>Money</h2><div class="sub">' +
        'All in ' + esc(S.settings.base) + '</div></div></div>';

    html += '<div class="money-total"><div class="big">' + money(base.total, S.settings.base) + ' <span>in the accounts</span></div>' +
        '<div class="cur-rows">' + (cur.length ? cur.map(function (c) {
            return '<div class="cur-row"><span>' + esc(c) + '</span><span>' + money(by[c], c) + '</span></div>';
        }).join('') : '<div class="cur-row"><span>No accounts yet</span><span></span></div>') + '</div>' +
        (base.missing.length ? '<div class="small muted" style="margin-top:8px">No rate for ' + base.missing.map(esc).join(', ') + ' yet. Add one in Settings.</div>' : '') +
        (loose ? '<div class="small muted" style="margin-top:8px">' + esc(loose.text) + ' with no account, so not in these balances. Still counted in this month below.</div>' : '') +
        '<div class="eyebrow" style="margin:14px 0 8px">Month by month</div>' +
        (series.some(function (x) { return num(x.value); })
            ? cols(series, { fmt: function (v) { return num(v) ? compact(v, S.settings.base) : '-'; } })
            : chartEmpty({ empty: 'Record money in or an expense and this fills in on its own.' })) +
        '</div>';

    html += stats([['Came in', compact(inBase.total, S.settings.base)],
        ['Went out', compact(outBase.total, S.settings.base)],
        ['Left', (net > 0 ? '+' : '') + compact(net, S.settings.base)]]);

    html += '<div class="grid" style="margin-top:16px;padding:0">' +
        tile('months', 'Months', (net > 0 ? '+' : '') + compact(net, S.settings.base), 'left this month') +
        tile('accounts', 'Accounts', String(S.accounts.length), compact(base.total, S.settings.base)) +
        tile('investments', 'Investments', String(S.investments.length), 'holdings') +
        tile('debts', 'Debts', String(openDebts().length), 'open') +
        tile('income', 'Money in', compact(inBase.total, S.settings.base), 'this month') +
        tile('expenses', 'Expenses', compact(outBase.total, S.settings.base), 'this month') +
        '</div></section>';

    var byType = {};
    S.accounts.forEach(function (a) { var k = a.type || 'Other'; byType[k] = (byType[k] || 0) + accountNow(a, all); });
    var typeList = Object.keys(byType).map(function (k) { return { label: k, value: byType[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
    var bySource = {};
    S.income.forEach(function (x) {
        if (String(x.date || '').indexOf(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')) !== 0) return;
        var k = x.source || 'Unnamed'; bySource[k] = (bySource[k] || 0) + num(x.amount);
    });
    var sourceList = Object.keys(bySource).map(function (k) { return { label: k, value: bySource[k] }; })
        .sort(function (a, b) { return b.value - a.value; });
    var gainList = S.investments.map(function (i) { return { label: i.name, value: num(i.value) - num(i.invested) }; })
        .sort(function (a, b) { return b.value - a.value; });

    if (!S.accounts.length && !S.investments.length && !S.debts.length && !S.income.length && !S.expenses.length) {
        return html + secBlock('Analysis', 'It fills in as you add things',
            chartEmpty({ empty: 'Nothing to analyse yet. Add an account, a holding, money in or an expense.' }));
    }

    return html + secBlock('Analysis', 'Where the money sits and where it moves',
        (typeList.length ? '<div class="eyebrow" style="margin:0 0 8px">Balances by account type</div>' +
            bars(typeList, { fmt: function (v) { return money(v, S.settings.base); } }) : '') +
        (sourceList.length ? '<div class="eyebrow" style="margin:16px 0 8px">Where the money came from this month</div>' +
            bars(sourceList, { fmt: function (v) { return money(v, S.settings.base); } }) : '') +
        (gainList.length ? '<div class="eyebrow" style="margin:16px 0 8px">Gain or loss per holding</div>' +
            bars(gainList, { fmt: function (v) { return (num(v) > 0 ? '+' : '') + money(v, S.settings.base); } }) : '') +
        '<div class="eyebrow" style="margin:16px 0 8px">Debts</div>' +
        stats([['I owe', compact(dt.owe, S.settings.base)], ['Owed to me', compact(dt.owed, S.settings.base)],
            ['Net', compact(dt.owed - dt.owe, S.settings.base)]]) +
        '');
};

/* ---------- accounts ---------- */

VIEWS.accounts = function () {
    var all = ledgerFor(null);
    var now = new Date();
    var ml = monthLedger(now.getFullYear(), now.getMonth());
    var by = totals();
    var base = toBase(by);
    var list = S.accounts.slice().sort(function (a, b) { return String(a.bank || '').localeCompare(String(b.bank || '')); });
    var loose = unassignedNote(all);

    var html = '<section class="sec"><div class="sec-head"><div><h2>Accounts</h2><div class="sub">' +
        'Each balance follows the money you put in and take out &middot; ' + list.length + ' account' + (list.length === 1 ? '' : 's') + '</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="accounts">Add account</button></div>';
    if (!list.length) {
        return html + emptyBox('No accounts yet', 'Add each bank account, wallet or cash you keep money in. Expenses and money in are then tied to one, and its balance follows.', 'accounts') + '</section>';
    }
    html += '<div class="money-total"><div class="big">' + money(base.total, S.settings.base) + ' <span>in the accounts</span></div>' +
        '<div class="small muted" style="margin-top:8px">Add an account with what is in it today. After that, every expense paid from it and every payment into it moves the balance.</div>' +
        (loose ? '<div class="small muted" style="margin-top:6px">Not counted here: ' + esc(loose.text) + ' with no account chosen.</div>' : '') + '</div>';

    html += '<div class="list" style="margin-top:12px">' + list.map(function (a) {
        var row = ml.byId[a.id] || { in: 0, out: 0 };
        var moved = row.in || row.out;
        return '<button class="item" data-act="edit" data-coll="accounts" data-id="' + a.id + '">' +
            '<span class="grow"><b>' + esc(acctLabel(a)) + '</b><div class="sub">' +
            esc(a.bank || '') + (a.type ? ' &middot; ' + esc(a.type) : '') +
            (moved ? ' &middot; this month ' + (row.in ? 'in ' + esc(compact(row.in, acctCur(a))) : '') +
                (row.in && row.out ? ' / ' : '') + (row.out ? 'out ' + esc(compact(row.out, acctCur(a))) : '') : '') +
            '</div></span>' +
            '<span class="pill">' + esc(money(accountNow(a, all), acctCur(a))) + '</span></button>';
    }).join('') + '</div>';

    var byType = {};
    S.accounts.forEach(function (a) { var k = a.type || 'Other'; byType[k] = (byType[k] || 0) + accountNow(a, all); });
    var typeList = Object.keys(byType).map(function (k) { return { label: k, value: byType[k] }; })
        .sort(function (x, y) { return y.value - x.value; });
    return html + '</section>' + secBlock('Where the balances sit', 'By the kind of account',
        bars(typeList, { fmt: function (v) { return money(v, S.settings.base); } }));
};

/* ---------- one month at a glance ---------- */

VIEWS.months = function () {
    if (!S.settings.moneyMonth) S.settings.moneyMonth = monthKey(new Date());
    var parts = String(S.settings.moneyMonth).split('-');
    var y = +parts[0], m = +parts[1] - 1;
    var ml = monthLedger(y, m);
    var inBase = toBase(ml.inByCur), outBase = toBase(ml.outByCur);
    var net = inBase.total - outBase.total;
    var label = MONTHS[m] + ' ' + y;
    var loose = unassignedNote(ml);
    var rows = S.accounts.map(function (a) {
        var r = ml.byId[a.id] || { in: 0, out: 0 };
        return { acct: a, in: r.in, out: r.out, net: r.in - r.out, cur: acctCur(a) };
    }).filter(function (r) { return r.in || r.out; });
    var idle = S.accounts.length - rows.length;

    var html = '<section class="sec"><div class="sec-head"><div><h2>Months</h2>' +
        '<div class="sub">What came in, what went out, and what is left</div></div></div>';

    html += '<div class="monthnav">' +
        '<button class="icon-btn" data-act="money-month" data-step="-1" aria-label="Previous month">&#8249;</button>' +
        '<b>' + esc(label) + '</b>' +
        '<button class="icon-btn" data-act="money-month" data-step="1" aria-label="Next month">&#8250;</button>' +
        '</div>';

    html += stats([['Came in', compact(inBase.total, S.settings.base)],
        ['Went out', compact(outBase.total, S.settings.base)],
        ['Difference', (net > 0 ? '+' : '') + compact(net, S.settings.base)]]);

    if (!rows.length && !loose) {
        return html + '<div style="height:12px"></div>' +
            emptyBox('Nothing recorded in ' + label, 'Add money in or an expense dated in this month, and the totals here fill in.', null) +
            '<div style="height:12px"></div><button class="btn primary block" data-act="add" data-coll="expenses">Add an expense</button></section>';
    }

    html += '<div class="sec-head" style="margin-top:18px"><div><h2 style="font-size:16px">Per account</h2>' +
        '<div class="sub">' + (idle ? idle + ' account' + (idle === 1 ? '' : 's') + ' with no movement this month' : 'Every account moved') + '</div></div></div>' +
        '<div class="panel"><table class="mtable"><thead><tr><th>Account</th><th>In</th><th>Out</th><th>Net</th></tr></thead><tbody>' +
        rows.map(function (r) {
            return '<tr><td>' + esc(acctLabel(r.acct)) + '</td>' +
                '<td>' + esc(r.in ? compact(r.in, r.cur) : '-') + '</td>' +
                '<td>' + esc(r.out ? compact(r.out, r.cur) : '-') + '</td>' +
                '<td>' + esc((r.net > 0 ? '+' : '') + (r.net ? compact(r.net, r.cur) : '0')) + '</td></tr>';
        }).join('') +
        (loose ? '<tr class="loose"><td>No account chosen</td><td>' + esc(ml.unInN ? compact(toBase(ml.unInByCur).total, S.settings.base) : '-') + '</td>' +
            '<td>' + esc(ml.unOutN ? compact(toBase(ml.unOutByCur).total, S.settings.base) : '-') + '</td>' +
            '<td>' + esc(compact(toBase(ml.unInByCur).total - toBase(ml.unOutByCur).total, S.settings.base)) + '</td></tr>' : '') +
        '</tbody></table>' +
        (loose ? '<div class="small muted" style="margin-top:10px">' + esc(loose.text) + ' with no account chosen. Counted in the month totals, not in any account balance.</div>' : '') +
        '</div>';

    var mCats = [];
    (function () {
        var byCat = {};
        S.expenses.forEach(function (e) {
            if (String(e.date || '').indexOf(y + '-' + String(m + 1).padStart(2, '0')) !== 0) return;
            var k = e.category || 'Uncategorised';
            byCat[k] = (byCat[k] || 0) + num(e.amount);
        });
        mCats = Object.keys(byCat).map(function (k) { return { label: k, value: byCat[k] }; })
            .sort(function (a, b) { return b.value - a.value; });
    })();
    if (mCats.length) {
        var mTotal = mCats.reduce(function (t, c) { return t + c.value; }, 0);
        html += secBlock('Where the spending went', mCats[0].label + ' takes the most, ' +
            Math.round(mCats[0].value / mTotal * 100) + '% of ' + label,
            bars(mCats, { fmt: function (v) { return money(v, S.settings.base); } }));
    }

    var hist = [];
    for (var i = 5; i >= 0; i--) {
        var d = new Date(y, m - i, 1);
        var h = monthLedger(d.getFullYear(), d.getMonth());
        hist.push({ label: MONTHS[d.getMonth()].slice(0, 3), value: toBase(h.inByCur).total - toBase(h.outByCur).total });
    }
    html += secBlock('Last 6 months', 'Difference between money in and money out',
        cols(hist, { fmt: function (v) { return num(v) ? compact(v) : '-'; } }));

    return html + '</section>';
};

/* ---------- investments ---------- */

VIEWS.investments = function () {
    var invested = 0, value = 0;
    S.investments.forEach(function (i) { invested += num(i.invested); value += num(i.value); });
    var gain = value - invested;
    var html = '<section class="sec"><div class="sec-head"><div><h2>Investments</h2><div class="sub">' +
        'What you hold and what it is worth now &middot; ' + S.investments.length + ' holdings</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="investments">Add holding</button></div>';
    if (!S.investments.length) {
        return html + emptyBox('No holdings yet', 'Stocks, funds, gold, property. Add what you hold, what you put in and what it is worth.', 'investments') + '</section>';
    }
    html += stats([['Put in', compact(invested, S.settings.base)], ['Worth now', compact(value, S.settings.base)],
        ['Gain', (gain > 0 ? '+' : '') + compact(gain, S.settings.base)]]);
    html += '<div class="list" style="margin-top:12px">' + S.investments.map(function (i) {
        var g = num(i.value) - num(i.invested);
        var pct = num(i.invested) ? Math.round(g / num(i.invested) * 100) : 0;
        return '<button class="item" data-act="edit" data-coll="investments" data-id="' + i.id + '">' +
            '<span class="grow"><b>' + esc(i.name) + '</b><div class="sub">' + esc(i.kind || 'Holding') +
            (num(i.invested) ? ' &middot; in ' + esc(money(i.invested, i.currency)) : '') + '</div></span>' +
            '<span class="pill ' + (g >= 0 ? 'done' : 'late') + '">' + esc(money(i.value, i.currency)) +
            (num(i.invested) ? ' ' + (g >= 0 ? '+' : '') + pct + '%' : '') + '</span></button>';
    }).join('') + '</div></section>';

    var gainList = S.investments.map(function (i) { return { label: i.name, value: num(i.value) - num(i.invested) }; })
        .sort(function (a, b) { return b.value - a.value; });
    return html + secBlock('Gain or loss', 'Value now minus what you put in',
        bars(gainList, { fmt: function (v) { return (num(v) > 0 ? '+' : '') + money(v, S.settings.base); } }));
};

/* ---------- debts ---------- */

VIEWS.debts = function () {
    var dt = debtTotals();
    var debts = S.debts.slice().sort(function (a, b) {
        if (!!a.settled !== !!b.settled) return a.settled ? 1 : -1;
        return String(a.due || '9999').localeCompare(String(b.due || '9999'));
    });
    var html = '<section class="sec"><div class="sec-head"><div><h2>Debts</h2><div class="sub">' +
        'Who you owe and who owes you &middot; ' + openDebts().length + ' open</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="debts">Add debt</button></div>';
    html += stats([['I owe', compact(dt.owe, S.settings.base)], ['Owed to me', compact(dt.owed, S.settings.base)],
        ['Net', compact(dt.owed - dt.owe, S.settings.base)]]);
    if (!debts.length) {
        return html + '<div style="height:12px"></div>' + emptyBox('No debts tracked', 'Add who you owe, or who owes you, with the amount and a due date. Tap the circle to mark it settled.', 'debts') + '</section>';
    }
    html += '<div class="list" style="margin-top:12px">' + debts.map(function (d) {
        var mine = d.direction !== 'Owed to me';
        var late = !d.settled && d.due && d.due < today();
        return '<button class="item" data-act="edit" data-coll="debts" data-id="' + d.id + '">' +
            '<span class="tick ' + (d.settled ? 'on' : '') + '" data-act="toggle-debt" data-id="' + d.id + '">&#10003;</span>' +
            '<span class="grow"><b>' + esc(d.party) + '</b><div class="sub">' +
            esc(mine ? 'I owe' : 'Owes me') + (d.due ? ' &middot; ' + esc(relDay(d.due)) : '') +
            (d.note ? ' &middot; ' + esc(d.note) : '') + '</div></span>' +
            '<span class="pill ' + (d.settled ? 'done' : (late ? 'late' : '')) + '">' + esc(money(d.amount, d.currency)) + '</span></button>';
    }).join('') + '</div>' +
        '<div class="small muted" style="margin-top:10px">A debt with a due date also shows on the calendar and in Today.</div></section>';
    return html;
};

/* ---------- money in ---------- */

VIEWS.income = function () {
    var mm = moneyMonth();
    var list = S.income.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var months = lastMonths(6).map(function (m) {
        var t = 0;
        S.income.forEach(function (x) { if (sameMonth(x.date, m.y, m.m)) t += num(x.amount); });
        return { label: m.label, value: t };
    });
    var mlNow = monthLedger(new Date().getFullYear(), new Date().getMonth());
    var looseIn = unassignedNote(mlNow);
    var html = '<section class="sec"><div class="sec-head"><div><h2>Money in</h2><div class="sub">' +
        'What came in, where from and which account &middot; ' + esc(money(toBase(mlNow.inByCur).total, S.settings.base)) + ' this month</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="income">Add money in</button></div>';
    if (!list.length) {
        return html + emptyBox('Nothing recorded yet', 'Log money when it arrives: salary, a client payment, a profit, a transfer. Pick the source from your own list.', 'income') + '</section>';
    }
    html += '<div class="list">' + list.slice(0, 40).map(function (x) {
        return '<button class="item" data-act="edit" data-coll="income" data-id="' + x.id + '">' +
            '<span class="grow"><b>' + esc(x.source || 'Money in') + '</b><div class="sub">' +
            esc(shortDate(x.date)) + ' &middot; ' + esc(x.account ? (acctById(x.account) ? acctLabel(acctById(x.account)) : 'Deleted account') : 'no account') +
            (x.note ? ' &middot; ' + esc(x.note) : '') + '</div></span>' +
            '<span class="pill done">' + esc(money(x.amount, x.currency)) + '</span></button>';
    }).join('') + '</div></section>';

    var bySource = {};
    mm.income.forEach(function (x) { var k = x.source || 'Unnamed'; bySource[k] = (bySource[k] || 0) + num(x.amount); });
    var sourceList = Object.keys(bySource).map(function (k) { return { label: k, value: bySource[k] }; })
        .sort(function (a, b) { return b.value - a.value; });

    return html + secBlock('Where it came from', 'This month, by source',
        (sourceList.length ? bars(sourceList, { fmt: function (v) { return money(v, S.settings.base); } })
            : chartEmpty({ empty: 'No money in this month yet.' })) +
        '<div class="eyebrow" style="margin:16px 0 8px">Last 6 months</div>' +
        cols(months, { fmt: function (v) { return num(v) ? compact(v) : '-'; } }));
};

/* ---------- reminders ---------- */

VIEWS.reminders = function () {
    var list = S.reminders.slice().sort(function (a, b) { return new Date(a.at || 0) - new Date(b.at || 0); });
    var open = list.filter(function (r) { return !r.done; });
    var html = '<section class="sec"><div class="sec-head"><div><h2>Reminders</h2><div class="sub">' +
        'Your phone notifies you at the time &middot; ' + open.length + ' still to come</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="reminders">Add reminder</button></div>';
    if (!list.length) {
        return html + emptyBox('No reminders', 'Add one and your phone will notify you at that time. Daily and weekly repeats are supported.', 'reminders') + '</section>';
    }
    html += '<div class="list">' + list.map(function (r) {
        var late = !r.done && r.at && new Date(r.at).getTime() < Date.now();
        return '<button class="item" data-act="edit" data-coll="reminders" data-id="' + r.id + '">' +
            '<span class="tick ' + (r.done ? 'on' : '') + '" data-act="toggle-reminder" data-id="' + r.id + '">&#10003;</span>' +
            '<span class="grow"><b>' + esc(r.title) + '</b><div class="sub">' + esc(dateTimeLabel(r.at)) +
            (r.repeat && r.repeat !== 'none' ? ' &middot; ' + esc(r.repeat) : '') + '</div></span>' +
            (r.done ? '<span class="pill done">Done</span>' : (late ? '<span class="pill late">Due</span>' : '')) + '</button>';
    }).join('') + '</div></section>';
    return html;
};

/* ---------- habits ---------- */

VIEWS.habits = function () {
    var html = '<section class="sec"><div class="sec-head"><div><h2>Habit chain</h2><div class="sub">' +
        'Tap each day you keep it &middot; ' + habitsDoneOn(today()) + ' of ' + S.habits.length + ' done today</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="habits">Add habit</button></div>';
    if (!S.habits.length) return html + emptyBox('No habits yet', 'Add one habit, then tap each day you keep it. The chain is the point.', 'habits') + '</section>';
    html += '<div class="stack">' + S.habits.map(function (h) {
        var days = [];
        for (var i = 6; i >= 0; i--) days.push(daysFromNow(-i));
        var st = habitStreak(h);
        return '<div class="card">' +
            '<div class="row-between"><h3>' + esc(h.name) + '</h3><span class="tag ' + (st > 0 ? 'teal' : '') + '">' + st + ' day' + (st === 1 ? '' : 's') + '</span></div>' +
            '<div class="habit-days">' + days.map(function (d) {
                var k = iso(d), on = habitDone(h, k);
                return '<button class="hday ' + (on ? 'on' : '') + '" data-act="toggle-habit" data-id="' + h.id + '" data-day="' + k + '">' +
                    '<span>' + DOW[(d.getDay() + 6) % 7] + '</span><b>' + d.getDate() + '</b></button>';
            }).join('') + '</div>' +
            '<div style="margin-top:10px"><button class="btn ghost small" data-act="edit" data-coll="habits" data-id="' + h.id + '">Rename or remove</button></div>' +
            '</div>';
    }).join('') + '</div></section>';

    var last30 = [];
    for (var i = 29; i >= 0; i--) last30.push(iso(daysFromNow(-i)));
    var perHabit = S.habits.map(function (h) {
        var n = 0;
        last30.forEach(function (d) { if (habitDone(h, d)) n++; });
        return { label: h.name, value: Math.round(n / 30 * 100) };
    }).sort(function (a, b) { return b.value - a.value; });

    return html + secBlock('Habit analysis', 'Last 30 days',
        (perHabit.length ? '<div class="eyebrow" style="margin:0 0 8px">Kept, out of 30 days</div>' +
            bars(perHabit, { fmt: function (v) { return Math.round(num(v)) + '%'; } }) : '') +
        '<div class="eyebrow" style="margin:16px 0 8px">Overall</div>' +
        stats([['Kept last 7 days', habitsWeekPct() + '%'],
            ['Habits', String(S.habits.length)],
            ['Best chain', Math.max.apply(null, S.habits.map(habitStreak).concat([0])) + 'd']]));
};

/* ---------- log ---------- */

VIEWS.log = function () {
    var list = S.log.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var html = '<section class="sec"><div class="sec-head"><div><h2>Log</h2><div class="sub">' +
        'Short notes on days that matter &middot; ' + list.length + ' entries</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="log">Add entry</button></div>';
    if (!list.length) return html + emptyBox('Nothing logged yet', 'A short note on the day, a decision, or something worth remembering.', 'log') + '</section>';
    html += '<div class="stack">' + list.map(function (e) {
        return '<button class="card" data-act="edit" data-coll="log" data-id="' + e.id + '">' +
            '<div class="row-between"><h3>' + esc(e.title) + '</h3>' + (e.mood ? '<span class="tag">' + esc(e.mood) + '</span>' : '') + '</div>' +
            '<div class="meta">' + esc(shortDate(e.date)) + '</div>' +
            (e.note ? '<div class="body">' + esc(e.note) + '</div>' : '') + '</button>';
    }).join('') + '</div></section>';

    var months = lastMonths(6).map(function (m) {
        var pre = m.key;
        return { label: m.label, value: S.log.filter(function (e) { return String(e.date || '').indexOf(pre) === 0; }).length };
    });
    var moods = {};
    S.log.forEach(function (e) { if (e.mood) moods[e.mood] = (moods[e.mood] || 0) + 1; });
    var moodList = Object.keys(moods).map(function (k) { return { label: k, value: moods[k] }; })
        .sort(function (a, b) { return b.value - a.value; });

    return html + secBlock('Log analysis', 'Last 6 months',
        '<div class="eyebrow" style="margin:0 0 8px">Entries per month</div>' + cols(months) +
        (moodList.length ? '<div class="eyebrow" style="margin:16px 0 8px">How it felt</div>' + bars(moodList) : ''));
};

/* ---------- emails ---------- */

VIEWS.emails = function () {
    var order = { 'Waiting on me': 0, 'Waiting on them': 1, 'Done': 2 };
    var list = S.followups.slice().sort(function (a, b) {
        var oa = order[a.status] == null ? 0 : order[a.status], ob = order[b.status] == null ? 0 : order[b.status];
        if (oa !== ob) return oa - ob;
        return String(a.due || '9999').localeCompare(String(b.due || '9999'));
    });
    var openN = list.filter(function (f) { return f.status !== 'Done'; }).length;
    var html = '<section class="sec"><div class="sec-head"><div><h2>Emails</h2><div class="sub">' +
        'Who you owe a reply, and what you are waiting for &middot; ' + openN + ' open</div></div>' +
        '<button class="btn small primary" data-act="add" data-coll="followups">Add follow-up</button></div>' +
        '<div class="note-box">This is your own follow-up list. The app does not read your inbox yet: there is no live Gmail connection inside it. Keep the thread here, and ask Instinct in chat when you want a thread checked or a reply drafted.</div>';
    if (!list.length) {
        html += '<div style="margin-top:12px">' + emptyBox('No follow-ups tracked', 'Who you owe a reply, what you are waiting for, and by when.', 'followups') + '</div>';
        return html + '</section>';
    }
    html += '<div class="list" style="margin-top:12px">' + list.map(function (f) {
        var pill = f.status === 'Done' ? '<span class="pill done">Done</span>' : (f.status === 'Waiting on them' ? '<span class="pill">Them</span>' : '<span class="pill late">Me</span>');
        return '<button class="item" data-act="edit" data-coll="followups" data-id="' + f.id + '">' +
            '<span class="grow"><b>' + esc(f.subject || f.who || 'Follow-up') + '</b><div class="sub">' +
            (f.who ? esc(f.who) : '') + (f.need ? ' &middot; ' + esc(f.need) : '') + (f.due ? ' &middot; ' + esc(relDay(f.due)) : '') +
            '</div></span>' + pill + '</button>';
    }).join('') + '</div></section>';

    var byStatus = {};
    S.followups.forEach(function (f) { var k = f.status || 'Waiting on me'; byStatus[k] = (byStatus[k] || 0) + 1; });
    var statusList = Object.keys(byStatus).map(function (k) { return { label: k, value: byStatus[k] }; });
    var oldest = list.filter(function (f) { return f.status !== 'Done' && f.due; })
        .sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); })[0];

    return html + secBlock('Follow-up analysis', openN + ' still open',
        (statusList.length ? bars(statusList) : '') +
        (oldest ? '<div class="small muted" style="margin-top:12px">Oldest waiting: ' + esc(oldest.subject || oldest.who || 'follow-up') +
            ' since ' + esc(shortDate(oldest.due)) + '.</div>' : ''));
};
