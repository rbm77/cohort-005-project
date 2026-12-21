import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteEditorInput = {
  /** What is in the textarea right now. */
  draft: string;
  /** The body last saved on the server, or null if there is no Note yet. */
  saved: string | null;
  isSaving: boolean;
  /** The error the last save came back with, if it failed. */
  error: string | null;
};

export type NoteEditorStatus =
  | { kind: "saving" }
  | { kind: "error"; message: string }
  | { kind: "over-limit"; excess: number }
  | { kind: "unsaved" }
  | { kind: "saved" }
  | { kind: "empty" };

export type NoteEditorState = {
  length: number;
  limit: number;
  overLimit: boolean;
  canSave: boolean;
  status: NoteEditorStatus;
};

export function noteEditorState(input: NoteEditorInput): NoteEditorState {
  const length = input.draft.length;
  const overLimit = length > MAX_NOTE_LENGTH;
  const empty = input.draft.trim().length === 0;
  // The server trims before it stores, so surrounding whitespace is not an edit.
  const dirty = input.draft.trim() !== (input.saved ?? "");

  return {
    length,
    limit: MAX_NOTE_LENGTH,
    overLimit,
    canSave: !input.isSaving && dirty && !empty && !overLimit,
    status: statusOf(input, { overLimit, dirty, length }),
  };
}

function statusOf(
  input: NoteEditorInput,
  {
    overLimit,
    dirty,
    length,
  }: { overLimit: boolean; dirty: boolean; length: number }
): NoteEditorStatus {
  if (input.isSaving) return { kind: "saving" };
  if (overLimit)
    return { kind: "over-limit", excess: length - MAX_NOTE_LENGTH };
  if (input.error) return { kind: "error", message: input.error };
  if (dirty) return { kind: "unsaved" };
  if (input.saved !== null) return { kind: "saved" };
  return { kind: "empty" };
}
