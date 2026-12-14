import { TableProperties } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function ExtractedContentPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <PlaceholderPage
      title="Extracted Content & Tables"
      subtitle={`Structured narrative blocks, financial/general tables, charts, and images for document ${id ?? ""}.`}
      phaseBadge="Phase 3.4 Target"
      icon={<TableProperties className="h-5 w-5" />}
      routePath={`/documents/${id ?? ":id"}/extracted`}
      plannedCapabilities={[
        "Page-filtered extraction retrieval (?page=N) for fast multi-page navigation",
        "Structured financial and non-financial tables with column labels and note references",
        "Explicit visual distinction for [EMPTY], [MISSING], dashes, and numeric 0 cells",
        "Authenticated chart and extracted image previews via /api/documents/:id/assets/...",
      ]}
      quickLinks={
        id ? (
          <Link
            to={`/documents/${id}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to PDF Viewer
          </Link>
        ) : null
      }
    />
  );
}
