import { ChemistryShell } from "@/components/chemistry/shell";

export const instant = false;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ChemistryShell>{children}</ChemistryShell>;
}
