import type { PropsWithChildren } from "react";
import { Navigate } from "react-router";
import { useAdminMe, useStudentMe } from "../modules/auth/useAuth";

export function ProtectedStudentRoute({ children }: PropsWithChildren) {
  const { data, isLoading, isError } = useStudentMe();

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  if (isError || !data) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function ProtectedAdminRoute({ children }: PropsWithChildren) {
  const { data, isLoading, isError } = useAdminMe();

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }
  if (isError || !data) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
