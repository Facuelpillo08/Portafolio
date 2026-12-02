import { useEffect, useRef } from 'react';
import { ArrowUpRight, Sparkles, User, Activity, Layers, FileText } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function About() {
  const sectionRef = useRef(null);
  const headerRef = useRef(null);
  const textColRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const ctx = gsap.context(() => {
      // 1. Revelado del encabezado con desvanecido y subida suave
      if (headerRef.current) {
        gsap.fromTo(
          headerRef.current.children,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: headerRef.current,
              start: 'top 85%',
              toggleActions: 'play none none none',
            }
          }
        );
      }

      // 2. Revelado suave y progresivo de los párrafos del manifiesto
      if (textColRef.current) {
        gsap.fromTo(
          textColRef.current.children,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.15,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: textColRef.current,
              start: 'top 82%',
              toggleActions: 'play none none none',
            }
          }
        );
      }

      // 3. Entrada cinematográfica de la tarjeta de perfil
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 40, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: cardRef.current,
              start: 'top 85%',
              toggleActions: 'play none none none',
            }
          }
        );
      }

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="sobre-mi"
      ref={sectionRef}
      aria-labelledby="about-title"
      className="relative bg-[#0c0c10] text-stone-100 pt-20 pb-[calc(9rem+env(safe-area-inset-bottom))] md:py-32 overflow-hidden"
    >
      {/* Luz ambiental sutil y envolvente */}
      <div
        className="absolute top-1/4 -left-20 w-[550px] h-[550px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.05) 0%, transparent 70%)'
        }}
      />

      <div className="about-content-inner max-w-7xl mx-auto px-6 md:px-12 relative z-10 will-change-[transform,opacity]">
        {/* ENCABEZADO EDITORIAL DE SECCIÓN */}
        <header ref={headerRef} className="about-header mb-12 md:mb-16">
          <div className="flex items-center gap-2.5 text-red-500 font-mono text-xs uppercase tracking-widest mb-4">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <span>[ 01 · SOBRE MÍ ]</span>
          </div>

          <h2
            id="about-title"
            className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-black font-display tracking-tight text-white mt-2 uppercase leading-[0.98]"
          >
            DISEÑO IMPACTANTE, <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-rose-400 to-white">
              CÓDIGO CONFIABLE
            </span>{' '}
            Y EXPERIENCIAS QUE CONVIERTEN.
          </h2>
        </header>

        {/* CONTENIDO EDITORIAL A DOS COLUMNAS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Columna Izquierda: Narrativa y Manifiesto (7 cols) */}
          <div ref={textColRef} className="about-text-col lg:col-span-7 space-y-7">
            <p className="text-stone-200 text-lg sm:text-xl font-normal leading-relaxed">
              Desarrollo páginas web profesionales, tiendas e-commerce y aplicaciones a medida para negocios, empresas y emprendimientos en Berisso, La Plata, Buenos Aires y de forma remota. Para quien visita la web, la experiencia es atractiva, intuitiva y ultra rápida; para tu negocio o marca, se traduce en visibilidad orgánica en Google, confianza comercial y clientes potenciales.
            </p>

            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              Detrás de cada pantalla aplico ingeniería rigurosa: código limpio y escalable, arquitectura modular conectada a servidores y bases de datos, y una optimización exhaustiva de velocidad de carga y accesibilidad.
            </p>

            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              Mi objetivo es simple: que no tengas que elegir entre un producto que se vea bien o uno que funcione bien, sino construir una solución completa que destaque en ambos aspectos.
            </p>
          </div>

          {/* Columna Derecha: Tarjeta de Perfil & Enfoque (5 cols) */}
          <div className="lg:col-span-5">
            <aside
              ref={cardRef}
              aria-label="Perfil profesional y enfoque de trabajo"
              className="about-card rounded-3xl bg-stone-900/80 border border-white/10 p-6 sm:p-8 backdrop-blur-md max-md:backdrop-blur-none max-md:bg-stone-900 shadow-2xl relative overflow-hidden group hover:border-red-500/40 transition-colors duration-300"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/10 rounded-full blur-2xl pointer-events-none" />

              {/* Cabecera de Perfil */}
              <div className="flex items-center justify-between pb-5 border-b border-white/10 mb-6 font-mono text-xs">
                <div className="flex items-center gap-2 text-stone-300">
                  <User className="w-4 h-4 text-red-500" />
                  <span className="tracking-wider">FACUNDO ACOSTA · PERFIL</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>DISPONIBLE</span>
                </div>
              </div>

              {/* Datos de Enfoque */}
              <dl className="space-y-4 font-mono text-xs">
                <div>
                  <dt className="text-stone-500 uppercase tracking-widest text-[10px]">Disponibilidad</dt>
                  <dd className="text-stone-100 font-bold mt-0.5 flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Disponible para proyectos & roles</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-stone-500 uppercase tracking-widest text-[10px]">Ubicación y Cobertura</dt>
                  <dd className="text-stone-200 mt-0.5">Berisso &middot; La Plata &middot; Buenos Aires (Servicio local y remoto para toda Argentina)</dd>
                </div>

                <div>
                  <dt className="text-stone-500 uppercase tracking-widest text-[10px]">Especialidad</dt>
                  <dd className="text-stone-200 mt-0.5 flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-red-400" />
                    <span>Creación de Páginas Web, E-Commerce &amp; Desarrollo a Medida</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-stone-500 uppercase tracking-widest text-[10px]">Filosofía de desarrollo</dt>
                  <dd className="text-stone-300 mt-0.5 text-[11px] leading-relaxed font-sans">
                    Código modular, velocidad de carga optimizada, estándares de accesibilidad y foco en la experiencia del usuario.
                  </dd>
                </div>
              </dl>

              {/* Enlaces de acción rápidos: Contacto & Descargar CV */}
              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href="#contacto"
                  className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 hover:bg-red-600/20 border border-white/10 hover:border-red-500/40 text-stone-200 hover:text-white transition-all duration-300 group/link"
                >
                  <span className="font-mono text-xs tracking-wider uppercase flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-red-400" />
                    Contacto
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover/link:text-red-400 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
                </a>

                <a
                  href={`${import.meta.env.BASE_URL}cv-facundo-acosta.pdf`}
                  download="CV_Facundo_Acosta.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="scroll-mb-32 md:scroll-mb-0 flex items-center justify-between p-3.5 rounded-xl bg-red-600/15 hover:bg-red-600 text-stone-200 hover:text-white border border-red-500/30 hover:border-red-500 transition-all duration-300 group/cv"
                >
                  <span className="font-mono text-xs tracking-wider uppercase flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-red-400 group-hover/cv:text-white" />
                    Descargar CV
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover/cv:text-white group-hover/cv:translate-x-0.5 group-hover/cv:-translate-y-0.5 transition-transform" />
                </a>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
