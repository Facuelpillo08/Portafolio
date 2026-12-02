import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Solo teléfonos táctiles (mismo corte que Tailwind md). Desktop y mouse no se tocan.
const PHONE_QUERY = '(max-width: 767.98px)';
const NATIVE_SCROLL_SELECTOR = 'input, textarea, select, [contenteditable="true"], [data-native-scroll]';
const SWIPE_THRESHOLD = 22; // px de arrastre vertical para considerar un gesto
const READING_STEP = 0.8; // en secciones más altas que la pantalla, paradas cada 80% del alto

const isTouchDevice = () =>
  typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

function findPin(el) {
  if (!el) return null;
  return ScrollTrigger.getAll().find((st) => st.vars.pin && st.trigger === el) || null;
}

/**
 * Construye la lista ordenada de paradas (posiciones de scroll) a partir de los
 * ScrollTriggers reales, así siempre coincide con los pins aunque cambie el layout.
 */
function computeStops({ hero, about, projects, skills }) {
  const H = window.innerHeight;
  const max = ScrollTrigger.maxScroll(window);
  const anchors = []; // { y, fill } — fill: rellenar el tramo siguiente con paradas de lectura

  const aboutPin = findPin(about);
  const projectsPin = findPin(projects);
  const skillsPin = findPin(skills);

  if (hero && aboutPin && projectsPin && skillsPin) {
    anchors.push({ y: 0, fill: false });
    anchors.push({ y: hero.offsetHeight, fill: true }); // Sobre mí arriba
    anchors.push({ y: aboutPin.start, fill: false }); // final de Sobre mí, empieza el telón
    anchors.push({ y: projectsPin.start, fill: false }); // Proyectos anclado (tarjeta 1)

    // Una parada por tarjeta, en el momento en que termina de entrar
    const tl = projectsPin.animation;
    const total = tl?.duration?.() || 0;
    if (total > 0) {
      Object.entries(tl.labels || {})
        .filter(([name]) => name.startsWith('step-'))
        .forEach(([, time]) => {
          const progress = Math.min(1, (time + 0.8) / total);
          anchors.push({ y: projectsPin.start + (projectsPin.end - projectsPin.start) * progress, fill: false });
        });
    }

    anchors.push({ y: projectsPin.end, fill: true }); // Habilidades arriba
    anchors.push({ y: skillsPin.start, fill: false }); // final de Habilidades, sube Contacto
    anchors.push({ y: skillsPin.end, fill: true }); // Contacto arriba
    anchors.push({ y: max, fill: false });
  } else {
    anchors.push({ y: 0, fill: true }, { y: max, fill: false });
  }

  anchors.sort((a, b) => a.y - b.y);

  const stops = [];
  anchors.forEach((anchor, i) => {
    stops.push(anchor.y);
    const next = anchors[i + 1];
    if (anchor.fill && next) {
      const gap = next.y - anchor.y;
      const parts = Math.ceil(gap / (H * READING_STEP));
      for (let k = 1; k < parts; k++) stops.push(anchor.y + (gap * k) / parts);
    }
  });

  return stops
    .map((y) => Math.round(Math.min(max, Math.max(0, y))))
    .sort((a, b) => a - b)
    .filter((y, i, arr) => i === 0 || y - arr[i - 1] > 8);
}

/**
 * useMobileSectionSnap - Scroll guiado en teléfonos táctiles.
 *
 * Reemplaza el scroll nativo con momentum (que en un swipe rápido se saltea los pins
 * y desincroniza las animaciones) por una navegación de una parada por gesto:
 * secciones, tramos de lectura en secciones largas y cada tarjeta de Proyectos.
 * El pinch-zoom y los campos de formulario siguen con su comportamiento nativo.
 */
export function useMobileSectionSnap(refs, getLenis) {
  useEffect(() => {
    if (typeof window === 'undefined' || !isTouchDevice()) return;

    const mq = window.matchMedia(PHONE_QUERY);
    let detach = null;

    const attach = () => {
      let startX = 0;
      let startY = 0;
      let consumed = false;
      let multiTouch = false;
      let animating = false; // hay una transición de Lenis en curso
      let lockedUntil = 0; // bloqueo mínimo por reloj: independiente de los fps del dispositivo
      let releaseTimer = null;

      const panels = () => ({
        hero: refs.hero.current,
        about: refs.about.current,
        projects: refs.projects.current,
        skills: refs.skills.current,
      });

      const finish = () => {
        clearTimeout(releaseTimer);
        animating = false;
      };

      const go = (dir) => {
        if (animating || performance.now() < lockedUntil) return;
        const stops = computeStops(panels());
        const lenis = getLenis?.();
        const current = window.scrollY;
        const target = dir > 0
          ? stops.find((y) => y > current + 6)
          : [...stops].reverse().find((y) => y < current - 6);
        if (target === undefined) return;

        const distance = Math.abs(target - current) / window.innerHeight;
        const duration = Math.min(1.25, Math.max(0.75, 0.6 + distance * 0.25));
        animating = true;
        // + margen para absorber la cola del mismo gesto / flicks encadenados
        lockedUntil = performance.now() + duration * 1000 + 150;
        // Red de seguridad por si onComplete no llega (p. ej. scroll interrumpido)
        clearTimeout(releaseTimer);
        releaseTimer = setTimeout(finish, duration * 1000 + 600);

        if (lenis) {
          lenis.scrollTo(target, {
            duration,
            easing: (t) => 1 - Math.pow(1 - t, 3),
            force: true,
            lock: true,
            onComplete: finish,
          });
        } else {
          window.scrollTo({ top: target, behavior: 'smooth' });
        }
      };

      const wantsNative = (e) =>
        e.target instanceof Element &&
        (e.target.closest(NATIVE_SCROLL_SELECTOR) ||
          document.activeElement?.matches?.('input, textarea, select'));

      const onTouchStart = (e) => {
        multiTouch = e.touches.length > 1;
        consumed = false;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      };

      const onTouchMove = (e) => {
        if (multiTouch || e.touches.length > 1) {
          multiTouch = true; // pinch-zoom nativo
          return;
        }
        if (wantsNative(e)) return;
        if (e.cancelable) e.preventDefault();
        if (consumed) return; // una sola parada por gesto, sin importar la velocidad

        const dx = startX - e.touches[0].clientX;
        const dy = startY - e.touches[0].clientY;
        if (Math.abs(dy) > SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
          consumed = true;
          go(dy > 0 ? 1 : -1);
        }
      };

      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });

      return () => {
        clearTimeout(releaseTimer);
        window.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchmove', onTouchMove);
      };
    };

    const sync = () => {
      if (mq.matches && !detach) detach = attach();
      else if (!mq.matches && detach) {
        detach();
        detach = null;
      }
    };

    sync();
    mq.addEventListener('change', sync);

    return () => {
      mq.removeEventListener('change', sync);
      if (detach) detach();
    };
  }, [refs, getLenis]);
}
