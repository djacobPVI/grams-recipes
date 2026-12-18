# Grandma's Recipes

A personal recipe box in the style of NYT Cooking — built for the recipes that only exist on
index cards, notebook pages, and old printouts.

## What it does

1. **Capture** — photograph a handwritten card with your phone, or upload a scan / PDF.
2. **Choose how to keep it**
   - **As written** — a faithful transcription of the original, kept next to the scan.
     Nothing is reworded; "a pinch", "butter the size of an egg" and margin notes stay.
   - **Structured** — an LLM turns the text into a clean ingredient list and numbered steps,
     fills in missing oven temps or times *only as flagged suggestions*, and keeps the
     original transcription so nothing is lost.
3. **Review & edit** — every import lands as a draft you check before it's saved.
4. **Cook** — browse, search, tag, scale servings, and open a distraction-free cooking view.

The original image/PDF is always stored. The transcription and the structured version are
both kept, so you can switch between them at any time.

## Stack

| Layer | Choice | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript | One codebase for UI and API routes |
| Styling | Tailwind CSS | Fast to build a clean, editorial look |
| Database | Prisma + SQLite (dev) → Postgres (prod) | Swap by changing one env var |
| Files | Local `uploads/` (dev) → S3 / R2 (prod) | Originals are kept forever |
| Extraction | Claude (vision) via the Anthropic API | Reads handwriting and PDFs directly; returns JSON |

## Getting started

```bash
npm install
cp .env.example .env        # add your ANTHROPIC_API_KEY
npx prisma migrate dev --name init
npm run dev                 # http://localhost:3000
```

## Project layout

```
docs/ARCHITECTURE.md        design notes, data model, extraction pipeline
prisma/schema.prisma        data model
src/lib/extract.ts          scan/PDF -> transcription -> structured recipe
src/lib/storage.ts          saves original uploads
src/app/api/recipes/        API routes (import, CRUD)
src/app/                    pages: library, new recipe, recipe detail
```

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md).
