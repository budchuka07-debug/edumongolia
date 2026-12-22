import { ChemistryBankDetail } from "@/components/chemistry/bank-list";

export const instant = false;

export default async function Page({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  return <ChemistryBankDetail kind={kind} />;
}
