'use strict';

function accountOptions() {
    var list = [{ v: '', l: 'Not tied to an account' }];
    S.accounts.forEach(function (a) { list.push({ v: a.id, l: acctLabel(a) }); });
    return list;
}

var SCHEMA = {
    goals: {
        title: 'Goal', fields: [
            { k: 'title', t: 'text', l: 'Goal', req: true, ph: 'e.g. Save 200,000 this year' },
            { k: 'area', t: 'select', l: 'Area', opts: function () { return catNames('goalArea'); } },
            { k: 'progress', t: 'range', l: 'Progress' },
            { k: 'target', t: 'date', l: 'Target date' },
            { k: 'status', t: 'select', l: 'Status', opts: ['Active', 'On hold', 'Done'], def: 'Active' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    events: {
        title: 'Event', fields: [
            { k: 'title', t: 'text', l: 'What', req: true, ph: 'e.g. Dentist' },
            { k: 'date', t: 'date', l: 'Date', req: true, def: 'today' },
            { k: 'time', t: 'time', l: 'Time' },
            { k: 'kind', t: 'select', l: 'Kind of event', opts: function () { return catNames('eventKind'); }, def: 'Personal' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    dev: {
        title: 'Item', catScope: 'dev', fields: [
            { k: 'title', t: 'text', l: 'What it is', req: true, ph: 'e.g. Android with Kotlin' },
            { k: 'cat', t: 'select', l: 'Category', opts: function () { return catNames('dev'); } },
            { k: 'sub', t: 'select', l: 'Sub-category', opts: function () { return []; } },
            { k: 'progress', t: 'range', l: 'How far you are' },
            { k: 'hours', t: 'number', l: 'Hours logged' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    work: {
        title: 'Work item', fields: [
            { k: 'title', t: 'text', l: 'Task', req: true, ph: 'e.g. Send the Q1 report' },
            { k: 'project', t: 'text', l: 'Project' },
            { k: 'status', t: 'select', l: 'Status', opts: ['Next', 'Doing', 'Waiting', 'Done'], def: 'Next' },
            { k: 'priority', t: 'select', l: 'Priority', opts: ['Low', 'Normal', 'High'], def: 'Normal' },
            { k: 'due', t: 'date', l: 'Due date' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    accounts: {
        title: 'Account', fields: [
            { k: 'bank', t: 'text', l: 'Bank', req: true, ph: 'e.g. CIB' },
            { k: 'label', t: 'text', l: 'Account name', ph: 'e.g. Main current account' },
            { k: 'type', t: 'select', l: 'Kind of account', opts: function () { return catNames('accountType'); }, def: 'Current' },
            { k: 'balance', t: 'number', l: 'Balance when you started tracking' },
            { k: 'currency', t: 'select', l: 'Currency', opts: CURRENCIES, def: 'base' }
        ]
    },
    investments: {
        title: 'Holding', fields: [
            { k: 'name', t: 'text', l: 'Holding', req: true, ph: 'e.g. Gold, EGX 30 fund' },
            { k: 'kind', t: 'select', l: 'Kind of holding', opts: function () { return catNames('investKind'); }, def: 'Stocks' },
            { k: 'invested', t: 'number', l: 'Amount invested' },
            { k: 'value', t: 'number', l: 'Value now' },
            { k: 'currency', t: 'select', l: 'Currency', opts: CURRENCIES, def: 'base' }
        ]
    },
    habits: {
        title: 'Habit', fields: [
            { k: 'name', t: 'text', l: 'Habit', req: true, ph: 'e.g. Walk 30 minutes' }
        ]
    },
    log: {
        title: 'Entry', fields: [
            { k: 'title', t: 'text', l: 'Title', req: true, ph: 'e.g. Started the new plan' },
            { k: 'date', t: 'date', l: 'Date', req: true, def: 'today' },
            { k: 'mood', t: 'select', l: 'How it felt', opts: function () { return catNames('logMood'); } },
            { k: 'note', t: 'textarea', l: 'What happened' }
        ]
    },
    workExtra: {
        title: 'Work item', fields: [
            { k: 'title', t: 'text', l: 'What', req: true, ph: 'e.g. Call the client' },
            { k: 'who', t: 'text', l: 'Who with', ph: 'Name or company' },
            { k: 'date', t: 'date', l: 'Date' },
            { k: 'time', t: 'time', l: 'Time' },
            { k: 'status', t: 'select', l: 'Status', opts: ['Planned', 'Done', 'Cancelled'], def: 'Planned' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    followups: {
        title: 'Follow-up', fields: [
            { k: 'subject', t: 'text', l: 'Thread or subject', req: true, ph: 'e.g. Invoice from the studio' },
            { k: 'who', t: 'text', l: 'Who', ph: 'Name or address' },
            { k: 'need', t: 'text', l: 'What is needed', ph: 'e.g. Send the signed copy' },
            { k: 'due', t: 'date', l: 'Follow up by' },
            { k: 'since', t: 'date', l: 'Waiting since' },
            { k: 'chased', t: 'date', l: 'Last chased' },
            { k: 'status', t: 'select', l: 'Status', opts: ['Waiting on me', 'Waiting on them', 'Done'], def: 'Waiting on me' }
        ]
    },
    debts: {
        title: 'Debt', fields: [
            { k: 'party', t: 'text', l: 'Who', req: true, ph: 'e.g. Ahmed, or the furniture shop' },
            { k: 'direction', t: 'select', l: 'Which way', opts: ['I owe', 'Owed to me'], def: 'I owe' },
            { k: 'amount', t: 'number', l: 'Amount', ph: '0' },
            { k: 'currency', t: 'select', l: 'Currency', opts: CURRENCIES, def: 'base' },
            { k: 'due', t: 'date', l: 'Due date' },
            { k: 'settled', t: 'select', l: 'State', opts: ['Open', 'Settled'], def: 'Open' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    expenses: {
        title: 'Expense', fields: [
            { k: 'title', t: 'text', l: 'What', req: true, ph: 'e.g. Petrol' },
            { k: 'amount', t: 'number', l: 'Amount', ph: '0' },
            { k: 'account', t: 'select', l: 'Paid from', opts: accountOptions },
            { k: 'currency', t: 'select', l: 'Currency', opts: CURRENCIES, def: 'base' },
            { k: 'category', t: 'text', l: 'Category', ph: 'fuel, food, transport', list: 'category' },
            { k: 'date', t: 'date', l: 'Date', req: true, def: 'today' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    sessions: {
        title: 'Time entry', catScope: 'dev', fields: [
            { k: 'subject', t: 'text', l: 'What you did', req: true, ph: 'e.g. Chapter 4, or legs and back' },
            { k: 'cat', t: 'select', l: 'Category', opts: function () { return catNames('dev'); } },
            { k: 'sub', t: 'select', l: 'Sub-category', opts: function () { return []; } },
            { k: 'minutes', t: 'number', l: 'How long, in minutes', ph: '45' },
            { k: 'date', t: 'date', l: 'Day', req: true, def: 'today' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    income: {
        title: 'Money in', catScope: 'incomeSource', fields: [
            { k: 'amount', t: 'number', l: 'Amount', ph: '0' },
            { k: 'currency', t: 'select', l: 'Currency', opts: CURRENCIES, def: 'base' },
            { k: 'source', t: 'select', l: 'Where it came from', opts: function () { return catNames('incomeSource'); } },
            { k: 'account', t: 'select', l: 'Went into', opts: accountOptions },
            { k: 'date', t: 'date', l: 'Day it arrived', req: true, def: 'today' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    },
    reminders: {
        title: 'Reminder', fields: [
            { k: 'title', t: 'text', l: 'Remind me to', req: true, ph: 'e.g. Call the bank' },
            { k: 'at', t: 'datetime', l: 'When', req: true, def: 'nexthour' },
            { k: 'repeat', t: 'select', l: 'Repeat', opts: ['none', 'daily', 'weekly'], def: 'none' },
            { k: 'note', t: 'textarea', l: 'Notes' }
        ]
    }
};

function collectionArray(coll) { return S[coll] || []; }
function findRecord(coll, id) {
    var a = collectionArray(coll);
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
}

function defaultFor(f) {
    if (f.def === 'today') return today();
    if (f.def === 'base') return S.settings.base;
    if (f.def === 'nexthour') {
        var d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1);
        var pad = function (n) { return String(n).padStart(2, '0'); };
        return iso(d) + 'T' + pad(d.getHours()) + ':00';
    }
    if (f.def) return f.def;
    if (f.t === 'range') return 0;
    return '';
}

var FIELD_OPTS = {}, FIELD_LABELS = {};

function optVal(o) { return o && typeof o === 'object' ? String(o.v) : String(o); }
function optLabel(o) { return o && typeof o === 'object' ? String(o.l) : String(o); }
function fieldDisplay(field, value) {
    var opts = FIELD_OPTS[field] || [];
    for (var i = 0; i < opts.length; i++) if (optVal(opts[i]) === String(value)) return optLabel(opts[i]);
    return value;
}

function pickControl(name, value, opts, labelHtml, id, ph) {
    FIELD_OPTS[name] = (opts || []).slice();
    var v = value === undefined || value === null ? '' : String(value);
    return '<div class="field">' + labelHtml +
        '<input type="hidden" id="' + id + '" name="' + name + '" value="' + esc(v) + '">' +
        '<button type="button" class="pick" data-act="pick-option" data-field="' + name + '">' +
        '<span class="pick-val' + (v ? '' : ' muted') + '">' + esc(fieldDisplay(name, v) || (ph || 'Choose')) + '</span>' +
        '<svg class="pick-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button></div>';
}

function openPicker(field) {
    var opts = FIELD_OPTS[field] || [];
    var input = document.querySelector('[name="' + field + '"]');
    var cur = input ? input.value : '';
    var host = document.getElementById('picker');
    if (!host) return;
    host.innerHTML = '<div class="picker-back" data-act="close-picker"></div>' +
        '<div class="picker-panel" role="dialog" aria-modal="true" aria-label="Choose">' +
        '<div class="picker-head"><b>' + esc(FIELD_LABELS[field] || 'Choose') + '</b>' +
        '<button type="button" class="icon-btn" data-act="close-picker" aria-label="Close">&#10005;</button></div>' +
        '<div class="picker-list">' + (opts.length ? opts.map(function (o) {
            var on = optVal(o) === String(cur);
            return '<button type="button" class="pick-row' + (on ? ' on' : '') + '" data-act="choose-option" data-field="' + esc(field) + '" data-value="' + esc(optVal(o)) + '">' +
                '<span>' + esc(optLabel(o)) + '</span>' + (on ? '<span class="pick-tick">&#10003;</span>' : '') + '</button>';
        }).join('') : '<div class="picker-empty">Nothing to pick from yet.</div>') +
        (field === 'sub' ? '<button type="button" class="pick-row pick-new" data-act="sub-new">+ New sub-category</button>' : '') +
        '</div></div>';
    host.hidden = false;
}

function addSubPrompt() {
    var host = document.getElementById('picker');
    if (!host) return;
    var cat = document.querySelector('[name="cat"]');
    var catName = cat ? cat.value : '';
    host.innerHTML = '<div class="picker-back" data-act="close-picker"></div>' +
        '<div class="picker-panel" role="dialog" aria-modal="true" aria-label="New sub-category">' +
        '<div class="picker-head"><b>New sub-category' + (catName ? ' in ' + esc(catName) : '') + '</b>' +
        '<button type="button" class="icon-btn" data-act="close-picker" aria-label="Close">&#10005;</button></div>' +
        '<div style="padding:0 4px 10px"><input id="new-sub" type="text" placeholder="e.g. Courses, Books, Legs day" autocomplete="off"></div>' +
        '<div style="padding:0 4px 18px"><button type="button" class="btn primary block" data-act="sub-save">Add and use it</button></div>' +
        '</div>';
    host.hidden = false;
    var input = document.getElementById('new-sub');
    if (input) input.focus();
}

function saveSub() {
    var input = document.getElementById('new-sub');
    var name = input ? String(input.value || '').trim() : '';
    if (!name) { closePicker(); return; }
    var cat = document.querySelector('[name="cat"]');
    var catName = cat && cat.value ? cat.value : firstDevCat();
    addSubToCat(catName, name);
    FIELD_OPTS['sub'] = subsOf(catName);
    setPickValue('sub', name);
    closePicker();
    toast('Added ' + name + ' to ' + catName);
}

function closePicker() {
    var host = document.getElementById('picker');
    if (!host) return;
    host.hidden = true;
    host.innerHTML = '';
}

function setPickValue(field, value) {
    var input = document.querySelector('[name="' + field + '"]');
    if (!input) return;
    input.value = value;
    var btn = input.parentNode.querySelector('.pick');
    var lab = btn ? btn.querySelector('.pick-val') : null;
    if (lab) {
        lab.textContent = fieldDisplay(field, value) || 'Choose';
        lab.className = 'pick-val' + (value ? '' : ' muted');
    }
}

function chooseOption(field, value) {
    setPickValue(field, value);
    if (field === 'account') {
        var a = value ? acctById(value) : null;
        if (a && document.querySelector('[name="currency"]')) setPickValue('currency', acctCur(a));
    }
    if (field === 'cat') {
        var subs = subsOf(value);
        FIELD_OPTS['sub'] = subs;
        var cur = document.querySelector('[name="sub"]');
        var keep = cur && subs.indexOf(cur.value) >= 0 ? cur.value : (subs[0] || '');
        setPickValue('sub', keep);
    }
    closePicker();
}

function fieldHtml(f, value, coll) {
    var id = 'f-' + f.k;
    if (f.k === 'settled' && typeof value === 'boolean') value = value ? 'Settled' : 'Open';
    var v = value === undefined || value === null ? defaultFor(f) : value;
    var label = '<label for="' + id + '">' + esc(f.l) + '</label>';
    if (f.t === 'select') {
        FIELD_LABELS[f.k] = f.l;
        var opts = typeof f.opts === 'function' ? f.opts() : f.opts;
        return pickControl(f.k, v, opts || [], label, id);
    }
    if (f.t === 'textarea') {
        return '<div class="field">' + label + '<textarea id="' + id + '" name="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea></div>';
    }
    if (f.t === 'range') {
        return '<div class="field">' + label + '<div class="range-row"><input id="' + id + '" name="' + f.k + '" type="range" min="0" max="100" step="5" value="' + num(v) + '">' +
            '<output id="o-' + f.k + '">' + num(v) + '%</output></div></div>';
    }
    if (f.t === 'number') {
        return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="number" inputmode="decimal" step="any" value="' + esc(v) + '" placeholder="' + esc(f.ph || '0') + '"></div>';
    }
    if (f.t === 'date') {
        return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="date" value="' + esc(v) + '"></div>';
    }
    if (f.t === 'time') {
        return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="time" value="' + esc(v) + '"></div>';
    }
    if (f.t === 'datetime') {
        return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="datetime-local" value="' + esc(v) + '"></div>';
    }
    if (f.list) {
        var used = [], arr = coll ? (S[coll] || []) : [];
        arr.forEach(function (r) {
            var x = String(r[f.k] || '').trim();
            if (x && used.indexOf(x) < 0) used.push(x);
        });
        used.sort(function (a, b) { return a.localeCompare(b); });
        return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="text" list="dl-' + f.k + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '"' +
            (f.req ? ' required' : '') + '><datalist id="dl-' + f.k + '">' +
            used.map(function (x) { return '<option value="' + esc(x) + '"></option>'; }).join('') + '</datalist></div>';
    }
    return '<div class="field">' + label + '<input id="' + id + '" name="' + f.k + '" type="text" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '"' +
        (f.req ? ' required' : '') + '></div>';
}

var sheetColl = null, sheetId = null, sheetPreset = {};

function openForm(coll, id, preset) {
    var sc = SCHEMA[coll];
    if (!sc) return;
    var rec = id ? findRecord(coll, id) : null;
    sheetColl = coll; sheetId = id || null;
    sheetPreset = preset || {};
    var body = sc.fields.map(function (f) {
        var v = rec ? rec[f.k] : (f.k in sheetPreset ? sheetPreset[f.k] : undefined);
        if (f.k === 'cat') {
            if (!v) v = firstDevCat();
            if (rec && !rec.cat && rec.kind) v = rec.kind;
        }
        if (f.k === 'sub') {
            var catNow = rec ? (rec.cat || rec.kind) : (sheetPreset.cat || firstDevCat());
            if (!catNow) catNow = firstDevCat();
            var subs = subsOf(catNow);
            var copy = {};
            for (var kk in f) copy[kk] = f[kk];
            copy.opts = subs;
            if (!v) v = subs[0] || '';
            return fieldHtml(copy, v, coll);
        }
        return fieldHtml(f, v, coll);
    }).join('');
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="' + esc(sc.title) + '">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>' + (rec ? 'Edit ' + esc(sc.title.toLowerCase()) : 'New ' + esc(sc.title.toLowerCase())) + '</h2>' +
        '<button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<form id="rec-form" novalidate>' + body +
        '<div id="form-err" class="field" style="display:none"><div class="err"></div></div>' +
        '<div class="sheet-actions"><button type="submit" class="btn primary">Save</button>' +
        (rec ? '<button type="button" class="btn danger" data-act="del-record">Delete</button>' : '') +
        '</div>' +
        (sc.catScope ? '<button type="button" class="btn ghost block small" style="margin-top:10px" data-act="edit-cats" data-scope="' + sc.catScope + '">Rename or add categories</button>' : '') +
        '</form></div>';
    sheet.hidden = false;
    setBackHandled(true);
    var first = sheet.querySelector('input,select,textarea');
    if (first) first.focus({ preventScroll: true });
    var ranges = sheet.querySelectorAll('input[type="range"]');
    Array.prototype.forEach.call(ranges, function (r) {
        r.addEventListener('input', function () {
            var o = document.getElementById('o-' + r.name);
            if (o) o.textContent = r.value + '%';
        });
    });
}

function closeSheet() {
    var sheet = document.getElementById('sheet');
    sheet.hidden = true;
    sheet.innerHTML = '';
    sheetColl = null; sheetId = null;
    setBackHandled(false);
}

function setBackHandled(on) {
    if (window.Android && Android.setBackHandled) { try { Android.setBackHandled(!!on); } catch (e) { } }
}

function submitForm(ev) {
    ev.preventDefault();
    if (!sheetColl) return;
    var sc = SCHEMA[sheetColl];
    var form = document.getElementById('rec-form');
    var data = {}, missing = null;
    sc.fields.forEach(function (f) {
        var el = form.querySelector('[name="' + f.k + '"]');
        var v = el ? el.value : '';
        if (f.req && !String(v).trim()) missing = f;
        if (f.t === 'number') data[f.k] = v === '' ? null : num(v);
        else if (f.t === 'range') data[f.k] = num(v);
        else data[f.k] = String(v).trim();
    });
    if (missing) {
        var box = document.getElementById('form-err');
        box.style.display = 'block';
        box.querySelector('.err').textContent = missing.l + ' is needed.';
        return;
    }
    if (sheetColl === 'debts') data.settled = data.settled === 'Settled';
    if (sheetColl === 'workExtra' && !sheetId && sheetPreset.tab) data.tab = sheetPreset.tab;
    if (sheetId) {
        var rec = findRecord(sheetColl, sheetId);
        if (rec) for (var k in data) rec[k] = data[k];
    } else {
        var item = { id: uid(sheetColl) };
        for (var k2 in data) item[k2] = data[k2];
        S[sheetColl].unshift(item);
    }
    if (sheetColl === 'reminders') { askNotificationPermission(); }
    var wasNew = !sheetId;
    saveState();
    closeSheet();
    render();
    if (wasNew) toast('Saved');
}
