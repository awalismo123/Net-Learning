import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";
import { ProgressView } from "@/components/views/progress";

export const metadata: Metadata = {
  title: "My Progress",
};

export default function ProgressPage() {
  return (
    <AuthGuard>
      <ProgressView />
    </AuthGuard>
  );
}
