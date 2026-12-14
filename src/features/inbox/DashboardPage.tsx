import { LayoutDashboard } from "lucide-react";
import { Link } from "react-router-dom";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function DashboardPage() {
  return (
    <PlaceholderPage
      title="Workspace Dashboard"
      subtitle="Overview of local operator emails, attachment scans, document extraction progress, and RAG indexing status."
      phaseBadge="Phase 3.2 Shell"
      icon={<LayoutDashboard className="h-5 w-5" />}
      routePath="/"
      plannedCapabilities={[
        "Backend API health indicator (/api/health)",
        "Summary counts for emails, clean/approved attachments, and documents",
        "Recent EML uploads and processing status queue overview",
        "Quick navigation to Inbox Upload, Documents, and AI Chat",
      ]}
      quickLinks={
        <>
          <Link
            to="/inbox"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Go to Inbox
          </Link>
          <Link
            to="/documents"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Documents
          </Link>
          <Link
            to="/chat"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Open AI Chat
          </Link>
        </>
      }
    />
  );
}
