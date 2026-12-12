'use strict';

/* ---------- categories he names himself ---------- */

var CAT_SCOPE = null, CAT_EDIT = -1, CAT_SUB = -1;

var CAT_TITLES = {
    dev: ['Development categories', 'Each one gets its own block and its own chart. Add sub-categories inside them, like Courses and Books under Study.'],
    incomeSource: ['Where money comes from', 'The sources you pick from when you record money coming in.'],
    accountType: ['Kinds of account', 'Used when you add a bank account or wallet.'],
    investKind: ['Kinds of holding', 'Used when you add an investment.'],
    goalArea: ['Goal areas', 'Used to group your goals.'],
    eventKind: ['Kinds of event', 'Used on the calendar and in Today.'],
    logMood: ['How it felt', 'Used when you write a log entry.']
};

function openCategories(scope) {
    CAT_SCOPE = scope || 'dev';
    CAT_EDIT = -1;
    CAT_SUB = -1;
    renderCategories();
}

function catEntryName(it) { return typeof it === 'string' ? it : (it && it.name) || ''; }

function renderCategories() {
    var scope = CAT_SCOPE;
    var items = catScope(scope);
    var isDev = scope === 'dev';
    var meta = CAT_TITLES[scope] || ['Categories', ''];
    var sheet = document.getElementById('sheet');

    var rows = items.map(function (it, i) {
        var name = catEntryName(it);
        var subs = isDev ? ((it && it.subs) || []) : [];
        return '<div class="catrow">' +
            '<div class="catrow-head">' +
            '<button type="button" class="catname" data-act="cat-rename" data-i="' + i + '">' + esc(name) +
            (CAT_EDIT === i ? ' <span class="small muted">(editing)</span>' : '') + '</button>' +
            '<button type="button" class="icon-btn" data-act="cat-del" data-i="' + i + '" aria-label="Remove">&#10005;</button>' +
            '</div>' +
            (isDev ? '<div class="chips">' + subs.map(function (sub, j) {
                return '<span class="chip">' + esc(sub) +
                    '<button type="button" class="chip-x" data-act="sub-del" data-i="' + i + '" data-j="' + j + '" aria-label="Remove sub-category">&#10005;</button></span>';
            }).join('') +
            '<button type="button" class="chip add" data-act="sub-add" data-i="' + i + '">+ Sub-category</button></div>' : '') +
            '</div>';
    }).join('');

    if (!rows) rows = '<div class="empty" style="margin:6px 0 12px">Nothing here yet. Add your first name below.</div>';

    var mode = CAT_SUB >= 0 ? 'sub' : (CAT_EDIT >= 0 ? 'rename' : 'add');
    var placeholder = mode === 'sub'
        ? 'New sub-category in ' + catEntryName(items[CAT_SUB])
        : (mode === 'rename' ? 'Type the new name' : 'New name');
    var btnLabel = mode === 'sub' ? 'Add sub-category' : (mode === 'rename' ? 'Save name' : 'Add');

    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="' + esc(meta[0]) + '">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>' + esc(meta[0]) + '</h2>' +
        '<button type="button" class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<div class="note-box" style="margin-bottom:12px">' + esc(meta[1]) + '</div>' +
        '<div class="catlist">' + rows + '</div>' +
        '<div class="field" style="margin-top:14px"><label for="cat-new">' + esc(btnLabel) + '</label>' +
        '<div class="cat-add-row"><input id="cat-new" type="text" placeholder="' + esc(placeholder) + '" value="">' +
        '<button type="button" class="btn primary small" data-act="cat-submit">' + esc(btnLabel) + '</button></div></div>' +
        '<div class="sheet-actions"><button type="button" class="btn" data-act="cat-done">Done</button></div>' +
        '</div>';
    sheet.hidden = false;
    setBackHandled(true);
    var inp = document.getElementById('cat-new');
    if (inp) inp.focus({ preventScroll: true });
}

function catSubmit() {
    var inp = document.getElementById('cat-new');
    var name = (inp && inp.value || '').trim();
    if (!name) { toast('Type a name first'); return; }
    var items = catScope(CAT_SCOPE);

    if (CAT_SUB >= 0 && items[CAT_SUB]) {
        var cat = items[CAT_SUB];
        if (typeof cat === 'string') { cat = { name: cat, subs: [] }; items[CAT_SUB] = cat; }
        if (!cat.subs) cat.subs = [];
        if (cat.subs.indexOf(name) < 0) cat.subs.push(name);
        CAT_SUB = -1;
    } else if (CAT_EDIT >= 0 && items[CAT_EDIT] !== undefined) {
        var oldName = catEntryName(items[CAT_EDIT]);
        if (typeof items[CAT_EDIT] === 'string') items[CAT_EDIT] = name;
        else items[CAT_EDIT].name = name;
        renameInRecords(CAT_SCOPE, oldName, name);
        CAT_EDIT = -1;
    } else {
        if (CAT_SCOPE === 'dev') items.push({ name: name, subs: [] });
        else items.push(name);
    }
    saveState();
    renderCategories();
}

/* keep existing entries pointing at a renamed category */
function renameInRecords(scope, from, to) {
    if (scope === 'dev') {
        S.dev.forEach(function (x) { if ((x.cat || x.kind) === from) x.cat = to; });
        S.sessions.forEach(function (x) { if ((x.cat || x.kind) === from) x.cat = to; });
    } else if (scope === 'accountType') {
        S.accounts.forEach(function (x) { if (x.type === from) x.type = to; });
    } else if (scope === 'investKind') {
        S.investments.forEach(function (x) { if (x.kind === from) x.kind = to; });
    } else if (scope === 'goalArea') {
        S.goals.forEach(function (x) { if (x.area === from) x.area = to; });
    } else if (scope === 'eventKind') {
        S.events.forEach(function (x) { if (x.kind === from) x.kind = to; });
    } else if (scope === 'logMood') {
        S.log.forEach(function (x) { if (x.mood === from) x.mood = to; });
    } else if (scope === 'incomeSource') {
        S.income.forEach(function (x) { if (x.source === from) x.source = to; });
    }
}

function catDelete(i) {
    var items = catScope(CAT_SCOPE);
    if (items[i] === undefined) return;
    items.splice(i, 1);
    CAT_EDIT = -1; CAT_SUB = -1;
    saveState();
    renderCategories();
}

function subDelete(i, j) {
    var items = catScope(CAT_SCOPE);
    var cat = items[i];
    if (!cat || !cat.subs) return;
    cat.subs.splice(j, 1);
    saveState();
    renderCategories();
}
