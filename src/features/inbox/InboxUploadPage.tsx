import { Inbox } from "lucide-react";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function InboxUploadPage() {
  return (
    <PlaceholderPage
      title="Email Inbox & EML Upload"
      subtitle="Upload single or batch .eml files, monitor ClamAV and MIME inspection results, and inspect deduplicated email occurrences."
      phaseBadge="Phase 3.3 Target"
      icon={<Inbox className="h-5 w-5" />}
      routePath="/inbox"
      plannedCapabilities={[
        "Drag-and-drop multi-file .eml uploader (up to 20 files) with Axios progress bar",
        "Auto-process toggle backed by BullMQ or synchronous fallback",
        "Email listing with sender, subject, scan status, and attachment counts",
        "Inline Process and safe Delete actions with React Query polling",
      ]}
    />
  );
}
