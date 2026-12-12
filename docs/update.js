/* Life Desk - in-app update check.
   The app asks the published site for version.json. When the site carries a newer
   build it shows a thin banner; tapping it hands the APK link to the Android side,
   which downloads it and opens the system installer. Nothing blocks the app, and
   nothing happens on the plain web build (there is no Android bridge there). */
(function () {
    var SITE = 'https://mohamedbrollossy.github.io/lifedesk/';
    var CHECK_EVERY = 30 * 60 * 1000;
    var lastCheck = 0;
    var offered = 0;

    function bridge() {
        return (window.Android && typeof Android.installUpdate === 'function') ? Android : null;
    }
    function currentCode() {
        var a = bridge();
        try { if (a && typeof a.versionCode === 'function') return a.versionCode() | 0; } catch (e) { }
        return 0;
    }
    function dismissedKey(code) { return 'ld.update.skip.' + code; }

    function bar() {
        var el = document.getElementById('ld-update');
        if (el) return el;
        el = document.createElement('div');
        el.id = 'ld-update';
        el.className = 'ld-update';
        el.innerHTML = '<span class="ld-update-txt"></span>' +
            '<button type="button" class="ld-update-go">Update</button>' +
            '<button type="button" class="ld-update-x" aria-label="Later">&times;</button>';
        document.body.insertBefore(el, document.body.firstChild);
        return el;
    }

    function show(v) {
        var el = bar();
        el.querySelector('.ld-update-txt').textContent = 'Version ' + v.name + ' is ready';
        el.querySelector('.ld-update-go').onclick = function () {
            el.querySelector('.ld-update-txt').textContent = 'Downloading ' + v.name + '\u2026';
            el.querySelector('.ld-update-go').style.display = 'none';
            try { bridge().installUpdate(v.apk); } catch (e) {
                el.querySelector('.ld-update-txt').textContent = 'Could not start the download';
            }
        };
        el.querySelector('.ld-update-x').onclick = function () {
            try { localStorage.setItem(dismissedKey(v.code), '1'); } catch (e) { }
            el.parentNode.removeChild(el);
        };
        document.body.classList.add('has-update');
    }

    function check() {
        var a = bridge();
        if (!a) return;                        /* web build: the site is always current */
        var mine = currentCode();
        if (!mine) return;
        lastCheck = Date.now();
        fetch(SITE + 'version.json?t=' + lastCheck, { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (v) {
                if (!v || !v.code || v.code <= mine) return;
                try { if (localStorage.getItem(dismissedKey(v.code)) === '1') return; } catch (e) { }
                offered = v.code;
                show(v);
            })
            .catch(function () { });
    }

    function maybeCheck(force) {
        if (!bridge()) return;
        if (!force && Date.now() - lastCheck < CHECK_EVERY) return;
        if (offered && document.getElementById('ld-update')) return;
        check();
    }

    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) maybeCheck(false);
    });
    window.addEventListener('online', function () { maybeCheck(true); });
    if (document.readyState === 'complete') setTimeout(function () { maybeCheck(true); }, 1200);
    else window.addEventListener('load', function () { setTimeout(function () { maybeCheck(true); }, 1200); });
})();
