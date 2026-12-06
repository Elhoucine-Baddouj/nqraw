import { BrowserRouter, Route, Routes } from "react-router";
import { StudentLoginPage } from "../modules/auth/StudentLoginPage";
import { AdminLoginPage } from "../modules/auth/AdminLoginPage";
import { HomePlaceholderPage } from "../modules/home/HomePlaceholderPage";
import { AdminProgramPlaceholderPage } from "../modules/admin/AdminProgramPlaceholderPage";
import { ProtectedAdminRoute, ProtectedStudentRoute } from "./ProtectedRoute";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StudentLoginPage />} />
        <Route
          path="/home"
          element={
            <ProtectedStudentRoute>
              <HomePlaceholderPage />
            </ProtectedStudentRoute>
          }
        />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin/program"
          element={
            <ProtectedAdminRoute>
              <AdminProgramPlaceholderPage />
            </ProtectedAdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
