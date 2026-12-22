import type { Metadata } from "next";
import { ChemistryDashboard } from "@/components/chemistry/dashboard";

export const metadata: Metadata = {
  title: "6-р анги · Хими",
  description: "Grade 6 Cambridge Science chemistry working classroom. Not an official Cambridge syllabus.",
};

export default function Page() {
  return <ChemistryDashboard />;
}
