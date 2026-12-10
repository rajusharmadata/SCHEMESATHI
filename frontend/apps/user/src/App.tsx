import { AuthProvider } from "@shared/auth/AuthContext";
import { RequireAuth } from "@shared/auth/RouteGuards";
import { AppShell } from "@shared/layout/AppShell";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { ChatPage } from "./features/chat/ChatPage";
import { EligibilityPage } from "./features/eligibility/EligibilityPage";
import { SavedSchemesPage } from "./features/schemes/SavedSchemesPage";
import { SchemesPage } from "./features/schemes/SchemesPage";
import { Sidebar } from "./layout/Sidebar";
import { NotFoundPage } from "./NotFoundPage";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<RequireAuth />}>
            <Route element={<AppShell title="SchemeSathi" renderSidebar={(close) => <Sidebar onClose={close} />} />}>
              <Route index element={<Navigate to="/chat" replace />} />
              {/* One route for new and old chats, so the screen keeps its state when a new chat gets its id */}
              <Route path="chat/:sessionId?" element={<ChatPage />} />
              <Route path="schemes" element={<SchemesPage />} />
              <Route path="eligibility" element={<EligibilityPage />} />
              <Route path="saved" element={<SavedSchemesPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
