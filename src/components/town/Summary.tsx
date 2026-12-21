// Summary.tsx — La versión corta: qué sé hacer, con qué y dónde está la prueba. Para quien tiene 20 segundos.
interface Skill {
  does: string;
  tools: string;
  /** Edificios donde se ve */
  proof: { label: string; href: string }[];
}

const can: Skill[] = [
  { does: "Build web apps from screen to server", tools: "TypeScript, React, Next.js, Node.js, Tailwind CSS", proof: [{ label: "DojoBase", href: "#dojo" }, { label: "Tacha", href: "#market" }] },
  { does: "Design the data and keep it private", tools: "PostgreSQL, Supabase, row-level security, auth", proof: [{ label: "DojoBase", href: "#dojo" }] },
  { does: "Connect services and background jobs", tools: "Python, FastAPI, Celery, Redis", proof: [{ label: "Media platform", href: "#network" }] },
  { does: "Prove that it works", tools: "Vitest, Playwright, PHPUnit, JMeter, k6", proof: [{ label: "Firefly III", href: "#firefly" }, { label: "Tacha", href: "#market" }] },
  { does: "Ship it and keep it running", tools: "Docker, GitHub Actions, Ansible, Linux", proof: [{ label: "DevOpsLab", href: "#lab" }, { label: "Vítrea", href: "#vitrea" }] },
  { does: "Build with AI, and teach it", tools: "Claude API, OpenRouter, agents with tools", proof: [{ label: "Teaching", href: "#school" }] },
];

const facts: [string, string][] = [
  ["Studying", "Computer Engineering at Tecnológico de Costa Rica, expected 2027"],
  ["Experience", "First paid client in 2025, two COMPDES workshops, teaching assistant"],
  ["Languages", "Spanish (native), English (B1)"],
  ["Looking for", "Freelance projects, internships and full-time roles"],
];

export default function Summary(): React.ReactElement {
  return (
    <section id="summary" className="town-summary">
      <div>
        <h2>The short version</h2>
        <p className="town-lead">I take a web product from idea to production: interface, data, tests and servers.</p>
        <ul className="town-can">
          {can.map((s) => (
            <li key={s.does}>
              <h3>{s.does}</h3>
              <p>{s.tools}</p>
              <p className="town-proof">{s.proof.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}</p>
            </li>
          ))}
        </ul>
        <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="town-actions" id="contact">
          <a className="town-go" href="mailto:zamoramarcos13@gmail.com">zamoramarcos13@gmail.com</a>
          <a href="/cv">Read my CV</a>
          <a href="https://www.linkedin.com/in/marcos-zamora-s%C3%A1nchez-01b374272" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="https://github.com/MarcosZam13" target="_blank" rel="noreferrer">GitHub</a>
        </p>
      </div>
    </section>
  );
}
