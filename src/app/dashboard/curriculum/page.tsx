import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";
import { CurriculumView } from "@/components/views/curriculum";

export const metadata: Metadata = {
  title: "Curriculum",
};

export default function CurriculumPage() {
  return (
    <AuthGuard>
      <CurriculumView />
    </AuthGuard>
  );
}
