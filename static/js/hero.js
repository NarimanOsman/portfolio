/* Home hero: two flowing curtains of data points on the sides of the portrait.
   They open when the page starts, then keep streaming. Colours come from the theme. */
(function () {
    const hero = document.querySelector('.hd');
    const canvas = hero && hero.querySelector('.hd-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TAU = Math.PI * 2, OPEN = 1.6;
    const clamp = v => Math.max(0, Math.min(1, v));

    let W = 0, H = 0, small = false, quiet = [], words = [], colour = {};
    let clock = 0, last = 0, raf = 0, visible = false;
    const mouse = { x: -999, y: -999 };

    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const digits = Array.from({ length: 64 }, (_, i) => ({
        side: i % 2, u: .3 + rnd() * .7, v: rnd(), speed: .018 + rnd() * .03, text: rnd() < .5 ? '0' : '1'
    }));
    const STREAMS = [.72, .82, .9, .96, 1];

    function readColours() {
        const css = getComputedStyle(document.documentElement);
        const get = name => css.getPropertyValue(name).trim().split(/\s+/).map(Number);
        colour = { main: get('--t-bright'), deep: get('--t-acc'), ink: get('--b-ink') };
    }

    function layout() {
        const box = canvas.getBoundingClientRect();
        W = canvas.offsetWidth; H = canvas.offsetHeight;
        small = window.innerWidth < 1200;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const find = names => Array.from(hero.querySelectorAll(names)).map(el => {
            const r = el.getBoundingClientRect();
            return [r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top];
        });
        quiet = small ? [] : find('.hd-label, .hd-main > *, .hd-card, .hd-lead, .hd-areas li');
        words = find('.hd-word');
    }

    /* the points step back where there is text */
    function calmNear(x, y) {
        let k = 1;
        for (const r of quiet) {
            const dx = Math.max(r[0] - x, 0, x - r[2]), dy = Math.max(r[1] - y, 0, y - r[3]);
            const d = Math.hypot(dx, dy);
            if (d < 46) k = Math.min(k, .16 + .84 * d / 46);
        }
        return k;
    }

    /* place of a point: u goes from the screen edge (0) to the inner edge (1), v from top to bottom */
    const out = { x: 0, y: 0, light: 0 };
    function place(side, u, v, open) {
        const t = clock, s = side * 2.1;
        const fold = Math.sin(v * 6.5 + u * 3.2 + t * .5 + s) + .6 * Math.sin(v * 12 - u * 5 - t * .38 + s) + .4 * Math.sin(u * 9 + v * 3 + t * .45);
        const wide = W * (small ? .2 : .3) + (1 - open) * W * .07;
        const edge = wide * (1 + .2 * Math.cos((v - .02 + side * .05) * TAU * .96) + .05 * Math.sin(v * 9 + t * .45 + s));
        let x = edge * (1 - Math.pow(1 - u, 1.55)) + fold * (small ? 5 : 11) * u;
        if (side) x = W - x;
        let y = v * H + fold * 9;
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 110 && d > 0) { const push = (110 - d) * .28 / d; x += dx * push; y += dy * push; }
        out.x = x; out.y = y; out.light = clamp(.5 + fold / 3.4);
        return out;
    }

    function draw() {
        const open = calm ? 1 : 1 - Math.pow(1 - clamp(clock / OPEN), 4);
        const tint = calm ? 1 : clamp((clock - .15) / 1.2);           // grey first, then the chosen colour
        const mix = c => { const g = (c[0] + c[1] + c[2]) / 3; return `rgb(${c.map(v => Math.round(g + (v - g) * tint)).join(',')})`; };
        const main = mix(colour.main), deep = mix(colour.deep);
        const show = calm ? 1 : clamp(clock / .5);
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);

        const cols = small ? 22 : 50, gap = small ? 13 : 15, rows = Math.ceil(H / gap) + 4;
        const flow = (clock * 9) % gap;
        for (let side = 0; side < 2; side++) {
            for (let c = 1; c <= cols; c++) {
                const u = c / cols;
                ctx.fillStyle = c % 3 ? main : deep;
                for (let r = -2; r < rows; r++) {
                    const p = place(side, u, (r * gap - flow + (c % 2) * gap / 2) / H, open);
                    const l = p.light * p.light;
                    const a = (.12 + .88 * l) * (.4 + .6 * u) * show * calmNear(p.x, p.y);
                    if (a < .03) continue;
                    const size = 1.2 + 2 * l;
                    ctx.globalAlpha = a;
                    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
                }
            }

            /* streams along the inner edge, each with a signal running up */
            STREAMS.forEach((u, i) => {
                const head = 1.2 - ((clock * (.16 + i * .017) + i * .37 + side * .5) % 1.5);
                let px = 0, py = 0;
                for (let k = 0; k <= 60; k++) {
                    const v = k / 60, p = place(side, u, v, open);
                    if (k) {
                        const near = v - head;                          // the tail follows behind the head
                        const glow = near > 0 && near < .2 ? 1 - near / .2 : 0;
                        ctx.globalAlpha = (.16 + .8 * glow) * show * calmNear(p.x, p.y);
                        ctx.strokeStyle = glow ? main : deep;
                        ctx.lineWidth = .8 + 1.4 * glow;
                        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
                    }
                    px = p.x; py = p.y;
                }
            });
        }

        /* single 0s and 1s carried by the flow */
        ctx.font = `600 ${small ? 10 : 13}px ui-monospace, Consolas, Menlo, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgb(${colour.ink.join(',')})`;
        digits.forEach((d, i) => {
            if (small && i > 27) return;
            const v = 1.05 - ((d.v + clock * d.speed) % 1.1);
            const p = place(d.side, d.u, v, open);
            const onName = words.some(r => p.x > r[0] - 8 && p.x < r[2] + 8 && p.y > r[1] && p.y < r[3]);
            ctx.globalAlpha = (onName ? .08 : .6 * calmNear(p.x, p.y)) * show;
            ctx.fillText(d.text, p.x, p.y);
        });
        ctx.globalAlpha = 1;
    }

    function frame(now) {
        clock += Math.min(.05, (now - last) / 1000 || 0);
        last = now;
        draw();
        raf = requestAnimationFrame(frame);
    }

    function run() {
        cancelAnimationFrame(raf);
        if (visible && !document.hidden && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    const refresh = () => { layout(); draw(); };
    readColours();
    refresh();
    setTimeout(refresh, 2200);                  // texts have arrived at their final place
    if (document.fonts) document.fonts.ready.then(refresh);

    hero.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });

    new MutationObserver(() => { readColours(); if (calm) draw(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-palette'] });
    new ResizeObserver(refresh).observe(hero);
    document.addEventListener('visibilitychange', run);

    // The opening plays again each time the hero comes back into view
    new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
            hero.classList.add('is-off');
            visible = false;
            clock = 0;
        } else {
            visible = true;
            if (entry.intersectionRatio >= .15) hero.classList.remove('is-off');
        }
        run();
    }, { threshold: [0, .15] }).observe(hero);
})();
