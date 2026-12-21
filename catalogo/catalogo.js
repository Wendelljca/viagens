/*
 * Travel — Catálogo de tours
 * -------------------------------------------------------------------------
 * Motion thesis
 * -------------
 * The catalogue should feel like a physical tray of places: cards respond on
 * pointerdown, filtering rearranges them with momentum-aware springs, and the
 * itinerary sheet is a real draggable surface that can be caught mid-flight.
 *
 * Rules applied here (apple-design / Designing Fluid Interfaces):
 *  - Springs, never CSS transitions or keyframes, for anything touched/dragged.
 *  - damping 1.0 by default; 0.8 only when a release carried momentum.
 *  - response 0.3–0.4s.
 *  - Every animation starts from the current on-screen value and is interruptible.
 *  - Input is never blocked while a spring is running.
 *  - X and Y are separate springs; transform + opacity only.
 *  - Feedback starts on pointerdown, not click.
 *  - Pointer Events + setPointerCapture + grab offset.
 *  - Momentum projection and rubber-banding at the edges.
 *  - Velocity is handed to the spring on release.
 *  - prefers-reduced-motion / reduced-transparency / contrast are independent.
 */
(() => {
    'use strict';

    /* =====================================================================
       Data — shared with the tour detail page (catalogo/tours.js)
       ===================================================================== */
    const TOURS = Array.isArray(window.TRAVEL_TOURS) ? window.TRAVEL_TOURS : [];

    const STORAGE_KEY = window.TRAVEL_ITINERARY_KEY || 'travel.catalogo.roteiro.v1';
    const DURATION_FILTERS = {
        short: (hours) => hours <= 4,
        half: (hours) => hours >= 5 && hours <= 7,
        full: (hours) => hours >= 8
    };

    /* =====================================================================
       DOM
       ===================================================================== */
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    const topbar = $('[data-topbar]');
    const page = $('[data-page]');
    const skipLink = $('[data-skip]');
    const grid = $('[data-grid]');
    const empty = $('[data-empty]');
    const results = $('[data-results]');
    const live = $('[data-live]');
    const resultsLive = $('[data-results-live]');
    const searchInput = $('[data-search]');
    const searchForm = $('[data-search-form]');
    const searchClear = $('[data-search-clear]');
    const sortSelect = $('[data-sort]');
    const chips = $$('[data-filter]');
    const durationButtons = $$('[data-duration-value]');
    const clearFiltersButtons = $$('[data-clear-filters]');
    const tabs = $$('[data-tab]');
    const tabPanel = $('[data-tab-panel]');
    const footer = $('.app-footer');

    const filterLayer = $('[data-filter-layer]');
    const filterPanel = $('[data-filter-panel]');
    const filterBackdrop = $('[data-filter-backdrop]');
    const filterOpenButton = $('[data-filter-open]');
    const filterCloseButtons = $$('[data-filter-close]');

    const dock = $('[data-dock]');
    const bar = $('[data-bar]');
    const barCount = $('[data-bar-count]');
    const barLabel = $('[data-bar-label]');
    const barTotal = $('[data-bar-total]');

    const sheetLayer = $('[data-sheet-layer]');
    const sheet = $('[data-sheet]');
    const sheetBackdrop = $('[data-sheet-backdrop]');
    const sheetGrab = $('[data-sheet-grab]');
    const sheetList = $('[data-itinerary]');
    const sheetEmpty = $('[data-sheet-empty]');
    const sheetFooter = $('[data-sheet-footer]');
    const sheetSubtitle = $('[data-sheet-subtitle]');
    const sheetTotal = $('[data-sheet-total]');
    const closeButton = $('.sheet__header [data-close-sheet]');
    const sheetEmptyButton = $('.sheet__empty [data-close-sheet]');
    const clearAllButton = $('[data-clear-all]');
    const template = $('#tour-template');
    const moreSections = $('[data-more-sections]');
    const FEATURED_COUNT = 4;

    /* =====================================================================
       Spring engine
       ---------------------------------------------------------------------
       One scheduler, analytic-ish fixed sub-steps. A motion holds independent
       springs for x, y, scale and opacity so 2D movement never desynchronises.
       ===================================================================== */
    const motion = (() => {
        const STEP = 1 / 120;
        const motions = new Set();
        const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        let reduced = reduceQuery.matches;
        let raf = null;
        let lastFrame = 0;

        const onReduceChange = (event) => {
            reduced = event.matches;
            if (reduced) {
                for (const item of motions) item.snap();
            }
        };

        if (reduceQuery.addEventListener) {
            reduceQuery.addEventListener('change', onReduceChange);
        } else if (reduceQuery.addListener) {
            reduceQuery.addListener(onReduceChange);
        }

        const makeSpring = (value) => ({
            value,
            target: value,
            velocity: 0,
            damping: 1,
            response: 0.35,
            delay: 0,
            active: false
        });

        const tick = (now) => {
            const dt = Math.min(0.064, Math.max(0.001, (now - lastFrame) / 1000));
            lastFrame = now;
            let active = false;

            for (const item of motions) {
                if (item.step(dt)) active = true;
            }

            raf = active ? requestAnimationFrame(tick) : null;
        };

        const ensureLoop = () => {
            if (raf === null) {
                lastFrame = performance.now();
                raf = requestAnimationFrame(tick);
            }
        };

        const create = (element, initial = {}) => {
            const state = {
                x: initial.x ?? 0,
                y: initial.y ?? 0,
                scale: initial.scale ?? 1,
                opacity: initial.opacity ?? 1
            };

            const springs = {
                x: makeSpring(state.x),
                y: makeSpring(state.y),
                scale: makeSpring(state.scale),
                opacity: makeSpring(state.opacity)
            };

            let settleCallback = null;

            const render = () => {
                element.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.scale})`;
                element.style.opacity = String(Math.max(0, Math.min(1, state.opacity)));
            };

            const api = {
                element,

                get(prop) {
                    return state[prop];
                },

                set(values) {
                    settleCallback = null;
                    for (const [key, value] of Object.entries(values)) {
                        if (!(key in springs)) continue;
                        state[key] = value;
                        springs[key].value = value;
                        springs[key].target = value;
                        springs[key].velocity = 0;
                        springs[key].delay = 0;
                        springs[key].active = false;
                    }
                    render();
                    return api;
                },

                to(values, options = {}) {
                    const damping = options.damping ?? 1;
                    const response = options.response ?? 0.35;
                    const delay = options.delay ?? 0;
                    const velocity = options.velocity ?? null;
                    settleCallback = options.onSettle ?? null;

                    let hasValue = false;

                    for (const [key, value] of Object.entries(values)) {
                        if (!(key in springs)) continue;
                        const spring = springs[key];
                        spring.target = value;
                        spring.damping = damping;
                        spring.response = response;
                        spring.delay = delay;

                        if (velocity && typeof velocity === 'object' && key in velocity) {
                            spring.velocity = velocity[key];
                        } else if (typeof velocity === 'number' && key === 'y') {
                            spring.velocity = velocity;
                        }

                        spring.active = true;
                        hasValue = true;
                    }

                    if (!hasValue) return api;

                    if (reduced) {
                        for (const [key, value] of Object.entries(values)) {
                            if (!(key in springs)) continue;
                            state[key] = value;
                            springs[key].value = value;
                            springs[key].target = value;
                            springs[key].velocity = 0;
                            springs[key].delay = 0;
                            springs[key].active = false;
                        }
                        render();
                        const callback = settleCallback;
                        settleCallback = null;
                        if (callback) callback();
                        return api;
                    }

                    render();
                    motions.add(api);
                    ensureLoop();
                    return api;
                },

                stop() {
                    for (const spring of Object.values(springs)) {
                        spring.active = false;
                        spring.delay = 0;
                    }
                    settleCallback = null;
                    return api;
                },

                snap() {
                    for (const spring of Object.values(springs)) {
                        spring.value = spring.target;
                        spring.velocity = 0;
                        spring.delay = 0;
                        spring.active = false;
                    }
                    for (const key of Object.keys(springs)) {
                        state[key] = springs[key].value;
                    }
                    render();
                    const callback = settleCallback;
                    settleCallback = null;
                    if (callback) callback();
                    return api;
                },

                step(dt) {
                    let active = false;

                    for (const key of Object.keys(springs)) {
                        const spring = springs[key];
                        if (!spring.active) continue;
                        active = true;

                        if (spring.delay > 0) {
                            spring.delay = Math.max(0, spring.delay - dt);
                            continue;
                        }

                        const omega = (Math.PI * 2) / Math.max(0.08, spring.response);
                        const stiffness = omega * omega;
                        const drag = 2 * spring.damping * omega;
                        let remaining = dt;

                        while (remaining > 0) {
                            const step = Math.min(STEP, remaining);
                            const acceleration = -stiffness * (spring.value - spring.target) - drag * spring.velocity;
                            spring.velocity += acceleration * step;
                            spring.value += spring.velocity * step;
                            remaining -= step;
                        }

                        /* Position can settle at a quarter pixel without the
                           eye noticing; scale and opacity are unit ranges, so
                           the same threshold would snap visibly there. */
                        const settled = key === 'x' || key === 'y'
                            ? Math.abs(spring.value - spring.target) < 0.25 && Math.abs(spring.velocity) < 0.5
                            : Math.abs(spring.value - spring.target) < 0.001 && Math.abs(spring.velocity) < 0.01;

                        if (settled) {
                            spring.value = spring.target;
                            spring.velocity = 0;
                            spring.active = false;
                        }

                        state[key] = spring.value;
                    }

                    render();

                    if (!active) {
                        const callback = settleCallback;
                        settleCallback = null;
                        if (callback) callback();
                    }

                    return active;
                }
            };

            render();
            return api;
        };

        return {
            create,
            isReduced: () => reduced
        };
    })();

    /* =====================================================================
       Small helpers
       ===================================================================== */
    const normalize = (value) => String(value)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

    const i18n = window.TravelI18n;

    const t = (key, vars, fallback) => {
        if (i18n) return i18n.t(key, vars, fallback);
        return fallback !== undefined ? fallback : key;
    };

    const tp = (base, count, vars) => {
        if (i18n) return i18n.plural(base, count, vars);
        return String(count);
    };

    const formatPrice = (value) => (i18n ? i18n.money(value) : `R$ ${value}`);

    /* The detail page lives next to the catalogue. The language travels in the
       query string because file:// does not share localStorage between files. */
    const tourHref = (tour) => {
        const id = typeof tour === 'string' ? tour : tour.id;
        const lang = i18n && i18n.lang && i18n.lang !== 'pt'
            ? `?lang=${encodeURIComponent(i18n.lang)}`
            : '';
        return `tour-${encodeURIComponent(id)}.html${lang}`;
    };

    /* Tour copy lives in idiomas/*.js; the dataset keeps the Portuguese source
       as a fallback so the page still works if the language layer is missing. */
    const tourText = (tour, field) => t(`tour.${tour.id}.${field}`, null, tour[field]);
    const tourTags = (tour) => t(`tour.${tour.id}.tags`, null, tour.tags);

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    /* Apple's momentum projection: exponential decay, not v²/2a. */
    const project = (velocity, decelerationRate = 0.998) => {
        return (velocity / 1000) * decelerationRate / (1 - decelerationRate);
    };

    /* Increasing resistance past the edge instead of a hard stop. */
    const rubberband = (overshoot, dimension, constant = 0.55) => {
        return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
    };

    const velocityFromSamples = (samples) => {
        if (!samples || samples.length < 2) return 0;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = last.t - first.t;
        if (dt <= 0) return 0;
        return clamp(((last.y - first.y) / dt) * 1000, -6000, 6000);
    };

    const isTypingTarget = (target) => {
        if (!target) return false;
        const tag = target.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    /* =====================================================================
       State
       ===================================================================== */
    const state = {
        query: '',
        category: 'Todos',
        duration: 'all',
        sort: 'featured',
        tab: 'foryou'
    };

    const loadSelection = () => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return new Set();
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return new Set();
            const valid = new Set(TOURS.map((tour) => tour.id));
            return new Set(parsed.filter((id) => valid.has(id)));
        } catch (error) {
            return new Set();
        }
    };

    const saveSelection = () => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(selected)));
        } catch (error) {
            /* Private mode / file:// restrictions: the session still works. */
        }
    };

    const selected = loadSelection();
    const cardState = new Map();

    let lastCount = selected.size;
    let barVisible = false;
    let sheetOpen = false;
    let sheetClosing = false;
    let sheetOpener = null;
    let drag = null;
    let filterOpen = false;
    let filterClosing = false;
    let filterOpener = null;
    let announceToken = 0;
    let resultsAnnounceTimer = 0;

    /* =====================================================================
       Motion instances for shared surfaces
       ===================================================================== */
    const emptyMotion = motion.create(empty);
    const barMotion = motion.create(bar);
    const barCountMotion = motion.create(barCount);
    const sheetMotion = motion.create(sheet);
    const backdropMotion = motion.create(sheetBackdrop, { opacity: 0 });
    const filterMotion = motion.create(filterPanel);
    const filterBackdropMotion = motion.create(filterBackdrop, { opacity: 0 });

    /* =====================================================================
       Press feedback — starts on pointerdown, not click
       ===================================================================== */
    const pressBound = new WeakSet();

    const attachPress = (element, scale = 0.96) => {
        if (!element || pressBound.has(element)) return;
        pressBound.add(element);

        const pressMotion = motion.create(element);
        const press = () => pressMotion.to({ scale }, { damping: 1, response: 0.28 });
        const release = () => pressMotion.to({ scale: 1 }, { damping: 1, response: 0.28 });

        element.addEventListener('pointerdown', (event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            press();
        });
        element.addEventListener('pointerup', release);
        element.addEventListener('pointercancel', release);
        element.addEventListener('pointerleave', release);
        element.addEventListener('blur', release);
    };

    /* =====================================================================
       Cards
       ===================================================================== */
    const ORIGIN = { lat: -22.9519, lon: -43.2105 };
    const distanceKm = (from, to) => {
        if (!from || !to) return 0;
        const toRad = (value) => (value * Math.PI) / 180;
        const dLat = toRad(to.lat - from.lat);
        const dLon = toRad(to.lon - from.lon);
        const a = Math.sin(dLat / 2) ** 2
            + Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLon / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };
    const distanceLabel = (km) => {
        if (!Number.isFinite(km) || km <= 0) return '0km';
        if (km < 10) return `${km.toFixed(1).replace('.', ',')}km`;
        return `${Math.round(km)}Km`;
    };
    const limitChars = (value, max) => {
        const text = String(value || '').trim();
        if (text.length <= max) return text;
        return text.slice(0, max - 1).trimEnd() + '…';
    };

    const syncCard = (tour) => {
        const card = cardState.get(tour.id);
        if (!card) return;

        const isSelected = selected.has(tour.id);
        card.node.classList.toggle('is-selected', isSelected);
        if (card.badge) {
            card.badge.hidden = !isSelected;
            card.badge.textContent = t('catalog.card.selected');
        }
        card.hit.setAttribute('href', tourHref(tour));
        card.hit.setAttribute(
            'aria-label',
            t('catalog.card.open', {
                title: tourText(tour, 'title'),
                place: tourText(tour, 'place'),
                duration: tourText(tour, 'duration'),
                price: formatPrice(tour.price)
            })
        );
    };

    const fillCard = (tour, node) => {
        const image = $('[data-img]', node);
        image.src = tour.image;
        image.alt = `${tourText(tour, 'title')}, ${tourText(tour, 'place')}`;
        image.style.objectPosition = tour.position;

        const rating = $('[data-rating]', node);
        if (rating) rating.textContent = tour.rating.toFixed(1);

        const title = $('[data-title]', node);
        if (title) {
            const name = limitChars(tourText(tour, 'place'), 32);
            title.textContent = name;
        }

        const place = $('[data-place]', node);
        if (place) place.textContent = tour.region || tourText(tour, 'place');

        const keywords = $('[data-keywords]', node);
        if (keywords) {
            const tags = Array.isArray(tourTags(tour)) ? tourTags(tour) : [];
            const picks = [tourText(tour, 'category'), ...tags].filter(Boolean).slice(0, 2);
            keywords.textContent = '';
            picks.forEach((label) => {
                const pill = document.createElement('span');
                pill.className = 'tour-card__keyword';
                pill.textContent = label;
                keywords.appendChild(pill);
            });
        }

        const fav = $('[data-fav]', node);
        if (fav) {
            fav.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                fav.classList.toggle('is-active');
                fav.setAttribute('aria-pressed', fav.classList.contains('is-active') ? 'true' : 'false');
            });
        }

        const selectedBadge = $('[data-selected-badge]', node);
        if (selectedBadge) selectedBadge.textContent = t('catalog.card.selected');
        const ratingSuffix = $('[data-rating-suffix]', node);
        if (ratingSuffix) ratingSuffix.textContent = t('catalog.card.ratingSuffix');
        const perPerson = $('[data-per-person]', node);
        if (perPerson) perPerson.textContent = t('catalog.card.perPerson');
        const price = $('[data-price]', node);
        if (price) price.textContent = formatPrice(tour.price);
    };

    const buildCards = () => {
        const fragment = document.createDocumentFragment();

        for (const tour of TOURS) {
            const node = template.content.firstElementChild.cloneNode(true);
            node.dataset.id = tour.id;

            const inner = $('.card', node);
            const hit = $('[data-open-tour]', node);
            const badge = $('[data-selected-badge]', node);

            fillCard(tour, node);

            const cardMotion = motion.create(node);
            const pressMotion = motion.create(inner);

            /* The card is a real link now: a click opens the full tour page.
               Press feedback still starts on pointerdown, before navigation. */
            hit.addEventListener('pointerdown', (event) => {
                if (event.pointerType === 'mouse' && event.button !== 0) return;
                pressMotion.to({ scale: 0.975 }, { damping: 1, response: 0.3 });
            });

            const releasePress = () => {
                pressMotion.to({ scale: 1 }, { damping: 1, response: 0.3 });
            };

            hit.addEventListener('pointerup', releasePress);
            hit.addEventListener('pointercancel', releasePress);
            hit.addEventListener('pointerleave', releasePress);
            hit.addEventListener('blur', releasePress);

            cardState.set(tour.id, {
                node,
                inner,
                hit,
                badge,
                cardMotion,
                pressMotion
            });

            fragment.appendChild(node);
        }

        grid.appendChild(fragment);
        TOURS.forEach(syncCard);
    };

    /* =====================================================================
       Filtering / sorting
       ===================================================================== */
    const hasActiveFilters = () => {
        return Boolean(state.query.trim()) || state.category !== 'Todos' || state.duration !== 'all';
    };

    const filteredTours = () => {
        const query = normalize(state.query);
        const tokens = query ? query.split(/\s+/).filter(Boolean) : [];

        const list = TOURS.filter((tour) => {
            if (state.category !== 'Todos' && tour.category !== state.category) return false;

            if (state.duration !== 'all') {
                const matchesDuration = DURATION_FILTERS[state.duration];
                if (!matchesDuration || !matchesDuration(tour.hours)) return false;
            }

            if (tokens.length) {
                const haystack = normalize([
                    tourText(tour, 'title'),
                    tour.title,
                    tourText(tour, 'place'),
                    tour.place,
                    tourText(tour, 'category'),
                    tour.category,
                    ...tourTags(tour),
                    ...tour.tags
                ].join(' '));
                if (!tokens.every((token) => haystack.includes(token))) return false;
            }

            return true;
        });

        /* An explicit sort chosen in the filter panel wins. Otherwise the tab
           decides the base ordering: curated, most reviewed, or best rated. */
        if (state.sort === 'price-asc') {
            list.sort((a, b) => a.price - b.price || a.order - b.order);
        } else if (state.sort === 'rating-desc') {
            list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        } else if (state.sort === 'duration-asc') {
            list.sort((a, b) => a.hours - b.hours || a.order - b.order);
        } else if (state.tab === 'popular') {
            list.sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
        } else if (state.tab === 'featured') {
            list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        } else {
            list.sort((a, b) => a.order - b.order);
        }

        return list;
    };

    const syncFilterButtons = () => {
        chips.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === state.category));
        });
        durationButtons.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.durationValue === state.duration));
        });
    };

    const announce = (message) => {
        const token = ++announceToken;
        live.textContent = '';
        requestAnimationFrame(() => {
            if (token === announceToken) live.textContent = message;
        });
    };

    const announceResults = (count, filtered) => {
        window.clearTimeout(resultsAnnounceTimer);
        resultsAnnounceTimer = window.setTimeout(() => {
            if (count === 0) {
                resultsLive.textContent = t('catalog.results.live.none');
            } else {
                const base = filtered
                    ? 'catalog.results.live.filtered'
                    : 'catalog.results.live.all';
                resultsLive.textContent = tp(base, count, { count });
            }
        }, 420);
    };

    const updateResults = (count, options = {}) => {
        const filtered = hasActiveFilters();

        if (count === 0) {
            results.textContent = t('catalog.results.none');
        } else if (filtered) {
            results.innerHTML = t('catalog.results.of', {
                count: `<strong>${count}</strong>`,
                total: TOURS.length
            });
        } else {
            results.innerHTML = tp('catalog.results.count', count, {
                count: `<strong>${count}</strong>`
            });
        }

        const isEmpty = count === 0;
        empty.hidden = !isEmpty;
        grid.hidden = isEmpty;
        if (moreSections) moreSections.hidden = isEmpty || count <= FEATURED_COUNT;

        if (isEmpty) {
            emptyMotion.set({ y: 10, opacity: 0 });
            emptyMotion.to({ y: 0, opacity: 1 }, { damping: 1, response: 0.35 });
        }

        if (options.announce !== false) announceResults(count, filtered);
    };

    const updateCatalog = (options = {}) => {
        const animate = options.animate !== false;
        const list = filteredTours();
        const visible = new Set(list.map((tour) => tour.id));
        const canAnimate = animate && !motion.isReduced();

        /* Filters, tabs and search restart the rail from its first card. */
        if (grid && grid.scrollLeft !== 0) grid.scrollLeft = 0;

        const before = new Map();
        if (canAnimate && list.length > 0) {
            for (const [id, card] of cardState) {
                if (!card.node.hidden) before.set(id, card.node.getBoundingClientRect());
            }
        }

        /* Re-order in the DOM: the first cards stay in the big rail, the rest
           flow into titled horizontal carousels below. */
        const rest = list.slice(FEATURED_COUNT);
        list.forEach((tour, index) => {
            const node = cardState.get(tour.id).node;
            node.classList.toggle('tour-card--mini', index >= FEATURED_COUNT);
            if (index < FEATURED_COUNT || !moreSections) {
                grid.appendChild(node);
            }
        });

        if (moreSections) {
            moreSections.textContent = '';
            const groups = new Map();
            rest.forEach((tour) => {
                const key = tour.category || 'Outros';
                const label = tourText(tour, 'category') || key;
                if (!groups.has(key)) groups.set(key, { label, items: [] });
                groups.get(key).items.push(tour);
            });

            groups.forEach((group) => {
                const section = document.createElement('section');
                section.className = 'more-section';

                const title = document.createElement('h3');
                title.className = 'more-section__title';
                title.textContent = group.label;

                const row = document.createElement('ul');
                row.className = 'grid grid--row';

                group.items.forEach((tour) => {
                    row.appendChild(cardState.get(tour.id).node);
                });
                enableDrag(row);

                // Fillers fictícios para manter o carrossel preenchido (não afetam dados reais).
                const minCards = 4;
                const fillersNeeded = Math.max(0, minCards - group.items.length);
                for (let i = 0; i < fillersNeeded; i++) {
                    const source = TOURS[(i + group.items.length) % TOURS.length];
                    const li = document.createElement('li');
                    li.className = 'tour-card tour-card--mini is-filler';
                    li.setAttribute('aria-hidden', 'true');
                    const a = document.createElement('a');
                    a.className = 'card';
                    a.href = tourHref(source);
                    a.tabIndex = -1;
                    const img = document.createElement('img');
                    img.className = 'tour-img';
                    img.src = source.image;
                    img.alt = '';
                    img.loading = 'lazy';
                    img.decoding = 'async';
                    img.style.objectPosition = source.position;
                    const shade = document.createElement('span');
                    shade.className = 'tour-card__shade';
                    const keywords = document.createElement('div');
                    keywords.className = 'tour-card__keywords';
                    const tags = Array.isArray(tourTags(source)) ? tourTags(source) : [];
                    [tourText(source, 'category'), ...tags].filter(Boolean).slice(0, 2).forEach((label) => {
                        const pill = document.createElement('span');
                        pill.className = 'tour-card__keyword';
                        pill.textContent = label;
                        keywords.appendChild(pill);
                    });
                    const content = document.createElement('div');
                    content.className = 'tour-card__content';
                    const p = document.createElement('p');
                    p.className = 'mini-titulo';
                    p.textContent = limitChars(tourText(source, 'place'), 28);
                    const meta = document.createElement('div');
                    meta.className = 'tour-card__meta';
                    meta.innerHTML = `<span class="tour-card__rating"><img src="../Assets/estrela.svg" alt="" width="13" height="13"><span>${source.rating.toFixed(1)}</span></span><span class="tour-card__place"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s6.5-5.3 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.7 12 21 12 21Z"></path><circle cx="12" cy="10.5" r="2.2"></circle></svg><span>${source.region || tourText(source, 'place')}</span></span>`;
                    content.append(p, meta);
                    const action = document.createElement('span');
                    action.className = 'tour-card__action';
                    action.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';
                    a.append(img, shade, keywords, content, action);
                    li.appendChild(a);
                    row.appendChild(li);
                }

                section.append(title, row);
                moreSections.appendChild(section);
            });
        }

        for (const [id, card] of cardState) {
            card.node.hidden = !visible.has(id);
        }

        if (!canAnimate || list.length === 0) {
            for (const card of cardState.values()) {
                card.cardMotion.set({ x: 0, y: 0, opacity: 1 });
            }
        } else {
            /* New cards start just below their slot; they can be touched at once. */
            const entering = new Set(list.filter((tour) => !before.has(tour.id)).map((tour) => tour.id));
            for (const id of entering) {
                cardState.get(id).cardMotion.set({ x: 0, y: 12, opacity: 0 });
            }

            requestAnimationFrame(() => {
                list.forEach((tour, index) => {
                    const card = cardState.get(tour.id);

                    if (before.has(tour.id)) {
                        /* FLIP: animate from where the card actually was on screen. */
                        const nextRect = card.node.getBoundingClientRect();
                        const previousRect = before.get(tour.id);
                        const dx = previousRect.left - nextRect.left;
                        const dy = previousRect.top - nextRect.top;

                        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                            card.cardMotion.set({ x: dx, y: dy });
                            card.cardMotion.to({ x: 0, y: 0 }, { damping: 1, response: 0.4 });
                        }
                    } else {
                        card.cardMotion.to(
                            { x: 0, y: 0, opacity: 1 },
                            {
                                damping: 1,
                                response: 0.35,
                                delay: Math.min(index, 8) * 0.03
                            }
                        );
                    }
                });
            });
        }

        updateResults(list.length, options);
    };

    /* =====================================================================
       Selection + itinerary dock
       ===================================================================== */
    const selectedTours = () => TOURS.filter((tour) => selected.has(tour.id));

    const selectedTotal = () => selectedTours().reduce((sum, tour) => sum + tour.price, 0);

    const updateDock = () => {
        const tours = selectedTours();
        const count = tours.length;
        const total = selectedTotal();

        barCount.textContent = String(count);
        barLabel.textContent = count === 0
            ? t('catalog.dock.empty')
            : tp('catalog.dock.count', count, { count });
        barTotal.textContent = count === 0
            ? t('catalog.dock.none')
            : t('catalog.dock.total', { price: formatPrice(total) });

        $$('[data-open-sheet]').forEach((button) => {
            button.setAttribute(
                'aria-label',
                count === 0
                    ? t('catalog.itinerary.openEmpty')
                    : tp('catalog.itinerary.open', count, { count })
            );
        });

        if (count > 0) {
            if (!barVisible) {
                dock.hidden = false;
                if (!sheetOpen) dock.setAttribute('aria-hidden', 'false');
                const height = bar.offsetHeight || 72;
                barMotion.set({ y: height + 32, opacity: 0 });
                requestAnimationFrame(() => {
                    barMotion.to({ y: 0, opacity: 1 }, { damping: 1, response: 0.35 });
                });
                barVisible = true;
            }

            if (count !== lastCount) {
                barCountMotion.set({ scale: 0.72 });
                barCountMotion.to({ scale: 1 }, { damping: 1, response: 0.3 });
            }
        } else if (barVisible) {
            const height = bar.offsetHeight || 72;
            barVisible = false;
            barMotion.to(
                { y: height + 32, opacity: 0 },
                {
                    damping: 1,
                    response: 0.3,
                    onSettle: () => {
                        if (!barVisible) {
                            dock.hidden = true;
                            dock.setAttribute('aria-hidden', 'true');
                        }
                    }
                }
            );
        }

        lastCount = count;
    };

    const toggleTour = (id) => {
        const tour = TOURS.find((item) => item.id === id);
        if (!tour) return;

        const wasSelected = selected.has(id);

        if (wasSelected) {
            selected.delete(id);
        } else {
            selected.add(id);
        }

        saveSelection();
        syncCard(tour);

        updateDock();

        if (sheetOpen) renderSheet();

        announce(t(
            wasSelected ? 'catalog.announce.remove' : 'catalog.announce.add',
            { title: tourText(tour, 'title') }
        ));
    };

    /* =====================================================================
       Sheet content
       ===================================================================== */
    const trashIcon = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"></path>
        </svg>
    `;

    const removeFromSheet = (id) => {
        const items = Array.from(sheetList.children);
        const index = items.findIndex((item) => item.dataset.id === id);

        toggleTour(id);

        const removeButtons = $$('.itinerary__remove', sheetList);
        if (removeButtons.length) {
            removeButtons[Math.min(Math.max(index, 0), removeButtons.length - 1)].focus();
        } else {
            sheetEmptyButton.focus();
        }
    };

    const renderSheet = () => {
        const tours = selectedTours();
        const total = selectedTotal();

        sheetList.textContent = '';

        for (const tour of tours) {
            const item = document.createElement('li');
            item.className = 'itinerary__item';
            item.dataset.id = tour.id;

            const thumb = document.createElement('img');
            thumb.className = 'itinerary__thumb';
            thumb.src = tour.image;
            thumb.alt = '';
            thumb.width = 56;
            thumb.height = 56;
            thumb.decoding = 'async';

            const info = document.createElement('div');
            info.className = 'itinerary__info';

            const title = document.createElement('p');
            title.className = 'itinerary__title';
            title.textContent = tourText(tour, 'title');

            const meta = document.createElement('p');
            meta.className = 'itinerary__meta';
            meta.textContent = `${tourText(tour, 'place')} · ${tourText(tour, 'duration')}`;

            info.append(title, meta);

            const price = document.createElement('p');
            price.className = 'itinerary__price';
            price.textContent = formatPrice(tour.price);

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'itinerary__remove';
            remove.setAttribute(
                'aria-label',
                t('catalog.sheet.remove', { title: tourText(tour, 'title') })
            );
            remove.innerHTML = trashIcon;
            attachPress(remove, 0.9);
            remove.addEventListener('click', () => removeFromSheet(tour.id));

            item.append(thumb, info, price, remove);
            sheetList.appendChild(item);
        }

        const hasTours = tours.length > 0;

        sheetEmpty.hidden = hasTours;
        sheetFooter.hidden = !hasTours;
        sheetSubtitle.textContent = hasTours
            ? tp('catalog.sheet.subtitle', tours.length, {
                count: tours.length,
                price: formatPrice(total)
            })
            : t('catalog.sheet.none');
        sheetTotal.textContent = formatPrice(total);
    };

    /* =====================================================================
       Sheet open / close / focus
       ===================================================================== */
    const setPageInert = (inert) => {
        [topbar, page, skipLink, footer].forEach((element) => {
            if (!element) return;
            if (inert) {
                element.setAttribute('aria-hidden', 'true');
                element.inert = true;
            } else {
                element.removeAttribute('aria-hidden');
                element.inert = false;
            }
        });

        if (!dock) return;

        if (inert) {
            dock.setAttribute('aria-hidden', 'true');
            dock.inert = true;
        } else {
            dock.inert = false;
            dock.setAttribute('aria-hidden', barVisible ? 'false' : 'true');
        }
    };

    const openSheet = (opener) => {
        if (sheetOpen) return;

        sheetOpen = true;
        sheetClosing = false;
        sheetOpener = opener || document.activeElement;

        $$('[data-open-sheet]').forEach((button) => {
            button.setAttribute('aria-expanded', 'true');
        });

        renderSheet();
        sheetLayer.hidden = false;
        document.documentElement.classList.add('is-locked');
        setPageInert(true);

        const height = sheet.offsetHeight || Math.round(window.innerHeight * 0.7);

        if (motion.isReduced()) {
            sheetMotion.set({ y: 0 });
            backdropMotion.set({ opacity: 1 });
        } else {
            sheetMotion.set({ y: height });
            backdropMotion.set({ opacity: 0 });
            requestAnimationFrame(() => {
                sheetMotion.to({ y: 0 }, { damping: 1, response: 0.35 });
                backdropMotion.to({ opacity: 1 }, { damping: 1, response: 0.35 });
            });
        }

        closeButton.focus({ preventScroll: true });
        announce(t('catalog.announce.opened'));
    };

    const closeSheet = (options = {}) => {
        if (!sheetOpen || sheetClosing) return;

        sheetClosing = true;
        const height = sheet.offsetHeight || Math.round(window.innerHeight * 0.7);

        const finish = () => {
            sheetLayer.hidden = true;
            sheetOpen = false;
            sheetClosing = false;
            document.documentElement.classList.remove('is-locked');
            setPageInert(false);

            $$('[data-open-sheet]').forEach((button) => {
                button.setAttribute('aria-expanded', 'false');
            });

            const fallback = searchInput;
            const target = sheetOpener && sheetOpener.isConnected && sheetOpener.offsetParent !== null
                ? sheetOpener
                : fallback;

            if (target) target.focus({ preventScroll: true });
            announce(t('catalog.announce.closed'));
        };

        if (motion.isReduced()) {
            sheetMotion.set({ y: height });
            backdropMotion.set({ opacity: 0 });
            finish();
            return;
        }

        const velocity = options.velocity ?? 0;
        const fromDrag = Boolean(options.fromDrag);
        const damping = fromDrag && Math.abs(velocity) > 120 ? 0.8 : 1;

        backdropMotion.to({ opacity: 0 }, { damping: 1, response: 0.3 });
        sheetMotion.to(
            { y: height },
            {
                damping,
                response: 0.3,
                velocity: { y: velocity },
                onSettle: finish
            }
        );
    };

    /* =====================================================================
       Sheet drag — pointer capture, grab offset, rubber-band, projection
       ===================================================================== */
    sheetGrab.addEventListener('pointerdown', (event) => {
        if (!sheetOpen) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if (event.target.closest('button, a, select, input')) return;

        /* Catch the sheet wherever it currently is, even mid-open or mid-close. */
        sheetClosing = false;
        sheetMotion.stop();
        backdropMotion.stop();

        const height = sheet.offsetHeight || 1;

        drag = {
            pointerId: event.pointerId,
            startY: event.clientY,
            startValue: sheetMotion.get('y'),
            height,
            samples: [{ t: event.timeStamp, y: event.clientY }]
        };

        sheet.classList.add('is-dragging');

        if (sheetGrab.setPointerCapture) {
            try {
                sheetGrab.setPointerCapture(event.pointerId);
            } catch (error) {
                /* Synthetic pointers and older browsers can refuse capture. */
            }
        }

        event.preventDefault();
    });

    sheetGrab.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;

        const height = drag.height;
        let y = drag.startValue + (event.clientY - drag.startY);

        if (y < 0) {
            y = -rubberband(-y, height, 0.55);
        } else if (y > height) {
            y = height + rubberband(y - height, height, 0.55);
        }

        sheetMotion.set({ y });

        const progress = clamp(y / height, 0, 1.4);
        backdropMotion.set({ opacity: clamp(1 - progress * 0.86, 0.14, 1) });

        drag.samples.push({ t: event.timeStamp, y: event.clientY });
        while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].t > 120) {
            drag.samples.shift();
        }

        event.preventDefault();
    }, { passive: false });

    const endDrag = (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;

        const height = drag.height;
        const samples = drag.samples.slice();
        drag = null;

        sheet.classList.remove('is-dragging');

        if (sheetGrab.hasPointerCapture && sheetGrab.hasPointerCapture(event.pointerId)) {
            try {
                sheetGrab.releasePointerCapture(event.pointerId);
            } catch (error) {
                /* Ignore. */
            }
        }

        const velocity = velocityFromSamples(samples);
        const y = sheetMotion.get('y');
        const projected = y + project(velocity, 0.998);

        if (projected > height * 0.34 || velocity > 900) {
            closeSheet({ velocity, fromDrag: true });
            return;
        }

        sheetMotion.to(
            { y: 0 },
            { damping: 1, response: 0.3, velocity: { y: Math.max(0, velocity) } }
        );
        backdropMotion.to({ opacity: 1 }, { damping: 1, response: 0.3 });
    };

    sheetGrab.addEventListener('pointerup', endDrag);
    sheetGrab.addEventListener('pointercancel', endDrag);

    /* =====================================================================
       Filter panel — a bottom sheet that catches the same spring language
       ===================================================================== */
    const openFilter = (opener) => {
        if (filterOpen) return;

        filterOpen = true;
        filterClosing = false;
        filterOpener = opener || document.activeElement;

        filterOpenButton.setAttribute('aria-expanded', 'true');
        filterLayer.hidden = false;
        document.documentElement.classList.add('is-locked');
        setPageInert(true);

        const height = filterPanel.offsetHeight || Math.round(window.innerHeight * 0.6);

        if (motion.isReduced()) {
            filterMotion.set({ y: 0 });
            filterBackdropMotion.set({ opacity: 1 });
        } else {
            filterMotion.set({ y: height });
            filterBackdropMotion.set({ opacity: 0 });
            requestAnimationFrame(() => {
                filterMotion.to({ y: 0 }, { damping: 1, response: 0.35 });
                filterBackdropMotion.to({ opacity: 1 }, { damping: 1, response: 0.35 });
            });
        }

        const closeButton = filterPanel.querySelector('[data-filter-close]');
        if (closeButton) closeButton.focus({ preventScroll: true });
        announce(t('catalog.filter.opened'));
    };

    const closeFilter = () => {
        if (!filterOpen || filterClosing) return;

        filterClosing = true;
        const height = filterPanel.offsetHeight || 1;

        const finish = () => {
            filterLayer.hidden = true;
            filterOpen = false;
            filterClosing = false;
            document.documentElement.classList.remove('is-locked');
            setPageInert(false);
            filterOpenButton.setAttribute('aria-expanded', 'false');

            const target = filterOpener && filterOpener.isConnected && filterOpener.offsetParent !== null
                ? filterOpener
                : filterOpenButton;

            if (target) target.focus({ preventScroll: true });
            announce(t('catalog.filter.closed'));
        };

        if (motion.isReduced()) {
            filterMotion.set({ y: height });
            filterBackdropMotion.set({ opacity: 0 });
            finish();
            return;
        }

        filterBackdropMotion.to({ opacity: 0 }, { damping: 1, response: 0.3 });
        filterMotion.to({ y: height }, { damping: 1, response: 0.3, onSettle: finish });
    };

    const trapFocus = (event, container) => {
        const focusables = $$(
            'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            container
        ).filter((element) => !element.hidden && element.offsetParent !== null);

        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
            if (active === first || !container.contains(active)) {
                event.preventDefault();
                last.focus();
            }
        } else if (active === last || !container.contains(active)) {
            event.preventDefault();
            first.focus();
        }
    };

    /* =====================================================================
       Horizontal catalog rail
       ---------------------------------------------------------------------
       The first row scrolls sideways. A mouse drags the cards; touch,
       trackpads and the keyboard keep native scrolling.
       ===================================================================== */
    const enableDrag = (el) => {
        if (!el || el.dataset.dragReady === 'true') return;
        el.dataset.dragReady = 'true';
        let dragState = null;
        let dragged = false;

        el.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return;
            dragState = {
                id: event.pointerId,
                startX: event.clientX,
                startLeft: el.scrollLeft
            };
            dragged = false;
        });

        window.addEventListener('pointermove', (event) => {
            if (!dragState || event.pointerId !== dragState.id) return;
            const dx = event.clientX - dragState.startX;
            if (!dragged && Math.abs(dx) > 6) {
                dragged = true;
                el.classList.add('is-dragging');
            }
            if (!dragged) return;
            event.preventDefault();
            el.scrollLeft = dragState.startLeft - dx;
        }, { passive: false });

        const endDrag = (event) => {
            if (!dragState || event.pointerId !== dragState.id) return;
            el.classList.remove('is-dragging');
            dragState = null;
            if (dragged) {
                setTimeout(() => { dragged = false; }, 0);
            }
        };

        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);

        el.addEventListener('click', (event) => {
            if (!dragged) return;
            event.preventDefault();
            event.stopPropagation();
            dragged = false;
        }, true);

        el.addEventListener('dragstart', (event) => event.preventDefault());
    };

    if (grid) enableDrag(grid);

    /* =====================================================================
       Map view
       ===================================================================== */
    const viewButtons = $$('[data-view-target]');
    const mapView = $('[data-map-view]');
    const mapChips = $$('[data-map-chip]');
    const mapFrame = $('[data-map-frame]');
    const mapChipsWrap = $('[data-map-chips]');
    const mapModeButton = $('[data-map-recenter]');

    const setView = (view) => {
        const isMap = view === 'map';
        document.body.classList.toggle('is-map-view', isMap);

        if (mapView) mapView.hidden = !isMap;
        if (mapChipsWrap) mapChipsWrap.hidden = !isMap;
        if (mapModeButton) mapModeButton.hidden = !isMap;

        viewButtons.forEach((btn) => {
            const active = btn.dataset.viewTarget === view;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        if (isMap) {
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
    };

    viewButtons.forEach((btn) => {
        btn.addEventListener('click', () => setView(btn.dataset.viewTarget));
    });

    if (location.hash === '#mapa') {
        window.location.replace('./mapa.html');
        return;
    }

    mapChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            mapChips.forEach((c) => c.classList.toggle('is-active', c === chip));
        });
    });

    if (mapModeButton && mapFrame) {
        mapModeButton.addEventListener('click', () => {
            mapFrame.src = mapFrame.src;
        });
    }

    /* =====================================================================
       Wiring
       ===================================================================== */
    searchForm.addEventListener('submit', (event) => event.preventDefault());

    const onSearch = () => {
        state.query = searchInput.value;
        searchClear.hidden = state.query.length === 0;
        updateCatalog();
    };

    searchInput.addEventListener('input', onSearch);
    searchInput.addEventListener('search', onSearch);

    searchClear.addEventListener('click', () => {
        searchInput.value = '';
        state.query = '';
        searchClear.hidden = true;
        updateCatalog();
        searchInput.focus();
    });

    chips.forEach((button) => {
        attachPress(button, 0.95);
        button.addEventListener('click', () => {
            if (state.category === button.dataset.filter) return;
            state.category = button.dataset.filter;
            syncFilterButtons();
            updateCatalog();
        });
    });

    durationButtons.forEach((button) => {
        attachPress(button, 0.95);
        button.addEventListener('click', () => {
            if (state.duration === button.dataset.durationValue) return;
            state.duration = button.dataset.durationValue;
            syncFilterButtons();
            updateCatalog();
        });
    });

    sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        updateCatalog();
    });

    /* ---------- Tabs ---------- */
    const syncTabs = () => {
        tabs.forEach((button) => {
            const active = button.dataset.tab === state.tab;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-selected', String(active));
            button.tabIndex = active ? 0 : -1;
        });

        if (tabPanel) tabPanel.setAttribute('aria-labelledby', `tab-${state.tab}`);
    };

    const activateTab = (name, options = {}) => {
        if (!tabs.length || !name) return;
        if (state.tab === name && !options.force) return;

        state.tab = name;
        state.sort = 'featured';
        if (sortSelect) sortSelect.value = 'featured';

        syncTabs();
        updateCatalog();
    };

    tabs.forEach((button) => {
        attachPress(button, 0.98);

        button.addEventListener('click', () => activateTab(button.dataset.tab));

        button.addEventListener('keydown', (event) => {
            const index = tabs.indexOf(button);
            let next = null;

            if (event.key === 'ArrowRight') {
                next = tabs[(index + 1) % tabs.length];
            } else if (event.key === 'ArrowLeft') {
                next = tabs[(index - 1 + tabs.length) % tabs.length];
            } else if (event.key === 'Home') {
                next = tabs[0];
            } else if (event.key === 'End') {
                next = tabs[tabs.length - 1];
            }

            if (!next) return;

            event.preventDefault();
            activateTab(next.dataset.tab);
            next.focus();
        });
    });

    const clearFilters = () => {
        state.query = '';
        state.category = 'Todos';
        state.duration = 'all';
        state.sort = 'featured';
        searchInput.value = '';
        searchClear.hidden = true;
        sortSelect.value = 'featured';
        syncFilterButtons();
        updateCatalog();
    };

    clearFiltersButtons.forEach((button) => {
        attachPress(button, 0.96);
        button.addEventListener('click', clearFilters);
    });

    /* ---------- Filter panel ---------- */
    if (filterOpenButton) {
        attachPress(filterOpenButton, 0.96);
        filterOpenButton.addEventListener('click', () => openFilter(filterOpenButton));
    }

    filterCloseButtons.forEach((button) => {
        attachPress(button, 0.94);
        button.addEventListener('click', closeFilter);
    });

    if (filterBackdrop) {
        filterBackdrop.addEventListener('click', closeFilter);
    }

    /* Open the sheet from the dock. */
    $$('[data-open-sheet]').forEach((button) => {
        attachPress(button, 0.97);
        button.addEventListener('click', () => openSheet(button));
    });

    /* Close: header, empty-state button, backdrop, Escape. */
    $$('[data-close-sheet]').forEach((button) => {
        attachPress(button, 0.94);
        button.addEventListener('click', () => closeSheet());
    });

    sheetBackdrop.addEventListener('click', () => closeSheet());

    if (clearAllButton) {
        attachPress(clearAllButton, 0.97);
        clearAllButton.addEventListener('click', () => {
            if (!selected.size) return;
            selected.clear();
            saveSelection();
            TOURS.forEach(syncCard);
            updateDock();
            renderSheet();
            sheetEmptyButton.focus();
            announce(t('catalog.announce.cleared'));
        });
    }

    $$('.sheet__cta, .sheet__empty-btn, .empty__btn, .footer-item:not(.footer-item--profile), .footer-item__button, .search__clear, .filter-clear, .filter-done').forEach((element) => {
        attachPress(element, 0.97);
    });

    /* Keyboard: trap focus, Escape closes, / or Cmd/Ctrl+K focuses search. */
    document.addEventListener('keydown', (event) => {
        if (sheetOpen) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeSheet();
                return;
            }

            if (event.key === 'Tab') {
                trapFocus(event, sheet);
            }

            return;
        }

        if (filterOpen) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeFilter();
                return;
            }

            if (event.key === 'Tab') {
                trapFocus(event, filterPanel);
            }

            return;
        }

        if (event.key === 'Escape' && event.target === searchInput && searchInput.value) {
            searchInput.value = '';
            state.query = '';
            searchClear.hidden = true;
            updateCatalog();
            return;
        }

        const shortcut = event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k');
        if (shortcut && !isTypingTarget(event.target)) {
            event.preventDefault();
            searchInput.focus();
            searchInput.select();
        }
    });

    /* Header blur edge only after the page has moved. */
    const syncTopbar = () => {
        topbar.classList.toggle('is-scrolled', window.scrollY > 8);
    };

    window.addEventListener('scroll', syncTopbar, { passive: true });
    syncTopbar();

    /* =====================================================================
       Initial render
       ===================================================================== */
    /* Links do cabeçalho compartilhado (página de detalhe) podem chegar como
       ?busca=, ?aba= e ?filtros=1. Aplicamos antes da primeira pintura. */
    const initialParams = new URLSearchParams(window.location.search);
    const initialQuery = (initialParams.get('busca') || '').trim();
    const initialTab = initialParams.get('aba');
    const wantsFilters = initialParams.get('filtros') === '1';

    if (initialQuery) {
        searchInput.value = initialQuery;
        state.query = initialQuery;
        searchClear.hidden = false;
    }

    if (initialTab && tabs.some((button) => button.dataset.tab === initialTab)) {
        state.tab = initialTab;
    }

    buildCards();
    syncFilterButtons();
    syncTabs();
    updateCatalog({ animate: false, announce: false });
    updateDock();

    if (wantsFilters && filterOpenButton) {
        openFilter(filterOpenButton);
    }

    /* Re-paint the dynamic surfaces when the language changes. Static copy is
       handled by TravelI18n.apply(); cards, counts, prices and the sheet are
       rendered here and need a fresh pass. */
    const refreshCards = () => {
        TOURS.forEach((tour) => {
            const card = cardState.get(tour.id);
            if (!card) return;
            fillCard(tour, card.node);
            syncCard(tour);
        });
    };

    if (i18n) {
        i18n.onChange(() => {
            refreshCards();
            updateCatalog({ animate: false, announce: false });
            updateDock();
            if (sheetOpen) renderSheet();
        });
    }

    /* Intro: a short rise for the editorial header, then the tray of cards.
       This is the only entrance motion; filtering re-uses the same springs. */
    const introElements = $$('.catalog-meta');
    introElements.forEach((element, index) => {
        const elementMotion = motion.create(element);
        elementMotion.set({ y: 14, opacity: 0 });
        elementMotion.to(
            { y: 0, opacity: 1 },
            { damping: 1, response: 0.4, delay: index * 0.04 }
        );
    });

    const cards = TOURS.map((tour) => cardState.get(tour.id));
    cards.forEach((card) => {
        card.cardMotion.set({ x: 0, y: 14, opacity: 0 });
    });

    requestAnimationFrame(() => {
        cards.forEach((card, index) => {
            card.cardMotion.to(
                { x: 0, y: 0, opacity: 1 },
                { damping: 1, response: 0.4, delay: Math.min(index, 8) * 0.035 }
            );
        });
    });
})();
