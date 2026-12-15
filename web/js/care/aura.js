// Magical live background for the Diagnosia workspace: smooth chromatic Hero orbs,
// silk aurora wave curtains, synaptic bokeh particles, and subtle film grain.
// Respects prefers-reduced-motion, visibility changes, and the topbar pause toggle.
import { h } from './ui.js';
import { icon } from './icons.js';

const MOTION_KEY = 'diagnosia-motion';

function motionPreference() {
    try {
        return window.localStorage.getItem(MOTION_KEY);
    } catch {
        return null;
    }
}

function saveMotionPreference(paused) {
    try {
        window.localStorage.setItem(MOTION_KEY, paused ? 'paused' : 'play');
    } catch { /* ignore private-browsing storage block */ }
}

export function initWorkspaceAura() {
    const app = document.querySelector('.app');
    if (!app || document.querySelector('.care-aurora')) return;

    const canvas = h('canvas', { class: 'care-aura-canvas' });
    const orb1 = h('div', { class: 'care-orb orb-1' });
    const orb2 = h('div', { class: 'care-orb orb-2' });
    const orb3 = h('div', { class: 'care-orb orb-3' });
    const orbCursor = h('div', { class: 'care-orb orb-cursor' });
    const grain = h('div', { class: 'care-grain' });

    const layer = h('div', { class: 'care-aurora', 'aria-hidden': 'true' },
        orb1, orb2, orb3, orbCursor, canvas, grain);
    app.prepend(layer);

    const ctx = canvas.getContext('2d', { alpha: true });
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
        x: width * 0.35,
        y: height * 0.35,
        tx: width * 0.35,
        ty: height * 0.35,
        active: false,
        opacity: 0.18,
        targetOpacity: 0.18,
        pulse: 1,
    };

    const orbState = {
        o1: { x: width * 0.22, y: height * 0.26 },
        o2: { x: width * 0.78, y: height * 0.68 },
        o3: { x: width * 0.52, y: height * 0.44 },
    };

    // 44 gentle synaptic dust particles spanning edges softly.
    const PARTICLE_COUNT = 44;
    const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        const seed = (i + 1) * 1.6180339;
        return {
            x: ((seed * 37.3) % 1) * width,
            y: ((seed * 73.9) % 1) * height,
            vx: (((seed * 19.7) % 1) - 0.5) * 0.28,
            vy: -0.10 - ((seed * 11.3) % 0.22),
            radius: 1.1 + ((seed * 5.1) % 2.1),
            hue: i % 4,
            phase: seed * 6.28,
        };
    });

    function resize() {
        width = window.innerWidth || 1280;
        height = window.innerHeight || 800;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    window.addEventListener('pointermove', (event) => {
        pointer.tx = event.clientX;
        pointer.ty = event.clientY;
        pointer.active = true;
        pointer.targetOpacity = 0.85;
    }, { passive: true });

    window.addEventListener('pointerdown', () => {
        pointer.pulse = 1.32;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        pointer.active = false;
        pointer.targetOpacity = 0.18;
    }, { passive: true });

    const DARK_PALETTE = [
        [255, 116, 72],   // warm coral
        [255, 56, 100],   // sunset crimson
        [234, 57, 184],   // electric magenta
        [114, 88, 255],   // indigo violet
    ];
    const LIGHT_PALETTE = [
        [255, 104, 68],
        [226, 44, 98],
        [204, 48, 166],
        [98, 72, 236],
    ];

    function drawRibbons(t, isDark) {
        if (!ctx) return;
        const ribbons = [
            { yBase: height * 0.28, amp: 58, freq: 0.0022, speed: 0.34, phase: 0.0, c1: 'rgba(255, 116, 72,', c2: 'rgba(234, 57, 184,', alpha: isDark ? 0.095 : 0.022 },
            { yBase: height * 0.56, amp: 72, freq: 0.0017, speed: -0.26, phase: 2.1, c1: 'rgba(255, 56, 100,', c2: 'rgba(98, 72, 255,', alpha: isDark ? 0.085 : 0.018 },
            { yBase: height * 0.78, amp: 52, freq: 0.0026, speed: 0.21, phase: 4.2, c1: 'rgba(234, 57, 184,', c2: 'rgba(98, 72, 255,', alpha: isDark ? 0.075 : 0.014 },
        ];

        for (const ribbon of ribbons) {
            const grad = ctx.createLinearGradient(0, ribbon.yBase - 120, width, ribbon.yBase + 160);
            grad.addColorStop(0, `${ribbon.c1} 0)`);
            grad.addColorStop(0.28, `${ribbon.c1} ${ribbon.alpha})`);
            grad.addColorStop(0.72, `${ribbon.c2} ${ribbon.alpha})`);
            grad.addColorStop(1, `${ribbon.c2} 0)`);

            ctx.beginPath();
            ctx.moveTo(0, height);
            const step = Math.max(48, Math.round(width / 22));
            for (let x = 0; x <= width + step; x += step) {
                const wave1 = Math.sin(x * ribbon.freq + t * ribbon.speed + ribbon.phase) * ribbon.amp;
                const wave2 = Math.cos(x * ribbon.freq * 1.65 - t * ribbon.speed * 0.7 + ribbon.phase) * (ribbon.amp * 0.45);
                const ptrDist = Math.abs(x - pointer.x);
                const ptrLift = pointer.active && ptrDist < 240 ? Math.cos((ptrDist / 240) * Math.PI * 0.5) * 18 : 0;
                ctx.lineTo(x, ribbon.yBase + wave1 + wave2 - ptrLift);
            }
            ctx.lineTo(width, height);
            ctx.closePath();
            ctx.fillStyle = grad;
            ctx.fill();
        }
    }

    function drawParticles(t, isDark) {
        if (!ctx) return;
        const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
        const linkRange = 135;

        for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            p.x += p.vx + Math.sin(t * 0.45 + p.phase) * 0.14;
            p.y += p.vy;

            // Gentle swirl near cursor without snapping.
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (pointer.active && distSq > 4 && distSq < 26000) {
                const dist = Math.sqrt(distSq);
                const push = ((160 - dist) / 160) * 0.32;
                p.x += (dx / dist) * push;
                p.y += (dy / dist) * push;
            }

            if (p.y < -20) {
                p.y = height + 20;
                p.x = ((p.x + width * 0.37) % width);
            }
            if (p.x < -20) p.x = width + 20;
            if (p.x > width + 20) p.x = -20;

            const twinkle = 0.48 + 0.52 * Math.sin(t * 1.15 + p.phase);
            const [r, g, b] = palette[p.hue];
            const alpha = (isDark ? 0.56 : 0.20) * twinkle;

            const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 5.5);
            halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
            halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 5.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = isDark
                ? `rgba(255, 244, 248, ${(alpha * 1.15).toFixed(3)})`
                : `rgba(${r}, ${g}, ${b}, ${(alpha * 1.1).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 0.8, 0, Math.PI * 2);
            ctx.fill();

            // Fine synaptic filaments between nearby particles illuminated near cursor.
            if (pointer.active && distSq < 48000) {
                for (let j = i + 1; j < particles.length; j += 1) {
                    const q = particles[j];
                    const ldx = p.x - q.x;
                    const ldy = p.y - q.y;
                    const ldSq = ldx * ldx + ldy * ldy;
                    if (ldSq < linkRange * linkRange) {
                        const lineAlpha = (1 - Math.sqrt(ldSq) / linkRange) * (isDark ? 0.16 : 0.12);
                        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${lineAlpha.toFixed(3)})`;
                        ctx.lineWidth = 0.85;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(q.x, q.y);
                        ctx.stroke();
                    }
                }
            }
        }
    }

    const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const saved = motionPreference();
    let paused = saved ? saved === 'paused' : reducedMotion;
    let rafId = 0;
    let originTime = 0;

    function render(now) {
        if (!originTime) originTime = now;
        const t = (now - originTime) * 0.001;

        pointer.x += (pointer.tx - pointer.x) * 0.075;
        pointer.y += (pointer.ty - pointer.y) * 0.075;
        pointer.pulse += (1 - pointer.pulse) * 0.08;
        pointer.opacity += (pointer.targetOpacity - pointer.opacity) * 0.06;

        const mobile = width <= 768;
        const r1 = mobile ? 200 : 310;
        const r2 = mobile ? 185 : 285;
        const r3 = mobile ? 155 : 240;
        const rC = mobile ? 160 : 250;

        const base1X = width * (0.24 + 0.24 * Math.sin(t * 0.26) + 0.10 * Math.cos(t * 0.14 + 1.1));
        const base1Y = height * (0.28 + 0.20 * Math.cos(t * 0.23) + 0.09 * Math.sin(t * 0.12 + 2.0));
        const base2X = width * (0.76 - 0.22 * Math.cos(t * 0.22) - 0.10 * Math.sin(t * 0.13 + 0.7));
        const base2Y = height * (0.72 - 0.20 * Math.sin(t * 0.25) - 0.09 * Math.cos(t * 0.15 + 1.4));
        const base3X = width * (0.50 + 0.20 * Math.sin(t * 0.18 + 2.2));
        const base3Y = height * (0.48 + 0.18 * Math.cos(t * 0.21 + 1.6));

        const pull = pointer.active ? 0.18 : 0.04;
        orbState.o1.x += (base1X + (pointer.x - base1X) * pull - orbState.o1.x) * 0.045;
        orbState.o1.y += (base1Y + (pointer.y - base1Y) * pull - orbState.o1.y) * 0.045;
        orbState.o2.x += (base2X + (pointer.x - base2X) * pull * 0.85 - orbState.o2.x) * 0.045;
        orbState.o2.y += (base2Y + (pointer.y - base2Y) * pull * 0.85 - orbState.o2.y) * 0.045;
        orbState.o3.x += (base3X + (pointer.x - base3X) * pull * 0.65 - orbState.o3.x) * 0.04;
        orbState.o3.y += (base3Y + (pointer.y - base3Y) * pull * 0.65 - orbState.o3.y) * 0.04;

        const s1 = (1 + 0.12 * Math.sin(t * 0.42)).toFixed(3);
        const s2 = (1.04 + 0.13 * Math.cos(t * 0.36)).toFixed(3);
        const s3 = (0.96 + 0.14 * Math.sin(t * 0.48 + 1)).toFixed(3);

        orb1.style.transform = `translate3d(${(orbState.o1.x - r1).toFixed(1)}px, ${(orbState.o1.y - r1).toFixed(1)}px, 0) scale(${s1}) rotate(${((t * 6) % 360).toFixed(1)}deg)`;
        orb2.style.transform = `translate3d(${(orbState.o2.x - r2).toFixed(1)}px, ${(orbState.o2.y - r2).toFixed(1)}px, 0) scale(${s2}) rotate(${((-t * 5) % 360).toFixed(1)}deg)`;
        orb3.style.transform = `translate3d(${(orbState.o3.x - r3).toFixed(1)}px, ${(orbState.o3.y - r3).toFixed(1)}px, 0) scale(${s3})`;
        orbCursor.style.transform = `translate3d(${(pointer.x - rC).toFixed(1)}px, ${(pointer.y - rC).toFixed(1)}px, 0) scale(${pointer.pulse.toFixed(3)})`;
        const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
        orbCursor.style.opacity = (isDark ? pointer.opacity : pointer.opacity * 0.22).toFixed(3);

        if (ctx) {
            ctx.clearRect(0, 0, width, height);
            drawRibbons(t, isDark);
            if (isDark) {
                drawParticles(t, true);
            }
        }

        if (!paused && !document.hidden) {
            rafId = requestAnimationFrame(render);
        } else {
            rafId = 0;
        }
    }

    const motionBtn = document.getElementById('motion-toggle');
    function syncMotionButton() {
        if (!motionBtn) return;
        motionBtn.classList.toggle('is-paused', paused);
        motionBtn.setAttribute('aria-pressed', String(paused));
        const label = paused ? 'Play background motion' : 'Pause background motion';
        motionBtn.setAttribute('aria-label', label);
        motionBtn.title = label;
        if (!motionBtn.firstChild) {
            motionBtn.append(icon('spark', 'nav-icon'));
        }
    }

    if (motionBtn) {
        motionBtn.addEventListener('click', () => {
            paused = !paused;
            saveMotionPreference(paused);
            syncMotionButton();
            if (!paused && !rafId) {
                rafId = requestAnimationFrame(render);
            }
        });
        syncMotionButton();
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !paused && !rafId) {
            rafId = requestAnimationFrame(render);
        }
    });

    rafId = requestAnimationFrame(render);
}
