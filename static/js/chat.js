// Chat box with prepared answers. Everything happens in the page: no message is sent or stored.
(function () {
    const root = document.getElementById('chat');
    if (!root) return;
    document.body.appendChild(root);                 // so no section can cover or move it
    root.hidden = false;

    const panel = root.querySelector('.ch-panel');
    const opener = root.querySelector('.ch-open');
    const log = root.querySelector('.ch-log');
    const asks = document.createElement('div');          // the ready questions, always under the last answer
    asks.className = 'ch-asks';
    const form = root.querySelector('.ch-form');
    const input = form.querySelector('input');
    const wait = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;

    // same spelling for "Études" and "etudes", or the different Arabic alefs
    function clean(text) {
        return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, '').normalize('NFC')
            .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
            .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }

    // true when one letter is wrong, missing, extra or swapped with its neighbour
    function almost(a, b) {
        if (Math.abs(a.length - b.length) > 1) return false;
        let i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        const x = a.slice(i), y = b.slice(i);
        return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1)
            || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
    }

    const topics = Array.from(document.getElementById('ch-answers').content.children).map(el => ({
        name: el.dataset.topic, ask: el.dataset.ask, el,
        keys: (el.dataset.keys || '').split(',').map(clean).filter(Boolean)
    }));
    const byName = name => topics.find(t => t.name === name);
    const small = ['hello', 'thanks'];               // "Hi, can I see your CV?" is about the CV

    function find(text) {
        const said = clean(text);
        const words = said.split(' ').flatMap(w => /^(ال|لل|وال|بال)/.test(w) && w.length > 4 ? [w, w.replace(/^(وال|بال|ال|لل)/, '')] : [w]);
        let best = null, top = 0;
        topics.forEach(topic => {
            let score = 0;
            topic.keys.forEach(key => {
                if (key.includes(' ')) { if ((' ' + said + ' ').includes(' ' + key + ' ')) score += 5; }
                else if (words.includes(key)) score += 3;
                else if (key.length > 4 && words.some(w => w.length > 4 && almost(w, key))) score += 2;
            });
            if (score && small.includes(topic.name)) score = .5;
            if (score > top) { top = score; best = topic; }
        });
        return best || byName('unknown');
    }

    function add(kind, fill) {
        const box = document.createElement('div');
        box.className = 'ch-msg ' + kind;
        fill(box);
        log.appendChild(box);
        log.scrollTop = log.scrollHeight;
        return box;
    }

    let queue = Promise.resolve();
    function answer(topic) {
        queue = queue.then(() => new Promise(done => {
            asks.remove();
            const dots = add('is-bot ch-dots', box => {
                box.setAttribute('aria-hidden', 'true');
                box.append(...[1, 2, 3].map(() => document.createElement('i')));
            });
            setTimeout(() => {
                dots.remove();
                const box = add('is-bot', b => b.append(topic.el.cloneNode(true)));
                topic.done = true;
                suggest();
                // a long answer is read from its first line
                log.scrollTop = Math.min(log.scrollHeight, box.offsetTop - log.offsetTop - 70);
                done();
            }, wait);
        }));
    }
    function say(text, topic) {
        add('is-me', box => { box.textContent = text; });
        answer(topic || find(text));
    }

    // all questions at the start, then up to three that were not answered yet
    function suggest() {
        const left = topics.filter(t => t.ask && !t.done);
        const first = log.querySelectorAll('.ch-msg').length < 2;
        asks.replaceChildren(...left.slice(0, first ? left.length : 3).map(topic => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = topic.ask;
            b.addEventListener('click', () => { say(topic.ask, topic); log.focus({ preventScroll: true }); });
            return b;
        }));
        if (left.length) log.appendChild(asks);
    }

    function toggle(open) {
        panel.hidden = !open;
        root.classList.toggle('is-open', open);
        opener.setAttribute('aria-expanded', open);
        if (!open) { opener.focus({ preventScroll: true }); return; }
        if (!log.children.length) answer(byName('hello'));
        // on phones the keyboard would hide the ready questions, so it waits for a tap
        if (window.matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
        else root.querySelector('.ch-close').focus({ preventScroll: true });
    }
    opener.addEventListener('click', () => toggle(true));
    root.querySelector('.ch-close').addEventListener('click', () => toggle(false));
    root.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

    form.addEventListener('submit', e => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        say(text);
    });
    log.addEventListener('click', e => {
        const link = e.target.closest('a[href^="#"]');
        if (link && window.innerWidth <= 640) toggle(false);    // show the section it leads to
    });
})();
