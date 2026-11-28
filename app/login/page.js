"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabaseClient";
import { SiteFooter, SiteHeader } from "../components/Brand";
import "./login.css";

function PasswordResetRequest() {
  const details = useRef(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (window.location.hash === "#forgot-password") {
      details.current.open = true;
    }
  }, []);

  async function requestReset(event) {
    event.preventDefault();
    if (sending) return;

    const email = String(new FormData(event.currentTarget).get("email") || "").trim();
    setSending(true);
    setMessage("");

    try {
      const { hostname, origin } = window.location;
      const recoveryOrigin = ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
        ? origin
        : "https://track.richmondexpresscouriers.co.uk";
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("/reset-password", recoveryOrigin).href,
      });

      if (error?.status === 429) {
        setMessage("Too many requests. Wait a moment and try again.");
      } else if (error) {
        setMessage("We couldn’t request a reset link. Try again in a moment.");
      } else {
        setSent(true);
      }
    } catch {
      setMessage("Unable to connect. Check your internet connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <details className="login-recovery" id="forgot-password" ref={details}>
      <summary>Forgot password?</summary>
      {sent ? (
        <p className="recovery-message" role="status">If there’s a dashboard account for that email address, a password reset link will arrive shortly. Check your junk folder if needed.</p>
      ) : (
        <form onSubmit={requestReset} aria-busy={sending}>
          <label htmlFor="recovery-email">Your dashboard email address</label>
          <input id="recovery-email" name="email" type="email" autoComplete="email" required />
          {message && <p className="error" role="alert">{message}</p>}
          <button className="submit" type="submit" disabled={sending}>
            {sending ? "Requesting link…" : "Send reset link"}
          </button>
        </form>
      )}
    </details>
  );
}

export default function LoginPage() {
const router = useRouter();
const [message, setMessage] = useState("");
const [loading, setLoading] = useState(false);
const [showPassword, setShowPassword] = useState(false);
const [capsLock, setCapsLock] = useState(false);
const [signedIn, setSignedIn] = useState(false);
useEffect(() => {
let active = true;
supabase.auth.getSession().then(({data}) => { if (active) setSignedIn(Boolean(data.session)); }).catch(() => {});
return () => { active = false; };
}, []);
async function handleLogin(e) {
e.preventDefault();
if (loading) return;
const form = new FormData(e.currentTarget);
setLoading(true);
setMessage("");
try {
const { error } = await supabase.auth.signInWithPassword({email: String(form.get("email") || "").trim(), password: String(form.get("password") || "")});
if (error) { setMessage(error.status === 429 ? "Too many attempts. Please wait a moment before trying again." : "We couldn’t sign you in. Check your email and password, then try again."); return; }
router.replace("/admin");
} catch { setMessage("Unable to connect. Check your internet connection and try again."); }
finally { setLoading(false); }
}
return <>
<SiteHeader staff />
<main className="rec-login" id="main-content">
<header className="login-heading"><h1>Delivery dashboard</h1><p>Sign in to manage your jobs and delivery updates.</p></header>
<div className="login-shell">
<section className="login-card" aria-labelledby="login-title"><h2 id="login-title">Staff sign-in</h2>
{signedIn && <div className="session"><p>You’re already signed in on this browser.</p><a href="/admin">Continue to dashboard →</a></div>}
<form onSubmit={handleLogin} aria-busy={loading}>
<label htmlFor="login-email">Email address</label><input id="login-email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required placeholder="you@example.com" onChange={()=>setMessage("")} />
<label htmlFor="login-password">Password</label><div className="password-field"><input id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required aria-describedby={capsLock ? "caps-warning" : undefined} onKeyUp={e=>setCapsLock(e.getModifierState("CapsLock"))} onKeyDown={e=>setCapsLock(e.getModifierState("CapsLock"))} onBlur={()=>setCapsLock(false)} onChange={()=>setMessage("")} /><button className="reveal" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={()=>setShowPassword(value=>!value)}>{showPassword ? "Hide" : "Show"}</button></div>
{capsLock && <p className="caps" id="caps-warning">Caps Lock is on.</p>}
{message && <p className="error" role="alert">{message}</p>}
<button className="submit" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in →"}</button>
</form>
<PasswordResetRequest />
</section>
<a className="back" href="/">← Customer tracking</a>
</div></main>
<SiteFooter staff />
</>;
}
