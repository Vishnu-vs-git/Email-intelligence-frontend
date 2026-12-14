import { Files } from "lucide-react";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function DocumentsListPage() {
  return (
    <PlaceholderPage
      title="Processed Documents"
      subtitle="Directory of local-operator PDF documents linked from approved email attachments."
      phaseBadge="Phase 3.4 Target"
      icon={<Files className="h-5 w-5" />}
      routePath="/documents"
      plannedCapabilities={[
        "Local-operator document list filtered automatically by server context",
        "Page, table, chart, and image extraction counts per document",
        "Status badges (PENDING, PROCESSING, COMPLETED, FAILED)",
        "Quick actions for PDF Viewer, Extracted Content, Retry, and AI Chat",
      ]}
    />
  );
}
