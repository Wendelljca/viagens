/*
 * Travel — páginas internas (FAQ e contato)
 * -------------------------------------------------------------------------
 * Mantém o mesmo comportamento da navbar da home (menu mobile, sombra ao
 * rolar), controla o acordeão das perguntas e confirma o envio do formulário.
 * A página é estática, então o formulário apenas valida os campos e mostra
 * uma confirmação local.
 */
(() => {
    'use strict';

    const header = document.querySelector('.navbar');
    const toggle = document.querySelector('.navbar-button');
    const panel = document.getElementById('menu-panel');
    const mobile = window.matchMedia('(max-width: 1023px)');

    const label = (key, fallback) => (
        window.TravelI18n ? window.TravelI18n.t(key) : fallback
    );

    const isOpen = () => !!toggle && toggle.getAttribute('aria-expanded') === 'true';

    const setMenu = (open) => {
        if (!toggle || !panel || !header) return;

        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? label('nav.close', 'Fechar menu') : label('nav.open', 'Abrir menu'));
        header.classList.toggle('is-menu-open', open);

        if (open) {
            requestAnimationFrame(() => {
                const first = panel.querySelector('a');
                if (first) first.focus({ preventScroll: true });
            });
        }
    };

    if (toggle && panel && header) {
        toggle.addEventListener('click', () => {
            if (!mobile.matches) return;
            setMenu(!isOpen());
        });

        panel.addEventListener('click', (event) => {
            if (event.target.closest('a')) setMenu(false);
        });

        document.addEventListener('click', (event) => {
            if (!isOpen()) return;
            if (!header.contains(event.target)) setMenu(false);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape' || !isOpen()) return;
            setMenu(false);
            toggle.focus();
        });
    }

    const syncToggle = () => {
        if (!toggle) return;

        if (mobile.matches) {
            toggle.removeAttribute('aria-hidden');
            toggle.removeAttribute('tabindex');
        } else {
            setMenu(false);
            toggle.setAttribute('aria-hidden', 'true');
            toggle.setAttribute('tabindex', '-1');
        }
    };

    if (mobile.addEventListener) {
        mobile.addEventListener('change', syncToggle);
    } else if (mobile.addListener) {
        mobile.addListener(syncToggle);
    }

    syncToggle();

    if (window.TravelI18n) {
        window.TravelI18n.onChange(() => {
            if (!toggle) return;
            toggle.setAttribute('aria-label', window.TravelI18n.t(isOpen() ? 'nav.close' : 'nav.open'));
        });
    }

    /* Header hairline only after the page has moved. */
    if (header) {
        let scrolled = false;

        const syncHeader = () => {
            const next = window.scrollY > 8;
            if (next === scrolled) return;
            scrolled = next;
            header.classList.toggle('is-scrolled', next);
        };

        window.addEventListener('scroll', syncHeader, { passive: true });
        syncHeader();
    }

    /* One open question at a time. `name` already does this in modern
       browsers; the fallback keeps the behavior consistent everywhere. */
    const questions = Array.from(document.querySelectorAll('.faq-item'));

    questions.forEach((question) => {
        question.addEventListener('toggle', () => {
            if (!question.open) return;

            questions.forEach((other) => {
                if (other !== question) other.open = false;
            });
        });
    });

    /* Deep links from the footer (faq.html#pagamento) open the matching
       question instead of landing on a closed row. */
    const openFromHash = () => {
        const id = decodeURIComponent(window.location.hash.slice(1));
        if (!id) return;

        const target = document.getElementById(id);
        if (target && target.classList.contains('faq-item')) target.open = true;
    };

    openFromHash();
    window.addEventListener('hashchange', openFromHash);

    /* Contact form: native validation plus a local confirmation. */
    const form = document.querySelector('[data-contact-form]');
    const status = document.querySelector('[data-contact-status]');

    if (form && status) {
        form.addEventListener('submit', (event) => {
            event.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            status.hidden = false;
            form.reset();
        });

        form.addEventListener('input', () => {
            if (!status.hidden) status.hidden = true;
        });
    }
})();
