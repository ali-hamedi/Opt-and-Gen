import { useEffect, useMemo } from "react";
import { NoteBody, useNote } from "./Reading";
import { resolveNoteLink, type Reading } from "../lib/readings";
import type { Heading, RenderContext } from "../lib/markdown";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/** A reading's body: rendered once per session, re-attached on return. */
export default function ReadingBody({
  reading,
  raw,
  onReady,
  onNavigate,
}: {
  reading: Reading;
  raw: string;
  onReady: (id: string, headings: Heading[]) => void;
  onNavigate: (to: string) => void;
}) {
  const context: RenderContext = useMemo(
    () => ({
      base,
      resolve: resolveNoteLink,
      figureContext: true,
      figure: (name: string) => (Object.hasOwn(reading.figures ?? {}, name) ? base + "/figures/" + name : undefined),
      alt: (name: string) => reading.figures?.[name] ?? name,
    }),
    [reading],
  );
  const note = useNote(raw, context, reading.id);
  useEffect(() => onReady(reading.id, note.headings), [note, reading.id, onReady]);
  return <NoteBody note={note} base={base} onNavigate={onNavigate} className={"prose reading-prose is-" + reading.kind} />;
}
