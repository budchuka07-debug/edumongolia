import { ChemistryLessonView } from "@/components/chemistry/lesson-view";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ChemistryLessonView slug={slug} />;
}
