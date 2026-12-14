import { Mail } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function EmailDetailPage() {
  const { emailId } = useParams<{ emailId: string }>();

  return (
    <PlaceholderPage
      title="Email & Attachment Details"
      subtitle={`Detailed inspection view for canonical email ${emailId ?? ""}.`}
      phaseBadge="Phase 3.3 Target"
      icon={<Mail className="h-5 w-5" />}
      routePath={`/inbox/${emailId ?? ":emailId"}`}
      plannedCapabilities={[
        "Parsed RFC headers (From, To, CC, BCC, Message-ID, Subject, Received Date)",
        "Upload occurrence history showing duplicate vs new submissions",
        "Attachment table with ClamAV scan status, PDF validation, and file size",
        "Direct links to open linked Documents in Viewer and Extracted Tabs",
      ]}
      quickLinks={
        <Link
          to="/inbox"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to Inbox
        </Link>
      }
    />
  );
}
