// Town.tsx — Portada-recorrido: el texto vive en HTML y el pueblo (three.js) va detrás
"use client";
/* eslint-disable @next/next/no-img-element -- capturas ya optimizadas en WebP; también se usan fuera de Next */

import { useEffect, useRef, useState } from "react";
import type { NodeId, createTown } from "./scene";
import { stops } from "./stops";
import Summary from "./Summary";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "./town.css";

type TownApi = ReturnType<typeof createTown>;

/** De 6 p. m. a 6 a. m. en Costa Rica el pueblo está de noche */
const isNightInCostaRica = (): boolean => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Costa_Rica" }).format(new Date()));
  return h < 6 || h >= 18;
};

export default function Town(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const signs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const town = useRef<TownApi | null>(null);
  const [night, setNight] = useState(false);
  /** Edificio abierto y qué captura muestra */
  const [shown, setShown] = useState<{ id: string; i: number } | null>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  const [flat, setFlat] = useState(false);
  const [off, setOff] = useState<Record<NodeId, boolean>>({ b: false, c: false });

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // three.js se baja aparte: el nombre y los textos pintan sin esperarlo
    import("./scene").then(({ createTown }) => {
      if (dead || !canvas.current || !root.current) return;
      const api = createTown(canvas.current, {
        reduced,
        onFrame: (ls) => {
          for (const l of ls) {
            const el = signs.current[l.id];
            if (!el) continue;
            // que ningún rótulo se corte en el borde de la pantalla
            const half = el.offsetWidth / 2 + 8;
            const x = Math.min(innerWidth - half, Math.max(half, l.x));
            el.style.transform = `translate(${x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`;
            el.dataset.on = String(l.visible);
          }
        },
      });
      town.current = api;
      const n = isNightInCostaRica();
      setNight(n);
      api.setNight(n, true);
      const sections = [...root.current.querySelectorAll<HTMLElement>("[data-stop]")];
      let current = -1;
      const onScroll = () => {
        const mid = scrollY + innerHeight / 2;
        const c = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
        let p = 0;
        for (let i = 0; i < c.length - 1; i++) if (mid >= c[i]) p = i + Math.min(1, (mid - c[i]) / (c[i + 1] - c[i]));
        // meseta en cada parada: la cámara se queda quieta mientras se lee
        const i = Math.floor(p), f = Math.min(1, Math.max(0, (p - i - 0.25) / 0.5));
        const v = Math.min(c.length - 1, i + f);
        // al irse de la parada el edificio se cierra solo
        if (Math.round(v) !== current) { current = Math.round(v); setShown(null); api.open(null); }
        // con la versión corta en pantalla completa no tiene sentido seguir dibujando
        const last = sections[sections.length - 1];
        if (last.offsetTop + last.offsetHeight < scrollY || document.hidden) api.stop(); else api.start();
        api.setProgress(reduced ? Math.round(v) : v);
      };
      const onResize = () => { api.resize(innerWidth, canvas.current!.clientHeight); onScroll(); };
      const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") api.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
      const onVis = () => onScroll();
      onResize();
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", onResize);
      addEventListener("pointermove", onMove);
      document.addEventListener("visibilitychange", onVis);
      canvas.current.dataset.ready = "true";
      cleanup = () => {
        removeEventListener("scroll", onScroll);
        removeEventListener("resize", onResize);
        removeEventListener("pointermove", onMove);
        document.removeEventListener("visibilitychange", onVis);
        api.dispose();
        town.current = null;
      };
    }).catch(() => setFlat(true)); // sin WebGL quedan el color de fondo y todos los textos
    return () => { dead = true; cleanup(); };
  }, []);

  const toggleNight = () => { const n = !night; setNight(n); town.current?.setNight(n); };
  const toggleNode = (k: NodeId) => { const v = !off[k]; setOff({ ...off, [k]: v }); town.current?.setNode(k, v); };
  const show = (id: string, i: number | null) => {
    const list = stops.find((s) => s.id === id)?.shots ?? [];
    if (i === null || !list.length) { setShown(null); town.current?.open(null); return; }
    const n = (i + list.length) % list.length;
    setShown({ id, i: n });
    town.current?.open(id, list[n].src);
  };
  const shot = shown && stops.find((s) => s.id === shown.id)?.shots?.[shown.i];
  const status = off.b && off.c ? "Both workers are down. Jobs wait in the queue; none are lost."
    : off.b || off.c ? `House ${off.b ? "B" : "C"} is down. Its jobs go to house ${off.b ? "C" : "B"}.`
    : "All houses up. Jobs are split between B and C.";

  return (
    <div ref={root} className="town" data-night={night} data-flat={flat}>
      <canvas ref={canvas} className="town-canvas" role="img"
        aria-label="Miniature town where each building stands for one of Marcos Zamora's projects" />
      <header className="town-bar">
        <a href="#top" className="town-mark">Marcos Zamora</a>
        <nav>
          <a href="#work">Work</a>
          <a href="#summary">Skills</a>
          <a href="/cv">CV</a>
          <a href="#contact">Contact</a>
        </nav>
        {!flat && <button type="button" onClick={toggleNight} aria-pressed={night}>{night ? "Make it day" : "Make it night"}</button>}
      </header>

      <div className="town-signs">
        {stops.map((s) => (
          <a key={s.id} href={`#${s.id}`} data-on="false" ref={(el) => { signs.current[s.id] = el; }}>{s.sign}</a>
        ))}
      </div>

      <main>
        <section id="top" data-stop className="town-hero">
          <div>
            <h1>Marcos Zamora</h1>
            <p>Full-stack developer in Costa Rica. Every building here is something I built or helped build.</p>
            <p className="town-stack">TypeScript, React, Next.js, PostgreSQL, Python, Docker</p>
            <p className="town-actions">
              <a href="#dojo" className="town-go" id="work">Take the tour</a>
              <a href="#summary">In a hurry? The short version</a>
            </p>
          </div>
        </section>
        {stops.map((s) => (
          <section key={s.id} id={s.id} data-stop className="town-stop" data-open={shown?.id === s.id}>
            <article>
              <p className="town-kicker">{s.kicker}</p>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
              {s.id === "network" && (
                <div className="town-power">
                  <div>
                    {(["b", "c"] as NodeId[]).map((k) => (
                      <button key={k} type="button" aria-pressed={off[k]} onClick={() => toggleNode(k)}>
                        {off[k] ? "Restore" : "Cut"} house {k.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <p role="status">{status} <small>Simulation of the real balancer.</small></p>
                </div>
              )}
              {s.shots && (
                <div className="town-open">
                  {shown?.id === s.id && shot ? (
                    <>
                      <p role="status">{shot.caption}</p>
                      {flat && <img src={shot.src} alt={shot.caption} />}
                      <div>
                        {s.shots.length > 1 && <button type="button" onClick={() => show(s.id, shown.i + 1)}>Next picture</button>}
                        <button type="button" onClick={() => zoom.current?.showModal()}>Enlarge</button>
                        <button type="button" onClick={() => show(s.id, null)}>Close</button>
                      </div>
                    </>
                  ) : (
                    <button type="button" className="town-enter" onClick={() => show(s.id, 0)}>Look inside</button>
                  )}
                </div>
              )}
              <ul>{s.facts.map((f) => <li key={f}>{f}</li>)}</ul>
              {s.links.length > 0 && <p className="town-links">{s.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</p>}
            </article>
          </section>
        ))}
        <section id="end" data-stop className="town-hero town-end">
          <div>
            <h2>There is room for your building.</h2>
            <p>The lot with the crane is what I am working on now. I am open to new work.</p>
            <a href="#summary" className="town-go">See what I can do</a>
          </div>
        </section>
        <Summary />
      </main>
      <dialog ref={zoom} className="town-zoom" aria-label={shot ? shot.caption : "Picture"} onClick={() => zoom.current?.close()}>
        {shot && <img src={shot.src} alt={shot.caption} />}
        <button type="button">Close</button>
      </dialog>
    </div>
  );
}
