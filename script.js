const GITHUB_USERNAME = "frs240";

async function getGifDurationSeconds(gifUrl, fallbackSeconds = 3.0) {
    try {
        const response = await fetch(gifUrl);
        if (!response.ok) return fallbackSeconds;

        const buffer = await response.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let totalHundredths = 0;

        for (let i = 0; i < bytes.length - 7; i++) {
            if (bytes[i] === 0x21 && bytes[i + 1] === 0xF9 && bytes[i + 2] === 0x04) {
                const delay = bytes[i + 4] | (bytes[i + 5] << 8);
                totalHundredths += delay > 0 ? delay : 10;
            }
        }

        return totalHundredths > 0 ? totalHundredths / 100 : fallbackSeconds;
    } catch (error) {
        return fallbackSeconds;
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bootLog = document.getElementById("boot-log");
    const splash = document.getElementById("splash-screen");
    const splashImg = document.querySelector(".splash-character");

    const canAnimate = Boolean(window.gsap) && !prefersReducedMotion;
    const canScroll = canAnimate && Boolean(window.ScrollTrigger);

    // Sembunyikan konten dari awal, supaya tidak terlihat sebentar
    // di balik splash lalu hilang dan muncul lagi
    if (canAnimate) {
        gsap.set(".hero-content > *", { autoAlpha: 0, y: 18 });
    }
    if (canScroll) {
        gsap.set("#about .pixel-badge", { autoAlpha: 0, y: 8 });
    }

    document.querySelectorAll("img[data-fallback]").forEach((img) => {
        img.addEventListener("error", () => {
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = "true";
            img.src = img.dataset.fallback;
        });
    });

    const backgroundVideo = document.getElementById("site-background-video");
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    if (backgroundVideo) {
        if (prefersReducedMotion || saveData) {
            backgroundVideo.pause();
        } else {
            const playAttempt = backgroundVideo.play();
            if (playAttempt && typeof playAttempt.catch === "function") {
                playAttempt.catch(() => {});
            }
        }
    }

    const gifSrc = splashImg ? splashImg.getAttribute("src") : "assets/splash-character.gif";
    const gifDuration = await getGifDurationSeconds(gifSrc, 3.0);
    const totalSplashDelay = gifDuration + 0.5;

    const messages = [
        "CHECKING MEMORY... 64KB OK",
        "LOADING 8-BIT SHADERS...",
        "READY PLAYER 1!"
    ];
    let step = 0;
    const stepIntervalMs = Math.max(450, Math.floor((totalSplashDelay * 1000) / (messages.length + 1)));

    const bootInterval = bootLog ? setInterval(() => {
        if (step < messages.length) {
            bootLog.textContent = messages[step++];
        } else {
            clearInterval(bootInterval);
        }
    }, stepIntervalMs) : null;

    const revealSplash = () => {
        if (!splash) {
            initHeroAnimations();
            return;
        }
        if (!canAnimate) {
            splash.style.display = "none";
            initHeroAnimations();
            return;
        }
        gsap.to(splash, {
            autoAlpha: 0,
            duration: 0.5,
            delay: totalSplashDelay,
            ease: "power2.out",
            // Hero mulai masuk tepat saat splash memudar, tanpa jeda dan tanpa kedip
            onStart: initHeroAnimations,
            onComplete: () => {
                if (bootInterval) clearInterval(bootInterval);
                splash.style.display = "none";
            }
        });
    };
    revealSplash();

    function initHeroAnimations() {
        if (!canAnimate) return;
        gsap.to(".hero-content > *", {
            y: 0,
            autoAlpha: 1,
            duration: 0.55,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "transform,opacity,visibility"
        });
    }

    if (canAnimate && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);

        gsap.utils.toArray(".section-block").forEach((section) => {
            const content = section.querySelector(".container");
            if (!content) return;
            gsap.from(content, {
                y: 20,
                autoAlpha: 0,
                duration: 0.6,
                ease: "power2.out",
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                    trigger: section,
                    start: "top 88%",
                    once: true
                }
            });
        });

        ScrollTrigger.create({
            trigger: "#about",
            start: "top 82%",
            once: true,
            onEnter: () => {
                gsap.to("#about .pixel-badge", {
                    y: 0,
                    autoAlpha: 1,
                    duration: 0.35,
                    stagger: 0.025,
                    ease: "power2.out",
                    clearProps: "transform,opacity,visibility"
                });
            }
        });
    }

    // Arcade HUD Menu
    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");
    const navBackdrop = document.getElementById("nav-backdrop");

    const toggleMenu = (forceState) => {
        if (!menuToggle || !navLinks) return;
        const isOpen = typeof forceState === "boolean" ? forceState : !navLinks.classList.contains("show");
        navLinks.classList.toggle("show", isOpen);
        if (navBackdrop) navBackdrop.classList.toggle("show", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.innerHTML = isOpen ? "[X] CLOSE" : '<span class="hud-dot"></span> [MAP]';
    };

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleMenu();
        });
        if (navBackdrop) {
            navBackdrop.addEventListener("click", () => toggleMenu(false));
        }
        document.querySelectorAll(".nav-btn").forEach((link) => {
            link.addEventListener("click", () => toggleMenu(false));
        });
    }

    // Tab Proyek
    const tabButtons = document.querySelectorAll(".tab-arcade");
    const stagePanels = document.querySelectorAll(".stage-panel");
    tabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            tabButtons.forEach((item) => item.classList.remove("active"));
            stagePanels.forEach((panel) => panel.classList.remove("active"));
            btn.classList.add("active");
            const target = document.getElementById(btn.getAttribute("data-target"));
            if (target) target.classList.add("active");
        });
    });

    // Modal Lightbox Sertifikat (hanya gambar)
    const modal = document.getElementById("retro-modal");
    const modalImg = document.getElementById("modal-img");
    const modalClose = document.getElementById("modal-close");

    const openCertModal = (src) => {
        if (!modal || !modalImg) return;
        modalImg.onerror = () => {
            modalImg.onerror = null;
            modalImg.src = "";
        };
        modalImg.src = src;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    };

    const closeCertModal = () => {
        if (!modal) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        if (modalImg) {
            modalImg.src = "";
        }
    };

    document.querySelectorAll(".trophy-card").forEach((card) => {
        card.addEventListener("click", () => {
            openCertModal(card.dataset.cert);
        });
    });

    if (modalClose) modalClose.addEventListener("click", closeCertModal);
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeCertModal();
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeCertModal();
            toggleMenu(false);
        }
    });

    renderProjectLinks();
    setProjectThumbnails();
    fetchGitHubRepos();
});

async function fetchGitHubRepos() {
    const statusEl = document.getElementById("github-status");
    const gridEl = document.getElementById("github-repo-grid");
    if (!statusEl || !gridEl) return;

    try {
        const response = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=6`);
        if (!response.ok) throw new Error("Gagal mengambil data");
        const repos = await response.json();
        statusEl.textContent = `CONNECTED: ${repos.length} PUBLIC QUESTS LOADED`;

        const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[char]);

        gridEl.innerHTML = repos.map((repo) => `
            <article class="arcade-card github-repo-card">
                <div class="card-body">
                    <h3>${escapeHTML(repo.name.toUpperCase())}</h3>
                    <div class="tech-tags">
                        <span>${escapeHTML(repo.language ? repo.language.toUpperCase() : "CODE")}</span>
                    </div>
                    <div class="card-links">
                        <a href="${escapeHTML(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="btn-chunky btn-small btn-dark">REPO</a>
                    </div>
                </div>
            </article>
        `).join("");
    } catch (error) {
        statusEl.textContent = "ERROR: GITHUB SERVER UNREACHABLE";
    }
}

// Tombol DEMO & CODE untuk card featured, diambil dari data-demo dan data-code.
// Tombol hanya dibuat jika link-nya diisi, jadi CODE otomatis hilang jika data-code kosong.
function renderProjectLinks() {
    document.querySelectorAll(".project-card").forEach((card) => {
        const container = card.querySelector(".card-links");
        if (!container) return;

        const demoUrl = (card.dataset.demo || "").trim();
        const codeUrl = (card.dataset.code || "").trim();

        const createLink = (href, label, variantClass) => {
            const link = document.createElement("a");
            link.href = href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className = `btn-chunky btn-small ${variantClass}`;
            link.textContent = label;
            return link;
        };

        container.innerHTML = "";
        if (demoUrl) container.appendChild(createLink(demoUrl, "DEMO", "btn-primary"));
        if (codeUrl) container.appendChild(createLink(codeUrl, "CODE", "btn-dark"));
    });
}

// Thumbnail otomatis card featured: screenshot dari halaman data-demo lewat Microlink.
// Jika data-thumb diisi, gambar manual itu yang dipakai.
// Jika screenshot gagal dimuat, data-placeholder yang tampil dan penyebabnya dicatat di console.
const SNAPSHOT_API = "https://api.microlink.io/";

function setProjectThumbnails() {
    document.querySelectorAll(".project-card").forEach((card) => {
        const img = card.querySelector("img[data-auto-shot]");
        if (!img) return;

        const placeholder = img.dataset.placeholder || "";
        const manualThumb = (card.dataset.thumb || "").trim();
        const demoUrl = (card.dataset.demo || "").trim();

        const showPlaceholder = () => {
            img.onerror = null; // hindari loop jika placeholder juga gagal
            if (placeholder) img.src = placeholder;
        };

        if (manualThumb) {
            img.onerror = () => {
                console.warn(`[thumbnail] Gambar manual gagal dimuat: ${manualThumb}`);
                showPlaceholder();
            };
            img.src = manualThumb;
            return;
        }

        if (!demoUrl) {
            showPlaceholder();
            return;
        }

        const params = new URLSearchParams({
            url: demoUrl,
            screenshot: "true",
            embed: "screenshot.url",
            "screenshot.type": "jpeg",
            "viewport.width": "1280",
            "viewport.height": "800"
        });

        img.onerror = () => {
            console.warn(
                `[thumbnail] Screenshot gagal untuk ${demoUrl}. ` +
                `Cek apakah situs bisa diakses publik, atau batas harian Microlink (25/hari) sudah habis.`
            );
            showPlaceholder();
        };
        img.src = `${SNAPSHOT_API}?${params.toString()}`;
    });
}