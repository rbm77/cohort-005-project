import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  noteEditorState,
  type NoteEditorStatus,
} from "~/modules/lesson-note-editor";

export function LessonNote({
  note,
}: {
  note: { body: string; updatedAt: string } | null;
}) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  const { length, limit, overLimit, canSave, status } = noteEditorState({
    draft,
    saved: note?.body ?? null,
    isSaving: fetcher.state !== "idle",
    error: fetcher.data?.error ?? null,
  });

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <NoteHeader />

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={4}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-label="Your notes"
            aria-invalid={overLimit || undefined}
            className="min-h-28 resize-y"
          />

          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={!canSave}>
              {status.kind === "saving" ? "Saving..." : "Save note"}
            </Button>
            <NoteStatus status={status} updatedAt={note?.updatedAt} />
            <span
              className={cn(
                "ml-auto text-xs tabular-nums",
                overLimit ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {length.toLocaleString("en")} / {limit.toLocaleString("en")}
            </span>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteStatus({
  status,
  updatedAt,
}: {
  status: NoteEditorStatus;
  updatedAt: string | undefined;
}) {
  switch (status.kind) {
    case "error":
      return (
        <span role="alert" className="text-xs text-destructive">
          {status.message}
        </span>
      );
    case "over-limit":
      return (
        <span className="text-xs text-destructive">
          {status.excess.toLocaleString("en")} characters over the limit
        </span>
      );
    case "unsaved":
      return (
        <span className="text-xs text-muted-foreground">Unsaved changes</span>
      );
    case "saved":
      return updatedAt ? (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          Saved {formatRelativeTime(updatedAt)}
        </span>
      ) : null;
    case "saving":
    case "empty":
      return null;
  }
}

function NoteHeader() {
  return (
    <div className="mb-4 flex items-center gap-2">
      <NotebookPen className="size-5 text-primary" />
      <h2 className="text-xl font-semibold">Your notes</h2>
      <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
        <Lock className="size-3" />
        Only you can see these
      </span>
    </div>
  );
}
