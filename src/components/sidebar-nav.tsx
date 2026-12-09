"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  FlaskConical,
  Library,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Curriculum",
    href: "/dashboard/curriculum",
    icon: BookOpen,
    description: "Your guided learning path",
  },
  {
    label: "Simulator",
    href: "/dashboard/simulator",
    icon: Activity,
    description: "Watch packets travel hop by hop",
  },
  {
    label: "Interactive Labs",
    href: "/dashboard/labs",
    icon: FlaskConical,
    description: "Hands-on network labs",
  },
  {
    label: "My Progress",
    href: "/dashboard/progress",
    icon: TrendingUp,
    description: "Track what you've mastered",
  },
  {
    label: "Glossary",
    href: "/dashboard/glossary",
    icon: Library,
    description: "Plain-English networking terms",
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard/curriculum") {
    return pathname.startsWith("/dashboard/curriculum") || pathname.startsWith("/dashboard/learn");
  }
  return pathname.startsWith(href);
}

export function SidebarNav({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex flex-col gap-1", className)} aria-label="Main">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <item.icon
              className={cn(
                "size-4.5 shrink-0 transition-colors",
                active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
              )}
              aria-hidden
            />
            <span className="flex flex-col">
              <span>{item.label}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {item.description}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
