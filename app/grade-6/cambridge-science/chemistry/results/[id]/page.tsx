import { ChemistryResultDetail } from "@/components/chemistry/results-view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChemistryResultDetail id={id} />;
}
