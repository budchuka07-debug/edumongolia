import { ChemistryQuizRunner } from "@/components/chemistry/quiz-runner";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChemistryQuizRunner assignmentId={id} />;
}
