/* =========================================================
   Portafolio A.M.M.A — interacciones y animaciones
   ========================================================= */
const root = document.documentElement;
const motion = root.classList.contains('motion');      // false si el sistema pide "reducir movimiento"
const finePointer = matchMedia('(pointer: fine)').matches;

/* ---------- Menú móvil ---------- */
const menuBtn = document.getElementById('menu-btn');
const nav = document.getElementById('nav');
if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => nav.classList.toggle('open'));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
}

/* ---------- Partir títulos en palabras ---------- */
document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    el.innerHTML = el.innerHTML
        .split(/<br\s*\/?>/i)
        .map(line => line.trim().split(/\s+/).filter(Boolean)
            .map(w => `<span class="w"><span style="--i:${i++}">${w}</span></span>`).join(' '))
        .join('<br>');
});

/* ---------- Trazos SVG que se dibujan ---------- */
document.querySelectorAll('.scribble svg, .underline-stroke, .swirl').forEach(svg => {
    svg.classList.add('draw');
    svg.querySelectorAll('path').forEach(p => p.setAttribute('pathLength', '1'));
});

/* ---------- Retraso escalonado en rejillas ---------- */
document.querySelectorAll('.gallery, .videos, .index-grid, .skills, .extras').forEach(grid => {
    [...grid.children].forEach((child, i) => child.style.setProperty('--d', `${(i % 4) * 0.09}s`));
});

/* ---------- Aparición al hacer scroll ---------- */
const animTargets = '.reveal, .fx, [data-split], svg.draw, .hero-vertical, .collage, .bio-photo, .count';
function startReveals() {
    // Los elementos ocultos con clip-path no cuentan como "visibles" para el observador,
    // así que en esos casos se observa a su contenedor.
    const targetsOf = new Map();
    document.querySelectorAll(animTargets).forEach(el => {
        const watch = el.matches('.hero-vertical') ? el.parentElement : el;
        if (!targetsOf.has(watch)) targetsOf.set(watch, []);
        targetsOf.get(watch).push(el);
    });
    const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            targetsOf.get(e.target).forEach(el => {
                el.classList.add('in', 'visible');
                if (el.classList.contains('count')) countUp(el);
            });
            io.unobserve(e.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    targetsOf.forEach((_, watch) => io.observe(watch));
}

/* Contador "15 piezas" que sube desde 0 */
function countUp(el) {
    const m = el.textContent.match(/(\d+)(.*)/);
    if (!m || !motion) return;
    const total = +m[1], rest = m[2], t0 = performance.now(), dur = 1200;
    (function tick(now) {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = String(Math.round(total * (1 - Math.pow(1 - p, 3)))).padStart(2, '0') + rest;
        if (p < 1) requestAnimationFrame(tick);
    })(t0);
}

/* ---------- Intro (1.ª visita) / cortina entre páginas ---------- */
const wipe = document.createElement('div');
wipe.className = 'wipe';

if (!motion) {
    startReveals();
} else if (!sessionStorage.getItem('amma-intro')) {
    sessionStorage.setItem('amma-intro', '1');
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.innerHTML =
        '<div class="intro-logo">' +
        [...'A.M.M.A'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') +
        '</div><div class="intro-row"><span class="mono">Fotografía &amp; producción audiovisual</span>' +
        '<span class="intro-count">000</span></div>';
    document.body.appendChild(intro);
    const counter = intro.querySelector('.intro-count');
    const t0 = performance.now(), dur = 1400;
    (function tick(now) {
        const p = Math.min((now - t0) / dur, 1);
        counter.textContent = String(Math.round(p * 100)).padStart(3, '0');
        if (p < 1) return requestAnimationFrame(tick);
        intro.classList.add('done');
        setTimeout(startReveals, 450);
        setTimeout(() => intro.remove(), 1100);
    })(t0);
} else {
    document.body.appendChild(wipe);
    requestAnimationFrame(() => requestAnimationFrame(() => wipe.classList.add('out')));
    setTimeout(() => { if (wipe.classList.contains('out')) wipe.remove(); }, 1000);
    setTimeout(startReveals, 350);
}

/* Al ir a otra página del portafolio, la cortina lima entra primero */
if (motion) {
    document.addEventListener('click', e => {
        const a = e.target.closest('a');
        if (!a || a.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
        const url = new URL(a.href, location.href);
        if (url.protocol !== location.protocol || url.host !== location.host) return;
        if (!/\.html?$/i.test(url.pathname)) return;
        if (url.pathname === location.pathname) return;          // anclas dentro de la misma página
        e.preventDefault();
        if (!wipe.isConnected) document.body.appendChild(wipe);
        wipe.className = 'wipe enter-start';
        wipe.offsetHeight;                                         // forzar reflow
        wipe.className = 'wipe enter';
        setTimeout(() => { location.href = a.href; }, 560);
    });
    // Al volver con el botón "atrás", quitar la cortina
    addEventListener('pageshow', e => { if (e.persisted) wipe.className = 'wipe out'; });
}

/* ---------- Scroll: progreso, header, parallax, cinta ---------- */
const progress = document.createElement('div');
progress.className = 'progress';
document.body.appendChild(progress);
const header = document.querySelector('header');
const parallax = [...document.querySelectorAll('[data-speed]')];
const marquees = [...document.querySelectorAll('.marquee-track')].map((track, i) => {
    track.innerHTML += track.innerHTML;                            // duplicar para que sea infinita
    return { track, x: 0, dir: track.closest('.marquee').classList.contains('dark') ? 1 : -1 };
});

let lastY = scrollY, velocity = 0;
function frame() {
    const y = scrollY;
    const delta = y - lastY;
    velocity += (delta - velocity) * 0.15;
    lastY = y;

    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    if (header && !(nav && nav.classList.contains('open'))) {
        if (delta > 4 && y > 200) header.classList.add('hide');
        else if (delta < -4 || y < 200) header.classList.remove('hide');
    }

    if (motion) {
        parallax.forEach(el => {
            const r = el.getBoundingClientRect();
            const offset = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.speed);
            el.style.translate = `0 ${offset.toFixed(1)}px`;
        });
        marquees.forEach(m => {
            const half = m.track.scrollWidth / 2;
            m.x += m.dir * (0.6 + Math.min(Math.abs(velocity) * 0.35, 18));
            if (m.x <= -half) m.x += half;
            if (m.x > 0) m.x -= half;
            m.track.style.transform = `translateX(${m.x}px)`;
        });
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- Cursor personalizado ---------- */
if (finePointer && motion) {
    const dot = document.createElement('div');
    const ring = document.createElement('div');
    dot.className = 'cursor';
    ring.className = 'cursor-ring';
    ring.innerHTML = '<span></span>';
    document.body.append(dot, ring);
    root.classList.add('has-cursor', 'cursor-hidden');
    const label = ring.querySelector('span');

    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = `translate(${mx}px, ${my}px)`;
        root.classList.remove('cursor-hidden');
    });
    document.addEventListener('mouseleave', () => root.classList.add('cursor-hidden'));
    (function follow() {
        rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
        ring.style.transform = `translate(${rx}px, ${ry}px)`;
        requestAnimationFrame(follow);
    })();

    document.addEventListener('mouseover', e => {
        const labelled = e.target.closest('[data-cursor]');
        const link = e.target.closest('a, button');
        ring.classList.toggle('label', !!labelled);
        ring.classList.toggle('link', !labelled && !!link);
        if (labelled) label.textContent = labelled.dataset.cursor;
    });

    document.querySelectorAll('[data-zoom] .frame, .project-media').forEach(el => el.dataset.cursor = 'Ver');
    document.querySelectorAll('.video-card').forEach(el => el.dataset.cursor = 'Play');

    /* Inclinación 3D al mover el ratón sobre las fotos de proyectos y videos */
    document.querySelectorAll('.project-media, .video-card .frame').forEach(card => {
        card.addEventListener('mousemove', e => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(900px) rotateY(${px * 6}deg) rotateX(${-py * 6}deg)`;
        });
        card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
}

/* ---------- Visor de imágenes (lightbox) ---------- */
const zoomables = document.querySelectorAll('[data-zoom] img');
if (zoomables.length) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.innerHTML = '<button class="lightbox-close" aria-label="Cerrar">✕</button><img alt=""><p class="mono"></p>';
    document.body.appendChild(box);
    const boxImg = box.querySelector('img');
    const boxCap = box.querySelector('p');

    zoomables.forEach(img => {
        img.addEventListener('click', () => {
            boxImg.src = img.src;
            boxImg.alt = img.alt;
            const title = img.closest('figure')?.querySelector('h3');
            boxCap.textContent = title ? title.textContent : '';
            box.classList.add('open');
        });
    });
    const close = () => box.classList.remove('open');
    box.addEventListener('click', e => { if (e.target !== boxImg) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
