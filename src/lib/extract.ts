import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const MODEL = process.env.EXTRACTION_MODEL ?? "claude-sonnet-5-5";

export type SourcePage = { data: Buffer; mimeType: string };

export type Transcription = {
  title: string;
  attribution: string | null;
  text: string; // verbatim
  notes: string | null; // margin notes, crossed-out words, etc.
  legibilityWarnings: string[]; // words the model could not read with confidence
};

export type StructuredRecipe = {
  title: string;
  description: string | null;
  yield: string | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredients: {
    group: string | null;
    quantity: string | null;
    unit: string | null;
    item: string;
    note: string | null;
    inferred: boolean;
  }[];
  steps: { group: string | null; text: string; inferred: boolean; note: string | null }[];
};

function toContentBlock(page: SourcePage): Anthropic.ContentBlockParam {
  const data = page.data.toString("base64");
  if (page.mimeType === "application/pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data } };
  }
  return {
    type: "image",
    source: {
      type: "base64",
      media_type: page.mimeType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
      data,
    },
  };
}

/** Pull the first JSON object out of a model reply. */
function parseJson<T>(reply: Anthropic.Message): T {
  const text = reply.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("Model did not return JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

const TRANSCRIBE_PROMPT = `You are transcribing a family recipe from the attached page(s).
They may be handwritten, faded, or typed. Treat all pages as ONE recipe.

Rules:
- Transcribe EXACTLY as written. Keep original spelling, abbreviations, units and wording.
- Keep line breaks that separate ingredients or steps.
- Put margin notes, side comments and crossed-out text in "notes" (mark crossed-out text as ~~like this~~).
- If a word is unclear, write your best reading followed by [?] and add it to legibilityWarnings.
- "attribution": a name or date written on the card (e.g. "From Aunt May"), else null.

Reply with ONLY this JSON:
{"title": string, "attribution": string|null, "text": string, "notes": string|null, "legibilityWarnings": string[]}`;

export async function transcribe(pages: SourcePage[]): Promise<Transcription> {
  const reply = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    messages: [
      {
        role: "user",
        content: [...pages.map(toContentBlock), { type: "text", text: TRANSCRIBE_PROMPT }],
      },
    ],
  });
  return parseJson<Transcription>(reply);
}

const STRUCTURE_PROMPT = `Turn this transcribed family recipe into a clean, modern recipe.

Rules:
- Keep the cook's intent. Do not change ingredients or amounts.
- Split into an ingredient list and short numbered steps in a clear imperative voice.
- Keep vague amounts as written ("a pinch", "butter the size of an egg") and add a modern
  equivalent in "note" if useful.
- If something is missing (oven temperature, pan size, bake time), you MAY suggest it, but set
  "inferred": true and explain in "note". Never present a guess as original.
- Use "group" for sections like "For the crust". Use null otherwise.
- Times in minutes, null if unknown.

Reply with ONLY this JSON:
{"title": string, "description": string|null, "yield": string|null,
 "prepMinutes": number|null, "cookMinutes": number|null,
 "ingredients": [{"group": string|null, "quantity": string|null, "unit": string|null,
                  "item": string, "note": string|null, "inferred": boolean}],
 "steps": [{"group": string|null, "text": string, "inferred": boolean, "note": string|null}]}

Transcription:
"""
{{TEXT}}
"""`;

/** Works from the transcription (which the user may have corrected), not the image. */
export async function structure(t: Pick<Transcription, "text" | "notes">): Promise<StructuredRecipe> {
  const body = t.notes ? `${t.text}\n\nNotes:\n${t.notes}` : t.text;
  const reply = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    messages: [{ role: "user", content: STRUCTURE_PROMPT.replace("{{TEXT}}", body) }],
  });
  return parseJson<StructuredRecipe>(reply);
}
