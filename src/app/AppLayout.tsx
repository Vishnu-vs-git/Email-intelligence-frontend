import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  Inbox,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { fetchHealthStatus } from "../services/api.ts";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/chat", label: "AI Chat", icon: MessageSquareText },
];

function resolveHeaderTitle(pathname: string): string {
  if (pathname === "/") return "Dashboard";
  if (pathname === "/inbox") return "Email Inbox & EML Upload";
  if (pathname.startsWith("/inbox/")) return "Email & Attachment Details";
  if (pathname === "/documents") return "Documents";
  if (/^\/documents\/[^/]+\/extracted$/.test(pathname)) {
    return "Extracted Content & Tables";
  }
  if (/^\/documents\/[^/]+\/chat$/.test(pathname)) {
    return "Document AI Chat";
  }
  if (pathname.startsWith("/documents/")) return "Document Viewer";
  if (pathname === "/chat") return "AI Chat";
  return "DocIntel";
}

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  const healthQuery = useQuery({
    queryKey: ["system", "health"],
    queryFn: fetchHealthStatus,
    refetchInterval: 30_000,
    retry: 0,
  });

  const pageTitle = resolveHeaderTitle(location.pathname);

  const renderNavLinks = (onNavigate?: () => void) =>
    NAV_ITEMS.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      );
    });

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-white">
            DI
          </div>
          <div>
            <div className="text-sm font-semibold leading-none text-slate-900">
              DocIntel
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Document Intelligence
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {renderNavLinks()}
        </nav>

        <div className="border-t border-slate-200 p-3 text-xs text-slate-500">
          <div className="font-medium text-slate-700">Local Operator Workspace</div>
          <div className="mt-0.5 truncate">Single-user extraction & RAG</div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-semibold text-slate-900">DocIntel</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3" aria-label="Mobile navigation">
              {renderNavLinks(() => setMobileNavOpen(false))}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-semibold text-slate-900">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {healthQuery.isLoading ? (
              <StatusBadge label="API: Checking" tone="neutral" />
            ) : healthQuery.isSuccess && healthQuery.data.success ? (
              <StatusBadge
                label={`API: Online (${healthQuery.data.environment})`}
                tone="success"
              />
            ) : (
              <StatusBadge label="API: Offline" tone="warning" />
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{<Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
