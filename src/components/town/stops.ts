// stops.ts — Paradas del recorrido: qué dice cada edificio y desde dónde lo mira la cámara
export interface Stop {
  id: string;
  /** Rótulo corto que flota sobre el edificio */
  sign: string;
  kicker: string;
  title: string;
  body: string;
  facts: string[];
  links: { label: string; href: string }[];
  /** Capturas reales: si hay, el edificio se puede abrir */
  shots?: { src: string; caption: string }[];
  /** Punto que mira la cámara, y desde dónde (relativo a ese punto) */
  at: [number, number, number];
  from: [number, number, number];
}

export const stops: Stop[] = [
  {
    id: "dojo",
    sign: "DojoBase",
    kicker: "The dojo",
    title: "DojoBase",
    body: "One product that serves many martial arts academies without ever mixing their data. Ranks, classes, sparring, promotions, tournaments and billing, on a base layer I can reuse for the gym next door.",
    facts: ["Tenant isolation enforced in the database", "40+ merged PRs", "Next.js, Supabase, pnpm monorepo"],
    links: [{ label: "See the landing", href: "https://dojobase-landing.vercel.app" }],
    shots: [
      { src: "/work/dojobase.webp", caption: "DojoBase landing page" },
      { src: "/work/gymbase.webp", caption: "GymBase, the first version, with demo data" },
    ],
    at: [-10.6, 1.2, -7.6],
    from: [9, 7.5, 13],
  },
  {
    id: "network",
    sign: "Media platform",
    kicker: "Three houses, one system",
    title: "Distributed media platform",
    body: "Three real computers in three different homes, sharing one queue of video and audio jobs. When a worker goes down, its queue is lent to another. Go ahead, cut the power.",
    facts: ["30 of 30 concurrent batches finished", "Python, Celery, Redis, PostgreSQL", "Team of three, Operating Systems course"],
    links: [],
    shots: [
      { src: "/work/media-dashboard.webp", caption: "Live dashboard: the balancer lends the video queue to node C" },
    ],
    at: [11.6, 1, 0.2],
    from: [7, 12, 17],
  },
  {
    id: "market",
    sign: "Tacha",
    kicker: "The corner store",
    title: "Tacha",
    body: "Shared shopping lists, recipes and a weekly planner for the whole household. Built by six people the way a real team works: sprints, one ticket per PR, and someone else testing your work before it merges.",
    facts: ["I authored 43 of 132 merged PRs", "Vitest, Playwright and CI from the start", "Next.js, React, Supabase"],
    links: [{ label: "Read the code", href: "https://github.com/MarcosZam13/tacha" }],
    shots: [
      { src: "/work/tacha-list.webp", caption: "The shared list, with one item already crossed off" },
      { src: "/work/tacha-recipes.webp", caption: "Recipes that turn into shopping lists" },
    ],
    at: [-3.7, 0.9, 0.2],
    from: [6, 6, 12],
  },
  {
    id: "bakery",
    sign: "CaneleApp",
    kicker: "The bakery",
    title: "CaneleApp",
    body: "My first paying client was a bakery. I designed, sold and delivered the app for its orders, delivery routes and payments.",
    facts: ["First paid project", "Delivery routes on Google Maps", "Node.js, PostgreSQL"],
    links: [{ label: "Read the code", href: "https://github.com/MarcosZam13/caneleApp-v2" }],
    at: [0.4, 1, -8.4],
    from: [7, 6.5, 12],
  },
  {
    id: "lab",
    sign: "DevOpsLab",
    kicker: "The workshop",
    title: "DevOpsLab",
    body: "A Raspberry Pi at home that runs my CI jobs, monitoring and backups. The whole machine is described in code, so nothing on it is a mystery.",
    facts: ["Configured with Ansible", "Ephemeral GitHub Actions runner", "Docker, systemd, Tailscale"],
    links: [],
    at: [-12, 1, 3.6],
    from: [9, 6.5, 11],
  },
  {
    id: "vitrea",
    sign: "Vítrea",
    kicker: "The greenhouse",
    title: "Vítrea",
    body: "A Linux distribution made of glass: its desktop shows what the operating system is doing underneath. We were three people; I took services, the boot process and security.",
    facts: ["25 of 25 security checks passed", "Install script you can run twice safely", "Arch Linux, systemd, cgroups, nftables"],
    links: [],
    shots: [
      { src: "/work/vitrea-desktop.webp", caption: "The desktop, with live system data in the bar" },
      { src: "/work/vitrea-health.webp", caption: "Disk health explained in plain words" },
    ],
    at: [-5.6, 0.9, 9.2],
    from: [7, 6, 12],
  },
  {
    id: "firefly",
    sign: "Firefly III",
    kicker: "The jar",
    title: "Testing Firefly III",
    body: "Catching bugs in software I did not write. My team tested an open-source finance app from plan to report, and I traced two real defects in its login and API access.",
    facts: ["75 test cases as a team, 25 mine", "Test run cut from 106 to 38 seconds", "PHPUnit, JMeter, k6, SonarQube"],
    links: [{ label: "See the fork", href: "https://github.com/MarcosZam13/firefly-iii" }],
    shots: [
      { src: "/work/firefly-results.webp", caption: "My 25 cases: green passed, red found a defect" },
      { src: "/work/firefly-parallel.webp", caption: "The same tests in series and in parallel" },
    ],
    at: [9.4, 1.1, 9.4],
    from: [6.5, 5.5, 12],
  },
  {
    id: "school",
    sign: "Teaching",
    kicker: "The school",
    title: "I also teach",
    body: "Two workshops at COMPDES, the Central American computing congress: Git in Guatemala, AI agents in El Salvador. Then, with my university team, an AI session for seventh graders in Costa Rica.",
    facts: ["COMPDES 2025 and 2026", "Teaching assistant, Algorithm Analysis"],
    links: [
      { label: "Agents workshop", href: "https://github.com/MarcosZam13/taller-agentes-ia" },
      { label: "Classroom app", href: "https://taller-ia-cr.vercel.app" },
    ],
    shots: [
      { src: "/work/workshop-screen.webp", caption: "The classroom screen: lies the AI told" },
      { src: "/work/workshop-join.webp", caption: "What students saw on their phones" },
    ],
    at: [3.9, 1, 0.3],
    from: [8, 7, 12],
  },
];
