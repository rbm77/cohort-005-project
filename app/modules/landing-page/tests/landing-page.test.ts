import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLandingPage } from "../index.server";

let db: TestDb;
let instructorId: number;
let categoryId: number;
let baseCourseId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructorId = base.instructor.id;
  categoryId = base.category.id;
  baseCourseId = base.course.id;
});

// ─── Fixtures ───
// The landing page only reads; nothing in this module writes courses or
// lessons, so rows go in directly. Kept here so a schema change touches one
// block.

let slugCounter = 0;

function addCourse(
  title: string,
  createdAt: string,
  status = CourseStatus.Published
) {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `landing-course-${slugCounter}`,
      description: `${title} description`,
      salesCopy: markdown(title),
      instructorId,
      categoryId,
      status,
      createdAt,
    })
    .returning()
    .get();
}

function addLessons(courseId: number, perModule: number[]) {
  perModule.forEach((lessonCount, moduleIndex) => {
    const mod = db
      .insert(schema.modules)
      .values({
        courseId,
        title: `Module ${moduleIndex}`,
        position: moduleIndex,
      })
      .returning()
      .get();
    for (let position = 0; position < lessonCount; position++) {
      db.insert(schema.lessons)
        .values({ moduleId: mod.id, title: `Lesson ${position}`, position })
        .run();
    }
  });
}

function addCategory(name: string) {
  db.insert(schema.categories).values({ name, slug: name.toLowerCase() }).run();
}

const landing = () => createLandingPage(db).get();

describe("featured courses", () => {
  it("shows the three newest published courses, newest first", async () => {
    addCourse("Oldest", "2099-01-01 00:00:00");
    addCourse("Middle", "2099-02-01 00:00:00");
    addCourse("Newest", "2099-03-01 00:00:00");
    addCourse("Newer", "2099-02-15 00:00:00");

    const titles = (await landing()).featuredCourses.map((c) => c.title);

    expect(titles).toEqual(["Newest", "Newer", "Middle"]);
  });

  it("leaves out drafts and archived courses", async () => {
    addCourse("Draft", "2099-01-01 00:00:00", CourseStatus.Draft);
    addCourse("Archived", "2099-01-02 00:00:00", CourseStatus.Archived);

    const titles = (await landing()).featuredCourses.map((c) => c.title);

    expect(titles).toEqual(["Test Course"]);
  });

  it("counts every lesson across a course's modules, and zero for none", async () => {
    const empty = addCourse("Empty", "2099-01-01 00:00:00");
    addLessons(baseCourseId, [2, 3]);

    const featured = (await landing()).featuredCourses;

    expect(featured.find((c) => c.id === baseCourseId)).toMatchObject({
      lessonCount: 5,
      instructorName: "Test Instructor",
    });
    expect(featured.find((c) => c.id === empty.id)?.lessonCount).toBe(0);
  });

  it("is empty when nothing is published", async () => {
    db.update(schema.courses).set({ status: CourseStatus.Draft }).run();

    expect((await landing()).featuredCourses).toEqual([]);
  });
});

describe("stats", () => {
  it("counts published courses, categories with a published course, and lessons in published courses", async () => {
    addCategory("Design");
    addLessons(baseCourseId, [4]);
    const published = addCourse("Second", "2026-01-01 00:00:00");
    addLessons(published.id, [1, 2]);
    const draft = addCourse("Draft", "2026-01-01 00:00:00", CourseStatus.Draft);
    addLessons(draft.id, [10]);

    expect((await landing()).stats).toEqual({
      courses: 2,
      categories: 1,
      lessons: 7,
    });
  });

  it("counts courses beyond the featured three", async () => {
    for (let i = 0; i < 5; i++) addCourse(`Course ${i}`, "2026-01-01 00:00:00");

    const { featuredCourses, stats } = await landing();

    expect(featuredCourses).toHaveLength(3);
    expect(stats.courses).toBe(6);
  });
});
