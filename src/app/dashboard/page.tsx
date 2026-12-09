import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth-guard";
import { OverviewView } from "@/components/views/overview";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <AuthGuard>
      <OverviewView />
    </AuthGuard>
  );
}
