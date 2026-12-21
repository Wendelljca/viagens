/*
 * Travel — página de detalhe do tour
 * -------------------------------------------------------------------------
 * A página inteira de uma experiência: fotos, descrição, melhor época,
 * atividades, guia e comentários.
 *
 * Motion rules (apple-design / Designing Fluid Interfaces):
 *  - Springs are not needed for the page entrance; that is not touch-driven,
 *    so it uses transform/opacity transitions and respects reduced motion.
 *  - Transform and opacity only.
 */
(() => {
    'use strict';

    const TOURS = Array.isArray(window.TRAVEL_TOURS) ? window.TRAVEL_TOURS : [];
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    const i18n = window.TravelI18n;
    const t = (key, vars, fallback) => {
        if (i18n) return i18n.t(key, vars, fallback);
        return fallback !== undefined ? fallback : key;
    };
    const tp = (base, count, vars) => {
        if (i18n) return i18n.plural(base, count, vars);
        return String(count);
    };
    const money = (value) => (i18n ? i18n.money(value) : `R$ ${value}`);
    const locale = () => (i18n ? i18n.langs[i18n.lang].locale : 'pt-BR');
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('tour') || document.body.dataset.tourId || '';
    const tour = TOURS.find((item) => item.id === requestedId) || null;

    const els = {
        content: $('[data-tour-content]'),
        notFound: $('[data-not-found]'),
        heroTitle: $('[data-hero-title]'),
        heroRating: $('[data-hero-rating]'),
        heroPlace: $('[data-hero-place]'),
        heroImg: $('[data-hero-img]'),
        description: $('[data-description]'),
        bestHours: $('[data-best-hours]'),
        bestMonths: $('[data-best-months]'),
        activities: $('[data-activities]'),
        transport: $('[data-transport]'),
        tips: $('[data-tips]'),
        guides: $('[data-guides]'),
        nearby: $('[data-nearby]'),
        wishlist: $('[data-wishlist]'),
        wishlistLabel: $('[data-wishlist-label]'),
        tabs: $$('[data-tab]'),
        panels: $$('[data-panel]'),
        photoFilters: $$('[data-photo-filter]'),
        photos: $('[data-photos]'),
        addPhotos: $('[data-add-photos]'),
        photoInput: $('[data-photo-input]'),
        reviewsAverage: $('[data-reviews-average]'),
        reviewsCount: $('[data-reviews-count]'),
        reviewMetrics: $('[data-review-metrics]'),
        reviewKeywords: $('[data-review-keywords]'),
        reviewSort: $('[data-review-sort]'),
        reviewSortLabel: $('[data-review-sort-label]'),
        rate: $('[data-rate]'),
        reviews: $('[data-reviews]'),
        live: $('[data-live]'),
        toast: $('[data-toast]'),
        share: $('[data-share]'),
        lightbox: $('[data-lightbox]'),
        lightboxImg: $('[data-lightbox-img]'),
        lightboxCount: $('[data-lightbox-count]'),
        lightboxThumbs: $('[data-lightbox-thumbs]'),
        lightboxClose: $('.tour-lightbox__close'),
        lightboxPrev: $('[data-lightbox-prev]'),
        lightboxNext: $('[data-lightbox-next]')
    };

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReduced = () => reduceQuery.matches;

    /* =====================================================================
       Shared catalogue header — scroll shadow and search field helpers
       ===================================================================== */
    const navTopbar = $('[data-topbar]');
    const navSearchInput = $('.app-nav [data-search]');
    const navSearchClear = $('.app-nav [data-search-clear]');

    const syncNavTopbar = () => {
        if (!navTopbar) return;
        navTopbar.classList.toggle('is-scrolled', window.scrollY > 8);
    };

    window.addEventListener('scroll', syncNavTopbar, { passive: true });
    syncNavTopbar();

    if (navSearchInput && navSearchClear) {
        const syncNavClear = () => {
            navSearchClear.hidden = navSearchInput.value.length === 0;
        };

        navSearchInput.addEventListener('input', syncNavClear);
        navSearchInput.addEventListener('search', syncNavClear);
        navSearchClear.addEventListener('click', () => {
            navSearchInput.value = '';
            syncNavClear();
            navSearchInput.focus();
        });
    }

    /* =====================================================================
       Wishlist (local, same spirit as the itinerary)
       ===================================================================== */
    const WISHLIST_KEY = 'travel.catalogo.wishlist.v1';

    const loadWishlist = () => {
        try {
            const raw = window.localStorage.getItem(WISHLIST_KEY);
            if (!raw) return new Set();
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return new Set();
            const valid = new Set(TOURS.map((item) => item.id));
            return new Set(parsed.filter((id) => valid.has(id)));
        } catch (error) {
            return new Set();
        }
    };

    const wishlist = loadWishlist();

    const saveWishlist = () => {
        try {
            window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(wishlist)));
        } catch (error) {
            /* Private mode / file:// restrictions: the page still works. */
        }
    };

    /* =====================================================================
       Small helpers
       ===================================================================== */
    const tourText = (field) => t(`tour.${tour.id}.${field}`, null, tour[field]);
    const tourList = (field) => {
        const value = t(`tour.${tour.id}.${field}`, null, tour[field]);
        return Array.isArray(value) ? value : [];
    };
    const region = () => t(`tour.${tour.id}.region`, null, tour.region);
    const difficulty = () => t(`tourPage.difficulty.${tour.difficulty}`);

    const initials = (name) => String(name)
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0))
        .join('')
        .toUpperCase();

    const formatDate = (iso) => {
        try {
            const date = new Date(`${iso}T12:00:00`);
            return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(date);
        } catch (error) {
            return iso;
        }
    };

    const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z"></path></svg>';

    const stars = (rating) => Array.from({ length: 5 }, (_, index) => {
        const on = index < Math.round(rating) ? ' is-on' : '';
        return `<span class="tour-star${on}">${STAR}</span>`;
    }).join('');

    const announce = (message) => {
        if (!els.live) return;
        els.live.textContent = '';
        requestAnimationFrame(() => {
            els.live.textContent = message;
        });
    };

    let toastTimer = 0;

    const showToast = (message) => {
        if (!els.toast) return;
        window.clearTimeout(toastTimer);
        els.toast.textContent = message;
        els.toast.hidden = false;
        requestAnimationFrame(() => els.toast.classList.add('is-visible'));

        toastTimer = window.setTimeout(() => {
            els.toast.classList.remove('is-visible');
            window.setTimeout(() => {
                els.toast.hidden = true;
            }, isReduced() ? 0 : 220);
        }, 2600);
    };

    /* =====================================================================
       Missing tour
       ===================================================================== */
    const updateMissingMeta = () => {
        document.title = t('tourPage.notFound.metaTitle');
        const meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute('content', t('tourPage.notFound.text'));
    };

    const showMissing = () => {
        if (els.content) els.content.hidden = true;
        if (els.notFound) els.notFound.hidden = false;
        if (els.share) els.share.hidden = true;
        updateMissingMeta();
    };

    if (!tour) {
        showMissing();
        if (i18n) i18n.onChange(updateMissingMeta);
        return;
    }

    /* =====================================================================
       Render — every dynamic surface is repainted when the language changes
       ===================================================================== */

    const PHOTO_POOL = [
        '../Assets/Recap-01.jpg',
        '../Assets/Recap-02.jpg',
        '../Assets/Recap-03.jpg',
        '../Assets/Recap-04.jpg',
        '../Assets/gallery.jpg',
        '../Assets/Viagens-01.png',
        '../Assets/Viagens-02.png',
        '../Assets/Viagens-03.png'
    ];

    const gallery = Array.from(new Set([tour.cover || tour.image, tour.image, ...(tour.gallery || []), ...PHOTO_POOL]));
    const photos = gallery.map((src, index) => ({
        src,
        index,
        owner: index % 3 === 0 ? 'guide' : 'traveler',
        video: index === 2 || index === 7,
        duration: index === 2 ? '0:38' : '1:04'
    }));

    let photoFilter = 'all';
    let reviewSort = 'newest';

    const GUIDE_SPECIALTY = {
        Natureza: 'nature',
        Aventura: 'adventure',
        Praia: 'coast',
        Ilha: 'island',
        Montanha: 'mountain'
    };

    const TRANSPORT_ICONS = {
        transfer: '../Assets/Icons-Travel/icones-outline-preto/bus-front-fill.svg',
        drive: '../Assets/Icons-Travel/icones-outline-preto/car-front-fill.svg',
        meet: '../Assets/Icons-Travel/icones-outline-preto/map-pin.svg',
        fourByFour: '../Assets/Icons-Travel/icones-outline-preto/car-front-fill.svg',
        hotel: '../Assets/Icons-Travel/icones-outline-preto/home.svg',
        boat: '../Assets/Icons-Travel/icones-outline-preto/navigation.svg',
        pier: '../Assets/Icons-Travel/icones-outline-preto/map-pinned.svg',
        early: '../Assets/Icons-Travel/icones-outline-preto/clock.svg'
    };

    const itemText = (item, field) => t(`tour.${item.id}.${field}`, null, item[field]);

    const tourHref = (id) => {
        const query = new URLSearchParams();
        if (i18n && i18n.lang !== 'pt') query.set('lang', i18n.lang);
        const qs = query.toString();
        return `./tour-${encodeURIComponent(id)}.html${qs ? `?${qs}` : ''}`;
    };

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const monthsLabel = (months) => {
        if (!Array.isArray(months) || !months.length) return '';
        if (months.length === 12) return t('tourPage.bestTime.allYear');

        try {
            const formatter = new Intl.DateTimeFormat(locale(), { month: 'short' });
            const first = formatter.format(new Date(2026, months[0] - 1, 1));
            const last = formatter.format(new Date(2026, months[months.length - 1] - 1, 1));
            return first === last ? first : `${first} – ${last}`;
        } catch (error) {
            return `${months[0]} – ${months[months.length - 1]}`;
        }
    };

    const distanceKm = (from, to) => {
        const rad = Math.PI / 180;
        const dLat = (to.lat - from.lat) * rad;
        const dLng = (to.lng - from.lng) * rad;
        const a = Math.sin(dLat / 2) ** 2
            + Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const distanceLabel = (value) => (value < 10 ? value.toFixed(1) : String(Math.round(value)));

    const MAX_DESCRIPTION_LINES = 3;
    let descriptionText = '';
    let descriptionResizeFrame = 0;

    const refreshDescription = () => {
        if (!els.description) return;

        const copy = els.description;
        const clamped = copy.querySelector('.tour-copy__clamped');
        const text = copy.querySelector('.tour-copy__clamped-text');
        const full = copy.querySelector('.tour-copy__full');
        const more = copy.querySelector('[data-description-toggle]');
        const less = copy.querySelector('[data-description-less]');

        if (!clamped || !text || !full || !more || !less) return;
        if (!copy.clientWidth) return;
        if (copy.classList.contains('is-expanded')) return;
        if (!descriptionText) {
            copy.classList.add('is-complete');
            clamped.hidden = true;
            more.hidden = true;
            less.hidden = true;
            full.hidden = false;
            return;
        }

        copy.classList.remove('is-expanded');
        text.textContent = descriptionText;
        clamped.hidden = false;
        more.hidden = false;
        less.hidden = true;

        const lineHeight = parseFloat(getComputedStyle(clamped).lineHeight) || 26.88;
        const maxHeight = lineHeight * MAX_DESCRIPTION_LINES + 1;

        if (clamped.scrollHeight <= maxHeight) {
            copy.classList.add('is-complete');
            copy.classList.remove('is-collapsed');
            full.hidden = false;
            clamped.hidden = true;
            more.hidden = true;
            less.hidden = true;
            return;
        }

        copy.classList.remove('is-complete');
        copy.classList.add('is-collapsed');
        full.hidden = true;

        /* Corta sempre entre palavras: reticências e "ler mais" entram na
           medição, então nunca sobram letras cortadas no fim da 3ª linha. */
        const words = descriptionText.split(/\s+/).filter(Boolean);
        let low = 0;
        let high = words.length;

        while (low < high) {
            const mid = Math.ceil((low + high) / 2);
            text.textContent = words.slice(0, mid).join(' ');

            if (clamped.scrollHeight <= maxHeight) low = mid;
            else high = mid - 1;
        }

        text.textContent = words.slice(0, low).join(' ');
    };

    const setDescriptionExpanded = (expanded) => {
        if (!els.description) return;

        const copy = els.description;
        const full = copy.querySelector('.tour-copy__full');
        const clamped = copy.querySelector('.tour-copy__clamped');
        const more = copy.querySelector('[data-description-toggle]');
        const less = copy.querySelector('[data-description-less]');

        copy.classList.toggle('is-expanded', expanded);

        if (expanded) {
            copy.classList.remove('is-complete', 'is-collapsed');
            if (full) full.hidden = false;
            if (clamped) clamped.hidden = true;
        }

        if (more) more.setAttribute('aria-expanded', String(expanded));
        if (less) less.hidden = !expanded;

        if (!expanded) {
            copy.classList.remove('is-expanded');
            refreshDescription();
        }
    };

    const renderDescription = () => {
        if (!els.description) return;

        const copy = els.description;
        copy.textContent = '';
        copy.classList.remove('is-expanded', 'is-collapsed', 'is-complete');

        const blocks = String(tourText('description') || '')
            .split(/\n{2,}/)
            .map((block) => block.trim())
            .filter(Boolean);

        descriptionText = blocks.join(' ');

        const full = document.createElement('div');
        full.className = 'tour-copy__full';

        blocks.forEach((block) => {
            const paragraph = document.createElement('p');
            paragraph.textContent = block;
            full.appendChild(paragraph);
        });

        const clamped = document.createElement('p');
        clamped.className = 'tour-copy__clamped';

        const clampedText = document.createElement('span');
        clampedText.className = 'tour-copy__clamped-text';

        const ellipsis = document.createElement('span');
        ellipsis.className = 'tour-copy__ellipsis';
        ellipsis.setAttribute('aria-hidden', 'true');
        ellipsis.textContent = '…';

        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'tour-more';
        more.dataset.descriptionToggle = '';
        more.setAttribute('aria-controls', 'tour-description');
        more.setAttribute('aria-expanded', 'false');
        more.textContent = t('tourPage.readMore');

        clamped.append(clampedText, ellipsis, more);

        const less = document.createElement('button');
        less.type = 'button';
        less.className = 'tour-more tour-more--less';
        less.dataset.descriptionLess = '';
        less.hidden = true;
        less.textContent = t('tourPage.readLess');

        /* "Ver menos" fecha o texto completo, inline, igual ao "Ver mais". */
        const lastBlock = full.querySelector('p:last-of-type') || full;
        lastBlock.appendChild(less);

        copy.append(full, clamped);
        refreshDescription();
    };

    const renderBestTime = () => {
        if (els.bestHours) {
            const hours = Array.isArray(tour.bestHours)
                ? tour.bestHours.join(' – ')
                : String(tour.bestHours || tour.departureTimes[0] || '');
            els.bestHours.textContent = hours;
        }

        if (els.bestMonths) {
            els.bestMonths.textContent = monthsLabel(tour.bestMonths);
        }
    };

    const renderActivities = () => {
        if (!els.activities) return;
        els.activities.textContent = '';

        tourList('tags').forEach((tag) => {
            const chip = document.createElement('span');
            chip.className = 'tour-chip';
            chip.textContent = tag;
            els.activities.appendChild(chip);
        });
    };

    const renderTransport = () => {
        if (!els.transport) return;
        els.transport.textContent = '';
        const keys = Array.isArray(tour.transport) ? tour.transport : ['transfer', 'drive', 'meet'];

        keys.forEach((key) => {
            const item = document.createElement('div');
            item.className = 'tour-transport__btn';

            const icon = document.createElement('img');
            icon.src = TRANSPORT_ICONS[key] || TRANSPORT_ICONS.meet;
            icon.alt = '';
            icon.width = 18;
            icon.height = 18;

            const label = document.createElement('span');
            label.className = 'tour-transport__label';
            label.textContent = t(`tourPage.transport.${key}`);

            item.append(icon, label);
            els.transport.appendChild(item);
        });
    };

    const renderTips = () => {
        if (!els.tips) return;
        els.tips.textContent = '';
        const keys = Array.isArray(tour.tips) ? tour.tips : ['morningClouds', 'goldenHour'];

        keys.slice(0, 2).forEach((key, index) => {
            const item = document.createElement('li');
            item.className = 'tour-tip';

            const number = document.createElement('span');
            number.className = 'tour-tip__num';
            number.textContent = String(index + 1).padStart(2, '0');

            const body = document.createElement('div');
            body.className = 'tour-tip__body';

            const title = document.createElement('strong');
            title.className = 'tour-tip__title';
            title.textContent = t(`tourPage.tips.${key}.title`);

            const text = document.createElement('p');
            text.className = 'tour-tip__text';
            text.textContent = t(`tourPage.tips.${key}`);

            body.append(title, text);
            item.append(number, body);
            els.tips.appendChild(item);
        });
    };

    const GUIDE_PORTRAITS = [
        '../Assets/Profilepic.jpg',
        '../Assets/Recap-02.jpg',
        '../Assets/Recap-03.jpg',
        '../Assets/Recap-04.jpg'
    ];

    const renderGuide = () => {
        if (!els.guides) return;
        els.guides.textContent = '';

        const ordered = [tour, ...TOURS.filter((item) => item.id !== tour.id)].slice(0, 6);

        ordered.forEach((item, index) => {
            const card = document.createElement('article');
            card.className = index === 0 ? 'tour-guide is-current' : 'tour-guide';

            const avatar = document.createElement('span');
            avatar.className = 'tour-guide__avatar';

            const img = document.createElement('img');
            img.src = GUIDE_PORTRAITS[index % GUIDE_PORTRAITS.length];
            img.alt = item.guide.name;
            img.width = 164;
            img.height = 164;
            img.loading = 'lazy';
            img.decoding = 'async';
            avatar.append(img);

            const body = document.createElement('div');
            body.className = 'tour-guide__body';

            const name = document.createElement('strong');
            name.className = 'tour-guide__name';
            name.textContent = item.guide.name;

            const role = document.createElement('span');
            role.className = 'tour-guide__role';
            const kind = GUIDE_SPECIALTY[item.category] || 'nature';
            role.textContent = t(`tourPage.guide.specialty.${kind}`);

            const meta = document.createElement('span');
            meta.className = 'tour-guide__meta';

            const star = document.createElement('span');
            star.className = 'tour-guide__star';
            star.setAttribute('aria-hidden', 'true');
            star.innerHTML = STAR;

            const rating = document.createElement('strong');
            rating.textContent = item.rating.toFixed(1);

            const years = document.createElement('span');
            years.className = 'tour-guide__years';
            years.textContent = tp('tourPage.guide.yearsBadge', item.guide.years, { count: item.guide.years });

            meta.append(star, rating, years);
            body.append(name, role, meta);
            card.append(avatar, body);
            els.guides.append(card);
        });
    };

    const renderNearby = () => {
        if (!els.nearby) return;
        els.nearby.textContent = '';

        const nearby = TOURS
            .filter((item) => item.id !== tour.id)
            .map((item) => ({ item, distance: distanceKm(tour.coords, item.coords) }))
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 6);

        nearby.forEach(({ item, distance }) => {
            const card = document.createElement('article');
            card.className = 'nearby-card';

            const link = document.createElement('a');
            link.className = 'nearby-card__link';
            link.href = tourHref(item.id);

            const img = document.createElement('img');
            img.className = 'nearby-card__img';
            img.src = item.cover || item.image;
            img.alt = `${itemText(item, 'title')}, ${itemText(item, 'place')}`;
            img.width = 640;
            img.height = 800;
            img.loading = 'lazy';
            img.decoding = 'async';
            img.style.objectPosition = item.position;

            const shade = document.createElement('span');
            shade.className = 'nearby-card__shade';
            shade.setAttribute('aria-hidden', 'true');

            const category = document.createElement('span');
            category.className = 'nearby-card__category';
            category.textContent = itemText(item, 'category');

            const content = document.createElement('div');
            content.className = 'nearby-card__content';

            const title = document.createElement('p');
            title.className = 'nearby-card__title';
            title.textContent = itemText(item, 'place');

            const meta = document.createElement('div');
            meta.className = 'nearby-card__meta';

            const rating = document.createElement('span');
            rating.className = 'nearby-card__rating';
            const ratingStar = document.createElement('img');
            ratingStar.src = '../Assets/estrela.svg';
            ratingStar.alt = '';
            ratingStar.width = 13;
            ratingStar.height = 13;
            const ratingValue = document.createElement('span');
            ratingValue.textContent = item.rating.toFixed(1);
            rating.append(ratingStar, ratingValue);

            const place = document.createElement('span');
            place.className = 'nearby-card__place';
            place.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s6.5-5.3 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.7 12 21 12 21Z"></path><circle cx="12" cy="10.5" r="2.2"></circle></svg>';
            const placeText = document.createElement('span');
            placeText.textContent = item.region || itemText(item, 'place');
            place.appendChild(placeText);

            meta.append(rating, place);

            const action = document.createElement('span');
            action.className = 'nearby-card__action';
            action.setAttribute('aria-hidden', 'true');
            action.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>';

            content.append(title, meta);
            link.append(img, shade, category, content, action);
            card.append(link);
            els.nearby.append(card);
        });
    };

    const renderWishlist = () => {
        if (!els.wishlist) return;
        const inWishlist = wishlist.has(tour.id);
        els.wishlist.classList.toggle('is-added', inWishlist);
        els.wishlist.setAttribute('aria-pressed', String(inWishlist));
        if (els.wishlistLabel) {
            els.wishlistLabel.textContent = t(inWishlist ? 'tourPage.wishlist.added' : 'tourPage.wishlist.add');
        }
    };

    const renderPhotos = () => {
        if (!els.photos) return;
        els.photos.textContent = '';

        const list = photos.filter((photo) => photoFilter === 'all' || photo.owner === photoFilter);

        if (!list.length) {
            const empty = document.createElement('p');
            empty.className = 'tour-photos__empty';
            empty.textContent = t('tourPage.photos.empty');
            els.photos.appendChild(empty);
            return;
        }

        list.forEach((photo, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = photo.video ? 'tour-photo is-video' : 'tour-photo';

            const img = document.createElement('img');
            img.src = photo.src;
            img.alt = `${tourText('title')} — ${index + 1}`;
            img.width = 480;
            img.height = 640;
            img.loading = index < 2 ? 'eager' : 'lazy';
            img.decoding = 'async';

            const label = document.createElement('span');
            label.className = 'tour-photo__badge';
            label.textContent = photo.owner === 'guide'
                ? t('tourPage.photos.guides')
                : t('tourPage.photos.travelers');

            button.append(img, label);

            if (photo.video) {
                const duration = document.createElement('span');
                duration.className = 'tour-photo__duration';
                duration.textContent = photo.duration;

                const play = document.createElement('span');
                play.className = 'tour-photo__play';
                play.setAttribute('aria-hidden', 'true');
                play.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="m9 6 9 6-9 6V6Z"></path></svg>';

                button.append(duration, play);
            }

            button.setAttribute('aria-label', t('tourPage.gallery.open', {
                index: photo.index + 1,
                title: tourText('title')
            }));

            button.addEventListener('click', () => openLightbox(photo.index));
            els.photos.appendChild(button);
        });
    };

    const renderLightboxThumbs = () => {
        if (!els.lightboxThumbs) return;
        els.lightboxThumbs.textContent = '';

        gallery.forEach((src, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'tour-lightbox__thumb';
            button.setAttribute('aria-label', t('tourPage.gallery.open', {
                index: index + 1,
                title: tourText('title')
            }));

            const img = document.createElement('img');
            img.src = src;
            img.alt = '';
            img.loading = 'lazy';
            img.decoding = 'async';

            button.append(img);
            button.addEventListener('click', () => {
                lightboxIndex = index;
                renderLightbox();
            });

            els.lightboxThumbs.append(button);
        });
    };

    const reviewDistribution = (rating, total) => {
        let weights;

        if (rating >= 4.95) weights = [0.82, 0.12, 0.04, 0.015, 0.005];
        else if (rating >= 4.85) weights = [0.76, 0.17, 0.045, 0.02, 0.005];
        else if (rating >= 4.75) weights = [0.70, 0.21, 0.06, 0.02, 0.01];
        else weights = [0.64, 0.24, 0.08, 0.025, 0.015];

        const counts = weights.map((weight) => Math.round(total * weight));
        const sum = counts.reduce((acc, value) => acc + value, 0);

        if (sum !== total) counts[0] += total - sum;

        return {
            5: Math.max(0, counts[0]),
            4: Math.max(0, counts[1]),
            3: Math.max(0, counts[2]),
            2: Math.max(0, counts[3]),
            1: Math.max(0, counts[4])
        };
    };

    const renderReviewMetrics = () => {
        if (!els.reviewMetrics) return;
        els.reviewMetrics.textContent = '';
        els.reviewMetrics.setAttribute('aria-label', t('tourPage.reviews.metrics.label'));

        const distribution = reviewDistribution(tour.rating, tour.reviewCount);
        const max = Math.max(1, tour.reviewCount);

        for (let star = 5; star >= 1; star -= 1) {
            const count = distribution[star];
            const row = document.createElement('div');
            row.className = 'tour-metric';

            const label = document.createElement('span');
            label.className = 'tour-metric__star';
            label.textContent = String(star);

            const track = document.createElement('span');
            track.className = 'tour-metric__track';

            const fill = document.createElement('span');
            fill.className = 'tour-metric__fill';
            fill.style.width = `${clamp((count / max) * 100, 0, 100)}%`;

            const number = document.createElement('span');
            number.className = 'tour-metric__count';
            number.textContent = String(count);

            track.appendChild(fill);
            row.append(label, track, number);
            els.reviewMetrics.appendChild(row);
        }
    };

    const renderReviewKeywords = () => {
        if (!els.reviewKeywords) return;
        els.reviewKeywords.textContent = '';

        const keywords = [
            ['scenery', clamp(tour.rating + 0.05, 0, 5)],
            ['accessibility', clamp(tour.rating - 0.2, 0, 5)],
            ['crowd', clamp(tour.rating - 0.35, 0, 5)],
            ['safety', clamp(tour.rating + 0.02, 0, 5)]
        ];

        keywords.forEach(([key, score]) => {
            const chip = document.createElement('span');
            chip.className = 'tour-keyword';

            const label = document.createElement('span');
            label.className = 'tour-keyword__label';
            label.textContent = t(`tourPage.reviews.keyword.${key}`);

            const value = document.createElement('span');
            value.className = 'tour-keyword__score';
            value.innerHTML = STAR;
            value.appendChild(document.createTextNode(score.toFixed(1)));

            chip.append(label, value);
            els.reviewKeywords.appendChild(chip);
        });
    };

    const renderReviewSummary = () => {
        if (els.reviewsAverage) els.reviewsAverage.textContent = tour.rating.toFixed(1);
        if (els.reviewsCount) {
            els.reviewsCount.textContent = tp('tourPage.reviews.summary', tour.reviewCount, { count: tour.reviewCount });
        }

        renderReviewMetrics();
        renderReviewKeywords();
    };

    const renderReviews = () => {
        if (!els.reviews) return;
        els.reviews.textContent = '';
        if (els.reviewSortLabel) {
            els.reviewSortLabel.textContent = t(`tourPage.reviews.sort.${reviewSort}`);
        }

        const list = (tour.reviews || []).slice();

        if (reviewSort === 'oldest') list.sort((a, b) => a.date.localeCompare(b.date));
        else if (reviewSort === 'highest') list.sort((a, b) => b.rating - a.rating || b.date.localeCompare(a.date));
        else list.sort((a, b) => b.date.localeCompare(a.date));

        list.forEach((review) => {
            const item = document.createElement('li');
            item.className = 'tour-review';

            const head = document.createElement('div');
            head.className = 'tour-review__head';

            const avatar = document.createElement('span');
            avatar.className = 'tour-review__avatar';
            avatar.setAttribute('aria-hidden', 'true');
            avatar.textContent = initials(review.author);

            const meta = document.createElement('div');
            meta.className = 'tour-review__meta';

            const author = document.createElement('strong');
            author.className = 'tour-review__author';
            author.textContent = review.author;

            const date = document.createElement('span');
            date.className = 'tour-review__date';
            date.textContent = formatDate(review.date);

            meta.append(author, date);
            head.append(avatar, meta);

            const rating = document.createElement('span');
            rating.className = 'tour-stars tour-stars--review';
            rating.setAttribute('role', 'img');
            rating.setAttribute('aria-label', t('tourPage.reviews.rating', { rating: review.rating.toFixed(1) }));
            rating.innerHTML = stars(review.rating);

            const body = document.createElement('p');
            body.className = 'tour-review__body';
            body.textContent = t(review.text);

            const verified = document.createElement('span');
            verified.className = 'tour-review__verified';
            verified.textContent = t('tourPage.reviews.verified');

            item.append(head, rating, body, verified);
            els.reviews.appendChild(item);
        });
    };

    const render = () => {
        const title = tourText('title');
        const place = tourText('place');

        document.title = t('tourPage.meta.title', { title });
        const meta = document.querySelector('meta[name="description"]');
        if (meta) {
            meta.setAttribute('content', t('tourPage.meta.description', {
                title,
                place
            }));
        }

        if (els.heroTitle) els.heroTitle.textContent = title;
        if (els.heroRating) els.heroRating.textContent = tour.rating.toFixed(1);
        if (els.heroPlace) els.heroPlace.textContent = place;

        if (els.heroImg) {
            els.heroImg.src = tour.cover || tour.image;
            els.heroImg.alt = `${title}, ${place}`;
            els.heroImg.style.objectPosition = tour.position;
        }

        renderDescription();
        renderBestTime();
        renderActivities();
        renderTransport();
        renderTips();
        renderGuide();
        renderNearby();
        renderWishlist();
        renderPhotos();
        renderLightboxThumbs();
        renderReviewSummary();
        renderReviews();

        if (i18n) i18n.localizeLinks(document);
    };

    /* =====================================================================
       Share
       ===================================================================== */
    const copyFallback = (value) => {
        const field = document.createElement('textarea');
        field.value = value;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();

        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (error) {
            copied = false;
        }

        field.remove();
        return copied;
    };

    const share = async () => {
        const url = window.location.href;
        const payload = {
            title: document.title,
            text: tourText('tagline'),
            url
        };

        try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
                await navigator.share(payload);
                return;
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(url);
                showToast(t('tourPage.shareCopied'));
                return;
            }

            if (copyFallback(url)) {
                showToast(t('tourPage.shareCopied'));
            } else {
                showToast(t('tourPage.shareFailed'));
            }
        } catch (error) {
            if (error && error.name === 'AbortError') return;
            if (copyFallback(url)) {
                showToast(t('tourPage.shareCopied'));
            } else {
                showToast(t('tourPage.shareFailed'));
            }
        }
    };

    if (els.share) els.share.addEventListener('click', share);

    if (els.description) {
        els.description.addEventListener('click', (event) => {
            if (event.target.closest('[data-description-toggle]')) {
                setDescriptionExpanded(true);
            } else if (event.target.closest('[data-description-less]')) {
                setDescriptionExpanded(false);
            }
        });
    }

    window.addEventListener('resize', () => {
        if (!els.description) return;
        window.cancelAnimationFrame(descriptionResizeFrame);
        descriptionResizeFrame = window.requestAnimationFrame(refreshDescription);
    });

    /* =====================================================================
       Gallery lightbox
       ===================================================================== */
    let lightboxIndex = 0;
    let lightboxOpener = null;
    let lightboxOpen = false;

    const renderLightbox = () => {
        if (!els.lightboxImg) return;

        const finishLoading = () => els.lightboxImg.classList.remove('is-loading');
        els.lightboxImg.classList.add('is-loading');
        els.lightboxImg.addEventListener('load', finishLoading, { once: true });
        els.lightboxImg.addEventListener('error', finishLoading, { once: true });
        els.lightboxImg.src = gallery[lightboxIndex];
        els.lightboxImg.alt = `${tourText('title')} — ${lightboxIndex + 1}`;
        if (els.lightboxImg.complete) finishLoading();

        if (els.lightboxCount) {
            els.lightboxCount.textContent = `${lightboxIndex + 1} / ${gallery.length}`;
        }

        if (els.lightboxThumbs) {
            const thumbs = $$('.tour-lightbox__thumb', els.lightboxThumbs);
            thumbs.forEach((thumb, index) => {
                const active = index === lightboxIndex;
                thumb.classList.toggle('is-active', active);
                thumb.setAttribute('aria-current', active ? 'true' : 'false');
            });

            const activeThumb = thumbs[lightboxIndex];
            if (activeThumb) {
                activeThumb.scrollIntoView({
                    block: 'nearest',
                    inline: 'center',
                    behavior: isReduced() ? 'auto' : 'smooth'
                });
            }
        }

        [1, -1].forEach((step) => {
            const preload = new Image();
            preload.src = gallery[(lightboxIndex + step + gallery.length) % gallery.length];
        });
    };

    const openLightbox = (index) => {
        if (!els.lightbox) return;
        lightboxOpen = true;
        lightboxOpener = document.activeElement;
        lightboxIndex = index;
        renderLightbox();
        els.lightbox.hidden = false;
        document.documentElement.classList.add('is-locked');
        requestAnimationFrame(() => {
            els.lightbox.classList.add('is-open');
            if (els.lightboxClose) els.lightboxClose.focus({ preventScroll: true });
        });
    };

    const closeLightbox = () => {
        if (!els.lightbox || !lightboxOpen) return;
        lightboxOpen = false;
        els.lightbox.classList.remove('is-open');
        document.documentElement.classList.remove('is-locked');

        const finish = () => {
            els.lightbox.hidden = true;
        };

        if (isReduced()) finish();
        else window.setTimeout(finish, 200);

        if (lightboxOpener && lightboxOpener.isConnected) {
            requestAnimationFrame(() => lightboxOpener.focus({ preventScroll: true }));
        }
    };

    const stepLightbox = (step) => {
        lightboxIndex = (lightboxIndex + step + gallery.length) % gallery.length;
        renderLightbox();
    };

    $$('[data-lightbox-close]').forEach((element) => {
        element.addEventListener('click', closeLightbox);
    });

    if (els.lightboxPrev) els.lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    if (els.lightboxNext) els.lightboxNext.addEventListener('click', () => stepLightbox(1));

    /* Apple Photos style: drag horizontally to move between pictures. */
    let swipeOrigin = null;

    if (els.lightbox) {
        els.lightbox.addEventListener('pointerdown', (event) => {
            if (!lightboxOpen || event.target.closest('button')) return;
            swipeOrigin = { x: event.clientX, y: event.clientY, id: event.pointerId };
        });

        els.lightbox.addEventListener('pointerup', (event) => {
            if (!swipeOrigin || event.pointerId !== swipeOrigin.id) return;
            const dx = event.clientX - swipeOrigin.x;
            const dy = event.clientY - swipeOrigin.y;
            swipeOrigin = null;

            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
                stepLightbox(dx < 0 ? 1 : -1);
            }
        });

        els.lightbox.addEventListener('pointercancel', () => {
            swipeOrigin = null;
        });
    }

    document.addEventListener('keydown', (event) => {
        if (!lightboxOpen) return;

        if (event.key === 'Escape') {
            event.preventDefault();
            closeLightbox();
            return;
        }

        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            stepLightbox(-1);
            return;
        }

        if (event.key === 'ArrowRight') {
            event.preventDefault();
            stepLightbox(1);
            return;
        }

        if (event.key === 'Tab' && els.lightbox) {
            const focusables = $$('button:not([disabled])', els.lightbox);
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    /* =====================================================================
       Tabs — Overview / Images / Reviews
       ===================================================================== */
    const setTab = (name, options = {}) => {
        const tab = els.tabs.find((button) => button.dataset.tab === name);
        if (!tab) return;

        els.tabs.forEach((button) => {
            const active = button === tab;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-selected', String(active));
            button.tabIndex = active ? 0 : -1;
        });

        els.panels.forEach((panel) => {
            const active = panel.dataset.panel === name;
            panel.hidden = !active;
            panel.classList.toggle('is-active', active);

            // Ao trocar de aba, o conteúdo entra pronto (sem o fade do
            // scroll reveal), para não piscar em branco durante a troca.
            if (active) {
                $$('.will-reveal', panel).forEach((element) => {
                    element.classList.remove('will-reveal');
                });
            }
        });

        if (name === 'overview') refreshDescription();
        if (name === 'images') renderPhotos();
        if (name === 'reviews') {
            renderReviewSummary();
            renderReviews();
        }

        if (options.focus) tab.focus({ preventScroll: true });

        if (options.updateHash) {
            try {
                const url = new URL(window.location.href);
                url.hash = name === 'overview' ? '' : name;
                window.history.replaceState(null, '', url.href);
            } catch (error) {
                /* file:// restrictions: the tab still works. */
            }
        }
    };

    const initialTab = (() => {
        const hash = window.location.hash.replace('#', '');
        return ['overview', 'images', 'reviews'].includes(hash) ? hash : 'overview';
    })();

    els.tabs.forEach((button, index) => {
        button.addEventListener('click', () => setTab(button.dataset.tab, { updateHash: true }));

        button.addEventListener('keydown', (event) => {
            const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
            if (!keys.includes(event.key)) return;
            event.preventDefault();

            let next = index;
            if (event.key === 'ArrowRight') next = (index + 1) % els.tabs.length;
            else if (event.key === 'ArrowLeft') next = (index - 1 + els.tabs.length) % els.tabs.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = els.tabs.length - 1;

            setTab(els.tabs[next].dataset.tab, { focus: true, updateHash: true });
        });
    });

    /* =====================================================================
       Photos — filter and local uploads
       ===================================================================== */
    els.photoFilters.forEach((button) => {
        button.addEventListener('click', () => {
            photoFilter = button.dataset.photoFilter || 'all';

            els.photoFilters.forEach((element) => {
                const active = element === button;
                element.classList.toggle('is-active', active);
                element.setAttribute('aria-pressed', String(active));
            });

            renderPhotos();
        });
    });

    if (els.addPhotos && els.photoInput) {
        els.addPhotos.addEventListener('click', () => els.photoInput.click());

        els.photoInput.addEventListener('change', () => {
            const files = Array.from(els.photoInput.files || [])
                .filter((file) => file.type.startsWith('image/'));

            if (!files.length) return;

            files.forEach((file) => {
                const src = URL.createObjectURL(file);
                gallery.push(src);
                photos.push({
                    src,
                    index: gallery.length - 1,
                    owner: 'traveler',
                    video: false,
                    duration: ''
                });
            });

            photoFilter = 'traveler';
            els.photoFilters.forEach((element) => {
                const active = element.dataset.photoFilter === 'traveler';
                element.classList.toggle('is-active', active);
                element.setAttribute('aria-pressed', String(active));
            });

            renderPhotos();
            renderLightboxThumbs();
            showToast(tp('tourPage.photos.added', files.length, { count: files.length }));
            els.photoInput.value = '';
        });
    }

    /* =====================================================================
       Reviews — sort cycle and rate action
       ===================================================================== */
    const SORT_ORDER = ['newest', 'highest', 'oldest'];

    if (els.reviewSort) {
        els.reviewSort.addEventListener('click', () => {
            const current = SORT_ORDER.indexOf(reviewSort);
            reviewSort = SORT_ORDER[(current + 1) % SORT_ORDER.length];
            renderReviews();
        });
    }

    if (els.rate) {
        els.rate.addEventListener('click', () => showToast(t('tourPage.reviews.rateToast')));
    }

    /* =====================================================================
       Wishlist
       ===================================================================== */
    if (els.wishlist) {
        els.wishlist.addEventListener('click', () => {
            const wasAdded = wishlist.has(tour.id);

            if (wasAdded) wishlist.delete(tour.id);
            else wishlist.add(tour.id);

            saveWishlist();
            renderWishlist();

            announce(t(
                wasAdded ? 'tourPage.wishlist.removedAnnounce' : 'tourPage.wishlist.addedAnnounce',
                { title: tourText('title') }
            ));
            showToast(t(wasAdded ? 'tourPage.wishlist.removedToast' : 'tourPage.wishlist.addedToast'));
        });
    }

    /* =====================================================================
       Scroll reveal — editorial sections only, never touch-driven
       ===================================================================== */
    const setupReveal = () => {
        if (isReduced() || !('IntersectionObserver' in window)) return;

        const targets = $$('.tour-block, .tour-photo-toolbar, .tour-review-summary');
        targets.forEach((element) => element.classList.add('will-reveal'));

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-inview');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });

        targets.forEach((element) => observer.observe(element));
    };

    // Carrossel arrastável por mouse (scroll/trackpad/touch já funcionam nativamente).
    const enableDrag = (el) => {
        if (!el || el.dataset.dragReady === 'true') return;
        el.dataset.dragReady = 'true';
        let dragState = null;
        let dragged = false;
        el.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return;
            dragState = { id: event.pointerId, startX: event.clientX, startLeft: el.scrollLeft };
            dragged = false;
        });
        window.addEventListener('pointermove', (event) => {
            if (!dragState || event.pointerId !== dragState.id) return;
            const dx = event.clientX - dragState.startX;
            if (!dragged && Math.abs(dx) > 6) { dragged = true; el.classList.add('is-dragging'); }
            if (!dragged) return;
            event.preventDefault();
            el.scrollLeft = dragState.startLeft - dx;
        }, { passive: false });
        const endDrag = (event) => {
            if (!dragState || event.pointerId !== dragState.id) return;
            el.classList.remove('is-dragging');
            dragState = null;
            if (dragged) setTimeout(() => { dragged = false; }, 0);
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

    document.querySelectorAll('.tour-nearby, .grid, .grid--row').forEach(enableDrag);

    // Footer: keep identical behavior (inside a tour card = Explorar).
    document.querySelectorAll('[data-view-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.viewTarget;
            if (view === 'map') {
                window.location.href = './index.html#mapa';
                return;
            }
            window.location.href = './index.html';
        });
    });

    /* =====================================================================
       Boot
       ===================================================================== */
    render();
    setTab(initialTab);
    setupReveal();

    if (i18n) {
        i18n.onChange(() => {
            render();
        });
    }

    /* The address bar keeps ?tour=… on the template page; per-tour pages keep their own URL. */
    try {
        const url = new URL(window.location.href);
        const isTemplate = /tour\.html$/.test(url.pathname);
        if (isTemplate && url.searchParams.get('tour') !== tour.id) {
            url.searchParams.set('tour', tour.id);
            window.history.replaceState(null, '', url.href);
        }
    } catch (error) {
        /* file:// in some browsers refuses replaceState. */
    }
})();
