import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DocumentChatPage } from "../features/answers/DocumentChatPage.tsx";
import { DocumentViewerPage } from "../features/evidence/DocumentViewerPage.tsx";
import { DocumentsListPage } from "../features/evidence/DocumentsListPage.tsx";
import { ExtractedContentPage } from "../features/evidence/ExtractedContentPage.tsx";
import { DashboardPage } from "../features/inbox/DashboardPage.tsx";
import { EmailDetailPage } from "../features/inbox/EmailDetailPage.tsx";
import { InboxUploadPage } from "../features/inbox/InboxUploadPage.tsx";
import { AppLayout } from "./AppLayout.tsx";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="inbox" element={<InboxUploadPage />} />
          <Route path="inbox/:emailId" element={<EmailDetailPage />} />
          <Route path="documents" element={<DocumentsListPage />} />
          <Route path="documents/:id" element={<DocumentViewerPage />} />
          <Route path="documents/:id/extracted" element={<ExtractedContentPage />} />
          <Route path="documents/:id/chat" element={<DocumentChatPage />} />
          <Route path="chat" element={<DocumentChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
