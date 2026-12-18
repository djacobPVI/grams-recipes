# Architecture

## Import pipeline

```
 phone photo / scan / PDF
            │
            ▼
   POST /api/recipes/import   (multipart: file[], mode = "as_written" | "structured")
            │
            ├─► storage.saveOriginal()        original kept unchanged
            │
            ├─► extract.transcribe()          Claude vision → verbatim text + title guess
            │                                 (handwriting, crossed-out words, margin notes)
            │
            └─► extract.structure()           only when mode = "structured"
                                              Claude → JSON: ingredients[], steps[], yield,
                                              times, and `inferred` flags on anything it
                                              had to guess
            │
            ▼
   Recipe saved with status = DRAFT  →  user reviews  →  status = PUBLISHED
```

### Why two steps instead of one

Transcribing first and structuring second means:
- the "as written" text is a faithful record, not a paraphrase;
- the structured version can be regenerated later (better model, different style)
  without re-reading the image;
- the user can correct the transcription, then re-run structuring on the corrected text.

### Guess handling

Old recipes often leave things out ("bake until done", "flour enough to handle").
The structuring prompt is told to **never silently fill gaps**. Any value it adds gets
`inferred: true` and a short `note`, and the UI shows it in a different style
(e.g. *"350°F — suggested"*).

### Multi-page recipes

A recipe can have several source files (front and back of a card, a 3-page PDF).
All pages go to the model in one request so it reads them as one recipe.

## Data model (summary)

- **Recipe** — title, description, yield, times, status (DRAFT/PUBLISHED),
  `originalText` (as written), `displayMode` (AS_WRITTEN/STRUCTURED), attribution
  (e.g. "Grandma Rose, ca. 1962").
- **Ingredient** — position, quantity, unit, item, note, group ("For the crust"), inferred.
- **Step** — position, text, group, inferred, note.
- **SourceFile** — path, mimeType, page order. Originals are never changed.
- **Tag** — many-to-many with Recipe.

See `prisma/schema.prisma` for the full schema.

## Later

- Auth + family sharing (one "recipe box" shared by many people).
- Move file storage to S3/R2 and the database to Postgres.
- Mobile capture: a PWA camera view with edge detection and perspective correction.
