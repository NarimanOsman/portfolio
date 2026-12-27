/* Site navbar: opening animation, theme, language menu and the phone side menu. */
(function () {
    'use strict';
    const header = document.getElementById('site-header');
    const phone = document.getElementById('phone-menu');
    if (!header || !phone) return;

    const root = document.documentElement;
    const $ = (sel, from) => Array.from((from || document).querySelectorAll(sel));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideScreen = window.matchMedia('(min-width: 1024px)');
    const calm = () => reduced.matches || !Element.prototype.animate;
    const rtl = root.dir === 'rtl';
    const way = rtl ? -1 : 1; // Arabic mirrors every sideways movement

    /* ---------- Background appears once content scrolls under the navbar ---------- */
    const markScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', markScroll, { passive: true });
    markScroll();

    /* ---------- Opening animation ----------
       Logo drops in, links are thrown one by one from the start edge of the menu,
       then the language and theme buttons pop out from behind.
       Plays on the first page of a visit and on reload, not on every link click. */
    function intro() {
        const play = (el, frames, o) => el.animate(frames, Object.assign({ fill: 'backwards' }, o));
        play(header.querySelector('.nav-brand'), [
            { transform: 'translateY(-90px)', opacity: 0 },
            { transform: 'translateY(7px)', opacity: 1, offset: 0.65 },
            { transform: 'none', opacity: 1 }
        ], { duration: 800, delay: 150, easing: 'cubic-bezier(.3,.7,.3,1)' });

        const links = $('.nav-links a', header);
        const wide = wideScreen.matches;
        const fly = getComputedStyle(root).getPropertyValue('--t-fly').trim();
        const start = 700, gap = 330;
        if (wide) {
            const menuWidth = links[0].parentElement.offsetWidth;
            links.forEach((el, i) => {
                const fromEdge = rtl ? menuWidth - el.offsetLeft - el.offsetWidth : el.offsetLeft;
                const far = -(fromEdge + 56) * way;
                const rest = getComputedStyle(el);
                const frames = [];
                for (let n = 0; n <= 30; n++) {
                    const p = n / 30, x = 1 - Math.pow(1 - p, 3.4);
                    const dx = far * (1 - x), dy = -15 * Math.sin(Math.PI * Math.pow(x, 1.4));
                    frames.push({
                        transform: `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) rotate(${(-9 * way * (1 - x)).toFixed(2)}deg) scale(${(0.82 + 0.18 * x).toFixed(3)})`,
                        opacity: Math.min(1, p * 6)
                    });
                }
                const time = { duration: 1100, delay: start + i * gap };
                play(el, frames, time);
                play(el, [
                    { backgroundColor: fly, color: '#fff' },
                    { backgroundColor: fly, color: '#fff', offset: 0.45 },
                    { backgroundColor: rest.backgroundColor, color: rest.color }
                ], Object.assign({ easing: 'ease-in-out' }, time));
            });
            play(header.querySelector('.nav-track'), [
                { clipPath: rtl ? 'inset(0 0 0 100% round 99px)' : 'inset(0 100% 0 0 round 99px)', opacity: 0 },
                { clipPath: 'inset(0 0 0 0 round 99px)', opacity: 1 }
            ], { duration: links.length * gap + 500, delay: start, easing: 'cubic-bezier(.35,0,.25,1)' });
        }

        const after = wide ? start + (links.length - 1) * gap + 650 : 550;
        $('.nav-controls > *', header).filter((el) => el.offsetParent !== null).forEach((el, i) => {
            const from = (wide && i === 0 ? -150 : -52) * way;
            play(el, [
                { transform: `translateX(${from}px) scale(.2)`, opacity: 0, zIndex: -1 },
                { transform: `translateX(${from * 0.55}px) scale(.6)`, opacity: 1, offset: 0.35 },
                { transform: `translateX(${5 * way}px) scale(1.2)`, opacity: 1, offset: 0.7 },
                { transform: 'none', opacity: 1 }
            ], { duration: 620, delay: after + i * 170, easing: 'cubic-bezier(.3,.6,.4,1)' });
        });
    }

    (function () {
        let seen = false;
        try {
            seen = sessionStorage.getItem('nav-intro') === '1';
            sessionStorage.setItem('nav-intro', '1');
        } catch (e) { }
        const entry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
        if (!calm() && (!seen || (entry && entry.type === 'reload'))) intro();
    })();

    /* ---------- Theme (saved in localStorage) ---------- */
    const themeButtons = $('[data-theme-toggle]');
    const syncTheme = () => themeButtons.forEach((b) => b.setAttribute('aria-pressed', String(root.classList.contains('dark'))));
    themeButtons.forEach((b) => b.addEventListener('click', () => {
        const dark = root.classList.toggle('dark');
        try { localStorage.setItem('site-theme', dark ? 'dark' : 'light'); } catch (e) { }
        syncTheme();
    }));
    syncTheme();

    /* ---------- Colour theme (saved in localStorage, kept in dark mode) ---------- */
    const paletteButtons = $('[data-set-palette]');
    const syncPalette = () => paletteButtons.forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.setPalette === root.dataset.palette)));
    paletteButtons.forEach((b) => b.addEventListener('click', () => {
        const name = b.dataset.setPalette;
        const apply = () => {
            root.dataset.palette = name;
            syncPalette();
        };
        try { localStorage.setItem('site-palette', name); } catch (e) { }
        // Cross-fade the whole page where the browser can
        if (document.startViewTransition && !calm()) document.startViewTransition(apply);
        else apply();
    }));
    syncPalette();

    /* ---------- Language and colour popovers ---------- */
    const popovers = ['lang', 'palette'].map((id) => {
        const wrap = document.getElementById(id + '-switch');
        const btn = document.getElementById(id + '-btn');
        const set = (open) => {
            wrap.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
        };
        btn.addEventListener('click', () => set(!wrap.classList.contains('open')));
        document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) set(false); });
        return { wrap, btn, set };
    });

    // Remember the language for the next visit
    $('[data-lang]').forEach((link) => link.addEventListener('click', () => {
        try { localStorage.setItem('site-lang', link.dataset.lang); } catch (e) { }
    }));

    /* ---------- Phone side menu ----------
       mode 0 closed, 1 icons only, 2 full panel */
    const one = (sel) => phone.querySelector(sel);
    const burger = document.getElementById('nav-toggle');
    const side = one('.pm-side'), tab = one('.pm-tab'), ghost = one('.pm-ghost'), input = one('.pm-find input');
    const rows = $('.pm-list > .pm-row', phone);
    const home = Math.max(-1, rows.findIndex((r) => r.hasAttribute('aria-current')));
    let mode = 0, page = home, at = [0, 44], raf = 0, timers = [];

    // Dark-text copy of the rows, only visible through the white tab
    rows.forEach((r) => {
        const copy = document.createElement('div');
        copy.className = 'pm-row';
        copy.innerHTML = r.innerHTML;
        ghost.appendChild(copy);
    });
    const ghosts = $('.pm-row', ghost);

    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const setMode = (m) => {
        mode = m;
        phone.dataset.m = m;
        burger.setAttribute('aria-expanded', String(m > 0));
        $('main, footer').concat(header).forEach((el) => { el.inert = m > 0; });
    };

    const edges = (i) => [rows[i].offsetTop, rows[i].offsetTop + rows[i].offsetHeight];
    function paint(a, b) {
        tab.style.top = a + 'px';
        tab.style.height = Math.max(20, b - a) + 'px';
        ghost.style.top = -a + 'px';
        at = [a, b];
    }
    function placeTab() {
        cancelAnimationFrame(raf);
        tab.hidden = page < 0 || rows[page].hidden;
        if (!tab.hidden) paint(...edges(page));
    }

    // The leading edge moves first and the trailing edge catches up, so the tab stretches like liquid
    function moveTab(i) {
        const fresh = page < 0;
        page = i;
        if (fresh || calm()) return placeTab();
        cancelAnimationFrame(raf);
        const [ta, tb] = edges(i);
        let [a, b] = at, va = 0, vb = 0, last = performance.now();
        const fast = [620, 41], slow = [230, 24], down = ta > a;
        const [ka, ca] = down ? slow : fast, [kb, cb] = down ? fast : slow;
        const step = (now) => {
            const h = Math.max(0, Math.min((now - last) / 1000, 0.032)) / 4;
            last = now;
            for (let n = 0; n < 4; n++) {
                va += (ka * (ta - a) - ca * va) * h; a += va * h;
                vb += (kb * (tb - b) - cb * vb) * h; b += vb * h;
            }
            if (Math.abs(ta - a) + Math.abs(tb - b) + (Math.abs(va) + Math.abs(vb)) / 40 < 0.4) return paint(ta, tb);
            paint(a, b);
            raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
    }

    function flourish(delay) {
        if (calm()) return;
        $('.pm-strip [data-lang]', phone).forEach((el, i) => el.animate([
            { transform: 'scale(.4) translateY(-8px)', opacity: 0 },
            { transform: 'scale(1.08)', opacity: 1, offset: 0.7 },
            { transform: 'none', opacity: 1 }
        ], { duration: 420, delay: delay + i * 80, easing: 'ease-out', fill: 'backwards' }));
        one('.pm-ring').animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 1' }],
            { duration: 1100, delay: delay + 50, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    }
    const undock = () => rows.concat(tab).forEach((el) => { el.style.transform = ''; });

    function expand(delay) { setMode(2); undock(); flourish(delay); }
    function open() {
        setMode(1);
        placeTab();
        one('.pm-orb').focus({ preventScroll: true });
        later(() => expand(300), calm() ? 0 : 560);
    }
    function close(returnFocus) {
        timers.forEach(clearTimeout);
        timers = [];
        setMode(0);
        undock();
        if (returnFocus !== false) burger.focus({ preventScroll: true });
    }

    burger.addEventListener('click', open);
    one('.pm-scrim').addEventListener('click', close);
    one('.pm-orb').addEventListener('click', () => { if (mode === 1) expand(260); });
    one('.pm-min').addEventListener('click', () => setMode(1));
    one('.pm-find button').addEventListener('click', () => {
        if (mode === 1) expand(260);
        input.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (mode) close();
        else popovers.filter((p) => p.wrap.classList.contains('open')).forEach((p) => { p.set(false); p.btn.focus(); });
    });
    // Rotating the phone or opening the keyboard changes the spacing: keep the tab on its row
    window.addEventListener('resize', () => { if (mode) placeTab(); });
    wideScreen.addEventListener('change', () => { if (mode) close(false); });

    // Slide the tab to the chosen page, then open it
    rows.forEach((r, i) => r.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (i === home && page === home) {
            close();
            window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
            return;
        }
        moveTab(i);
        one('.pm-vert').textContent = r.getAttribute('aria-label');
        later(() => { location.href = r.href; }, calm() ? 0 : 430);
    }));

    // Coming back with the browser's Back button: start closed, on the right page
    window.addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        close(false);
        page = home;
        one('.pm-vert').textContent = home < 0 ? '' : rows[home].getAttribute('aria-label');
        placeTab();
    });

    // Icons only: they swell under the finger, like a dock
    side.addEventListener('pointermove', (e) => {
        if (mode !== 1 || calm()) return;
        const top = one('.pm-list').getBoundingClientRect().top;
        rows.forEach((r, i) => {
            const d = (e.clientY - top - r.offsetTop - 22) / 46;
            const s = `scale(${1 + 0.36 * Math.exp(-d * d)})`;
            r.style.transform = s;
            if (i === page) tab.style.transform = s;
        });
    });
    side.addEventListener('pointerleave', undock);

    // Search pages
    input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        const match = (el) => el.getAttribute('aria-label').toLowerCase().includes(q);
        let hits = 0;
        rows.forEach((r, i) => { r.hidden = ghosts[i].hidden = !match(r); hits += !r.hidden; });
        one('.pm-none').hidden = hits > 0;
        placeTab();
    });
})();
