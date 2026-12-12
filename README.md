# Nadège Pelcat — Portfolio

Personal portfolio of a fullstack developer (React, TypeScript, Python, NestJS).

Live site: [nadegepelcat.com](https://www.nadegepelcat.com/)

## About

I built this site on my own, from design to deployment, to present my experience and projects. Before moving into development in 2023, I worked for 11 years as a veterinary nurse. Since then I have trained at Ada Tech School and worked at EDF Power Solutions, first as an apprentice, then on a contract mission.

## Technical choices

- **Design tokens**: colors are semantic CSS variables (`bg`, `fg`, `accent`...) in `app/globals.css`, defined once for light mode and once for dark mode, and exposed to Tailwind with `@theme inline`.
- **Content apart from the layout**: all texts live in typed files in `content/`. Updating a project or an experience does not touch the components.
- **Dark mode** with `next-themes`, following the system preference without a flash on load.
- **Accessible projects accordion**: real buttons with `aria-expanded`, closed panels made `inert`, animated in CSS only.
- **Contact form**: the API route (`app/api/contact`) validates the fields with Zod, escapes them before building the email HTML, checks a honeypot field against bots, and sends the message with Resend. The build does not need the Resend key.
- **Motion**: a few CSS animations, all turned off with `prefers-reduced-motion`.
- **Tests** with Vitest and Testing Library for the contact route, the validation schema, the form, the header, the live energy page (data layer, chart, display) and the sitemap.

## Live energy page (`/energie`)

A small live dashboard of electricity in mainland France, built from the public RTE éCO2mix data (ODRÉ open data API, no key, Licence Ouverte 2.0). It shows the current consumption, the carbon intensity, the low-carbon share, a 24-hour consumption chart and the production mix by source.

- **Validated data**: the API response is parsed with Zod. A pure function picks the newest complete record and computes the shares, so the logic is tested without the network.
- **Cache**: the fetch is cached for 15 minutes with `next.revalidate`. When the cached record is more than one hour old, the page asks RTE again with `cache: "no-store"` (2 s timeout), so the delay notice only shows a real delay.
- **Never broken**: the page renders at request time (`connection()`), so the build never calls the API. The data streams behind a `<Suspense>` fallback that keeps the page height, and a fallback message replaces it when the API is down.
- **Hand-made chart**: a plain SVG with HTML labels, no chart library and no client JavaScript.
- **Accessibility**: the chart has a text summary and a data table, the production bars are decorative, and everything works with the keyboard.
- **Known limit**: Next.js stores any `200` response in the cache before the body is checked. If the API answers `200` with invalid content, the page shows the fallback message for up to 15 minutes, until the next refresh.

## Stack

Next.js 16 (App Router), TypeScript, Tailwind CSS v4, next-themes, Zod, Resend, Lucide React. Vitest, Testing Library and jsdom for tests. Deployed on Vercel.

## Run locally

```bash
npm install
npm run dev
```

The site runs on http://localhost:4000.

To send real messages from the contact form, add a Resend key in a `.env.local` file at the root:

```bash
RESEND_API_KEY=your_resend_api_key
```

Without it, the site and the build work, and the form answers with an error.

```bash
npm run lint
npm run test
npm run build
```

## Project structure

```
app/
├── page.tsx               # Home page, all sections
├── layout.tsx             # Metadata, fonts, theme provider, header and footer
├── energie/               # Live energy page and its social preview image
├── opengraph-image.tsx    # Social preview image, generated at build time
├── sitemap.ts, robots.ts  # Search engine files
├── globals.css            # Design tokens and animations
└── api/contact/           # Email API route and its tests

components/                # One component per section (Hero, Projects, Journey...)
└── ui/                    # Shared pieces (Section, ButtonLink, Tag)

content/                   # Texts: profile, principles, projects, journey, skills, energy

lib/
├── availability.ts        # Job-search status shown in several sections
├── contact-limits.ts      # Field limits shared by the form and the server
├── contact-schema.ts      # Zod schema of the contact form
├── escape-html.ts         # Escapes user text before it goes into HTML
├── eco2mix.ts             # RTE data: schema, transforms, fetch with cache
├── consumption-chart.ts   # Chart coordinates, a pure function
├── format.ts              # French number and Paris time formats
└── site.ts                # Site URL and shared Open Graph fields

public/
├── cv/                    # Downloadable resumes (FR and EN)
└── *.png, *.webp, *.jpg   # Project screenshots
```
