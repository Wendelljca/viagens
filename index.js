/*
 * Interaction thesis
 * ------------------
 * Premium, editorial travel motion: the hero settles into place, sections rise
 * into view with a soft deceleration, cards lift and their photography zooms
 * slightly on hover/focus, and the hero/landscape images drift with the scroll.
 * Motion uses a 5-step duration palette (300ms to 1s), decelerating easing
 * (power2/power3), and transform/opacity only.
 *
 * Allowed patterns (pre-existing in Reference/WEBSITE.png, preserved as-is):
 * four tour cards, three footer link groups, glass rating pills, rounded 32px
 * cards and the gradient-clipped CTA label.
 *
 * One page, two compositions: below 1024px the same markup becomes the mobile
 * layout, which adds a sticky translucent header, a menu panel and a swipe rail
 * with a progress meter. Those pieces exist only there; on desktop the menu
 * button stays as inert as the original icon.
 */
(() => {
    const header = document.querySelector(".navbar");
    const toggle = document.querySelector(".navbar-button");
    const panel = document.getElementById("menu-panel");
    const rail = document.querySelector(".cards");
    const railMeter = document.querySelector(".rail-meter");
    const railFill = document.querySelector("[data-rail-fill]");

    const mobile = window.matchMedia("(max-width: 1023px)");

    /* ---------------------------------------------------------------------
       Menu: open/close, Escape, outside click, focus return
       --------------------------------------------------------------------- */
    const isOpen = () => !!toggle && toggle.getAttribute("aria-expanded") === "true";

    const setMenu = (open) => {
        if (!toggle || !panel || !header) return;

        const label = (key, fallback) => (
            window.TravelI18n ? window.TravelI18n.t(key) : fallback
        );

        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? label("nav.close", "Fechar menu") : label("nav.open", "Abrir menu"));
        header.classList.toggle("is-menu-open", open);

        if (open) {
            requestAnimationFrame(() => {
                const first = panel.querySelector("a");
                if (first) first.focus({ preventScroll: true });
            });
        }
    };

    if (toggle && panel && header) {
        toggle.addEventListener("click", () => {
            if (!mobile.matches) return;
            setMenu(!isOpen());
        });

        panel.addEventListener("click", (event) => {
            if (event.target.closest("a")) setMenu(false);
        });

        document.addEventListener("click", (event) => {
            if (!isOpen()) return;
            if (!header.contains(event.target)) setMenu(false);
        });

        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || !isOpen()) return;
            setMenu(false);
            toggle.focus();
        });
    }

    /* On desktop the button is decorative, exactly as it was before the merge:
       out of the tab order and out of the accessibility tree. */
    const syncToggle = () => {
        if (!toggle) return;

        if (mobile.matches) {
            toggle.removeAttribute("aria-hidden");
            toggle.removeAttribute("tabindex");
        } else {
            setMenu(false);
            toggle.setAttribute("aria-hidden", "true");
            toggle.setAttribute("tabindex", "-1");
        }
    };

    if (mobile.addEventListener) {
        mobile.addEventListener("change", syncToggle);
    } else if (mobile.addListener) {
        mobile.addListener(syncToggle);
    }

    syncToggle();

    /* The engine re-applies the static label; keep it in sync with the menu
       state when the language changes while the panel is open. */
    if (window.TravelI18n) {
        window.TravelI18n.onChange(() => {
            if (!toggle) return;
            toggle.setAttribute(
                "aria-label",
                window.TravelI18n.t(isOpen() ? "nav.close" : "nav.open")
            );
        });
    }

    /* ---------------------------------------------------------------------
       Header: hairline only once the page has moved
       --------------------------------------------------------------------- */
    if (header) {
        let scrolled = false;

        const syncHeader = () => {
            const next = window.scrollY > 8;
            if (next === scrolled) return;
            scrolled = next;
            header.classList.toggle("is-scrolled", next);
        };

        window.addEventListener("scroll", syncHeader, { passive: true });
        syncHeader();
    }

    /* ---------------------------------------------------------------------
       Tour rail: progress meter
       --------------------------------------------------------------------- */
    const syncRail = () => {
        if (!rail || !railMeter || !railFill) return;

        const track = railMeter.clientWidth;
        const maxScroll = rail.scrollWidth - rail.clientWidth;
        const ratio = maxScroll > 0 ? rail.scrollLeft / maxScroll : 0;
        const thumb = Math.min(1, Math.max(0.16, rail.clientWidth / rail.scrollWidth));

        railFill.style.width = `${thumb * track}px`;
        railFill.style.transform = `translateX(${ratio * (1 - thumb) * track}px)`;
    };

    if (rail && railMeter && railFill) {
        let queued = false;

        const requestSync = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                syncRail();
            });
        };

        rail.addEventListener("scroll", requestSync, { passive: true });
        window.addEventListener("resize", requestSync, { passive: true });

        if ("ResizeObserver" in window) {
            new ResizeObserver(requestSync).observe(rail);
        }

        syncRail();
    }

    if (!window.gsap || !window.ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
        const D = {
            micro: 0.3,
            quick: 0.45,
            standard: 0.6,
            reveal: 0.8,
            hero: 1
        };

        const EASE = {
            enter: "power3.out",
            hover: "power2.out"
        };

        /* fromTo with explicit end values: a ScrollTrigger refresh can never
           bake the start state in as the destination. */
        const reveal = (trigger, targets, vars = {}) => {
            const { y = 36, stagger = 0.1 } = vars;

            gsap.fromTo(targets,
                { y, autoAlpha: 0 },
                {
                    y: 0,
                    autoAlpha: 1,
                    duration: D.reveal,
                    ease: EASE.enter,
                    stagger,
                    scrollTrigger: {
                        trigger,
                        start: "top 85%",
                        once: true
                    }
                });
        };

        /* Hero entrance */
        const hero = gsap.timeline({
            defaults: { ease: EASE.enter }
        });

        const rise = (target, fromY, duration, position, fromScale) => {
            const from = { y: fromY, autoAlpha: 0 };
            if (fromScale) from.scale = fromScale;

            hero.fromTo(target, from, {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration
            }, position);
        };

        rise(".navbar-logo", -16, D.standard, 0);
        rise(".nav-link", -10, D.quick, 0.08);
        rise(".navbar-button", 0, D.quick, 0.24, 0.85);
        rise(".main-title", 40, D.hero, 0.28);
        rise(".main-subtitle", 26, D.reveal, 0.46);
        rise(".main-section .main-cta", 22, D.standard, 0.62);
        rise(".carousel-btn", 16, D.standard, 0.74);

        /* Scroll reveals */
        reveal(".diferenciais", [".diferenciais-titulo", ".diferenciais-paragrafo"], {
            stagger: 0.1
        });
        reveal(".diferenciais-itens", ".diferencial", {
            y: 28,
            stagger: 0.08
        });
        reveal(".tour", ".tour-titulo");
        reveal(".cards", ".card", {
            y: 44,
            stagger: 0.1
        });
        reveal(".tour-butao", ".see-all-btn", {
            y: 18
        });
        reveal(".aproveite", ".aproveite-texto > *", {
            y: 32,
            stagger: 0.1
        });
        reveal(".blog", [".blog-titulo", ".blog-paragrafo", ".blog-btn"], {
            y: 28,
            stagger: 0.1
        });
        reveal(".feed", [".feed-principal", ".feed-card"], {
            y: 40,
            stagger: 0.1
        });
        reveal(".viagem-incrivel", [".viagem-incrivel-titulo", ".viagem-incrivel .main-cta"], {
            y: 32,
            stagger: 0.12
        });
        reveal(".footer", [".footer-logo", ".footer-grupo", ".footer-divisor", ".footer-copyright"], {
            y: 18,
            stagger: 0.07
        });

        /* Light parallax */
        gsap.fromTo(".main-background img", {
            yPercent: -4,
            scale: 1.08
        }, {
            yPercent: 4,
            ease: "none",
            scrollTrigger: {
                trigger: ".main-section",
                start: "top top",
                end: "bottom top",
                scrub: 0.6
            }
        });

        gsap.fromTo(".aproveite-img", {
            yPercent: -3,
            scale: 1.06
        }, {
            yPercent: 3,
            ease: "none",
            scrollTrigger: {
                trigger: ".aproveite",
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6
            }
        });
    });

    /* Hover is a pointer-only enhancement: on a phone it would fire on tap and
       fight the scroll rail. */
    mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
        const D = {
            micro: 0.3,
            quick: 0.45
        };

        const EASE = {
            hover: "power2.out"
        };

        const hoverCard = (selector, lift) => {
            document.querySelectorAll(selector).forEach((element) => {
                const image = element.querySelector(".tour-img, .feed-imagem > img");
                const arrow = element.querySelector(".botao img, .feed-direita img");

                const enter = () => {
                    gsap.to(element, {
                        y: lift,
                        duration: D.micro,
                        ease: EASE.hover,
                        overwrite: "auto"
                    });

                    if (image) {
                        gsap.to(image, {
                            scale: 1.05,
                            duration: D.quick,
                            ease: EASE.hover,
                            overwrite: "auto"
                        });
                    }

                    if (arrow) {
                        gsap.to(arrow, {
                            x: 4,
                            duration: D.micro,
                            ease: EASE.hover,
                            overwrite: "auto"
                        });
                    }
                };

                const leave = () => {
                    if (element === document.activeElement) return;

                    gsap.to(element, {
                        y: 0,
                        duration: D.quick,
                        ease: EASE.hover,
                        overwrite: "auto"
                    });

                    if (image) {
                        gsap.to(image, {
                            scale: 1,
                            duration: D.quick,
                            ease: EASE.hover,
                            overwrite: "auto"
                        });
                    }

                    if (arrow) {
                        gsap.to(arrow, {
                            x: 0,
                            duration: D.micro,
                            ease: EASE.hover,
                            overwrite: "auto"
                        });
                    }
                };

                element.addEventListener("mouseenter", enter);
                element.addEventListener("mouseleave", leave);
                element.addEventListener("focus", enter);
                element.addEventListener("blur", leave);
            });
        };

        hoverCard(".card", -8);
        hoverCard(".feed-principal, .feed-card", -6);

        /* Button hover */
        document.querySelectorAll(".main-cta, .see-all-btn, .blog-btn").forEach((button) => {
            button.addEventListener("mouseenter", () => {
                gsap.to(button, {
                    scale: 1.03,
                    duration: D.micro,
                    ease: EASE.hover,
                    overwrite: "auto"
                });
            });

            button.addEventListener("mouseleave", () => {
                gsap.to(button, {
                    scale: 1,
                    duration: D.quick,
                    ease: EASE.hover,
                    overwrite: "auto"
                });
            });
        });

        /* Carousel controls */
        document.querySelectorAll(".carousel-btn").forEach((button) => {
            button.addEventListener("mouseenter", () => {
                gsap.to(button, {
                    scale: 1.06,
                    duration: D.micro,
                    ease: EASE.hover,
                    overwrite: "auto"
                });
            });

            button.addEventListener("mouseleave", () => {
                gsap.to(button, {
                    scale: 1,
                    duration: D.quick,
                    ease: EASE.hover,
                    overwrite: "auto"
                });
            });
        });
    });

    const refresh = () => ScrollTrigger.refresh();

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(refresh);
    }

    window.addEventListener("load", refresh);
})();
