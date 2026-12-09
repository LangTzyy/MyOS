import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Transactions from "./pages/Transactions";
import Wallets from "./pages/Wallets";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Assistant from "./pages/Assistant";
import { TransactionProvider } from "./store/TransactionContext";
import { ChatProvider } from "./chat/ChatContext";

export default function App() {
  const { loading, user } = useAuth();

  if (loading) {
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

  return (
    <TransactionProvider key={user?.uid ?? "signed-out"}>
    <ChatProvider>
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route element={<ProtectedRoute />}>
        <Route
          element={<AppLayout />}
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transaksi" element={<Transactions />} />
          <Route path="/dompet" element={<Wallets />} />
          <Route path="/laporan" element={<Reports />} />
          <Route path="/asisten" element={<Assistant />} />
          <Route path="/pengaturan" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
    </ChatProvider>
    </TransactionProvider>
  );
}
