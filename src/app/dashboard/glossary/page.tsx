import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";
import { GlossaryView } from "@/components/views/glossary";

export const metadata: Metadata = {
  title: "Glossary",
};

export default function GlossaryPage() {
  return (
    <AuthGuard>
      <GlossaryView />
    </AuthGuard>
  );
}
