'use strict';

/* ---------- settings ---------- */

function openSettings() {
    var s = S.settings;
    var rateRows = CURRENCIES.filter(function (c) { return c !== s.base; }).map(function (c) {
        return '<div class="field"><label for="rate-' + c + '">1 ' + c + ' in ' + esc(s.base) + '</label>' +
            '<input id="rate-' + c + '" name="rate-' + c + '" type="number" inputmode="decimal" step="any" value="' + esc(s.rates[c] == null ? '' : s.rates[c]) + '" placeholder="0"></div>';
    }).join('');
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Settings">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>Settings</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<form id="settings-form" novalidate>' +
        '<div class="field"><label for="s-name">Your name</label><input id="s-name" name="name" type="text" value="' + esc(s.name) + '"></div>' +
        (function () {
            FIELD_LABELS['base'] = 'Base currency';
            return pickControl('base', s.base, CURRENCIES, '<label for="s-base">Base currency</label>', 's-base');
        })() +
        '<div class="eyebrow" style="margin:16px 0 8px">Exchange rates you set</div>' +
        '<div class="note-box" style="margin-bottom:12px">Used only to add different currencies into one total. These are your own numbers, not live rates.</div>' +
        rateRows +
        '<div class="sheet-actions"><button type="submit" class="btn primary">Save</button></div></form>' +
        '<div class="eyebrow" style="margin:20px 0 8px">Your own categories</div>' +
        '<div class="note-box" style="margin-bottom:10px">The names you pick from in forms. Rename them, remove them, add your own.</div>' +
        '<button class="btn block" data-act="edit-cats" data-scope="dev">Development categories</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="edit-cats" data-scope="incomeSource">Where money comes from</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="edit-cats" data-scope="accountType">Kinds of account</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="edit-cats" data-scope="investKind">Kinds of holding</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="edit-cats" data-scope="goalArea">Goal areas</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="edit-cats" data-scope="eventKind">Kinds of event</button>' +
        '<div class="eyebrow" style="margin:20px 0 8px">Account</div>' +
        (SYNC.session
            ? '<div class="note-box" style="margin-bottom:10px">Signed in as ' + esc(SYNC.session.email || 'your account') +
              '. Your data is saved in your account and on this device.</div>' +
              '<button class="btn block" data-act="sync-now">Sync now</button>' +
              '<div style="height:8px"></div><button class="btn block" data-act="sign-out">Sign out</button>'
            : '<div class="note-box" style="margin-bottom:10px">Not signed in. Everything stays on this device only.</div>' +
              '<button class="btn block" data-act="sign-in-screen">Sign in to sync</button>') +
        (window.Android ? '<div class="eyebrow" style="margin:20px 0 8px">Notifications</div>' +
        '<button class="btn block" data-act="perm">Allow reminders on this phone</button>' : '') +
        '<div class="eyebrow" style="margin:20px 0 8px">Backup</div>' +
        '<button class="btn block" data-act="save-file">Save a backup file</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="copy-backup">Copy backup text</button>' +
        '<div style="height:8px"></div><button class="btn block" data-act="open-restore">Restore from backup</button>' +
        '<div class="eyebrow" style="margin:20px 0 8px">About</div>' +
        '<div class="note-box">Life Desk 1.5.18 (build 43). Everything you type is saved on this device and, when you are signed in, in your own account. It works offline: if the phone cannot reach the server it says so and keeps your changes here until it can.</div>' +
        '</div>';
    sheet.hidden = false;
    setBackHandled(true);
}

function saveSettings(ev) {
    ev.preventDefault();
    var f = document.getElementById('settings-form');
    var name = f.querySelector('[name="name"]').value.trim();
    var base = f.querySelector('[name="base"]').value;
    S.settings.name = name || 'there';
    S.settings.base = base;
    CURRENCIES.forEach(function (c) {
        if (c === base) return;
        var el = f.querySelector('[name="rate-' + c + '"]');
        if (el) S.settings.rates[c] = el.value === '' ? null : num(el.value);
    });
    saveState();
    closeSheet();
    render();
    toast('Settings saved');
}

/* ---------- the tabs inside Work ---------- */

var WT_EDIT = -1;

function openWorkTabs() {
    var list = workTabs();
    var sheet = document.getElementById('sheet');
    var rows = list.map(function (t, i) {
        var n = workRows(t.name).length;
        return '<div class="catrow"><div class="catrow-head">' +
            '<button type="button" class="catname" data-act="wt-rename" data-i="' + i + '">' + esc(t.name) +
            (WT_EDIT === i ? ' <span class="small muted">(editing)</span>' : '') + '</button>' +
            '<span class="chips">' +
            '<span class="small muted" style="margin-right:6px">' + n + '</span>' +
            '<button type="button" class="icon-btn" data-act="wt-up" data-i="' + i + '" aria-label="Move up">&#8593;</button>' +
            '<button type="button" class="icon-btn" data-act="wt-down" data-i="' + i + '" aria-label="Move down">&#8595;</button>' +
            '<button type="button" class="icon-btn" data-act="wt-del" data-i="' + i + '" aria-label="Remove tab">&#10005;</button>' +
            '</span></div></div>';
    }).join('');

    var editing = WT_EDIT >= 0 && list[WT_EDIT];
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Work tabs">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>Work tabs</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<div class="note-box" style="margin-bottom:12px">Rename them, move them, add your own. The first one opens when you tap Work. The number is how many items are inside.</div>' +
        rows +
        '<div class="field" style="margin-top:14px"><label for="wt-new">' +
        (editing ? 'New name for ' + esc(editing.name) : 'Add a tab') + '</label>' +
        '<input id="wt-new" type="text" placeholder="' + (editing ? 'Type the new name' : 'e.g. Reports') + '" value="">' +
        (editing ? '<div class="small muted" style="margin-top:6px">Renaming a tab keeps everything inside it.</div>' : '') + '</div>' +
        '<div class="sheet-actions">' +
        (editing ? '<button class="btn primary" data-act="wt-save-name">Save name</button>' : '<button class="btn primary" data-act="wt-add">Add tab</button>') +
        '<button class="btn" data-act="close-sheet">Done</button></div></div>';
    sheet.hidden = false;
    setBackHandled(true);
    var inp = document.getElementById('wt-new');
    if (inp) inp.focus({ preventScroll: true });
}

/* ---------- وِرد: the daily portion tab ---------- */

var WIRD_EDIT = null;
var WIRD_PERIOD = 'daily';

function wirdFind(id) {
    var hit = null;
    (S.wird || []).forEach(function (x) { if (x.id === id) hit = x; });
    return hit;
}

function openWirdForm(id) {
    var rec = id ? wirdFind(id) : null;
    WIRD_EDIT = rec ? rec.id : null;
    WIRD_PERIOD = rec ? (rec.period || 'daily') : 'daily';
    drawWirdForm(rec);
}

function drawWirdForm(rec, typedName) {
    var sheet = document.getElementById('sheet');
    var chips = WIRD_PERIODS.map(function (p) {
        return '<button type="button" class="chipbtn' + (WIRD_PERIOD === p.id ? ' on' : '') + '" data-act="wird-period" data-p="' + p.id + '">' + p.label + '</button>';
    }).join('');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel wird" role="dialog" aria-modal="true" dir="rtl" aria-label="' + (rec ? 'تعديل بند' : 'إضافة بند') + '">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>' + (rec ? 'تعديل البند' : 'إضافة إلى الورد') + '</h2>' +
        '<button class="icon-btn" data-act="close-sheet" aria-label="إغلاق">&#10005;</button></div>' +
        '<div class="field"><label for="wird-name">الاسم</label>' +
        '<input id="wird-name" type="text" placeholder="مثال: قراءة صفحة من القرآن" value="' + esc(typedName != null ? typedName : (rec ? rec.name : '')) + '"></div>' +
        '<div class="field"><label>المدة</label><div class="chips nowrap">' + chips + '</div>' +
        '<div class="small muted" style="margin-top:8px">اليومي يبدأ من جديد كل يوم، والأسبوعي كل أسبوع، والشهري كل شهر، والسنوي كل سنة.</div></div>' +
        '<div class="sheet-actions">' +
        '<button class="btn primary" data-act="wird-save">حفظ</button>' +
        (rec ? '<button class="btn danger" data-act="wird-del" data-id="' + rec.id + '">حذف</button>' : '') +
        '</div></div>';
    sheet.hidden = false;
    setBackHandled(true);
    var inp = document.getElementById('wird-name');
    if (inp) inp.focus({ preventScroll: true });
}

function wirdSave() {
    var inp = document.getElementById('wird-name');
    var name = ((inp && inp.value) || '').trim();
    if (!name) { toast('اكتب اسم البند'); return; }
    if (!Array.isArray(S.wird)) S.wird = [];
    var rec = WIRD_EDIT ? wirdFind(WIRD_EDIT) : null;
    if (rec) {
        rec.name = name;
        rec.period = WIRD_PERIOD;
    } else {
        /* never add the same name twice in the same period */
        var twin = null;
        S.wird.forEach(function (x) {
            if (wirdNorm(x.name) === wirdNorm(name) && (x.period || 'daily') === WIRD_PERIOD) twin = x;
        });
        if (twin) {
            twin.name = name;
            closeSheet();
            render();
            toast('البند موجود بالفعل');
            return;
        }
        S.wird.push({ id: uid('wird'), name: name, period: WIRD_PERIOD, done: {}, since: today(), at: new Date().toISOString() });
    }
    saveState();
    closeSheet();
    render();
    toast(rec ? 'تم التعديل' : 'تمت الإضافة');
}

function wirdMigrate() {
    if (!Array.isArray(S.wird)) return;
    var changed = false;
    S.wird.forEach(function (x) {
        if (!x.since) { x.since = wirdSince(x); changed = true; }
    });
    if (changed) saveState();
}

/* names compare without Arabic diacritics or letter variants */
function wirdNorm(s) {
    return String(s || '')
        .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
        .replace(/[\u0623\u0625\u0622]/g, '\u0627')
        .replace(/\u0649/g, '\u064A')
        .replace(/\u0629/g, '\u0647')
        .replace(/\s+/g, ' ')
        .trim();
}

/* the same check added twice (a fresh install that seeded before signing in,
   or a second device) is merged into one: history is kept, never dropped */
function wirdDedupe() {
    if (!Array.isArray(S.wird) || S.wird.length < 2) return false;
    var groups = {}, order = [], changed = false;
    S.wird.forEach(function (x) {
        var k = wirdNorm(x.name) + '|' + (x.period || 'daily');
        if (!groups[k]) { groups[k] = []; order.push(k); }
        groups[k].push(x);
    });
    var out = [];
    order.forEach(function (k) {
        var list = groups[k];
        if (list.length === 1) { out.push(list[0]); return; }
        /* the survivor is chosen the same way on every device, so two phones
           never delete each other's copy */
        list.sort(function (a, b) { return String(a.id) < String(b.id) ? -1 : 1; });
        var keep = list[0];
        keep.done = keep.done || {};
        var since = '';
        list.forEach(function (x) {
            var d = x.done || {};
            Object.keys(d).forEach(function (key) { if (!keep.done[key]) keep.done[key] = 1; });
            var s1 = wirdSince(x);
            if (s1 && (!since || s1 < since)) since = s1;
        });
        if (since && (!keep.since || since < keep.since)) keep.since = since;
        if (!keep.at) {
            for (var i = 1; i < list.length; i++) if (list[i].at) { keep.at = list[i].at; break; }
        }
        if (!S.settings.deleted) S.settings.deleted = {};
        for (var j = 1; j < list.length; j++) S.settings.deleted['wird/' + list[j].id] = 1;
        out.push(keep);
        changed = true;
    });
    if (changed) {
        S.wird = out;
        saveState();
    }
    return changed;
}

function wirdToggle(id) {
    var x = wirdFind(id);
    if (!x) return;
    if (!x.done) x.done = {};
    if (!x.since) x.since = today();
    var k = wirdKey(x.period || 'daily');
    var was = !!x.done[k];
    if (was) delete x.done[k]; else x.done[k] = 1;
    saveState();
    render();
    /* clearing a tick stays silent: the box going empty is the whole feedback */
    if (!was) toast('تم');
}

function wirdDelete(id) {
    S.wird = (S.wird || []).filter(function (x) { return x.id !== id; });
    if (!S.settings.deleted) S.settings.deleted = {};
    S.settings.deleted['wird/' + id] = 1;
    saveState();
    closeSheet();
    render();
    toast('تم الحذف');
}

function openWirdRename() {
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel wird" role="dialog" aria-modal="true" dir="rtl" aria-label="اسم التبويب">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>اسم التبويب</h2>' +
        '<button class="icon-btn" data-act="close-sheet" aria-label="إغلاق">&#10005;</button></div>' +
        '<div class="field"><label for="wird-tab-name">الاسم</label>' +
        '<input id="wird-tab-name" type="text" value="' + esc(wirdName()) + '" placeholder="وِرد"></div>' +
        '<div class="small muted">يظهر الاسم في شريط تبويبات Self.</div>' +
        '<div class="sheet-actions"><button class="btn primary" data-act="wird-rename-save">حفظ</button>' +
        '<button class="btn" data-act="close-sheet">إلغاء</button></div></div>';
    sheet.hidden = false;
    setBackHandled(true);
    var inp = document.getElementById('wird-tab-name');
    if (inp) { inp.focus({ preventScroll: true }); inp.select(); }
}

function wirdRenameSave() {
    var inp = document.getElementById('wird-tab-name');
    var name = ((inp && inp.value) || '').trim();
    if (!name) { toast('اكتب الاسم'); return; }
    S.settings.wirdName = name;
    saveState();
    closeSheet();
    render();
    toast('تم تغيير الاسم');
}

function openTodayCards() {
    var cards = todayCards();
    var sheet = document.getElementById('sheet');
    var rows = cards.map(function (c, i) {
        var m = cardMeta(c.id);
        return '<div class="catrow"><div class="catrow-head">' +
            '<span class="catname">' + esc(m.name) + '</span>' +
            '<span class="chips nowrap">' +
            '<button type="button" class="chipbtn' + (c.size === 's' ? ' on' : '') + '" data-act="tc-size" data-i="' + i + '" data-size="s">Small</button>' +
            '<button type="button" class="chipbtn' + (c.size === 'w' ? ' on' : '') + '" data-act="tc-size" data-i="' + i + '" data-size="w">Wide</button>' +
            '<button type="button" class="chipbtn' + (c.size === 'f' ? ' on' : '') + '" data-act="tc-size" data-i="' + i + '" data-size="f">Full</button>' +
            '<button type="button" class="icon-btn" data-act="tc-up" data-i="' + i + '" aria-label="Move up">&#8593;</button>' +
            '<button type="button" class="icon-btn" data-act="tc-down" data-i="' + i + '" aria-label="Move down">&#8595;</button>' +
            '<button type="button" class="icon-btn" data-act="tc-del" data-i="' + i + '" aria-label="Remove card">&#10005;</button>' +
            '</span></div></div>';
    }).join('');
    var left = TODAY_CARD_CATALOG.filter(function (m) {
        return !cards.some(function (c) { return c.id === m.id; });
    });
    var addRows = left.length ? left.map(function (m) {
        return '<div class="catrow"><div class="catrow-head"><span class="catname">' + esc(m.name) + '</span>' +
            '<span class="chips nowrap"><button type="button" class="btn small" data-act="tc-add" data-id="' + m.id + '">Add</button></span></div></div>';
    }).join('') : '<div class="small muted" style="padding:8px 0">Every card is already on Today.</div>';

    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Today cards">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>Today cards</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<div class="note-box" style="margin-bottom:12px">What shows on Today, in this order. On a laptop Small takes one column, Wide takes half the row, Full takes the whole row. Changes show up straight away.</div>' +
        '<div class="eyebrow" style="margin:14px 0 6px">On Today</div>' +
        (rows || '<div class="small muted" style="padding:8px 0">No cards yet. Add one below.</div>') +
        '<div class="eyebrow" style="margin:18px 0 6px">Add a card</div>' + addRows +
        '<div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div></div>';
    sheet.hidden = false;
    setBackHandled(true);
}

function todayCardSize(i, size) {
    var l = todayCards();
    if (!l[i]) return;
    l[i].size = (size === 'w' || size === 'f') ? size : 's';
    saveTodayCards(l);
    render();
    openTodayCards();
}

function todayCardMove(i, dir) {
    var l = todayCards();
    var j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return;
    var t = l[i]; l[i] = l[j]; l[j] = t;
    saveTodayCards(l);
    render();
    openTodayCards();
}

function todayCardRemove(i) {
    var l = todayCards();
    if (!l[i]) return;
    var name = (cardMeta(l[i].id) || {}).name || 'Card';
    l.splice(i, 1);
    saveTodayCards(l);
    render();
    openTodayCards();
    toast(name + ' removed');
}

function todayCardAdd(id) {
    var l = todayCards();
    var m = cardMeta(id);
    if (!m) return;
    l.push({ id: id, size: m.size });
    saveTodayCards(l);
    render();
    openTodayCards();
    toast(m.name + ' added');
}

function workTabMove(i, dir) {
    var list = workTabs().slice();
    var j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    var t = list[i]; list[i] = list[j]; list[j] = t;
    saveWorkTabs(list);
    WT_EDIT = -1;
    openWorkTabs();
    render();
}

function workTabAdd() {
    var inp = document.getElementById('wt-new');
    var name = (inp && inp.value || '').trim();
    if (!name) { toast('Type a name for the tab'); return; }
    var list = workTabs();
    if (list.some(function (t) { return t.name.toLowerCase() === name.toLowerCase(); })) {
        toast('There is already a tab called ' + name);
        return;
    }
    list = list.slice();
    list.push({ name: name, coll: 'extra' });
    saveWorkTabs(list);
    WT_EDIT = -1;
    openWorkTabs();
    render();
    toast('Added ' + name);
}

function workTabRename() {
    var list = workTabs().slice();
    var t = list[WT_EDIT];
    if (!t) return;
    var inp = document.getElementById('wt-new');
    var name = (inp && inp.value || '').trim();
    if (!name) { toast('Type the new name'); return; }
    if (list.some(function (x, i) { return i !== WT_EDIT && x.name.toLowerCase() === name.toLowerCase(); })) {
        toast('There is already a tab called ' + name);
        return;
    }
    var oldName = t.name;
    t.name = name;
    /* anything filed under the old name follows it */
    if (t.coll === 'extra') {
        S.workExtra.forEach(function (x) { if (x.tab === oldName) x.tab = name; });
    }
    if (S.settings.workTab === oldName) S.settings.workTab = name;
    saveWorkTabs(list);
    WT_EDIT = -1;
    openWorkTabs();
    render();
    toast('Renamed');
}

function workTabDelete(i) {
    var list = workTabs();
    var t = list[i];
    if (!t) return;
    if (list.length <= 1) { toast('Keep at least one tab'); return; }
    var n = workRows(t.name).length;
    if (n) {
        toast(n + ' item' + (n === 1 ? ' is' : 's are') + ' in ' + t.name + '. Move or delete them first.');
        return;
    }
    list = list.slice();
    list.splice(i, 1);
    saveWorkTabs(list);
    if (S.settings.workTab === t.name) S.settings.workTab = list[0].name;
    WT_EDIT = -1;
    openWorkTabs();
    render();
    toast('Removed ' + t.name);
}

/* ---------- order of the tabs inside a group ---------- */

function openSubOrder() {
    var g = currentGroup();
    var list = subOrder(g.id);
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Order of the tabs">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>Order of the ' + esc(g.label) + ' tabs</h2>' +
        '<button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<div class="note-box" style="margin-bottom:12px">Move any tab up or down. The first one is what opens when you tap ' + esc(g.label) + '.</div>' +
        list.map(function (x, i) {
            var lab = (x.id === 'wird' && typeof wirdName === 'function') ? wirdName() : x.label;
            return '<div class="catrow"><div class="catrow-head"><span class="catname">' + (i + 1) + '. ' + esc(lab) + '</span>' +
                '<span class="chips">' +
                '<button type="button" class="icon-btn" data-act="sub-up" data-sub="' + x.id + '" aria-label="Move ' + esc(x.label) + ' up">&#8593;</button>' +
                '<button type="button" class="icon-btn" data-act="sub-down" data-sub="' + x.id + '" aria-label="Move ' + esc(x.label) + ' down">&#8595;</button>' +
                '</span></div></div>';
        }).join('') +
        '<div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div></div>';
    sheet.hidden = false;
    setBackHandled(true);
}

/* ---------- backup sheets ---------- */

function openRestore() {
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div>' +
        '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="Restore">' +
        '<div class="sheet-grab"></div>' +
        '<div class="sheet-head"><h2>Restore from backup</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">&#10005;</button></div>' +
        '<div class="note-box" style="margin-bottom:12px">Choose the backup file you saved, or paste its text. This replaces everything in the app now.</div>' +
        '<button class="btn block" data-act="pick-file">Choose a backup file</button>' +
        '<div class="field" style="margin-top:12px"><textarea id="restore-text" placeholder="Or paste the backup text here"></textarea></div>' +
        '<div class="sheet-actions"><button class="btn primary" data-act="do-restore">Restore</button></div></div>';
    sheet.hidden = false;
    setBackHandled(true);
}

function doRestore() {
    var ta = document.getElementById('restore-text');
    var err = restoreJson(ta.value || '');
    try { if (typeof wirdDedupe === 'function') wirdDedupe(); } catch (e) { }
    if (err) { toast(err); return; }
    closeSheet();
    render();
    toast('Backup restored');
}

function copyBackup() {
    var json = backupJson();
    if (window.Android && Android.copyToClipboard) {
        try { Android.copyToClipboard(json); toast('Backup copied to the clipboard'); return; } catch (e) { }
    }
    var ta = document.createElement('textarea');
    ta.value = json;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Backup copied'); } catch (e) { toast('Copy failed, use Save a backup file'); }
    document.body.removeChild(ta);
}

function saveBackupFile() {
    var json = backupJson();
    var name = 'lifedesk-backup-' + today() + '.json';
    if (window.Android && Android.saveBackup) {
        try { Android.saveBackup(json, name); return; } catch (e) { }
    }
    try {
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            if (a.parentNode) a.parentNode.removeChild(a);
            URL.revokeObjectURL(url);
        }, 1500);
        toast('Backup downloaded');
    } catch (e) {
        toast('Could not save the backup here');
    }
}

function webPickBackup() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.onchange = function () {
        var f = input.files && input.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () { window.__importBackup(String(reader.result || '')); };
        reader.readAsText(f);
    };
    input.click();
}

window.__backupSaved = function (path) { toast('Saved to ' + path); };
window.__backupFailed = function (why) { toast('Could not save: ' + why); };
window.__importBackup = function (text) {
    var err = restoreJson(String(text || ''));
    try { if (typeof wirdDedupe === 'function') wirdDedupe(); } catch (e) { }
    if (err) { toast(err); return; }
    render();
    toast('Backup restored');
};

/* ---------- record actions ---------- */

function deleteRecord(btn) {
    if (!sheetId || !sheetColl) return;
    if (btn.getAttribute('data-armed') !== '1') {
        btn.setAttribute('data-armed', '1');
        btn.textContent = 'Tap again to delete';
        return;
    }
    var a = S[sheetColl];
    for (var i = 0; i < a.length; i++) if (a[i].id === sheetId) {
        a.splice(i, 1);
        if (!S.settings.deleted) S.settings.deleted = {};
        S.settings.deleted[sheetColl + '/' + sheetId] = 1;
        break;
    }
    saveState();
    closeSheet();
    render();
    toast('Deleted');
}

function toggleHabit(id, day) {
    var h = findRecord('habits', id);
    if (!h) return;
    if (!h.days) h.days = {};
    if (h.days[day]) delete h.days[day]; else h.days[day] = 1;
    saveState();
    render();
}

function toggleDebt(id) {
    var d = findRecord('debts', id);
    if (!d) return;
    d.settled = !d.settled;
    saveState();
    render();
    toast(d.settled ? 'Marked settled' : 'Marked open');
}

function toggleReminder(id) {
    var r = findRecord('reminders', id);
    if (!r) return;
    r.done = !r.done;
    saveState();
    render();
    if (r.done) toast('Marked done');
}

function recordSnapshotUnused() {
    var base = toBase(totals());
    var now = new Date();
    var key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var existing = null;
    S.snapshots.forEach(function (s) { if (s.month === key) existing = s; });
    if (existing) { existing.total = Math.round(base.total); }
    else S.snapshots.push({ id: uid('snap'), month: key, total: Math.round(base.total) });
    S.snapshots.sort(function (a, b) { return String(a.month).localeCompare(String(b.month)); });
    saveState();
    render();
    toast('Recorded ' + MONTHS[now.getMonth()] + ' at ' + money(base.total, S.settings.base));
}

/* ---------- events ---------- */

function closestAction(node) {
    while (node && node !== document) {
        if (node.getAttribute && node.getAttribute('data-act')) return node;
        node = node.parentNode;
    }
    return null;
}

function handleAction(el, ev) {
    var act = el.getAttribute('data-act');
    if (act === 'tab') {
        setView(el.getAttribute('data-tab'));
    } else if (act === 'group') {
        var gid = el.getAttribute('data-group');
        S.settings.tab = gid;
        saveState();
        render();
        window.scrollTo(0, 0);
    } else if (act === 'sub') {
        setView(el.getAttribute('data-sub'));
    } else if (act === 'money-month') {
        var step = +el.getAttribute('data-step');
        var parts = String(S.settings.moneyMonth || monthKey(new Date())).split('-');
        var d = new Date(+parts[0], (+parts[1] - 1) + step, 1);
        S.settings.moneyMonth = monthKey(d);
        saveState();
        render();
    } else if (act === 'sub-new') {
        addSubPrompt();
    } else if (act === 'sub-save') {
        saveSub();
    } else if (act === 'add') {
        var pre = el.getAttribute('data-preset'), preset = {};
        if (pre) pre.split(',').forEach(function (pair) {
            var bits = pair.split('=');
            if (bits.length === 2) {
                var val = bits[1];
                try { val = decodeURIComponent(val); } catch (e) { }
                preset[bits[0]] = val;
            }
        });
        openForm(el.getAttribute('data-coll'), null, preset);
    } else if (act === 'edit') {
        openForm(el.getAttribute('data-coll'), el.getAttribute('data-id'));
    } else if (act === 'close-sheet') {
        closeSheet();
    } else if (act === 'del-record') {
        deleteRecord(el);
    } else if (act === 'toggle-habit') {
        if (ev && ev.preventDefault) ev.preventDefault();
        toggleHabit(el.getAttribute('data-id'), el.getAttribute('data-day'));
    } else if (act === 'toggle-debt') {
        if (ev && ev.preventDefault) ev.preventDefault();
        toggleDebt(el.getAttribute('data-id'));
    } else if (act === 'toggle-reminder') {
        if (ev && ev.preventDefault) ev.preventDefault();
        toggleReminder(el.getAttribute('data-id'));
    } else if (act === 'chase-followup') {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (ev && ev.stopPropagation) ev.stopPropagation();
        chaseFollowup(el.getAttribute('data-id'));
    } else if (act === 'pick-day') {
        S.settings.calSel = el.getAttribute('data-date');
        var parts = S.settings.calSel.split('-');
        S.settings.calY = +parts[0]; S.settings.calM = +parts[1] - 1;
        saveState();
        render();
    } else if (act === 'cal-prev' || act === 'cal-next') {
        var y = S.settings.calY, m = S.settings.calM + (act === 'cal-next' ? 1 : -1);
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        S.settings.calY = y; S.settings.calM = m;
        saveState();
        render();
    } else if (act === 'work-tab') {
        S.settings.workTab = el.getAttribute('data-name');
        saveState();
        render();
        window.scrollTo(0, 0);
    } else if (act === 'wird-add') {
        openWirdForm(null);
    } else if (act === 'wird-edit') {
        openWirdForm(el.getAttribute('data-id'));
    } else if (act === 'wird-toggle') {
        if (ev && ev.preventDefault) ev.preventDefault();
        wirdToggle(el.getAttribute('data-id'));
    } else if (act === 'wird-period') {
        var typed = document.getElementById('wird-name');
        typed = typed ? typed.value : '';
        WIRD_PERIOD = el.getAttribute('data-p');
        drawWirdForm(WIRD_EDIT ? wirdFind(WIRD_EDIT) : null, typed);
    } else if (act === 'wird-save') {
        wirdSave();
    } else if (act === 'wird-del') {
        wirdDelete(el.getAttribute('data-id'));
    } else if (act === 'wird-cell') {
        toast(el.getAttribute('data-t') || '');
    } else if (act === 'wird-rename') {
        openWirdRename();
    } else if (act === 'wird-rename-save') {
        wirdRenameSave();
    } else if (act === 'today-cards') {
        openTodayCards();
    } else if (act === 'tc-size') {
        todayCardSize(+el.getAttribute('data-i'), el.getAttribute('data-size'));
    } else if (act === 'tc-up' || act === 'tc-down') {
        todayCardMove(+el.getAttribute('data-i'), act === 'tc-up' ? -1 : 1);
    } else if (act === 'tc-del') {
        todayCardRemove(+el.getAttribute('data-i'));
    } else if (act === 'tc-add') {
        todayCardAdd(el.getAttribute('data-id'));
    } else if (act === 'work-tabs-manage') {
        openWorkTabs();
    } else if (act === 'wt-up' || act === 'wt-down') {
        workTabMove(+el.getAttribute('data-i'), act === 'wt-up' ? -1 : 1);
    } else if (act === 'wt-rename') {
        WT_EDIT = +el.getAttribute('data-i');
        openWorkTabs();
    } else if (act === 'wt-save-name') {
        workTabRename();
    } else if (act === 'wt-del') {
        workTabDelete(+el.getAttribute('data-i'));
    } else if (act === 'wt-add') {
        workTabAdd();
    } else if (act === 'reorder-subs') {
        openSubOrder();
    } else if (act === 'sub-up' || act === 'sub-down') {
        moveSubOrder(currentGroup().id, el.getAttribute('data-sub'), act === 'sub-up' ? -1 : 1);
        render();
        openSubOrder();
    } else if (act === 'auth-submit') {
        authSubmit();
    } else if (act === 'auth-mode') {
        setAuthMode(el.getAttribute('data-mode'));
    } else if (act === 'auth-google') {
        signInWithGoogle();
    } else if (act === 'auth-skip') {
        SYNC.skipped = true;
        render();
    } else if (act === 'sync-now') {
        toast('Syncing...');
        syncNow(false);
    } else if (act === 'sign-in-screen') {
        closeSheet();
        renderAuth();
    } else if (act === 'sign-out') {
        signOut();
    } else if (act === 'edit-cats') {
        openCategories(el.getAttribute('data-scope'));
    } else if (act === 'cat-rename') {
        CAT_EDIT = +el.getAttribute('data-i'); CAT_SUB = -1; renderCategories();
    } else if (act === 'cat-del') {
        catDelete(+el.getAttribute('data-i'));
    } else if (act === 'sub-add') {
        CAT_SUB = +el.getAttribute('data-i'); CAT_EDIT = -1; renderCategories();
    } else if (act === 'sub-del') {
        subDelete(+el.getAttribute('data-i'), +el.getAttribute('data-j'));
    } else if (act === 'cat-submit') {
        catSubmit();
    } else if (act === 'cat-done') {
        closeSheet();
        render();
    } else if (act === 'pick-option') {
        openPicker(el.getAttribute('data-field'));
    } else if (act === 'choose-option') {
        chooseOption(el.getAttribute('data-field'), el.getAttribute('data-value'));
    } else if (act === 'close-picker') {
        closePicker();
    } else if (act === 'open-settings') {
        openSettings();
    } else if (act === 'perm') {
        if (window.Android && Android.requestNotificationPermission) {
            try { Android.requestNotificationPermission(); toast('Check the permission prompt'); } catch (e) { }
        } else toast('Notifications are handled by the phone app');
    } else if (act === 'save-file') {
        saveBackupFile();
    } else if (act === 'copy-backup') {
        copyBackup();
    } else if (act === 'open-restore') {
        openRestore();
    } else if (act === 'pick-file') {
        if (window.Android && Android.pickBackup) { try { Android.pickBackup(); return; } catch (e) { } }
        webPickBackup();
    } else if (act === 'do-restore') {
        doRestore();
    }
}

var touchStart = null, lastTouchAction = 0;

document.addEventListener('touchstart', function (ev) {
    var t = ev.touches && ev.touches[0];
    touchStart = t ? { x: t.clientX, y: t.clientY } : null;
}, { passive: true });

document.addEventListener('touchend', function (ev) {
    var el = closestAction(ev.target);
    if (!el) return;
    var t = ev.changedTouches && ev.changedTouches[0];
    if (t && touchStart && (Math.abs(t.clientX - touchStart.x) > 12 || Math.abs(t.clientY - touchStart.y) > 12)) return;
    lastTouchAction = Date.now();
    handleAction(el, ev);
}, false);

document.addEventListener('click', function (ev) {
    if (Date.now() - lastTouchAction < 900) return;
    var el = closestAction(ev.target);
    if (el) handleAction(el, ev);
}, true);

document.addEventListener('submit', function (ev) {
    if (ev.target.id === 'rec-form') submitForm(ev);
    else if (ev.target.id === 'settings-form') saveSettings(ev);
});

/* a home-screen widget can ask for a specific tab, e.g. «وِرد» */
window.__openSub = function (sub) {
    try {
        if (!sub) return false;
        /* only when the app is usable: the sign-in screen has no tabs to switch to */
        var host = document.getElementById('view');
        if (!host || host.querySelector('[data-act="auth-submit"]')) return false;
        if (typeof groupOfSub !== 'function' || !groupOfSub(sub)) return false;
        setView(sub);
        window.scrollTo(0, 0);
        return true;
    } catch (e) { return false; }
};

window.__handleBack = function () {
    var picker = document.getElementById('picker');
    if (picker && !picker.hidden) { closePicker(); return true; }
    var sheet = document.getElementById('sheet');
    if (sheet && !sheet.hidden) { closeSheet(); return true; }
    /* anywhere other than Today, back goes home */
    if (typeof setView === 'function' && (S.settings.tab || 'today') !== 'today') {
        setView('today');
        window.scrollTo(0, 0);
        return true;
    }
    return false;
};

/* old development entries were saved with a kind and no category, which hid them */
function migrateDevCats() {
    var changed = false;
    S.dev.forEach(function (x) { if (!x.cat) { var c = resolveDevCat(x); if (c) { x.cat = c; changed = true; } } });
    S.sessions.forEach(function (x) { if (!x.cat) { var c = resolveDevCat(x); if (c) { x.cat = c; changed = true; } } });
    if (changed) {
        saveState();
        if (typeof queuePush === 'function') queuePush();
    }
}

/* ---------- boot ---------- */

function showCrash(msg) {
    var box = document.getElementById('crash');
    if (!box) {
        box = document.createElement('div');
        box.id = 'crash';
        document.body.appendChild(box);
    }
    box.textContent = 'Something went wrong in the app: ' + msg;
}

/* a backup restore, or a second device, can drop a duplicate into the list while the
   app is open: merging again on every return to the foreground keeps it at one row */
document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    try {
        if (typeof wirdDedupe === 'function' && wirdDedupe()) { saveLocal(); render(); }
    } catch (e) { }
});

window.onerror = function (message) {
    showCrash(String(message || 'unknown error'));
    return false;
};

function boot() {
    try { migrateDevCats(); } catch (e) { }
    SYNC.session = loadSession();
    try { if (typeof wirdDedupe === 'function') wirdDedupe(); } catch (e) { }
    try { if (typeof wirdMigrate === 'function') wirdMigrate(); } catch (e) { }
    if (!SYNC.session && !SYNC.skipped) {
        var cameBack = false;
        try { if (typeof consumeAuthReturn === 'function') cameBack = consumeAuthReturn(location.href); } catch (e) { }
        /* on the phone the browser hands the tokens back through the app link */
        if (!cameBack && window.Android && Android.takePendingAuth) {
            try {
                var pend = Android.takePendingAuth();
                if (pend && typeof consumeAuthReturn === 'function') cameBack = consumeAuthReturn(pend);
            } catch (e) { }
        }
        if (!cameBack) {
            try { renderAuth(); } catch (e) { showCrash(e && e.message ? e.message : String(e)); }
            return;
        }
    }
    try {
        render();
    } catch (e) {
        showCrash(e && e.message ? e.message : String(e));
        return;
    }
    try {
        var wantSub = (window.Android && Android.takePendingSub) ? Android.takePendingSub() : '';
        if (wantSub && typeof groupOfSub === 'function' && groupOfSub(wantSub)) setView(wantSub);
    } catch (e) { }
    try { syncReminders(); } catch (e) { }
    try { if (typeof pushWidgets === 'function') pushWidgets(); } catch (e) { }
    try { if (typeof window.__checkWidgetActions === 'function') window.__checkWidgetActions(); } catch (e) { }
    try { if (S.reminders.some(function (r) { return !r.done; })) askNotificationPermission(); } catch (e) { }
    if (SYNC.session) syncNow(true);
}

boot();
