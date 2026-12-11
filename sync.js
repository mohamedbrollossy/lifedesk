'use strict';

/* ---------- account and sync ---------- */

var SYNC = {
    url: 'https://bqbifjnddixgwukozwhn.supabase.co',
    key: 'sb_publishable_PKylEQJaynLDn8HuoYyBjQ_uqjGkZp5',
    session: null,
    status: 'signed-out',   /* signed-out | idle | syncing | offline | error */
    message: '',
    skipped: false
};

var SYNC_SECTIONS = ['goals', 'events', 'dev', 'work', 'accounts', 'investments', 'snapshots',
    'habits', 'log', 'followups', 'reminders', 'debts', 'expenses', 'sessions'];
var SETTINGS_KEYS = ['name', 'base', 'rates'];

/* ---------- session storage ---------- */

function readAuthRaw() {
    try {
        if (window.Android && Android.readAuth) return Android.readAuth() || '';
        return localStorage.getItem('lifedesk.auth') || '';
    } catch (e) { return ''; }
}
function writeAuthRaw(json) {
    try {
        if (window.Android && Android.writeAuth) Android.writeAuth(json);
        else localStorage.setItem('lifedesk.auth', json);
    } catch (e) { }
}
function clearAuthRaw() {
    try {
        if (window.Android && Android.clearAuth) Android.clearAuth();
        else localStorage.removeItem('lifedesk.auth');
    } catch (e) { }
}

function loadSession() {
    var raw = readAuthRaw();
    if (!raw) return null;
    try {
        var s = JSON.parse(raw);
        if (s && s.access_token && s.refresh_token) return s;
    } catch (e) { }
    return null;
}
function saveSession(s) {
    SYNC.session = s;
    writeAuthRaw(JSON.stringify(s));
}
function dropSession() {
    SYNC.session = null;
    SYNC.status = 'signed-out';
    clearAuthRaw();
}

/* ---------- http ---------- */

function apiError(text, code) {
    var msg = '';
    try {
        var d = JSON.parse(text);
        msg = d.error_description || d.msg || d.message || d.error || '';
    } catch (e) { msg = ''; }
    var err = new Error(msg || ('Request failed (' + code + ')'));
    err.status = code;
    err.raw = msg;
    return err;
}

function api(method, path, body, opts) {
    opts = opts || {};
    var headers = { apikey: SYNC.key, 'Content-Type': 'application/json' };
    if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    if (opts.headers) for (var k in opts.headers) headers[k] = opts.headers[k];
    return fetch(SYNC.url + path, {
        method: method,
        headers: headers,
        body: (body === undefined || body === null) ? undefined : JSON.stringify(body)
    }).then(function (res) {
        return res.text().then(function (text) {
            if (!res.ok) throw apiError(text, res.status);
            return text ? JSON.parse(text) : null;
        });
    });
}

/* ---------- auth ---------- */

function tokenIsFresh(s) {
    if (!s || !s.expires_at) return false;
    return (s.expires_at * 1000) - Date.now() > 60000;
}

function refreshSession() {
    var s = SYNC.session;
    if (!s || !s.refresh_token) return Promise.reject(new Error('No session'));
    return api('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })
        .then(function (r) { return adoptSession(r); });
}

function adoptSession(r) {
    var s = {
        access_token: r.access_token,
        refresh_token: r.refresh_token,
        expires_at: r.expires_at,
        email: (r.user && r.user.email) || '',
        user_id: (r.user && r.user.id) || ''
    };
    saveSession(s);
    return s;
}

function activeToken() {
    var s = SYNC.session;
    if (!s) return Promise.reject(new Error('Not signed in'));
    if (tokenIsFresh(s)) return Promise.resolve(s.access_token);
    return refreshSession().then(function (x) { return x.access_token; });
}

function signIn(email, password) {
    return api('POST', '/auth/v1/token?grant_type=password', { email: email, password: password })
        .then(adoptSession);
}

function signUp(email, password) {
    return api('POST', '/auth/v1/signup', { email: email, password: password }).then(function (r) {
        if (r && r.access_token) return adoptSession(r);
        throw new Error('Account created. Check your email to confirm it, then sign in.');
    });
}

function signOut() {
    var s = SYNC.session;
    var done = function () { dropSession(); renderAuth(); };
    if (!s) { done(); return; }
    api('POST', '/auth/v1/logout', {}, { token: s.access_token }).then(done, done);
}

/* ---------- state to rows ---------- */

function rowsFromState() {
    var rows = [];
    var settingsData = {};
    SETTINGS_KEYS.forEach(function (k) { if (S.settings[k] !== undefined) settingsData[k] = S.settings[k]; });
    rows.push({ section: 'settings', id: 'main', data: settingsData, deleted: false });
    if (S.categories) rows.push({ section: 'categories', id: 'all', data: S.categories, deleted: false });
    SYNC_SECTIONS.forEach(function (sec) {
        (S[sec] || []).forEach(function (item) {
            rows.push({ section: sec, id: String(item.id), data: item, deleted: false });
        });
    });
    var tomb = S.settings.deleted || {};
    Object.keys(tomb).forEach(function (key) {
        var bits = key.split('/');
        if (bits.length !== 2) return;
        if (bits[0] === 'settings') return;
        rows.push({ section: bits[0], id: bits[1], data: {}, deleted: true });
    });
    return rows;
}

function applyRows(rows) {
    if (!S.settings.syncMap) S.settings.syncMap = {};
    var map = S.settings.syncMap;
    rows.forEach(function (r) {
        var key = r.section + '/' + r.id;
        if (map[key] === r.updated_at) return;
        if (r.section === 'settings') {
            var d = r.data || {};
            SETTINGS_KEYS.forEach(function (k) { if (d[k] !== undefined) S.settings[k] = d[k]; });
        } else if (r.section === 'categories') {
            if (r.deleted) return;
            if (r.data && typeof r.data === 'object') S.categories = r.data;
        } else {
            var arr = S[r.section];
            if (!arr) return;
            var idx = -1;
            for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(r.id)) { idx = i; break; }
            if (r.deleted) {
                if (idx >= 0) arr.splice(idx, 1);
            } else {
                var item = r.data || {};
                item.id = r.id;
                if (idx >= 0) arr[idx] = item; else arr.unshift(item);
            }
        }
        map[key] = r.updated_at;
    });
}

/* ---------- pull and push ---------- */

var pushTimer = null, syncing = false, syncAgain = false;

function pullAll() {
    return activeToken().then(function (tok) {
        return api('GET', '/rest/v1/lifedesk_items?select=section,id,data,deleted,updated_at', null, { token: tok });
    }).then(function (rows) {
        applyRows(rows || []);
        saveLocal();
        SYNC.status = 'idle';
        SYNC.message = '';
        return rows ? rows.length : 0;
    });
}

function pushAll() {
    return activeToken().then(function (tok) {
        var rows = rowsFromState();
        if (!rows.length) return [];
        return api('POST', '/rest/v1/lifedesk_items?on_conflict=user_id,section,id', rows, {
            token: tok,
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' }
        });
    }).then(function (saved) {
        if (!S.settings.syncMap) S.settings.syncMap = {};
        (saved || []).forEach(function (r) {
            S.settings.syncMap[r.section + '/' + r.id] = r.updated_at;
        });
        saveLocal();
        SYNC.status = 'idle';
        SYNC.message = '';
        return true;
    });
}

function syncNow(silent) {
    if (!SYNC.session) return Promise.resolve(false);
    if (syncing) { syncAgain = true; return Promise.resolve(false); }
    syncing = true;
    SYNC.status = 'syncing';
    if (!silent) paintSyncBar();
    return pullAll().then(pushAll).then(function () {
        syncing = false;
        if (syncAgain) { syncAgain = false; return syncNow(true); }
        render();
        return true;
    }).catch(function (e) {
        syncing = false;
        SYNC.status = (e && e.status === 401) ? 'error' : 'offline';
        SYNC.message = (e && e.message) || 'Could not reach the server';
        if (e && e.status === 401) { dropSession(); renderAuth(); return false; }
        render();
        return false;
    });
}

function queuePush() {
    if (!SYNC.session) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
        activeToken().then(function (tok) {
            var rows = rowsFromState();
            if (!rows.length) return null;
            return api('POST', '/rest/v1/lifedesk_items?on_conflict=user_id,section,id', rows, {
                token: tok,
                headers: { Prefer: 'resolution=merge-duplicates,return=representation' }
            });
        }).then(function (saved) {
            if (!S.settings.syncMap) S.settings.syncMap = {};
            (saved || []).forEach(function (r) { S.settings.syncMap[r.section + '/' + r.id] = r.updated_at; });
            saveLocal();
            SYNC.status = 'idle';
            SYNC.message = '';
            paintSyncBar();
        }).catch(function (e) {
            SYNC.status = 'offline';
            SYNC.message = (e && e.message) || 'Not saved to your account yet';
            paintSyncBar();
        });
    }, 1500);
}

/* ---------- status strip ---------- */

function paintSyncBar() {
    var bar = document.getElementById('syncbar');
    if (!bar) return;
    var text = '';
    if (SYNC.status === 'offline') text = 'Offline: showing the saved copy on this device. Changes sync when you are back online.';
    else if (SYNC.status === 'syncing') text = 'Syncing...';
    else if (SYNC.status === 'error') text = 'Sync needs attention: ' + (SYNC.message || 'sign in again');
    bar.textContent = text;
    bar.hidden = !text;
}

/* ---------- sign-in screen ---------- */

function renderAuth() {
    SYNC.status = 'signed-out';
    document.getElementById('tabs').innerHTML = '';
    var host = document.getElementById('view');
    host.innerHTML = '<section class="sec">' +
        '<div class="hero" style="margin:0 0 16px">' +
        '<div class="date">Life Desk</div>' +
        '<h1>Your desk, in your account.</h1>' +
        '<div class="line">Sign in so your data lives in your account and opens on any device.</div>' +
        '</div>' +
        '<div class="panel">' +
        '<div class="field"><label for="auth-email">Email</label>' +
        '<input id="auth-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></div>' +
        '<div class="field"><label for="auth-pass">Password</label>' +
        '<input id="auth-pass" type="password" autocomplete="current-password" placeholder="At least 6 characters"></div>' +
        '<div id="auth-err" class="err" hidden></div>' +
        '<div style="height:6px"></div>' +
        '<button class="btn primary block" data-act="auth-in">Sign in</button>' +
        '<div style="height:8px"></div>' +
        '<button class="btn block" data-act="auth-up">Create account</button>' +
        '</div>' +
        '<div class="note-box" style="margin-top:14px">First time here? Use Create account with your own email. ' +
        'What is on this device now will be moved into the account the first time you sign in.</div>' +
        '<div style="height:12px"></div>' +
        '<button class="btn ghost block" data-act="auth-skip">Use without an account</button>' +
        '<div class="small muted center" style="margin-top:6px">Without an account everything stays on this phone only.</div>' +
        '</section>';
    paintSyncBar();
}

function authError(msg) {
    var box = document.getElementById('auth-err');
    if (!box) return;
    box.textContent = msg;
    box.hidden = !msg;
}

function authValues() {
    var e = document.getElementById('auth-email');
    var p = document.getElementById('auth-pass');
    return { email: (e && e.value || '').trim(), password: (p && p.value || '') };
}

function doSignIn() {
    var v = authValues();
    if (!v.email || !v.password) { authError('Enter your email and password.'); return; }
    authError('');
    var btn = document.querySelector('[data-act="auth-in"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Signing in...'; }
    signIn(v.email, v.password).then(function () {
        SYNC.skipped = false;
        return afterSignIn();
    }).catch(function (e) {
        authError(friendlyAuthError(e));
        if (btn) { btn.disabled = false; btn.textContent = 'Sign in'; }
    });
}

function doSignUp() {
    var v = authValues();
    if (!v.email || !v.password) { authError('Enter an email and a password first.'); return; }
    if (v.password.length < 6) { authError('Use a password of at least 6 characters.'); return; }
    authError('');
    var btn = document.querySelector('[data-act="auth-up"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Creating...'; }
    signUp(v.email, v.password).then(function () {
        SYNC.skipped = false;
        return afterSignIn();
    }).catch(function (e) {
        authError(friendlyAuthError(e));
        if (btn) { btn.disabled = false; btn.textContent = 'Create account'; }
    });
}

function friendlyAuthError(e) {
    var raw = (e && e.raw) || (e && e.message) || '';
    var low = String(raw).toLowerCase();
    if (low.indexOf('invalid login') >= 0 || low.indexOf('invalid_grant') >= 0) return 'Wrong email or password.';
    if (low.indexOf('already registered') >= 0 || low.indexOf('already exists') >= 0) return 'That email already has an account. Sign in instead.';
    if (low.indexOf('at least 6') >= 0 || low.indexOf('password') >= 0 && low.indexOf('short') >= 0) return 'Use a password of at least 6 characters.';
    if (low.indexOf('unable to validate email') >= 0 || low.indexOf('invalid email') >= 0) return 'That email address does not look right.';
    if (low.indexOf('rate limit') >= 0 || low.indexOf('too many') >= 0) return 'Too many attempts. Wait a minute and try again.';
    return raw || 'Could not sign in. Check your connection and try again.';
}

/* after a successful sign in: move what is on this phone into the account */
function afterSignIn() {
    var serverHasRows = false;
    return activeToken().then(function (tok) {
        return api('GET', '/rest/v1/lifedesk_items?select=section,id&limit=1', null, { token: tok });
    }).then(function (rows) {
        serverHasRows = !!(rows && rows.length);
        if (serverHasRows) {
            /* account already has data: adopt it, keep local-only rows that are not there yet */
            return pullAll().then(pushAll);
        }
        return pushAll();
    }).then(function () {
        SYNC.status = 'idle';
        render();
        toast(serverHasRows ? 'Signed in. Your account data is here.' : 'Signed in. What was on this device is now in your account.');
    }).catch(function (e) {
        SYNC.status = 'offline';
        SYNC.message = (e && e.message) || 'Signed in, but the first sync failed';
        render();
        toast('Signed in. First sync failed, it will retry.');
    });
}

function syncBars() {
    return SYNC.status === 'offline' || SYNC.status === 'syncing' || SYNC.status === 'error';
}
