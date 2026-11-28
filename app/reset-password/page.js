"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { SiteFooter, SiteHeader } from "../components/Brand";
import "../login/login.css";

const invalidLink = "This reset link is missing, expired or already used. Request a new one to continue.";

async function getRecoveryClient() {
  const callback = new URL(window.location.href);
  const fragment = new URLSearchParams(callback.hash.slice(1));

  try {
    if (fragment.get("type") !== "recovery" || !fragment.has("access_token") || !fragment.has("refresh_token")) {
      return null;
    }

    // Isolate the recovery session from the application's persistent staff sign-in.
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false, storageKey: "richmond-password-recovery" } },
    );

    // Initialization validates the recovery callback with Supabase. Checking the
    // isolated session also works if PASSWORD_RECOVERY fired before hydration.
    const { error: callbackError } = await client.auth.initialize();
    if (callbackError) return null;

    const { data, error } = await client.auth.getSession();
    return !error && data.session ? client : null;
  } finally {
    if (window.location.pathname === callback.pathname && (window.location.hash || window.location.search)) {
      window.history.replaceState(window.history.state, "", callback.pathname);
    }
  }
}

export default function ResetPasswordPage() {
  const recoveryAttempt = useRef(null);
  const [recovery, setRecovery] = useState(undefined);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    recoveryAttempt.current ??= getRecoveryClient().catch(() => null);
    recoveryAttempt.current.then(client => {
      if (active) setRecovery(client);
    });

    return () => { active = false; };
  }, []);

  async function updatePassword(event) {
    event.preventDefault();
    if (!recovery || saving) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get("password") || "");
    if (password !== fields.get("confirmation")) {
      setMessage("The passwords don’t match. Re-enter the same new password in both fields.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await recovery.auth.updateUser({ password });

      if (error?.status === 401 || error?.code === "session_not_found" || error?.name === "AuthSessionMissingError") {
        form.reset();
        setRecovery(null);
      } else if (error?.code === "same_password") {
        setMessage("Choose a password that’s different from your current one.");
      } else if (error?.code === "weak_password") {
        setMessage("Choose a longer, stronger password and try again.");
      } else if (error) {
        setMessage("We couldn’t change your password. Try again or request a new reset link.");
      } else {
        form.reset();
        setSaved(true);
        setRecovery(null);
        recoveryAttempt.current = null;
        void recovery.auth.signOut({ scope: "local" }).catch(() => {});
      }
    } catch {
      setMessage("Unable to connect. Check your internet connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <SiteHeader staff />
      <main className="rec-login" id="main-content">
        <header className="login-heading">
          <h1>Reset your password</h1>
          <p>Delivery dashboard</p>
        </header>
        <div className="login-shell">
          <section className="login-card" aria-labelledby="reset-title">
            <h2 id="reset-title">{saved ? "Password updated" : "Choose a new password"}</h2>
            {saved ? (
              <>
                <p className="recovery-message" role="status">You can now sign in with your new password.</p>
                <a className="recovery-link" href="/login">Sign in to the dashboard</a>
              </>
            ) : recovery === undefined ? (
              <p role="status">Checking your reset link…</p>
            ) : recovery === null ? (
              <>
                <p className="recovery-message" role="alert">{invalidLink}</p>
                <a className="recovery-link" href="/login#forgot-password">Request a new reset link</a>
              </>
            ) : (
              <form className="reset-form" onSubmit={updatePassword} aria-busy={saving}>
                <label htmlFor="reset-password">New password</label>
                <input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={6} required />
                <label htmlFor="reset-confirmation">Confirm new password</label>
                <input id="reset-confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={6} required />
                {message && <p className="error" role="alert">{message}</p>}
                <button className="submit" type="submit" disabled={saving}>
                  {saving ? "Updating password…" : "Update password"}
                </button>
              </form>
            )}
          </section>
          {!saved && <a className="back" href="/login">← Back to staff sign-in</a>}
        </div>
      </main>
      <SiteFooter staff />
    </>
  );
}
