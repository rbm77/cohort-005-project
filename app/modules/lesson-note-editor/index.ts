import {
  noteEditorState as computeNoteEditorState,
  type NoteEditorInput,
  type NoteEditorState,
} from "./lib/status";

export type {
  NoteEditorInput,
  NoteEditorState,
  NoteEditorStatus,
} from "./lib/status";

/**
 * What the Lesson page's note editor shows for the Student's draft: the
 * character count against the limit, whether Save is allowed, and the one
 * status line under the textarea.
 */
export function noteEditorState(input: NoteEditorInput): NoteEditorState {
  return computeNoteEditorState(input);
}
