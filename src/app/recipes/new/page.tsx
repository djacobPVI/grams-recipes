"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewRecipe() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<"as_written" | "structured">("structured");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    const body = new FormData();
    files.forEach((f) => body.append("files", f));
    body.append("mode", mode);
    try {
      const res = await fetch("/api/recipes/import", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import failed");
      router.push(`/recipes/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-8">
      <h1 className="font-serif text-4xl">Add a recipe</h1>

      <label className="block rounded-lg border-2 border-dashed border-black/20 bg-white p-8 text-center">
        <span className="block font-semibold">Scan or upload the recipe</span>
        <span className="mt-1 block text-sm text-black/60">
          Photos (JPG, PNG) or PDF. Add every page — front and back of a card counts.
        </span>
        <input
          type="file"
          accept="image/*,application/pdf"
          capture="environment"
          multiple
          className="mt-4 block w-full text-sm"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
        />
        {files.length > 0 && (
          <ol className="mt-4 text-left text-sm">
            {files.map((f, i) => (
              <li key={i}>
                Page {i + 1}: {f.name}
              </li>
            ))}
          </ol>
        )}
      </label>

      <fieldset className="space-y-3">
        <legend className="font-semibold">How should we save it?</legend>
        <label className="flex gap-3 rounded-lg border border-black/10 bg-white p-4">
          <input
            type="radio"
            checked={mode === "as_written"}
            onChange={() => setMode("as_written")}
          />
          <span>
            <strong>As written</strong>
            <span className="block text-sm text-black/60">
              A word-for-word transcription, kept next to the original scan.
            </span>
          </span>
        </label>
        <label className="flex gap-3 rounded-lg border border-black/10 bg-white p-4">
          <input
            type="radio"
            checked={mode === "structured"}
            onChange={() => setMode("structured")}
          />
          <span>
            <strong>Structured</strong>
            <span className="block text-sm text-black/60">
              Clean ingredients and numbered steps. Anything we guess is clearly marked. The
              original transcription is kept too.
            </span>
          </span>
        </label>
      </fieldset>

      {error && <p className="text-accent">{error}</p>}

      <button
        type="submit"
        disabled={busy || files.length === 0}
        className="w-full rounded-full bg-accent py-3 font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Reading the recipe…" : "Import recipe"}
      </button>
    </form>
  );
}
