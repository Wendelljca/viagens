/*
 * Travel — camada de idioma compartilhada
 * -------------------------------------------------------------------------
 * Uma fonte só para index.html e catalogo/index.html:
 *
 *   TravelI18n.t(chave, variaveis, fallback)  traduz uma string
 *   TravelI18n.plural(base, n, variaveis)     escolhe .one / .other
 *   TravelI18n.money(valor)                   formata preço no locale atual
 *   TravelI18n.apply(raiz)                    traduz o DOM
 *   TravelI18n.setLang(codigo)                troca o idioma e persiste
 *   TravelI18n.onChange(fn)                   avisa quando o idioma muda
 *
 * O idioma viaja entre as páginas de duas formas: localStorage e ?lang= nos
 * links internos. O parâmetro existe porque, em file://, o Firefox trata cada
 * arquivo como origem própria e o localStorage não é compartilhado.
 */
(() => {
    'use strict';

    const STRINGS = window.TRAVEL_STRINGS || {};

    const LANGS = {
        pt: {
            htmlLang: 'pt-BR',
            locale: 'pt-BR',
            label: 'Brasil | Português',
            name: 'Português',
            region: 'Brasil'
        },
        en: {
            htmlLang: 'en',
            locale: 'en-US',
            label: 'Global | English',
            name: 'English',
            region: 'Global'
        },
        es: {
            htmlLang: 'es',
            locale: 'es-ES',
            label: 'España | Español',
            name: 'Español',
            region: 'España'
        },
        fr: {
            htmlLang: 'fr',
            locale: 'fr-FR',
            label: 'France | Français',
            name: 'Français',
            region: 'France'
        }
    };

    const ORDER = ['pt', 'en', 'es', 'fr'];
    const DEFAULT = 'pt';
    const STORAGE_KEY = 'travel.idioma.v1';

    const normalize = (code) => {
        if (!code) return null;
        const base = String(code).toLowerCase().split(/[-_]/)[0];
        return LANGS[base] ? base : null;
    };

    const readInitial = () => {
        let fromUrl = null;
        try {
            fromUrl = new URLSearchParams(window.location.search).get('lang');
        } catch (error) {
            /* Very old browsers: fall through to storage. */
        }

        if (normalize(fromUrl)) return normalize(fromUrl);

        let stored = null;
        try {
            stored = window.localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            /* Private mode / file:// restrictions. */
        }

        return normalize(stored) || DEFAULT;
    };

    let lang = readInitial();

    const listeners = new Set();
    const formatters = new Map();
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const dictFor = (code) => STRINGS[code] || {};

    const interpolate = (value, vars) => {
        if (!vars) return value;
        return value.replace(/\{(\w+)\}/g, (match, key) => {
            return vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : match;
        });
    };

    const t = (key, vars, fallback) => {
        const local = dictFor(lang);
        const base = dictFor(DEFAULT);

        let value = Object.prototype.hasOwnProperty.call(local, key) ? local[key] : base[key];

        if (value === undefined) {
            value = fallback !== undefined ? fallback : key;
        }

        if (Array.isArray(value)) return value;
        if (typeof value !== 'string') return String(value);
        return interpolate(value, vars);
    };

    const plural = (base, count, vars) => {
        const suffix = count === 1 ? 'one' : 'other';
        return t(`${base}.${suffix}`, { ...vars, count });
    };

    const money = (value) => {
        const locale = LANGS[lang].locale;
        if (!formatters.has(locale)) {
            formatters.set(locale, new Intl.NumberFormat(locale, {
                style: 'currency',
                currency: 'BRL',
                maximumFractionDigits: 0
            }));
        }
        return formatters.get(locale).format(value);
    };

    /* ---------------------------------------------------------------------
       DOM
       --------------------------------------------------------------------- */
    const apply = (root) => {
        const scope = root || document;
        if (!scope || !scope.querySelectorAll) return;

        scope.querySelectorAll('[data-i18n]').forEach((element) => {
            element.textContent = t(element.dataset.i18n);
        });

        scope.querySelectorAll('[data-i18n-meta]').forEach((element) => {
            element.setAttribute('content', t(element.dataset.i18nMeta));
        });

        scope.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
            element.setAttribute('placeholder', t(element.dataset.i18nPlaceholder));
        });

        scope.querySelectorAll('[data-i18n-attr]').forEach((element) => {
            element.dataset.i18nAttr.split(';').forEach((pair) => {
                const index = pair.indexOf(':');
                if (index < 0) return;
                const attr = pair.slice(0, index).trim();
                const key = pair.slice(index + 1).trim();
                if (attr && key) element.setAttribute(attr, t(key));
            });
        });
    };

    const applyTemplates = () => {
        document.querySelectorAll('template').forEach((template) => {
            apply(template.content);
        });
    };

    const localizeLinks = (root) => {
        const scope = root || document;
        if (!scope || !scope.querySelectorAll) return;

        scope.querySelectorAll('a[href]').forEach((anchor) => {
            const raw = anchor.getAttribute('href');
            if (!raw) return;
            if (raw.charAt(0) === '#') return;
            if (/^(mailto:|tel:|javascript:|data:)/i.test(raw)) return;
            if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('//')) return;

            const hashIndex = raw.indexOf('#');
            const hash = hashIndex >= 0 ? raw.slice(hashIndex) : '';
            const beforeHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
            const queryIndex = beforeHash.indexOf('?');
            const path = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash;
            const query = queryIndex >= 0 ? beforeHash.slice(queryIndex + 1) : '';

            if (!/(^|\/)index\.html$/i.test(path) && !/(^|\/)catalogo\/?$/i.test(path)) return;

            const params = new URLSearchParams(query);
            if (lang === DEFAULT) {
                params.delete('lang');
            } else {
                params.set('lang', lang);
            }

            const nextQuery = params.toString();
            anchor.setAttribute('href', path + (nextQuery ? `?${nextQuery}` : '') + hash);
        });
    };

    const updateUrl = () => {
        try {
            const url = new URL(window.location.href);
            if (lang === DEFAULT) {
                url.searchParams.delete('lang');
            } else {
                url.searchParams.set('lang', lang);
            }
            window.history.replaceState(null, '', url.href);
        } catch (error) {
            /* file:// in some browsers refuses replaceState. */
        }
    };

    const updateDocument = () => {
        document.documentElement.lang = LANGS[lang].htmlLang;
        document.documentElement.dataset.lang = lang;
    };

    const updateSwitchers = () => {
        document.querySelectorAll('[data-lang-label]').forEach((element) => {
            element.textContent = LANGS[lang].label;
        });

        document.querySelectorAll('[data-lang-option]').forEach((button) => {
            const active = button.dataset.langOption === lang;
            button.setAttribute('aria-checked', String(active));
            button.classList.toggle('is-active', active);
        });
    };

    const refresh = () => {
        updateDocument();
        apply(document);
        applyTemplates();
        localizeLinks(document);
        updateSwitchers();
    };

    const setLang = (code, options = {}) => {
        const next = normalize(code);
        if (!next) return;

        const changed = next !== lang;
        lang = next;

        try {
            window.localStorage.setItem(STORAGE_KEY, lang);
        } catch (error) {
            /* The URL parameter still carries the choice. */
        }

        updateUrl();
        refresh();

        if (changed && !options.silent) {
            listeners.forEach((listener) => {
                try {
                    listener(lang);
                } catch (error) {
                    /* One listener must not break the rest. */
                }
            });
        }
    };

    const onChange = (listener) => {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => listeners.delete(listener);
    };

    /* ---------------------------------------------------------------------
       Seletor de idioma — um menu ancorado no rodapé
       --------------------------------------------------------------------- */
    const CHECK_ICON = '<svg class="idioma-option__check" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7"></path></svg>';

    const setupSwitcher = (trigger) => {
        const wrapper = trigger.closest('.lang-switcher');
        if (!wrapper) return;

        const controls = trigger.getAttribute('aria-controls');
        const panel = controls ? document.getElementById(controls) : wrapper.querySelector('[data-lang-panel]');
        if (!panel) return;

        const list = panel.querySelector('[data-lang-options]');
        if (!list) return;

        let closeTimer = 0;

        if (!list.children.length) {
            ORDER.forEach((code) => {
                const meta = LANGS[code];

                const item = document.createElement('li');
                item.setAttribute('role', 'none');

                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'idioma-option';
                button.dataset.langOption = code;
                button.setAttribute('role', 'menuitemradio');
                button.setAttribute('aria-checked', 'false');

                const text = document.createElement('span');
                text.className = 'idioma-option__text';

                const name = document.createElement('span');
                name.className = 'idioma-option__name';
                name.textContent = meta.name;

                const region = document.createElement('span');
                region.className = 'idioma-option__region';
                region.textContent = meta.region;

                text.append(name, region);
                button.append(text);
                button.insertAdjacentHTML('beforeend', CHECK_ICON);
                item.appendChild(button);
                list.appendChild(item);
            });
        }

        const options = () => Array.from(list.querySelectorAll('.idioma-option'));

        const open = () => {
            if (!panel.hidden) return;
            window.clearTimeout(closeTimer);
            panel.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');

            const current = list.querySelector('.idioma-option[aria-checked="true"]') || options()[0];

            requestAnimationFrame(() => {
                panel.classList.add('is-open');
                if (current) current.focus({ preventScroll: true });
            });
        };

        const close = (focusTrigger) => {
            if (panel.hidden || trigger.getAttribute('aria-expanded') === 'false') return;

            panel.classList.remove('is-open');
            trigger.setAttribute('aria-expanded', 'false');

            const finish = () => {
                panel.hidden = true;
            };

            if (reduceQuery.matches) {
                finish();
            } else {
                window.clearTimeout(closeTimer);
                closeTimer = window.setTimeout(finish, 220);
            }

            if (focusTrigger) {
                requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
            }
        };

        trigger.addEventListener('click', () => {
            if (panel.hidden) open();
            else close(true);
        });

        trigger.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                open();
            }
        });

        list.addEventListener('click', (event) => {
            const option = event.target.closest('[data-lang-option]');
            if (!option) return;
            setLang(option.dataset.langOption);
            close(true);
        });

        list.addEventListener('keydown', (event) => {
            const items = options();
            const index = items.indexOf(document.activeElement);

            if (event.key === 'Escape') {
                event.preventDefault();
                close(true);
                return;
            }

            if (event.key === 'Tab') {
                /* Close the menu and hand the tab sequence back to the trigger,
                   so the browser continues from the button instead of a
                   soon-to-be-hidden option. */
                close(false);
                trigger.focus({ preventScroll: true });
                return;
            }

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : -1;
                const next = items[(index + step + items.length) % items.length];
                if (next) next.focus();
                return;
            }

            if (event.key === 'Home' || event.key === 'End') {
                event.preventDefault();
                const next = event.key === 'Home' ? items[0] : items[items.length - 1];
                if (next) next.focus();
            }
        });

        document.addEventListener('pointerdown', (event) => {
            if (panel.hidden) return;
            if (wrapper.contains(event.target)) return;
            close(false);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape' || panel.hidden) return;
            close(true);
        });

        trigger.setAttribute('aria-expanded', 'false');
    };

    document.querySelectorAll('[data-lang-switcher]').forEach(setupSwitcher);

    /* ---------------------------------------------------------------------
       Inicialização
       --------------------------------------------------------------------- */
    try {
        window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
        /* Ignore. */
    }

    updateUrl();
    refresh();

    window.TravelI18n = {
        get lang() {
            return lang;
        },
        langs: LANGS,
        order: ORDER.slice(),
        t,
        plural,
        money,
        apply,
        setLang,
        onChange,
        localizeLinks,
        refresh
    };
})();
