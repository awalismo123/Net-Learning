import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";
import { LabsView } from "@/components/views/labs";

export const metadata: Metadata = {
  title: "Interactive Labs",
};

export default function LabsPage() {
  return (
    <AuthGuard>
      <LabsView />
    </AuthGuard>
  );
}
