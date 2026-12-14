import { MessageSquareText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PlaceholderPage } from "../../components/PlaceholderPage.tsx";

export function DocumentChatPage() {
  const { id } = useParams<{ id?: string }>();

  return (
    <PlaceholderPage
      title={id ? "Document AI Chat" : "AI Chat"}
      subtitle={
        id
          ? `Scoped question-answering and verified citations for document ${id}.`
          : "Ask questions across all processed local-operator documents with verified page citations."
      }
      phaseBadge="Phase 3.5 Target"
      icon={<MessageSquareText className="h-5 w-5" />}
      routePath={id ? `/documents/${id}/chat` : "/chat"}
      plannedCapabilities={[
        "Question composer backed by POST /api/questions/ask with document/page/type filters",
        "Verification status indicators (Verified, Citations Valid, Insufficient Evidence, Quota Unavailable)",
        "Expandable deterministic calculation operands and numerical grounding breakdown",
        "Clickable [S#] citation cards deep-linking to source Document Viewer pages",
      ]}
      quickLinks={
        id ? (
          <Link
            to={`/documents/${id}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Open Document Viewer
          </Link>
        ) : null
      }
    />
  );
}
