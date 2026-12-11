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
