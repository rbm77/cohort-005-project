import { loadLessonPage as load } from "./lib/load-lesson-page";
import { handleLessonAction as handle } from "./lib/lesson-action";

type LessonParams = { slug: string; lessonId: string };

/**
 * Everything the Lesson page shows. Someone who cannot view the content gets
 * the `locked` shape: the outline and the reason, never the body.
 */
export function loadLessonPage(request: Request, params: LessonParams) {
  return load(request, params);
}

export type LessonPageData = Awaited<ReturnType<typeof loadLessonPage>>;

/** Runs one Lesson page intent, after checking the capability it needs. */
export function handleLessonAction(request: Request, params: LessonParams) {
  return handle(request, params);
}
