import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

function LoadingScreen() {
  return (
    <main
      className="grid min-h-dvh place-items-center bg-bg px-6"
      aria-label="Memeriksa sesi"
      role="status"
    >
      <div className="w-full max-w-sm space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-elevated" />
        <div className="h-4 w-full animate-pulse rounded bg-elevated" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-elevated" />
      </div>
    </main>
  );
}

export default function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children ? <>{children}</> : <Outlet />;
}
