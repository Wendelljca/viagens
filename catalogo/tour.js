/*
 * Travel — página de detalhe do tour
 * -------------------------------------------------------------------------
 * A página inteira de uma experiência: fotos, descrição, roteiro do dia,
 * horários, comentários, preço e um mapa real (Esri World Street Map).
 *
 * Motion rules (apple-design / Designing Fluid Interfaces):
 *  - Springs are not needed for the page entrance; that is not touch-driven,
 *    so it uses transform/opacity transitions and respects reduced motion.
 *  - The map is touch-driven: drag is 1:1 with the finger, release hands its
 *    velocity to an exponential momentum, and pinch/zoom stay interruptible.
 *  - Transform and opacity only. Reduced motion disables momentum, zoom
 *    easing and the pulse; reduced transparency and contrast are handled in CSS.
 */
(() => {
    'use strict';

    const TOURS = Array.isArray(window.TRAVEL_TOURS) ? window.TRAVEL_TOURS : [];
    const STORAGE_KEY = window.TRAVEL_ITINERARY_KEY || 'travel.catalogo.roteiro.v1';
    const DEFAULT_ZOOM = 12;
    const MIN_ZOOM = 3;
    const MAX_ZOOM = 17;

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
    const langParam = () => {
        if (!i18n || i18n.lang === 'pt') return '';
        return `?lang=${encodeURIComponent(i18n.lang)}`;
    };

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('tour');
    const tour = TOURS.find((item) => item.id === requestedId) || null;

    const els = {
        content: $('[data-tour-content]'),
        notFound: $('[data-not-found]'),
        cover: $('[data-cover]'),
        heroEyebrow: $('[data-hero-eyebrow]'),
        heroTitle: $('[data-hero-title]'),
        heroRating: $('[data-hero-rating]'),
        heroReviews: $('[data-hero-reviews]'),
        heroPlace: $('[data-hero-place]'),
        heroImg: $('[data-hero-img]'),
        description: $('[data-description]'),
        factDuration: $('[data-fact-duration]'),
        factGroup: $('[data-fact-group]'),
        factDifficulty: $('[data-fact-difficulty]'),
        factRegion: $('[data-fact-region]'),
        bestHours: $('[data-best-hours]'),
        bestMonths: $('[data-best-months]'),
        activities: $('[data-activities]'),
        transport: $('[data-transport]'),
        tips: $('[data-tips]'),
        guideName: $('[data-guide-name]'),
        guideSpecialty: $('[data-guide-specialty]'),
        guideYears: $('[data-guide-years]'),
        guideRating: $('[data-guide-rating]'),
        guideReviews: $('[data-guide-reviews]'),
        nearby: $('[data-nearby]'),
        wishlist: $('[data-wishlist]'),
        wishlistLabel: $('[data-wishlist-label]'),
        tabs: $$('[data-tab]'),
        panels: $$('[data-panel]'),
        photoFilters: $$('[data-photo-filter]'),
        photos: $('[data-photos]'),
        addPhotos: $('[data-add-photos]'),
        photoInput: $('[data-photo-input]'),
        galleryOpen: $('[data-gallery-open]'),
        map: $('[data-map]'),
        mapPinLabel: $('[data-map-pin-label]'),
        mapCoords: $('[data-map-coords]'),
        mapLinks: $$('[data-map-link], [data-map-link-fallback]'),
        reviewsAverage: $('[data-reviews-average]'),
        reviewsCount: $('[data-reviews-count]'),
        reviewMetrics: $('[data-review-metrics]'),
        reviewKeywords: $('[data-review-keywords]'),
        reviewSort: $('[data-review-sort]'),
        reviewSortLabel: $('[data-review-sort-label]'),
        rate: $('[data-rate]'),
        reviews: $('[data-reviews]'),
        price: $('[data-price]'),
        barPrice: $('[data-bar-price]'),
        bookingRating: $('[data-booking-rating]'),
        bookingCount: $('[data-booking-count]'),
        times: $('[data-times]'),
        add: $('[data-add]'),
        addMobile: $('[data-add-mobile]'),
        itineraryLink: $('[data-itinerary-link]'),
        bookingGuide: $('[data-booking-guide]'),
        bookingMeeting: $('[data-booking-meeting]'),
        booking: $('[data-booking]'),
        bar: $('[data-bar]'),
        live: $('[data-live]'),
        toast: $('[data-toast]'),
        share: $('[data-share]'),
        lightbox: $('[data-lightbox]'),
        lightboxImg: $('[data-lightbox-img]'),
        lightboxCount: $('[data-lightbox-count]'),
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
       Itinerary (same storage key as the catalogue)
       ===================================================================== */
    const loadSelection = () => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return new Set();
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return new Set();
            const valid = new Set(TOURS.map((item) => item.id));
            return new Set(parsed.filter((id) => valid.has(id)));
        } catch (error) {
            return new Set();
        }
    };

    const selected = loadSelection();

    const saveSelection = () => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(selected)));
        } catch (error) {
            /* Private mode / file:// restrictions: the page still works. */
        }
    };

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
        if (els.bar) els.bar.hidden = true;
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
    let selectedTime = tour.departureTimes[0];
    let mapApi = null;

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
        const query = new URLSearchParams({ tour: id });
        if (i18n && i18n.lang !== 'pt') query.set('lang', i18n.lang);
        return `./tour.html?${query.toString()}`;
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

    const renderDescription = () => {
        if (!els.description) return;
        els.description.textContent = '';
        const blocks = String(tourText('description') || '')
            .split(/\n{2,}/)
            .map((block) => block.trim())
            .filter(Boolean);

        blocks.forEach((block) => {
            const paragraph = document.createElement('p');
            paragraph.textContent = block;
            els.description.appendChild(paragraph);
        });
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
        const mapUrl = `https://maps.apple.com/?q=${encodeURIComponent(tourText('place'))}`;

        keys.forEach((key) => {
            const link = document.createElement('a');
            link.className = 'tour-transport__btn';
            link.href = mapUrl;
            link.target = '_blank';
            link.rel = 'noopener';

            const icon = document.createElement('img');
            icon.src = TRANSPORT_ICONS[key] || TRANSPORT_ICONS.meet;
            icon.alt = '';
            icon.width = 18;
            icon.height = 18;

            const label = document.createElement('span');
            label.className = 'tour-transport__label';
            label.textContent = t(`tourPage.transport.${key}`);

            const arrow = document.createElement('span');
            arrow.className = 'tour-transport__arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M7 17 17 7M9 7h8v8"></path></svg>';

            link.append(icon, label, arrow);
            els.transport.appendChild(link);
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

            const text = document.createElement('p');
            text.className = 'tour-tip__text';
            text.textContent = t(`tourPage.tips.${key}`);

            item.append(number, text);
            els.tips.appendChild(item);
        });
    };

    const renderGuide = () => {
        if (els.guideName) els.guideName.textContent = tour.guide.name;

        if (els.guideSpecialty) {
            const kind = GUIDE_SPECIALTY[tour.category] || 'nature';
            els.guideSpecialty.textContent = t(`tourPage.guide.specialty.${kind}`);
        }

        if (els.guideYears) {
            els.guideYears.textContent = tp('tourPage.guide.yearsBadge', tour.guide.years, { count: tour.guide.years });
        }

        if (els.guideRating) els.guideRating.textContent = tour.rating.toFixed(1);
        if (els.guideReviews) {
            els.guideReviews.textContent = tp('tourPage.reviews.count', tour.reviewCount, { count: tour.reviewCount });
        }
    };

    const renderNearby = () => {
        if (!els.nearby) return;
        els.nearby.textContent = '';

        const nearby = TOURS
            .filter((item) => item.id !== tour.id)
            .map((item) => ({ item, distance: distanceKm(tour.coords, item.coords) }))
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 4);

        nearby.forEach(({ item, distance }) => {
            const link = document.createElement('a');
            link.className = 'nearby-card';
            link.href = tourHref(item.id);

            const media = document.createElement('span');
            media.className = 'nearby-card__media';

            const img = document.createElement('img');
            img.src = item.cover || item.image;
            img.alt = `${itemText(item, 'title')}, ${itemText(item, 'place')}`;
            img.width = 320;
            img.height = 220;
            img.loading = 'lazy';
            img.decoding = 'async';
            img.style.objectPosition = item.position;

            const badge = document.createElement('span');
            badge.className = 'nearby-card__distance';
            badge.textContent = t('tourPage.nearby.distance', { distance: distanceLabel(distance) });

            media.append(img, badge);

            const body = document.createElement('span');
            body.className = 'nearby-card__body';

            const title = document.createElement('strong');
            title.className = 'nearby-card__title';
            title.textContent = itemText(item, 'title');

            const place = document.createElement('span');
            place.className = 'nearby-card__place';
            place.textContent = itemText(item, 'place');

            const price = document.createElement('span');
            price.className = 'nearby-card__price';
            price.textContent = money(item.price);

            body.append(title, place, price);
            link.append(media, body);
            els.nearby.appendChild(link);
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

        const ratios = ['3 / 4', '2 / 3', '4 / 5'];

        list.forEach((photo, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = photo.video ? 'tour-photo is-video' : 'tour-photo';
            button.style.aspectRatio = ratios[index % ratios.length];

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

    const renderTimes = () => {
        if (!els.times) return;
        els.times.textContent = '';

        tour.departureTimes.forEach((time) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'booking-card__time';
            button.dataset.time = time;
            button.textContent = time;
            button.setAttribute('aria-pressed', String(time === selectedTime));
            button.setAttribute('aria-label', t('tourPage.booking.timeAria', { time }));
            button.addEventListener('click', () => {
                if (selectedTime === time) return;
                selectedTime = time;
                renderTimes();
                announce(t('tourPage.booking.timeSelected', { time }));
            });
            els.times.appendChild(button);
        });
    };

    const renderBookingState = () => {
        const inTrip = selected.has(tour.id);
        const label = inTrip ? t('tourPage.booking.added') : t('tourPage.booking.add');
        const state = inTrip ? 'true' : 'false';

        [els.add, els.addMobile].forEach((button) => {
            if (!button) return;
            button.textContent = label;
            button.setAttribute('aria-pressed', state);
            button.classList.toggle('is-added', inTrip);
        });

        if (els.itineraryLink) {
            els.itineraryLink.hidden = !inTrip;
            els.itineraryLink.setAttribute('href', `./index.html${langParam()}`);
        }
    };

    const updateMapLinks = () => {
        const url = `https://maps.apple.com/?ll=${tour.coords.lat},${tour.coords.lng}&q=${encodeURIComponent(tourText('place'))}`;
        els.mapLinks.forEach((link) => {
            link.setAttribute('href', url);
            link.setAttribute('target', '_blank');
            link.setAttribute('rel', 'noopener');
        });

        if (els.mapCoords) {
            els.mapCoords.textContent = t('tourPage.map.coords', {
                lat: tour.coords.lat.toFixed(4),
                lng: tour.coords.lng.toFixed(4)
            });
        }
    };

    const render = () => {
        const title = tourText('title');
        const place = tourText('place');
        const count = tour.reviewCount;

        document.title = t('tourPage.meta.title', { title });
        const meta = document.querySelector('meta[name="description"]');
        if (meta) {
            meta.setAttribute('content', t('tourPage.meta.description', {
                title,
                place
            }));
        }

        if (els.heroEyebrow) els.heroEyebrow.textContent = tourText('category');
        if (els.heroTitle) els.heroTitle.textContent = title;
        if (els.heroRating) els.heroRating.textContent = tour.rating.toFixed(1);
        if (els.heroReviews) {
            els.heroReviews.textContent = tp('tourPage.reviews.count', count, { count });
        }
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
        renderReviewSummary();
        renderReviews();
        renderTimes();
        renderBookingState();

        if (els.factDuration) els.factDuration.textContent = tourText('duration');
        if (els.factGroup) els.factGroup.textContent = t('tourPage.facts.groupValue', { count: tour.groupMax });
        if (els.factDifficulty) els.factDifficulty.textContent = difficulty();
        if (els.factRegion) els.factRegion.textContent = region();

        if (els.price) els.price.textContent = money(tour.price);
        if (els.barPrice) els.barPrice.textContent = money(tour.price);
        if (els.bookingRating) els.bookingRating.textContent = tour.rating.toFixed(1);
        if (els.bookingCount) {
            els.bookingCount.textContent = tp('tourPage.reviews.count', count, { count });
        }

        if (els.bookingGuide) {
            els.bookingGuide.textContent = `${tour.guide.name} · ${tp('tourPage.booking.guideYears', tour.guide.years, { count: tour.guide.years })}`;
        }
        if (els.bookingMeeting) els.bookingMeeting.textContent = tourText('meeting');

        updateMapLinks();

        if (mapApi) mapApi.setLabel(place);

        if (i18n) i18n.localizeLinks(document);
    };

    /* =====================================================================
       Add / remove from itinerary
       ===================================================================== */
    const toggleTrip = () => {
        const wasSelected = selected.has(tour.id);

        if (wasSelected) selected.delete(tour.id);
        else selected.add(tour.id);

        saveSelection();
        renderBookingState();

        announce(t(
            wasSelected ? 'tourPage.booking.removedAnnounce' : 'tourPage.booking.addedAnnounce',
            { title: tourText('title') }
        ));

        if (!wasSelected) showToast(t('tourPage.booking.addedToast'));
    };

    [els.add, els.addMobile].forEach((button) => {
        if (!button) return;
        button.addEventListener('click', toggleTrip);
    });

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

    /* =====================================================================
       Gallery lightbox
       ===================================================================== */
    let lightboxIndex = 0;
    let lightboxOpener = null;
    let lightboxOpen = false;

    const renderLightbox = () => {
        if (!els.lightboxImg) return;
        els.lightboxImg.src = gallery[lightboxIndex];
        els.lightboxImg.alt = `${tourText('title')} — ${lightboxIndex + 1}`;
        if (els.lightboxCount) {
            els.lightboxCount.textContent = `${lightboxIndex + 1} / ${gallery.length}`;
        }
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
    if (els.galleryOpen) els.galleryOpen.addEventListener('click', () => openLightbox(0));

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
        });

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

        syncBar();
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
       Mobile action bar — appears after the cover leaves the viewport
       ===================================================================== */
    let barVisible = false;
    let barTimer = 0;

    const setBar = (show) => {
        if (!els.bar || show === barVisible) return;
        barVisible = show;
        window.clearTimeout(barTimer);

        if (show) {
            els.bar.hidden = false;
            requestAnimationFrame(() => els.bar.classList.add('is-visible'));
        } else {
            els.bar.classList.remove('is-visible');
            barTimer = window.setTimeout(() => {
                if (!barVisible) els.bar.hidden = true;
            }, isReduced() ? 0 : 220);
        }
    };

    let barFrame = 0;

    const syncBar = () => {
        if (!els.cover) return;
        if (window.innerWidth >= 1024) {
            setBar(false);
            return;
        }

        const rect = els.cover.getBoundingClientRect();
        setBar(rect.bottom < 0);
    };

    const requestBarSync = () => {
        if (barFrame) return;
        barFrame = requestAnimationFrame(() => {
            barFrame = 0;
            syncBar();
        });
    };

    window.addEventListener('scroll', requestBarSync, { passive: true });
    window.addEventListener('resize', requestBarSync);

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

    /* =====================================================================
       Map — real slippy map (Esri World Street Map tiles)
       ---------------------------------------------------------------------
       Web Mercator, 256px tiles, fractional zoom, pointer drag with
       momentum, two-pointer pinch, wheel zoom anchored at the cursor and
       keyboard controls. The pin is anchored to the tour coordinates.
       ===================================================================== */
    const createMap = (root) => {
        if (!root) return null;

        const TILE = 256;
        const BASE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile';

        const layer = $('[data-map-tiles]', root);
        const pin = $('[data-map-pin]', root);
        const pinLabel = $('[data-map-pin-label]', root);
        const status = $('[data-map-status]', root);
        const fallback = $('[data-map-fallback]', root);
        const scaleLabel = $('[data-map-scale]', root);
        const inButton = $('[data-map-in]', root);
        const outButton = $('[data-map-out]', root);
        const resetButton = $('[data-map-reset]', root);

        const place = { lat: tour.coords.lat, lng: tour.coords.lng };
        const center = { lat: place.lat, lng: place.lng };
        const tiles = new Map();

        let zoom = DEFAULT_ZOOM;
        let tileZoom = Math.round(zoom);
        let width = 0;
        let height = 0;
        let loaded = 0;
        let failed = 0;
        let statusTimer = 0;
        let momentumFrame = 0;
        let momentum = null;
        let pointers = new Map();
        let drag = null;
        let pinch = null;
        let currentLabel = tourText('place');

        const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
        const normalizeLng = (lng) => ((lng + 180) % 360 + 360) % 360 - 180;
        const scaleFactor = () => Math.pow(2, zoom - tileZoom);

        const project = (lat, lng, z) => {
            const size = TILE * Math.pow(2, z);
            const clamped = clamp(lat, -85.05112878, 85.05112878);
            const sin = Math.sin(clamped * Math.PI / 180);
            return {
                x: (lng + 180) / 360 * size,
                y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size
            };
        };

        const unproject = (x, y, z) => {
            const size = TILE * Math.pow(2, z);
            const lng = x / size * 360 - 180;
            const n = Math.PI - (2 * Math.PI * y) / size;
            const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
            return { lat, lng };
        };

        const centerWorld = () => project(center.lat, center.lng, tileZoom);

        const screenToGeo = (px, py) => {
            const scale = scaleFactor();
            const world = centerWorld();
            return unproject(
                world.x + (px - width / 2) / scale,
                world.y + (py - height / 2) / scale,
                tileZoom
            );
        };

        const setCenterWorld = (x, y) => {
            const next = unproject(x, y, tileZoom);
            center.lat = clamp(next.lat, -85.05112878, 85.05112878);
            center.lng = normalizeLng(next.lng);
        };

        const showFallback = () => {
            if (loaded > 0) return;
            root.classList.add('is-failed');
            if (fallback) fallback.hidden = false;
            if (status) status.hidden = true;
        };

        const hideFallback = () => {
            root.classList.remove('is-failed');
            if (fallback) fallback.hidden = true;
        };

        const markReady = () => {
            root.classList.add('is-ready');
            if (status) status.hidden = true;
        };

        const onTileLoad = (image) => {
            image.classList.add('is-loaded');
            loaded += 1;
            if (loaded === 1) markReady();
        };

        const onTileError = (image) => {
            image.classList.add('is-failed');
            failed += 1;
            if (loaded === 0 && failed >= Math.max(4, tiles.size)) showFallback();
        };

        const rebuildTiles = () => {
            if (!layer || !width || !height) return;

            const z = tileZoom;
            const count = Math.pow(2, z);
            const world = centerWorld();
            const scale = scaleFactor();
            const halfW = width / (2 * scale) + TILE;
            const halfH = height / (2 * scale) + TILE;

            const minX = Math.floor((world.x - halfW) / TILE);
            const maxX = Math.floor((world.x + halfW) / TILE);
            const minY = Math.max(0, Math.floor((world.y - halfH) / TILE));
            const maxY = Math.min(count - 1, Math.floor((world.y + halfH) / TILE));

            const needed = new Set();

            for (let x = minX; x <= maxX; x += 1) {
                for (let y = minY; y <= maxY; y += 1) {
                    const key = `${z}/${x}/${y}`;
                    needed.add(key);
                    if (tiles.has(key)) continue;

                    const image = document.createElement('img');
                    image.className = 'tour-map__tile';
                    image.alt = '';
                    image.decoding = 'async';
                    image.draggable = false;
                    image.style.left = `${x * TILE}px`;
                    image.style.top = `${y * TILE}px`;
                    image.addEventListener('load', () => onTileLoad(image), { once: true });
                    image.addEventListener('error', () => onTileError(image), { once: true });

                    const wrappedX = ((x % count) + count) % count;
                    image.src = `${BASE_URL}/${z}/${y}/${wrappedX}`;

                    layer.appendChild(image);
                    tiles.set(key, image);
                }
            }

            for (const [key, image] of tiles) {
                if (needed.has(key)) continue;
                image.remove();
                tiles.delete(key);
            }
        };

        const updatePin = () => {
            if (!pin) return;

            const scale = scaleFactor();
            const world = centerWorld();
            const point = project(place.lat, place.lng, tileZoom);
            const x = width / 2 + (point.x - world.x) * scale;
            const y = height / 2 + (point.y - world.y) * scale;

            pin.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
            const outside = x < -80 || x > width + 80 || y < -80 || y > height + 80;
            pin.classList.toggle('is-offscreen', outside);
        };

        const updateScale = () => {
            if (!scaleLabel) return;
            const metersPerPixel = (156543.03392 * Math.cos(center.lat * Math.PI / 180)) / Math.pow(2, zoom);
            const targets = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000];
            let chosen = targets[0];

            for (const target of targets) {
                if (target / metersPerPixel <= 118) chosen = target;
            }

            const pixels = Math.max(34, Math.round(chosen / metersPerPixel));
            scaleLabel.style.width = `${pixels}px`;
            scaleLabel.textContent = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`;
        };

        const applyTransform = (animate) => {
            if (!layer) return;
            const scale = scaleFactor();
            const world = centerWorld();
            layer.style.transition = animate && !isReduced()
                ? 'transform 320ms cubic-bezier(0.23, 1, 0.32, 1)'
                : 'none';
            layer.style.transform = `translate3d(${width / 2 - world.x * scale}px, ${height / 2 - world.y * scale}px, 0) scale(${scale})`;
        };

        const render = (animate) => {
            const nextZoom = Math.round(zoom);
            if (nextZoom !== tileZoom) {
                tileZoom = nextZoom;
                rebuildTiles();
            }

            applyTransform(animate);
            updatePin();
            updateScale();
        };

        const zoomAt = (nextZoom, anchorX, anchorY) => {
            const target = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
            if (Math.abs(target - zoom) < 0.001) return;

            const geo = screenToGeo(anchorX, anchorY);
            zoom = target;

            const nextTileZoom = Math.round(zoom);
            if (nextTileZoom !== tileZoom) {
                tileZoom = nextTileZoom;
                rebuildTiles();
            }

            const scale = scaleFactor();
            const point = project(geo.lat, geo.lng, tileZoom);
            const worldX = point.x - (anchorX - width / 2) / scale;
            const worldY = point.y - (anchorY - height / 2) / scale;

            setCenterWorld(worldX, worldY);
            render(true);
        };

        const panBy = (dx, dy, animate) => {
            const scale = scaleFactor();
            const world = centerWorld();
            setCenterWorld(world.x - dx / scale, world.y - dy / scale);
            render(animate);
        };

        const stopMomentum = () => {
            if (momentumFrame) cancelAnimationFrame(momentumFrame);
            momentumFrame = 0;
            momentum = null;
        };

        const startMomentum = (vx, vy) => {
            if (isReduced()) return;
            if (Math.hypot(vx, vy) < 90) return;

            stopMomentum();
            momentum = { vx, vy, last: performance.now() };

            const step = (now) => {
                if (!momentum) return;
                const dt = Math.min(0.05, Math.max(0.001, (now - momentum.last) / 1000));
                momentum.last = now;

                const scale = scaleFactor();
                const world = centerWorld();
                setCenterWorld(
                    world.x - (momentum.vx * dt) / scale,
                    world.y - (momentum.vy * dt) / scale
                );
                render(false);

                const decay = Math.exp(-4.6 * dt);
                momentum.vx *= decay;
                momentum.vy *= decay;

                if (Math.hypot(momentum.vx, momentum.vy) > 24) {
                    momentumFrame = requestAnimationFrame(step);
                } else {
                    stopMomentum();
                }
            };

            momentumFrame = requestAnimationFrame(step);
        };

        const reset = () => {
            stopMomentum();
            center.lat = place.lat;
            center.lng = place.lng;
            zoom = DEFAULT_ZOOM;
            const nextTileZoom = Math.round(zoom);
            if (nextTileZoom !== tileZoom) {
                tileZoom = nextTileZoom;
                rebuildTiles();
            }
            render(true);
        };

        const setLabel = (label) => {
            currentLabel = label;
            if (pinLabel) pinLabel.textContent = label;
        };

        const pointerList = () => Array.from(pointers.values());

        const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

        const onPointerDown = (event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            if (event.target.closest('button, a')) return;

            stopMomentum();
            if (root.setPointerCapture) {
                try {
                    root.setPointerCapture(event.pointerId);
                } catch (error) {
                    /* Synthetic pointers may refuse capture. */
                }
            }

            const point = { x: event.clientX, y: event.clientY };
            pointers.set(event.pointerId, point);

            if (pointers.size === 2) {
                const [first, second] = pointerList();
                drag = null;
                pinch = {
                    startDistance: Math.max(1, distance(first, second)),
                    startZoom: zoom,
                    geo: screenToGeo(midpoint(first, second).x, midpoint(first, second).y)
                };
                root.classList.add('is-pinching');
            } else if (pointers.size === 1) {
                drag = {
                    startX: point.x,
                    startY: point.y,
                    center: { lat: center.lat, lng: center.lng },
                    samples: [{ t: event.timeStamp, x: point.x, y: point.y }]
                };
                root.classList.add('is-dragging');
            }

            event.preventDefault();
        };

        const onPointerMove = (event) => {
            if (!pointers.has(event.pointerId)) return;

            const point = { x: event.clientX, y: event.clientY };
            pointers.set(event.pointerId, point);

            if (pinch && pointers.size >= 2) {
                const [first, second] = pointerList();
                const nextDistance = Math.max(1, distance(first, second));
                const mid = midpoint(first, second);
                const nextZoom = clamp(
                    pinch.startZoom + Math.log2(nextDistance / pinch.startDistance),
                    MIN_ZOOM,
                    MAX_ZOOM
                );

                zoom = nextZoom;
                const nextTileZoom = Math.round(zoom);
                if (nextTileZoom !== tileZoom) {
                    tileZoom = nextTileZoom;
                    rebuildTiles();
                }

                const scale = scaleFactor();
                const anchor = project(pinch.geo.lat, pinch.geo.lng, tileZoom);
                setCenterWorld(
                    anchor.x - (mid.x - width / 2) / scale,
                    anchor.y - (mid.y - height / 2) / scale
                );

                render(false);
                event.preventDefault();
                return;
            }

            if (!drag) return;

            const scale = scaleFactor();
            const world = project(drag.center.lat, drag.center.lng, tileZoom);
            setCenterWorld(
                world.x - (point.x - drag.startX) / scale,
                world.y - (point.y - drag.startY) / scale
            );

            drag.samples.push({ t: event.timeStamp, x: point.x, y: point.y });
            while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].t > 110) {
                drag.samples.shift();
            }

            render(false);
            event.preventDefault();
        };

        const endPointer = (event) => {
            if (!pointers.has(event.pointerId)) return;

            pointers.delete(event.pointerId);

            if (root.hasPointerCapture && root.hasPointerCapture(event.pointerId)) {
                try {
                    root.releasePointerCapture(event.pointerId);
                } catch (error) {
                    /* Ignore. */
                }
            }

            if (pointers.size >= 2) return;

            root.classList.remove('is-pinching');

            if (pointers.size === 1) {
                const [point] = pointerList();
                drag = {
                    startX: point.x,
                    startY: point.y,
                    center: { lat: center.lat, lng: center.lng },
                    samples: [{ t: event.timeStamp, x: point.x, y: point.y }]
                };
                pinch = null;
                return;
            }

            root.classList.remove('is-dragging');
            pinch = null;

            if (drag && drag.samples.length >= 2) {
                const first = drag.samples[0];
                const last = drag.samples[drag.samples.length - 1];
                const dt = last.t - first.t;

                if (dt > 0) {
                    const vx = ((last.x - first.x) / dt) * 1000;
                    const vy = ((last.y - first.y) / dt) * 1000;
                    startMomentum(clamp(vx, -2600, 2600), clamp(vy, -2600, 2600));
                }
            }

            drag = null;
        };

        root.addEventListener('pointerdown', onPointerDown);
        root.addEventListener('pointermove', onPointerMove, { passive: false });
        root.addEventListener('pointerup', endPointer);
        root.addEventListener('pointercancel', endPointer);

        root.addEventListener('wheel', (event) => {
            if (event.target.closest('button, a')) return;
            event.preventDefault();

            const rect = root.getBoundingClientRect();
            const step = event.deltaY > 0 ? -0.65 : 0.65;
            zoomAt(zoom + step, event.clientX - rect.left, event.clientY - rect.top);
        }, { passive: false });

        root.addEventListener('dblclick', (event) => {
            if (event.target.closest('button, a')) return;
            event.preventDefault();
            const rect = root.getBoundingClientRect();
            zoomAt(
                zoom + (event.shiftKey ? -1 : 1),
                event.clientX - rect.left,
                event.clientY - rect.top
            );
        });

        root.addEventListener('keydown', (event) => {
            if (event.target.closest('button, a')) return;

            switch (event.key) {
                case 'ArrowLeft':
                    event.preventDefault();
                    panBy(90, 0, true);
                    break;
                case 'ArrowRight':
                    event.preventDefault();
                    panBy(-90, 0, true);
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    panBy(0, 90, true);
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    panBy(0, -90, true);
                    break;
                case '+':
                case '=':
                    event.preventDefault();
                    zoomAt(zoom + 1, width / 2, height / 2);
                    break;
                case '-':
                case '_':
                    event.preventDefault();
                    zoomAt(zoom - 1, width / 2, height / 2);
                    break;
                case 'Home':
                case '0':
                    event.preventDefault();
                    reset();
                    break;
                default:
                    break;
            }
        });

        if (inButton) inButton.addEventListener('click', () => zoomAt(zoom + 1, width / 2, height / 2));
        if (outButton) outButton.addEventListener('click', () => zoomAt(zoom - 1, width / 2, height / 2));
        if (resetButton) resetButton.addEventListener('click', reset);

        const measure = () => {
            const rect = root.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
        };

        const resize = () => {
            const previousWidth = width;
            const previousHeight = height;
            measure();
            if (width === previousWidth && height === previousHeight) return;
            rebuildTiles();
            render(false);
        };

        if ('ResizeObserver' in window) {
            const observer = new ResizeObserver(resize);
            observer.observe(root);
        } else {
            window.addEventListener('resize', resize);
        }

        const startStatusTimer = () => {
            window.clearTimeout(statusTimer);
            statusTimer = window.setTimeout(() => {
                if (loaded === 0) showFallback();
            }, 9000);
        };

        window.addEventListener('offline', () => {
            if (loaded === 0) showFallback();
        });

        window.addEventListener('online', () => {
            hideFallback();
            if (status) status.hidden = false;
            loaded = 0;
            failed = 0;
            for (const image of tiles.values()) image.remove();
            tiles.clear();
            rebuildTiles();
            render(false);
            startStatusTimer();
        });

        if (pinLabel) pinLabel.textContent = currentLabel;
        measure();
        rebuildTiles();
        render(false);
        startStatusTimer();

        return {
            setLabel,
            reset
        };
    };

    /* =====================================================================
       Boot
       ===================================================================== */
    render();
    setTab(initialTab);
    mapApi = createMap(els.map);
    setupReveal();
    syncBar();

    if (els.map) {
        els.map.addEventListener('focus', () => {
            els.map.classList.add('is-focused');
        });
        els.map.addEventListener('blur', () => {
            els.map.classList.remove('is-focused');
        });
    }

    if (i18n) {
        i18n.onChange(() => {
            render();
            syncBar();
        });
    }

    /* The address bar keeps ?tour=…; i18n owns ?lang=. */
    try {
        const url = new URL(window.location.href);
        if (url.searchParams.get('tour') !== tour.id) {
            url.searchParams.set('tour', tour.id);
            window.history.replaceState(null, '', url.href);
        }
    } catch (error) {
        /* file:// in some browsers refuses replaceState. */
    }
})();
