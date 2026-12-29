// FraudGraph Intelligence — Register (Create Account) page.
// OTP-based account creation flow: email → OTP verification → account created.
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserPlus, Mail, KeyRound, ShieldCheck, ArrowLeft, ArrowRight, CheckCircle2, Loader2,
} from "lucide-react";
import { useApp } from "../lib/store";
import { sendOtp, verifyOtp, isValidEmail, isBravoConfigured } from "../lib/otp";

type Step = "email" | "otp" | "success";

export function Register({ onAuthed }: { onAuthed?: () => void }) {
  const nav = useNavigate();
  const { toast } = useApp();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const handleSend = async () => {
    if (!isValidEmail(email)) { toast("Enter a valid email address.", "warn"); return; }
    setSending(true);
    const res = await sendOtp(email, "register");
    setSending(false);
    if (res.ok) {
      setDevOtp(res.otp ?? null);
      setStep("otp");
      setCountdown(60);
      toast("OTP sent to your email.", "success");
    } else {
      toast(res.error ?? "Failed to send OTP.", "error");
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== 6) { toast("Enter the 6-digit code.", "warn"); return; }
    setVerifying(true);
    const res = await verifyOtp(email, "register", code);
    setVerifying(false);
    if (res.ok) {
      setStep("success");
      toast("Account created — welcome to FraudGraph.", "success");
      onAuthed?.();
      setTimeout(() => nav("/"), 1800);
    } else {
      toast(res.error ?? "Verification failed.", "error");
    }
  };

  const onDigit = (i: number, v: string) => {
    const digit = v.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = digit;
    setOtp(next);
    if (digit && i < 5) (document.getElementById(`otp-${i + 1}`) as HTMLInputElement)?.focus();
  };

  const resend = async () => {
    setCountdown(60);
    setSending(true);
    const res = await sendOtp(email, "register");
    setSending(false);
    if (res.ok) { setDevOtp(res.otp ?? null); setOtp(["", "", "", "", "", ""]); toast("New OTP sent.", "success"); }
  };

  // countdown tick
  useEffect(() => {
    if (step !== "otp") return;
    const t = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [step]);

  return (
    <div className="fg-auth">
      <div className="fg-auth-card">
        <div className="fg-auth-head">
          <div className="fg-logo fg-logo-float"><UserPlus size={26} /></div>
          <h1>Create your account</h1>
          <p>Verify with a one-time code, then enter FraudGraph.</p>
        </div>

        {step === "email" && (
          <div className="fg-auth-form">
            <label className="fg-field">
              <span className="fg-field-label"><Mail size={15} /> Email address</span>
              <input
                className="fg-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
              />
            </label>
            <button className="fg-btn-primary fg-btn-block" onClick={handleSend} disabled={sending}>
              {sending ? <><Loader2 size={16} className="fg-spin" /> Sending code…</> : <>Send OTP <ArrowRight size={16} /></>}
            </button>
            <div className="fg-auth-foot">
              Already have an account? <button className="fg-link-inline" onClick={() => nav("/login")}>Sign in</button>
            </div>
            {!isBravoConfigured && (
              <div className="fg-otp-hint">
                <ShieldCheck size={14} style={{ color: "var(--accent)" }} />
                Demo mode — the OTP will be shown below for testing until Bravo is configured.
              </div>
            )}
            {devOtp && step === "otp" && (
              <div className="fg-otp-hint" style={{ color: "var(--good)" }}>
                <KeyRound size={14} /> Dev OTP: <strong style={{ color: "var(--good)" }}>{devOtp}</strong>
              </div>
            )}
          </div>
        )}

        {step === "otp" && (
          <div className="fg-auth-form">
            <div className="fg-otp-hint" style={{ justifyContent: "center" }}>
              We sent a 6-digit code to <strong style={{ color: "var(--text)" }}>{email}</strong>
            </div>
            <div className="fg-otp-wrap">
              {otp.map((d, i) => (
                <input
                  key={i}
                  id={`otp-${i}`}
                  className="fg-otp-digit"
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => onDigit(i, e.target.value)}
                />
              ))}
            </div>
            <button className="fg-btn-primary fg-btn-block" onClick={handleVerify} disabled={verifying}>
              {verifying ? <><Loader2 size={16} className="fg-spin" /> Verifying…</> : <>Verify &amp; create account <CheckCircle2 size={16} /></>}
            </button>
            <button className="fg-btn-ghost fg-btn-block" onClick={resend} disabled={countdown > 0 || sending}>
              {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
            </button>
            <div className="fg-auth-foot">
              <button className="fg-link-inline" onClick={() => setStep("email")}>
                <ArrowLeft size={13} /> Use a different email
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="fg-auth-form" style={{ alignItems: "center", textAlign: "center", padding: "20px 0" }}>
            <div className="fg-verdict-banner-ico" style={{ width: 64, height: 64, borderRadius: 18, background: "var(--good)", color: "#fff", display: "grid", placeItems: "center", marginBottom: 8 }}>
              <CheckCircle2 size={34} />
            </div>
            <h2 style={{ margin: "8px 0 4px", fontSize: 20 }}>Account created</h2>
            <p style={{ color: "var(--text-dim)", margin: 0 }}>Redirecting you to the dashboard…</p>
          </div>
        )}
      </div>
    </div>
  );
}
