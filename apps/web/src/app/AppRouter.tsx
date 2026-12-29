import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { StudentLoginPage } from "../modules/auth/StudentLoginPage";
import { StudentSignupPage } from "../modules/auth/StudentSignupPage";
import { AdminLoginPage } from "../modules/auth/AdminLoginPage";
import { GoogleCompleteSignupPage } from "../modules/auth/GoogleCompleteSignupPage";
import { ForgotPasswordPage } from "../modules/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "../modules/auth/ResetPasswordPage";
import { VerifyEmailPage } from "../modules/auth/VerifyEmailPage";
import { HomePage } from "../modules/home/HomePage";
import { LandingPage } from "../modules/home/LandingPage";
import { PlannerPage } from "../modules/planner/PlannerPage";
import { FocusPage } from "../modules/focus/FocusPage";
import { CanvasPage } from "../modules/canvas/CanvasPage";
import { NotesPage } from "../modules/notes/NotesPage";
import { CalculatorPage } from "../modules/calculator/CalculatorPage";
import { AssistantPage } from "../modules/assistant/AssistantPage";
import { SettingsPage } from "../modules/settings/SettingsPage";
import { StudentShell } from "../modules/student-shell/StudentShell";
import { ProgramPage } from "../modules/program/ProgramPage";
import { MySpacePage } from "../modules/my-space/MySpacePage";
import { NewsPage } from "../modules/news/NewsPage";
import { AdminNewsPage } from "../modules/admin/AdminNewsPage";
import { PdfViewerPage } from "../modules/program/PdfViewerPage";
import { AdminProgramPage } from "../modules/admin/AdminProgramPage";
import { AdminCodeProgramsPage } from "../modules/admin/AdminCodeProgramsPage";
import { AdminStudentsPage } from "../modules/admin/AdminStudentsPage";
import { ProtectedAdminRoute, ProtectedStudentRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<StudentLoginPage />} />
        <Route path="/signup" element={<StudentSignupPage />} />
        <Route path="/auth/google/callback" element={<GoogleCompleteSignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        <Route
          element={
            <ProtectedStudentRoute>
              <StudentShell />
            </ProtectedStudentRoute>
          }
        >
          <Route path="/home" element={<HomePage />} />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/program" element={<ProgramPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/my-space" element={<MySpacePage />} />
          <Route path="/focus" element={<FocusPage />} />
          <Route path="/canvas" element={<CanvasPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route
          path="/program/viewer/:fileId"
          element={
            <ProtectedStudentRoute>
              <PdfViewerPage />
            </ProtectedStudentRoute>
          }
        />

        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin/program"
          element={
            <ProtectedAdminRoute>
              <AdminProgramPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/code-programs"
          element={
            <ProtectedAdminRoute>
              <AdminCodeProgramsPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedAdminRoute>
              <AdminStudentsPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="/admin/news"
          element={
            <ProtectedAdminRoute>
              <AdminNewsPage />
            </ProtectedAdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
