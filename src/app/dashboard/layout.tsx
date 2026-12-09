import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { SidebarNav } from "@/components/sidebar-nav";
import { MobileSidebar } from "@/components/mobile-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthProvider } from "@/components/auth-provider";
import { UserMenu } from "@/components/user-menu";
import { Skeleton } from "@/components/ui/skeleton";

function SidebarNavSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-3 py-4" aria-hidden>
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-14 rounded-lg" />
      ))}
    </div>
  );
}

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <AuthProvider>
      <div className="flex min-h-svh w-full bg-background">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
          <div className="flex h-16 items-center border-b border-sidebar-border px-5">
            <Logo href="/dashboard" />
          </div>
          <div className="flex-1 overflow-y-auto">
            <Suspense fallback={<SidebarNavSkeleton />}>
              <SidebarNav className="px-3 py-4" />
            </Suspense>
          </div>
          <div className="border-t border-sidebar-border p-3">
            <UserMenu />
          </div>
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:justify-end md:px-6">
            <div className="md:hidden">
              <MobileSidebar>
                <div className="mb-4">
                  <Suspense fallback={<SidebarNavSkeleton />}>
                    <SidebarNav />
                  </Suspense>
                </div>
                <div className="mt-auto border-t pt-3">
                  <UserMenu />
                </div>
              </MobileSidebar>
            </div>
            <div className="md:hidden">
              <Logo href="/dashboard" />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
            </div>
          </header>

          <main className="flex-1">{children}</main>
        </div>
      </div>
    </AuthProvider>
  );
}
