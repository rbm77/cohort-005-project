import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing-page";

export type {
  FeaturedCourse,
  LandingPage,
  LandingStats,
} from "./lib/landing-page";

/**
 * The content of the public landing page (`/`), bound to a database. The app
 * uses `landingPage`; tests build their own against a test database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * The newest published courses, each with its lesson count, and the
     * headline figures: published courses, categories that hold a published
     * course, and lessons in published courses. Drafts and archived courses never count.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

// Pure so the home route's client bundle can drop the database (see `~/db`).
export const landingPage = /* @__PURE__ */ createLandingPage(db);
