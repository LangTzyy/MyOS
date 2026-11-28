import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "../components/layout/Logo";
import { useAuth } from "../auth/AuthContext";

export default function Login() {
  const { signInWithGoogle, error } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSubmitting(true);
    setActionError(null);
    const result = await signInWithGoogle();
    setSubmitting(false);
    if (result.ok) {
      navigate("/dashboard", { replace: true });
    } else {
      setActionError(result.error ?? "Gagal masuk dengan Google.");
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4 py-10">
      <section className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 shadow-xl">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-xl font-semibold">Masuk ke MyFinance</h1>
        <p className="mt-2 text-center text-sm text-muted">
          Gunakan akun Google untuk mengakses data keuangan Anda.
        </p>
        {(actionError || error) && (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400"
          >
            {actionError ?? error}
          </p>
        )}
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSignIn()}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
        >
          <GoogleIcon />
          {submitting ? "Menghubungkan..." : "Masuk dengan Google"}
        </button>
      </section>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path
        fill="#FFC107"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"
      />
      <path
        fill="#FF3D00"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"
      />
      <path
        fill="#4CAF50"
        d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.9a20 20 0 0 0 0 18.2l6.9-5.3Z"
      />
      <path
        fill="#1976D2"
        d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.9 14.9l6.9 5.3C14.4 15.5 18.8 12 24 12Z"
      />
    </svg>
  );
}
