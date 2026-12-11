# Wren Calder Photography · Print Shop

A landscape photographer's print shop. The home page flies over a snowy 3D mountain range at blue hour; each location holds one print as a glass plate. Visitors choose size, material and frame, send an order request, and follow it on a private status page. The owner works from `/admin`.

**To make it yours, read [CUSTOMIZE.md](CUSTOMIZE.md).** Most changes happen in `shared/brand.config.ts`.

- `pnpm dev`: development server on `PORT` (default 3000)
- `pnpm build` / `pnpm start`: production build and server
- `pnpm db:migrate`: apply the database migrations
- `pnpm check` / `pnpm test`: type check and tests

Stack: React, Vite, Tailwind, three.js (loaded on demand), Express, tRPC, Drizzle on MySQL, Manus login for the owner.
