import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Solo teléfonos táctiles (mismo corte que Tailwind md). Desktop y mouse no se tocan.
const PHONE_QUERY = '(max-width: 767.98px)';
const NATIVE_SCROLL_SELECTOR = 'input, textarea, select, [contenteditable="true"], [data-native-scroll]';
const DRAG_START = 6; // px antes de considerar que el dedo está arrastrando (no un tap)
const VELOCITY_WINDOW = 100; // ms de historial para medir la velocidad del flick
const INERTIA_TIME = 340; // ms: cuánto "vuela" el scroll tras soltar (distancia = velocidad · tiempo)
const MAGNET = 0.14; // fracción del alto: si la inercia termina cerca de un límite, se acomoda en él
const MAX_TRAVEL = 1.5; // un gesto recorre como mucho ~1,5 pantallas: las secciones largas tampoco se saltean

const isTouchDevice = () =>
  typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function findPin(el) {
  if (!el) return null;
  return ScrollTrigger.getAll().find((st) => st.vars.pin && st.trigger === el) || null;
}

/**
 * Límites que un gesto no puede cruzar de largo: inicio de cada sección,
 * el anclaje de Proyectos y cada una de sus tarjetas. Se leen de los
 * ScrollTriggers reales para coincidir siempre con los pins.
 */
function computeBoundaries({ hero, about, projects, skills }) {
  const max = ScrollTrigger.maxScroll(window);
  const ys = [0, max];

  const projectsPin = findPin(projects);
  const skillsPin = findPin(skills);

  if (hero) ys.push(hero.offsetHeight); // Sobre mí
  if (about && !projectsPin) ys.push(about.offsetTop + about.offsetHeight);

  if (projectsPin) {
    ys.push(projectsPin.start, projectsPin.end); // Proyectos anclado / Habilidades arriba
    const tl = projectsPin.animation;
    const total = tl?.duration?.() || 0;
    if (total > 0) {
      Object.entries(tl.labels || {})
        .filter(([name]) => name.startsWith('step-'))
        .forEach(([, time]) => {
          const progress = Math.min(1, (time + 0.8) / total); // tarjeta terminó de entrar
          ys.push(projectsPin.start + (projectsPin.end - projectsPin.start) * progress);
        });
    }
  }
  if (skillsPin) ys.push(skillsPin.end); // Contacto arriba

  return ys
    .map((y) => Math.round(Math.min(max, Math.max(0, y))))
    .sort((a, b) => a - b)
    .filter((y, i, arr) => i === 0 || y - arr[i - 1] > 8);
}

/**
 * useMobileTouchScroll - Scroll táctil libre con tope por sección.
 *
 * El contenido sigue al dedo 1:1 y conserva la inercia del flick, pero un mismo gesto
 * no puede pasar de largo el siguiente límite (sección, anclaje de Proyectos o tarjeta)
 * ni recorrer más de ~1 pantalla, así las secciones largas tampoco se saltean.
 * Así un swipe rápido no se saltea secciones enteras ni desincroniza los pins.
 * El pinch-zoom y los campos de formulario mantienen su comportamiento nativo.
 */
export function useMobileTouchScroll(refs, getLenis) {
  useEffect(() => {
    if (typeof window === 'undefined' || !isTouchDevice()) return;

    const mq = window.matchMedia(PHONE_QUERY);
    let detach = null;

    const attach = () => {
      let tracking = false; // gesto de un dedo en curso que manejamos nosotros
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let startScroll = 0;
      let minY = 0; // límites permitidos para este gesto
      let maxY = 0;
      let minIsBoundary = false;
      let maxIsBoundary = false;
      let samples = []; // [{ t, y }] para medir velocidad

      const panels = () => ({
        hero: refs.hero.current,
        about: refs.about.current,
        projects: refs.projects.current,
        skills: refs.skills.current,
      });

      const setScroll = (y) => {
        const lenis = getLenis?.();
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      };

      const animateScroll = (y, duration) => {
        const lenis = getLenis?.();
        if (lenis) lenis.scrollTo(y, { duration, easing: easeOutCubic, force: true });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      };

      const wantsNative = (target) =>
        (target instanceof Element && target.closest(NATIVE_SCROLL_SELECTOR)) ||
        document.activeElement?.matches?.('input, textarea, select');

      const onTouchStart = (e) => {
        if (e.touches.length > 1 || wantsNative(e.target)) {
          tracking = false; // pinch-zoom o formulario: comportamiento nativo
          return;
        }
        // Tocar la pantalla frena la inercia en curso, como en el scroll nativo
        const lenis = getLenis?.();
        if (lenis?.isScrolling) setScroll(lenis.animatedScroll);

        tracking = true;
        dragging = false;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startScroll = window.scrollY;
        samples = [{ t: e.timeStamp, y: startY }];

        // Tope del gesto: el límite anterior y el siguiente respecto de donde empezó
        const boundaries = computeBoundaries(panels());
        const prev = [...boundaries].reverse().find((b) => b < startScroll - 2);
        const next = boundaries.find((b) => b > startScroll + 2);
        const reach = window.innerHeight * MAX_TRAVEL;
        const lower = prev ?? 0;
        const upper = next ?? ScrollTrigger.maxScroll(window);
        // Si el límite queda apenas más allá del tope de recorrido, se lo incluye (evita gestos de pocos px)
        const slack = window.innerHeight * MAGNET;
        minIsBoundary = startScroll - lower <= reach + slack;
        maxIsBoundary = upper - startScroll <= reach + slack;
        minY = minIsBoundary ? lower : startScroll - reach;
        maxY = maxIsBoundary ? upper : startScroll + reach;
      };

      const onTouchMove = (e) => {
        if (!tracking) return;
        if (e.touches.length > 1) {
          tracking = false; // se sumó un segundo dedo: dejar el pinch-zoom nativo
          return;
        }
        const x = e.touches[0].clientX;
        const y = e.touches[0].clientY;

        if (!dragging) {
          const dx = Math.abs(x - startX);
          const dy = Math.abs(y - startY);
          if (dx < DRAG_START && dy < DRAG_START) return;
          if (dx > dy) {
            tracking = false; // gesto horizontal: no es nuestro
            return;
          }
          dragging = true;
        }

        if (e.cancelable) e.preventDefault();
        samples.push({ t: e.timeStamp, y });
        while (samples.length > 2 && e.timeStamp - samples[0].t > VELOCITY_WINDOW) samples.shift();

        const target = startScroll + (startY - y);
        setScroll(Math.min(maxY, Math.max(minY, target)));
      };

      const onTouchEnd = (e) => {
        if (!tracking || !dragging) {
          tracking = false;
          return;
        }
        tracking = false;
        dragging = false;

        const H = window.innerHeight;
        const current = window.scrollY;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = Math.max(1, (e.timeStamp || last.t) - first.t);
        // Si el dedo quedó quieto antes de soltar, no hay inercia
        const idle = e.timeStamp && e.timeStamp - last.t > 80;
        const velocity = idle ? 0 : (first.y - last.y) / dt; // px/ms, positivo = bajar

        let target = Math.min(maxY, Math.max(minY, current + velocity * INERTIA_TIME));

        // Imán suave solo hacia adelante: si el flick casi llega al próximo límite
        // (anclaje de Proyectos, tarjeta, sección), se acomoda en él en vez de quedar a medias
        const travel = current - startScroll;
        if (travel > 0 && maxIsBoundary && maxY - target < H * MAGNET) target = maxY;
        else if (travel < 0 && minIsBoundary && target - minY < H * MAGNET) target = minY;

        const distance = Math.abs(target - current);
        if (distance < 1) return;
        // La inercia arranca a la misma velocidad que traía el dedo (easeOutCubic: v0 = 3·d/t),
        // así no se siente un "freno" al soltar. Sin velocidad (solo imán) usa una duración corta.
        const speed = Math.abs(velocity) * 1000; // px/s
        const duration = speed > 50
          ? Math.min(1.0, Math.max(0.3, (3 * distance) / speed))
          : Math.min(0.45, Math.max(0.25, distance / H));
        animateScroll(target, duration);
      };

      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });

      return () => {
        window.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('touchcancel', onTouchEnd);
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
