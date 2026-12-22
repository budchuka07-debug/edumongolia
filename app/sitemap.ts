import type { MetadataRoute } from "next";
import { gradeLessons } from "@/lib/content/grade-bank";
import { schoolTopics } from "@/lib/content/school-exams";
import { lessonCatalog } from "@/lib/content/lessons";
import { papers } from "@/lib/content/papers";
import { marketplacePaths } from "@/lib/marketplace/queries";
import { siteUrl } from "@/lib/marketplace/seo";

const existing = [
  "",
  "/about",
  "/tutors",
  "/centers",
  "/online",
  "/scholarships",
  "/discounts",
  "/courses",
  "/kids",
  "/exams",
  "/quizzes",
  "/iq",
  "/stories",
  "/contact",
  "/bank",
  "/grade-6/cambridge-science/chemistry",
  "/classroom",
  ...gradeLessons.map((lesson) => `/bank/${lesson.topic.slug}`),
  "/school",
  ...schoolTopics.map((topic) => `/school/${topic.slug}`),
  "/resources",
  "/papers",
  ...papers.filter((paper) => paper.kind === "project").map((paper) => `/papers/${paper.id}`),
  ...lessonCatalog().map((lesson) => `/activities/${lesson.slug}`),
  "/register/student",
  "/register/teacher",
  "/programs/english",
  "/programs/foreign",
  "/programs/international",
  "/programs/travel",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...existing, ...marketplacePaths()];
  return [...new Set(paths)].map((path) => ({
    url: `${siteUrl}${path || "/"}`,
    changeFrequency: "weekly",
    priority: path === "" || path === "/study-abroad/china" ? 1 : 0.7,
  }));
}
