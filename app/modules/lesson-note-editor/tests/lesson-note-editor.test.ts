import { describe, it, expect } from "vitest";
import { noteEditorState } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

const base = { draft: "", saved: null, isSaving: false, error: null };

describe("noteEditorState", () => {
  it("starts empty with Save disabled when there is no Note", () => {
    const state = noteEditorState(base);
    expect(state.status).toEqual({ kind: "empty" });
    expect(state.canSave).toBe(false);
    expect(state).toMatchObject({ length: 0, limit: MAX_NOTE_LENGTH });
  });

  it("marks a new draft as unsaved and lets it be saved", () => {
    const state = noteEditorState({ ...base, draft: "Generics!" });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
    expect(state.length).toBe(9);
  });

  it("does not offer Save for a draft that is only whitespace", () => {
    const state = noteEditorState({ ...base, draft: "   \n " });
    expect(state.canSave).toBe(false);
    expect(state.status).toEqual({ kind: "empty" });
  });

  it("is saved when the draft matches the stored Note, ignoring surrounding whitespace", () => {
    const state = noteEditorState({ ...base, draft: "  hi\n", saved: "hi" });
    expect(state.status).toEqual({ kind: "saved" });
    expect(state.canSave).toBe(false);
  });

  it("is unsaved once the draft moves away from the stored Note", () => {
    const state = noteEditorState({ ...base, draft: "hi there", saved: "hi" });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(true);
  });

  it("does not offer Save for clearing a stored Note down to whitespace", () => {
    const state = noteEditorState({ ...base, draft: "  ", saved: "hi" });
    expect(state.status).toEqual({ kind: "unsaved" });
    expect(state.canSave).toBe(false);
  });

  it("allows a draft of exactly the limit", () => {
    const state = noteEditorState({
      ...base,
      draft: "a".repeat(MAX_NOTE_LENGTH),
    });
    expect(state.overLimit).toBe(false);
    expect(state.canSave).toBe(true);
  });

  it("reports how far over the limit a draft is and blocks Save", () => {
    const state = noteEditorState({
      ...base,
      draft: "a".repeat(MAX_NOTE_LENGTH + 3),
    });
    expect(state.overLimit).toBe(true);
    expect(state.canSave).toBe(false);
    expect(state.status).toEqual({ kind: "over-limit", excess: 3 });
  });

  it("shows saving while a save is in flight, and blocks a second one", () => {
    const state = noteEditorState({ ...base, draft: "x", isSaving: true });
    expect(state.status).toEqual({ kind: "saving" });
    expect(state.canSave).toBe(false);
  });

  it("shows the error the last save came back with", () => {
    const state = noteEditorState({ ...base, draft: "x", error: "Nope" });
    expect(state.status).toEqual({ kind: "error", message: "Nope" });
    expect(state.canSave).toBe(true);
  });
});
