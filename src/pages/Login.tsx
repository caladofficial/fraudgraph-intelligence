// FraudGraph Intelligence — Login (Sign-in) page.
// Email + OTP login flow, with forgot-password link. Premium glassmorphism UI.
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogIn, Mail, ShieldCheck, ArrowRight, Eye, EyeOff, KeyRound, Loader2, AlertTriangle,
} from "lucide-react";
import { useApp } from "../lib/store";
import { sendOtp, verifyOtp, isValidEmail, isBravoConfigured } from "../lib/otp";

type Step = "password" | "otp";

export function Login({ onAuthed }: { onAuthed?: () => void }) {
  const nav = useNavigate();
  const { toast } = useApp();
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [show, setShow] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  // demo login: accept any credentials, or skip OTP in demo mode
  const handleLogin = () => {
    if (!isValidEmail(email) || !password) { toast("Enter your email and password.", "warn"); return; }
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      toast("Signed in successfully.", "success");
      onAuthed?.();
      nav("/");
    }, 700);
  };

  const handleSendOtp = async () => {
    if (!isValidEmail(email)) { toast("Enter a valid email address.", "warn"); return; }
    setSending(true);
    const res = await sendOtp(email, "login");
    setSending(false);
    if (res.ok) {
      setDevOtp(res.otp ?? null);
      setStep("otp");
      setCountdown(60);
      toast("Login OTP sent to your email.", "success");
    } else {
      toast(res.error ?? "Failed to send OTP.", "error");
    }
  };

  const handleVerifyOtp = async () => {
    const code = otp.join("");
    if (code.length !== 6) { toast("Enter the 6-digit code.", "warn"); return; }
    setVerifying(true);
    const res = await verifyOtp(email, "login", code);
    setVerifying(false);
    if (res.ok) {
      toast("Signed in successfully.", "success");
      onAuthed?.();
      nav("/");
    } else {
      toast(res.error ?? "Verification failed.", "error");
    }
  };

  const onDigit = (i: number, v: string) => {
    const digit = v.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = digit;
    setOtp(next);
    if (digit && i < 5) (document.getElementById(`login-otp-${i + 1}`) as HTMLInputElement)?.focus();
  };

  const resend = async () => {
    setCountdown(60);
    setSending(true);
    const res = await sendOtp(email, "login");
    setSending(false);
    if (res.ok) { setDevOtp(res.otp ?? null); setOtp(["", "", "", "", "", ""]); toast("New OTP sent.", "success"); }
  };

  useEffect(() => {
    if (step !== "otp") return;
    const t = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [step]);

  return (
    <div className="fg-auth">
      <div className="fg-auth-card">
        <div className="fg-auth-head">
          <div className="fg-logo fg-logo-float"><LogIn size={26} /></div>
          <h1>Welcome back</h1>
          <p>Sign in to your FraudGraph investigation workspace.</p>
        </div>

        {step === "password" ? (
          <div className="fg-auth-form">
            <label className="fg-field">
              <span className="fg-field-label"><Mail size={15} /> Email address</span>
              <input
                className="fg-input" type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com"
              />
            </label>
            <label className="fg-field">
              <span className="fg-field-label"><KeyRound size={15} /> Password</span>
              <div className="fg-pass-wrap">
                <input
                  className="fg-input" type={show ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                />
                <button type="button" className="fg-icon-btn" onClick={() => setShow((s) => !s)}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <button className="fg-btn-primary fg-btn-block" onClick={handleLogin} disabled={verifying}>
              {verifying ? <><Loader2 size={16} className="fg-spin" /> Signing in…</> : <>Sign in <ArrowRight size={16} /></>}
            </button>
            <div className="fg-auth-row">
              <button className="fg-link-inline" onClick={handleSendOtp} disabled={sending}>
                {sending ? "Sending…" : "Sign in with OTP instead"}
              </button>
              <button className="fg-link-inline" onClick={() => nav("/forgot")}>Forgot password?</button>
            </div>
            {!isBravoConfigured && (
              <div className="fg-otp-hint">
                <AlertTriangle size={14} style={{ color: "var(--warn)" }} />
                Demo mode — any credentials sign in. Bravo OTP will activate once configured.
              </div>
            )}
          </div>
        ) : (
          <div className="fg-auth-form">
            <div className="fg-otp-hint" style={{ justifyContent: "center" }}>
              Enter the code sent to <strong style={{ color: "var(--text)" }}>{email}</strong>
            </div>
            <div className="fg-otp-wrap">
              {otp.map((d, i) => (
                <input
                  key={i} id={`login-otp-${i}`} className="fg-otp-digit"
                  type="text" inputMode="numeric" maxLength={1} value={d}
                  onChange={(e) => onDigit(i, e.target.value)}
                />
              ))}
            </div>
            {devOtp && (
              <div className="fg-otp-hint" style={{ color: "var(--good)" }}>
                <KeyRound size={14} /> Dev OTP: <strong style={{ color: "var(--good)" }}>{devOtp}</strong>
              </div>
            )}
            <button className="fg-btn-primary fg-btn-block" onClick={handleVerifyOtp} disabled={verifying}>
              {verifying ? <><Loader2 size={16} className="fg-spin" /> Verifying…</> : <>Verify &amp; sign in <ArrowRight size={16} /></>}
            </button>
            <button className="fg-btn-ghost fg-btn-block" onClick={resend} disabled={countdown > 0 || sending}>
              {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
            </button>
            <div className="fg-auth-foot">
              <button className="fg-link-inline" onClick={() => setStep("password")}>Back to password</button>
            </div>
          </div>
        )}

        <div className="fg-auth-foot">
          New to FraudGraph? <button className="fg-link-inline" onClick={() => nav("/register")}>Create an account</button>
        </div>
      </div>
    </div>
  );
}
