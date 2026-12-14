# KhetSetu web portals (Next.js)

Buyer portal (`/buyer`), FPO dashboard (`/fpo`), Logistics (`/logistics`) and Operations (`/operations`).
Navigation lives in `src/lib/workspaces.ts`; each stub page names the FigCraft frame it should match.
Styling: Tailwind v4 with tokens from `packages/tokens/src/tokens.css` (`bg-primary`, `text-muted`, `bg-success-subtle`, `text-h1`, …).

```bash
cp .env.example .env.local
npm run dev     # http://localhost:3000
```
