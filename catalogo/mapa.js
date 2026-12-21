(() => {
    'use strict';

    const frame = document.querySelector('[data-map-frame]');
    const resultsEl = document.querySelector('[data-map-results]');
    const form = document.querySelector('[data-map-search-form]');
    const input = document.querySelector('[data-map-search-input]');
    const clear = document.querySelector('[data-map-search-clear]');
    const chips = Array.from(document.querySelectorAll('[data-map-chip]'));

    if (!frame || typeof maplibregl === 'undefined') return;

    const TOURS = Array.isArray(window.TRAVEL_TOURS) ? window.TRAVEL_TOURS : [];
    const DEFAULT_CENTER = [-43.2105, -22.9519]; // [lng, lat] Rio
    const DEFAULT_ZOOM = 10.5;

    const CHIP_FILTERS = {
        all: () => true,
        city: (t) => hasAny(t, ['cidade', 'city', 'centro', 'urbano', 'cultural']) || /rio|paraty|salvador|recife|olinda/i.test(blob(t)),
        nature: (t) => t.category === 'Natureza' || hasAny(t, ['natureza', 'nature', 'trilha', 'cachoeira', 'parque', 'verde']),
        beach: (t) => t.category === 'Praia' || hasAny(t, ['praia', 'beach', 'mar', 'litoral', 'costa']),
        food: (t) => hasAny(t, ['gastronomia', 'comida', 'food', 'culinaria', 'restaurante', 'mercado'])
    };

    let activeChip = 'all';
    let userCenter = null; // [lng, lat]
    let markers = [];
    let activePopup = null;

    function blob(t) {
        return [t.title, t.place, t.region, t.category, ...(t.tags || []), ...(t.search || [])]
            .filter(Boolean).join(' ').toLowerCase();
    }
    function hasAny(t, words) {
        const b = blob(t);
        return words.some((w) => b.includes(w.toLowerCase()));
    }
    function normalize(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    function tourName(t) { return t.place || t.title || 'Lugar'; }
    function tourSub(t) { return [t.category, t.region].filter(Boolean).join(' • '); }
    function tourHref(t) {
        const lang = document.documentElement.lang === 'en' ? '?lang=en'
            : document.documentElement.lang === 'es' ? '?lang=es'
            : document.documentElement.lang === 'fr' ? '?lang=fr' : '';
        return `./tour-${encodeURIComponent(t.id)}.html${lang}`;
    }

    const CATEGORY_STYLE = {
        'Natureza':  { color: '#34A853', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V8"/><path d="M7 13c2-1 4-3 5-6 1 3 3 5 5 6"/><path d="M6 18c2-1 4-3 6-7 2 4 4 6 6 7"/></svg>' },
        'Aventura':  { color: '#F28C28', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="m14.5 9.5-1 4-4 1 1-4 4-1Z"/><path d="m14.5 9.5 1.5-1.5"/></svg>' },
        'Praia':     { color: '#2DA7D8', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v10"/><path d="M7 10c1.5-2.5 3.2-4 5-4s3.5 1.5 5 4"/><path d="M5 16c1.5-1 3.5-1 5 0s3.5 1 5 0 2.5-1 4 0"/></svg>' },
        'Ilha':      { color: '#34B3A0', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V9"/><path d="M12 9c-2.5 0-5 1-6.5 3C7 11 9.5 10 12 10s5 1 6.5 2C17 10 14.5 9 12 9Z"/><path d="M4 20h16"/></svg>' },
        'Montanha':  { color: '#7A8B5A', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 4 4 6 4-6"/><path d="M3 20 9 9l3 4 3-4 6 11H3Z"/></svg>' }
    };
    const DEFAULT_STYLE = { color: '#5E7C8B', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10Z"/><circle cx="12" cy="11" r="2.5"/></svg>' };

    const map = new maplibregl.Map({
        container: frame,
        style: {
            version: 8,
            sources: {
                carto: {
                    type: 'raster',
                    tiles: [
                        'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
                        'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
                        'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png'
                    ],
                    tileSize: 256,
                    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'
                }
            },
            layers: [
                { id: 'carto-raster', type: 'raster', source: 'carto' }
            ]
        },
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        attributionControl: true,
        projection: 'mercator'
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.addControl(new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: false,
        showUserHeading: false
    }), 'bottom-right');

    function clearMarkers() {
        markers.forEach((m) => m.remove());
        markers = [];
    }

    function getFilteredTours() {
        const q = normalize((input?.value || '').trim());
        const pred = CHIP_FILTERS[activeChip] || CHIP_FILTERS.all;
        return TOURS.filter((t) => {
            if (!t || !t.coords || typeof t.coords.lng !== 'number' || typeof t.coords.lat !== 'number') return false;
            if (!pred(t)) return false;
            if (q) {
                const b = normalize(blob(t));
                if (!b.includes(q)) return false;
            }
            return true;
        });
    }

    function renderMarkers() {
        clearMarkers();
        const items = getFilteredTours();

        items.forEach((t) => {
            const style = CATEGORY_STYLE[t.category] || DEFAULT_STYLE;
            const el = document.createElement('button');
            el.className = 'map-marker';
            el.type = 'button';
            el.setAttribute('aria-label', tourName(t));
            el.style.setProperty('--marker-color', style.color);
            el.innerHTML = `
                <span class="map-marker__badge">
                    <span class="map-marker__icon">${style.icon}</span>
                </span>
                <span class="map-marker__stem"></span>
            `;

            const popup = new maplibregl.Popup({ offset: 28, closeButton: false, maxWidth: '260px', className: 'map-popup' })
                .setHTML(`
                    <p class="map-popup__eyebrow">${escapeHtml(t.category || '')}</p>
                    <p class="map-popup__title">${escapeHtml(tourName(t))}</p>
                    <p class="map-popup__meta">${escapeHtml(tourSub(t))}</p>
                    <a class="map-popup__link" href="${tourHref(t)}">Ver experiência</a>
                `);

            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat([t.coords.lng, t.coords.lat])
                .setPopup(popup)
                .addTo(map);

            markers.push(marker);
        });

        if (resultsEl) {
            const n = items.length;
            resultsEl.textContent = n === 0
                ? 'Nenhum lugar encontrado para esse filtro.'
                : `${n} ${n === 1 ? 'lugar encontrado' : 'lugares encontrados'}`;
        }

        fitToResults(items);
    }

    function fitToResults(items) {
        if (!items.length) return;
        if (items.length === 1) {
            const t = items[0];
            map.easeTo({ center: [t.coords.lng, t.coords.lat], zoom: 13, duration: 700 });
            return;
        }
        const bounds = new maplibregl.LngLatBounds();
        items.forEach((t) => bounds.extend([t.coords.lng, t.coords.lat]));
        if (userCenter && activeChip === 'all' && !(input?.value || '').trim()) {
            bounds.extend(userCenter);
        }
        map.fitBounds(bounds, { padding: { top: 100, right: 60, bottom: 140, left: 60 }, maxZoom: 13, duration: 700 });
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function syncClear() {
        if (!clear || !input) return;
        clear.hidden = input.value.trim().length === 0;
    }

    function setActiveChip(name) {
        activeChip = name;
        chips.forEach((chip) => {
            const isActive = chip.dataset.mapChip === name;
            chip.classList.toggle('is-active', isActive);
            chip.setAttribute('aria-pressed', String(isActive));
        });
    }

    function requestLocation(onDone) {
        if (!('geolocation' in navigator)) { onDone(false); return; }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                userCenter = [pos.coords.longitude, pos.coords.latitude];
                onDone(true);
            },
            () => onDone(false),
            { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
        );
    }

    function applyNearYou() {
        if (userCenter) {
            map.easeTo({ center: userCenter, zoom: 12.5, duration: 700 });
            renderMarkers();
            return;
        }
        requestLocation((ok) => {
            if (ok) {
                // Add/update a subtle user dot
                if (!window.__userMarker && map) {
                    const dot = document.createElement('div');
                    dot.style.width = '14px';
                    dot.style.height = '14px';
                    dot.style.borderRadius = '999px';
                    dot.style.background = '#007AFF';
                    dot.style.border = '3px solid #fff';
                    dot.style.boxShadow = '0 0 0 6px rgba(0,122,255,0.18)';
                    window.__userMarker = new maplibregl.Marker({ element: dot, anchor: 'center' })
                        .setLngLat(userCenter)
                        .addTo(map);
                }
                map.easeTo({ center: userCenter, zoom: 12.5, duration: 700 });
            }
            renderMarkers();
        });
    }

    // Events
    chips.forEach((chip) => {
        chip.addEventListener('click', () => {
            const name = chip.dataset.mapChip || 'all';
            setActiveChip(name);
            if (name === 'all') {
                applyNearYou();
            } else {
                renderMarkers();
            }
        });
    });

    if (form) {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            renderMarkers();
        });
    }

    if (input) {
        let t = 0;
        input.addEventListener('input', () => {
            syncClear();
            window.clearTimeout(t);
            t = window.setTimeout(() => renderMarkers(), 300);
        });
    }

    if (clear && input) {
        clear.addEventListener('click', () => {
            input.value = '';
            syncClear();
            input.focus({ preventScroll: true });
            renderMarkers();
        });
    }

    function applyAppleLikeStyle() {
        const layers = map.getStyle()?.layers || [];
        const setPaint = (id, prop, value) => { if (map.getLayer(id)) map.setPaintProperty(id, prop, value); };
        const setLayout = (id, prop, value) => { if (map.getLayer(id)) map.setLayoutProperty(id, prop, value); };

        // Base land/water/greens (Apple-like palette)
        layers.forEach((layer) => {
            const id = layer.id || '';
            const type = layer.type;
            const src = (layer['source-layer'] || '').toLowerCase();

            if (type === 'background') {
                setPaint(id, 'background-color', '#F2F1EC');
            }

            if (type === 'fill') {
                if (/water/.test(id) || src.includes('water')) setPaint(id, 'fill-color', '#A8D5F2');
                if (/park|landuse|green|grass|wood|scrub|pitch|golf/.test(id)) {
                    setPaint(id, 'fill-color', '#DCECCB');
                }
                if (/national-park/.test(id)) setPaint(id, 'fill-color', '#CFE3BC');
                if (/building/.test(id)) {
                    setPaint(id, 'fill-color', '#E8E4DE');
                    setPaint(id, 'fill-outline-color', '#D9D5CE');
                }
                if (/land|background/.test(id) && !/water|park|green|building/.test(id)) {
                    // leave defaults mostly; avoid overpainting
                }
            }

            if (type === 'line') {
                if (/water/.test(id)) setPaint(id, 'line-color', '#A8D5F2');
                if (/road|street|motorway|trunk|primary|secondary|tertiary/.test(id)) {
                    if (/case|casing/.test(id)) setPaint(id, 'line-color', '#DDD9D2');
                }
                if ((/motorway|trunk/.test(id)) && !/case|casing/.test(id)) {
                    setPaint(id, 'line-color', '#F7D37A');
                }
                if ((/primary/.test(id)) && !/case|casing/.test(id) && !/link/.test(id)) {
                    setPaint(id, 'line-color', '#FFFFFF');
                }
                if ((/secondary|tertiary|street|minor/.test(id)) && !/case|casing/.test(id)) {
                    setPaint(id, 'line-color', '#FFFFFF');
                }
            }

            if (type === 'symbol') {
                // soften labels a bit (Apple-like subtlety)
                if (layer.layout && layer.layout['text-field']) {
                    setPaint(id, 'text-color', '#5F5F5F');
                    setPaint(id, 'text-halo-color', '#F6F5F1');
                    setPaint(id, 'text-halo-width', 1.1);
                }
            }
        });

        // Specific common streets-v12 layers for better Apple feel
        setPaint('land', 'background-color', '#F2F1EC');
        setPaint('water', 'fill-color', '#A8D5F2');
        setPaint('landuse', 'fill-color', '#EAE8E2');
        setPaint('national-park', 'fill-color', '#D6E8C6');
        setPaint('landcover', 'fill-color', '#DCECCB');
        setPaint('road-motorway-trunk', 'line-color', '#F6CF6A');
        setPaint('road-motorway-trunk-case', 'line-color', '#E6C35D');
        setPaint('road-primary', 'line-color', '#FFFFFF');
        setPaint('road-primary-case', 'line-color', '#DDD9D2');
        setPaint('road-secondary-tertiary', 'line-color', '#FFFFFF');
        setPaint('road-secondary-tertiary-case', 'line-color', '#E2DED7');
        setPaint('road-street', 'line-color', '#FFFFFF');
        setPaint('road-street-case', 'line-color', '#E5E2DB');
        setPaint('road-minor', 'line-color', '#FFFFFF');
        setPaint('road-minor-case', 'line-color', '#E7E4DD');
        setPaint('bridge-motorway-trunk', 'line-color', '#F6CF6A');
        setPaint('bridge-primary', 'line-color', '#FFFFFF');
        setPaint('bridge-secondary-tertiary', 'line-color', '#FFFFFF');
        setPaint('bridge-street-minor', 'line-color', '#FFFFFF');
    }

    // Init
    setActiveChip('all');
    syncClear();
    map.on('load', () => {
        applyAppleLikeStyle();
        // Start by trying to locate user (like Apple "Perto de você")
        applyNearYou();
    });
})();
