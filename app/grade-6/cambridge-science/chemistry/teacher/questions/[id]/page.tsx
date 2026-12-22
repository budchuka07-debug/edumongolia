import { ChemistryQuestionEditor } from "@/components/chemistry/teacher-desk";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChemistryQuestionEditor id={id} />;
}
