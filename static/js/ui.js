/* Shared behaviour for the inner pages: scroll reveal, count-up numbers, modals. */
(function () {
    'use strict';
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- scroll reveal (plays once per element) ----------
    function initReveal(root) {
        var items = (root || document).querySelectorAll('[data-reveal]:not(.is-revealed)');
        if (reduced || !('IntersectionObserver' in window)) {
            items.forEach(function (el) { el.classList.add('is-revealed'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        items.forEach(function (el) { io.observe(el); });
    }

    // ---------- numbers count up every time they come into view ----------
    // <span data-count="12" data-suffix="+">12+</span>
    function initCounters() {
        var nums = document.querySelectorAll('[data-count]');
        if (!nums.length) return;
        if (reduced || !('IntersectionObserver' in window)) return;

        function run(el) {
            var target = parseFloat(el.dataset.count) || 0;
            var suffix = el.dataset.suffix || '';
            var start = performance.now();
            var dur = 1300;
            cancelAnimationFrame(el._raf);
            function tick(now) {
                var t = Math.min((now - start) / dur, 1);
                var eased = 1 - Math.pow(1 - t, 3);
                el.textContent = Math.round(target * eased) + (t === 1 ? suffix : '');
                if (t < 1) el._raf = requestAnimationFrame(tick);
            }
            el._raf = requestAnimationFrame(tick);
        }

        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    run(entry.target);
                } else {
                    cancelAnimationFrame(entry.target._raf);
                    entry.target.textContent = '0';
                }
            });
        }, { threshold: 0.6 });
        nums.forEach(function (el) {
            el.textContent = '0';
            io.observe(el);
        });
    }

    // ---------- modals ----------
    var lastFocus = null;
    function openModal(modal) {
        if (!modal) return;
        lastFocus = document.activeElement;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.documentElement.style.overflow = 'hidden';
        var close = modal.querySelector('[data-modal-close]');
        if (close) setTimeout(function () { close.focus(); }, 50);
    }
    function closeModal(modal) {
        if (!modal || !modal.classList.contains('is-open')) return;
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.documentElement.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }
    function initModals() {
        document.querySelectorAll('.ui-modal').forEach(function (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal || e.target.closest('[data-modal-close]')) closeModal(modal);
            });
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') document.querySelectorAll('.ui-modal.is-open').forEach(closeModal);
        });
    }

    window.UI = { openModal: openModal, closeModal: closeModal, reveal: initReveal };

    document.addEventListener('DOMContentLoaded', function () {
        initReveal();
        initCounters();
        initModals();
    });
})();
