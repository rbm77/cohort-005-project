import { count, desc, eq, inArray } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import {
  categories,
  CourseStatus,
  courses,
  lessons,
  modules,
  users,
} from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

const FEATURED_COURSE_LIMIT = 3;

export type FeaturedCourse = {
  id: number;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  instructorName: string | null;
  lessonCount: number;
};

export type LandingStats = {
  courses: number;
  categories: number;
  lessons: number;
};

export type LandingPage = {
  featuredCourses: FeaturedCourse[];
  stats: LandingStats;
};

const isPublished = eq(courses.status, CourseStatus.Published);

function getFeaturedCourses(db: Db): FeaturedCourse[] {
  const featured = db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .where(isPublished)
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(FEATURED_COURSE_LIMIT)
    .all();

  const lessonCounts = new Map(
    db
      .select({ courseId: modules.courseId, lessonCount: count(lessons.id) })
      .from(modules)
      .innerJoin(lessons, eq(lessons.moduleId, modules.id))
      .where(
        inArray(
          modules.courseId,
          featured.map((course) => course.id)
        )
      )
      .groupBy(modules.courseId)
      .all()
      .map((row) => [row.courseId, row.lessonCount])
  );

  return featured.map((course) => ({
    ...course,
    lessonCount: lessonCounts.get(course.id) ?? 0,
  }));
}

async function getStats(db: Db): Promise<LandingStats> {
  const publishedModules = db
    .select({ id: modules.id })
    .from(modules)
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .where(isPublished);

  const [courseCount, categoryCount, lessonCount] = await Promise.all([
    db.$count(courses, isPublished),
    db.$count(
      categories,
      inArray(
        categories.id,
        db.select({ id: courses.categoryId }).from(courses).where(isPublished)
      )
    ),
    db.$count(lessons, inArray(lessons.moduleId, publishedModules)),
  ]);
  return {
    courses: courseCount,
    categories: categoryCount,
    lessons: lessonCount,
  };
}

export async function getLandingPage(db: Db): Promise<LandingPage> {
  return { featuredCourses: getFeaturedCourses(db), stats: await getStats(db) };
}
