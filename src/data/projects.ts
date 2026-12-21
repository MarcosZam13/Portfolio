// projects.ts — Datos de los proyectos del portafolio

export interface Project {
  id: string;
  badge: string;
  title: string;
  description: string;
  stack: string[];
  highlights: string[];
  links: { label: string; href: string }[];
  status: "active" | "deployed" | "academic" | "planning";
  /** El código fuente es privado: se muestra un chip en vez de un link roto */
  sourcePrivate?: boolean;
}

export const projects: Project[] = [
  {
    id: "dojobase",
    badge: "SaaS · In Development",
    title: "CoreBase / DojoBase",
    description:
      "Multi-tenant SaaS for martial arts academies, built from scratch on CoreBase, a reusable platform layer in a pnpm monorepo. Multi-discipline ranks, classes and attendance, sparring with a round timer, belt promotions, official fight history, tournaments with automatic brackets, billing and an installable PWA. Rewrite of GymBase v1, using it as the validated spec.",
    stack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "pnpm monorepo", "Tailwind CSS", "PWA", "Vercel"],
    highlights: [
      "Tenant resolved at runtime from a JWT claim; tenant isolation enforced with RLS and covered by RLS tests",
      "Shared packages (core, ui, modules) reused by DojoBase and the upcoming GymBase v2",
      "40+ merged PRs: tournaments with brackets, promotions with rubrics, billing with late fees, notifications",
      "Fixed real bugs such as recurring-class timezone drift and local-date handling for Costa Rica",
      "Separate marketing landing deployed on Vercel",
    ],
    links: [
      { label: "Landing · DojoBase", href: "https://dojobase-landing.vercel.app" },
    ],
    status: "active",
    sourcePrivate: true,
  },
  {
    id: "tacha",
    badge: "Team Project · Completed",
    title: "Tacha",
    description:
      "Collaborative shopping-list web app built by a team of six in the Web Development course. Households share lists, recipes, a weekly meal planner and a product catalog. Run as a real Scrum team: Jira sprints, one ticket per PR, peer QA before merge and a deliverable branch per sprint.",
    stack: ["Next.js 16", "React 19", "TypeScript", "Supabase", "Tailwind CSS", "Vitest", "Playwright", "Jira"],
    highlights: [
      "Four sprint deliverables completed; I authored 43 of the team's 132 merged PRs",
      "Built the list features: search and add products, quantities, detail and delete",
      "Set up the test stack (Vitest + Testing Library, Playwright E2E) and lint + CI on every PR",
      "Audited the shared Supabase database: RLS gaps, grants, functions without fixed search_path",
    ],
    links: [
      { label: "GitHub", href: "https://github.com/MarcosZam13/tacha" },
    ],
    status: "academic",
  },
  {
    id: "devopslab",
    badge: "DevOps · Running",
    title: "DevOpsLab",
    description:
      "Self-hosted DevOps workshop on a Raspberry Pi 4, configured from a single repo. It runs CI jobs, monitoring and development environments, while client production stays in the cloud. Decisions are documented as ADRs.",
    stack: ["Docker", "Ansible", "GitHub Actions", "Uptime Kuma", "Tailscale", "systemd", "Bash"],
    highlights: [
      "Host configured with Ansible roles: firewall, Docker, monitoring, runner and private network",
      "Ephemeral self-hosted GitHub Actions runner under its own user",
      "Custom command-line tool to open workspaces, diagnose the host and fix common problems",
      "Daily backups and alerts; container ports blocked from the local network",
    ],
    links: [],
    status: "active",
    sourcePrivate: true,
  },
  {
    id: "multimedia-platform",
    badge: "Academic · Operating Systems",
    title: "Distributed Media Platform",
    description:
      "Platform that processes batches of media files across three physical computers in different homes, connected through a private network. A coordinator routes each file to a specialized worker and closes the batch only when every task has finished. Built by a team of three.",
    stack: ["Python", "FastAPI", "Celery", "Redis", "PostgreSQL", "ffmpeg", "Tailscale", "Docker"],
    highlights: [
      "Fan-out / join across machines with Celery chords; a failed file never leaves a batch hanging",
      "Dynamic balancer that lends a queue to another node when one saturates or goes down",
      "Priority queues, per-node resource metrics and a single active balancer enforced by a Redis lock",
      "Tested with 30 concurrent batches; failure modes documented, including the ones not solved",
    ],
    links: [],
    status: "academic",
    sourcePrivate: true,
  },
  {
    id: "firefly-qa",
    badge: "QA · Open Source",
    title: "Firefly III Test Project",
    description:
      "Full QA cycle on Firefly III, an open-source personal finance app in PHP/Laravel that we did not write: test plan, automated cases, load tests and defect reports. Team of three; I covered authentication and profile.",
    stack: ["PHPUnit", "JMeter", "k6", "SonarQube", "Postman", "Docker"],
    highlights: [
      "75 test cases as a team, 72 automated; 25 were mine",
      "Found and traced two defects in my modules: a login lockout that returned 500 instead of 429, and a wrong 401",
      "Load-tested login with 50 users: 396 ms average, 0% errors",
      "Parallel test runs cut my suite from 106 s to 38 s",
    ],
    links: [
      { label: "Fork", href: "https://github.com/MarcosZam13/firefly-iii" },
    ],
    status: "academic",
  },
  {
    id: "vitrea",
    badge: "Academic · Linux",
    title: "Vítrea",
    description:
      "Arch Linux based distribution whose desktop shows the operating system from the inside: each module of the bar is one of our own commands reading /proc, /sys or systemd. Built by a team of three.",
    stack: ["Arch Linux", "Btrfs", "systemd", "cgroups v2", "nftables", "Hyprland", "Bash"],
    highlights: [
      "I owned services, boot process and security, plus the installer and the final report",
      "Idempotent install script: running it twice leaves the system unchanged",
      "systemd service capped with cgroups: 20% CPU measured with the quota, about 91% without it",
      "Default-deny firewall, key-only SSH and per-command sudo, checked with 25 positive and negative tests",
    ],
    links: [],
    status: "academic",
    sourcePrivate: true,
  },
  {
    id: "gymbase",
    badge: "SaaS · v1 Legacy",
    title: "GymBase v1",
    description:
      "First version of my multi-tenant gym management SaaS: admin portal (members, content, community, routines, calendar, payments) and client portal with workout mode, live on a custom domain. It grew into one product serving gyms and dojos through feature flags, which led to the CoreBase rewrite.",
    stack: ["Next.js", "TypeScript", "Supabase", "Tailwind CSS", "shadcn/ui", "Zustand", "Zod", "Cloudflare"],
    highlights: [
      "Row-Level Security with shared get_user_role() for tenant isolation",
      "Admin and client portals with 30+ screens",
      "Resolved real production issues: UTC timezone bugs, NULL payment backfill, SECURITY DEFINER on auth triggers",
      "Google OAuth via Supabase Auth + transactional email with Resend",
    ],
    links: [
      { label: "Live · gymbase.fit", href: "https://gymbase.fit" },
    ],
    status: "deployed",
    sourcePrivate: true,
  },
  {
    id: "caneleapp",
    badge: "Freelance · Delivered to Client",
    title: "CaneleApp",
    description:
      "Route and order management web app built and delivered to a paying bakery client. My first paid freelance project, now archived.",
    stack: ["Node.js", "PostgreSQL", "Supabase", "Google Maps API", "Netlify", "Render"],
    highlights: [
      "Full CRUD for delivery routes and customer orders",
      "Google Maps API integration for route visualization",
      "Keep-alive Edge Function + cron job to avoid cold starts on the free tier",
      "Designed, built, and sold to a real client",
    ],
    links: [
      { label: "GitHub · v2", href: "https://github.com/MarcosZam13/caneleApp-v2" },
    ],
    status: "deployed",
  },
  {
    id: "arrendamientos",
    badge: "Academic · Software Design",
    title: "Plataforma de Arrendamientos CR",
    description:
      "Full-stack rental property management platform for Costa Rica. Built in a Software Design course with microservices architecture. I led the mobile app (React Native); the web platform was a team effort.",
    stack: ["React 18", "TypeScript", "Tailwind CSS v4", "React Router 7", "shadcn/ui", "Vite", "React Native"],
    highlights: [
      "25 pages: public catalog, owner dashboard, tenant dashboard",
      "Role-based auth (owner / tenant) with full rental flow: listing → contract → payment → approval",
      "PDF contract generation (jsPDF) + Excel export (xlsx)",
      "CI/CD deploy via GitHub Actions to GitHub Pages",
    ],
    links: [
      { label: "Web", href: "https://github.com/Pochonski/Plataforma-de-Arrendamientos-CR" },
      { label: "Mobile", href: "https://github.com/MarcosZam13/Plataforma-Arrendamientos-Mobile" },
    ],
    status: "academic",
  },
];
