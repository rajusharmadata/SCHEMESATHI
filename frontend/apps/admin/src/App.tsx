import { AuthProvider } from "@shared/auth/AuthContext";
import { RequireAuth } from "@shared/auth/RouteGuards";
import { AppShell } from "@shared/layout/AppShell";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { SchemesPage } from "./features/schemes/SchemesPage";
import { UnansweredPage } from "./features/unanswered/UnansweredPage";
import { Sidebar } from "./layout/Sidebar";
import { NotFoundPage } from "./NotFoundPage";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* The server checks the ADMIN role on every request too. This only keeps other people out of the screens. */}
          <Route element={<RequireAuth role="ADMIN" />}>
            <Route element={<AppShell title="SchemeSathi Admin" renderSidebar={(close) => <Sidebar onClose={close} />} />}>
              <Route index element={<Navigate to="/schemes" replace />} />
              <Route path="schemes" element={<SchemesPage />} />
              <Route path="unanswered" element={<UnansweredPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
