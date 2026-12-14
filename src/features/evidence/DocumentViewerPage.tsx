import { FileSearch } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <PlaceholderPage
      title="Document Viewer"
      subtitle={`PDF preview, page-by-page extraction telemetry, and job monitor for document ${id ?? ""}.`}
      phaseBadge="Phase 3.4 Target"
      icon={<FileSearch className="h-5 w-5" />}
      routePath={`/documents/${id ?? ":id"}`}
      plannedCapabilities={[
        "Secure inline PDF stream via /api/documents/:id/file with HTTP Range support",
        "Live extraction & embedding status polling (/api/documents/:id/status)",
        "Page directory with printed page numbers and classification labels",
        "Manual Retry trigger preserving existing extraction state",
      ]}
      quickLinks={
        id ? (
          <>
            <Link
              to={`/documents/${id}/extracted`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Extracted Tables & Content
            </Link>
            <Link
              to={`/documents/${id}/chat`}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Ask AI About Document
            </Link>
          </>
        ) : null
      }
    />
  );
}
