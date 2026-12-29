// FraudGraph Intelligence — Forgot Password page.
// OTP-based password reset flow using the same Bravo OTP service.
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  KeyRound, Mail, ArrowRight, CheckCircle2, Loader2, ArrowLeft, Lock,
} from "lucide-react";
import { useApp } from "../lib/store";
import { sendOtp, verifyOtp, isValidEmail } from "../lib/otp";

type Step = "email" | "otp" | "reset" | "done";

export function Forgot() {
  const nav = useNavigate();
  const { toast } = useApp();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPass, setNewPass] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const handleSend = async () => {
    if (!isValidEmail(email)) { toast("Enter a valid email address.", "warn"); return; }
    setSending(true);
    const res = await sendOtp(email, "forgot");
    setSending(false);
    if (res.ok) {
      setDevOtp(res.otp ?? null);
      setStep("otp");
      setCountdown(60);
      toast("Reset code sent to your email.", "success");
    } else {
      toast(res.error ?? "Failed to send code.", "error");
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== 6) { toast("Enter the 6-digit code.", "warn"); return; }
    setVerifying(true);
    const res = await verifyOtp(email, "forgot", code);
    setVerifying(false);
    if (res.ok) { setStep("reset"); }
    else { toast(res.error ?? "Verification failed.", "error"); }
  };

  const handleReset = () => {
    if (newPass.length < 6) { toast("Password must be at least 6 characters.", "warn"); return; }
    setStep("done");
    toast("Password reset — you can now sign in.", "success");
    setTimeout(() => nav("/login"), 1800);
  };

  const onDigit = (i: number, v: string) => {
    const digit = v.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[i] = digit;
    setOtp(next);
    if (digit && i < 5) (document.getElementById(`fp-otp-${i + 1}`) as HTMLInputElement)?.focus();
  };

  const resend = async () => {
    setCountdown(60);
    setSending(true);
    const res = await sendOtp(email, "forgot");
    setSending(false);
    if (res.ok) { setDevOtp(res.otp ?? null); setOtp(["", "", "", "", "", ""]); toast("New code sent.", "success"); }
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
          <div className="fg-logo fg-logo-float"><KeyRound size={26} /></div>
          <h1>Reset password</h1>
          <p>Verify your identity with a one-time code, then set a new password.</p>
        </div>

        {step === "email" && (
          <div className="fg-auth-form">
            <label className="fg-field">
              <span className="fg-field-label"><Mail size={15} /> Email address</span>
              <input className="fg-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
            </label>
            <button className="fg-btn-primary fg-btn-block" onClick={handleSend} disabled={sending}>
              {sending ? <><Loader2 size={16} className="fg-spin" /> Sending code…</> : <>Send reset code <ArrowRight size={16} /></>}
            </button>
            <div className="fg-auth-foot">
              <button className="fg-link-inline" onClick={() => nav("/login")}>Back to sign in</button>
            </div>
          </div>
        )}

        {step === "otp" && (
          <div className="fg-auth-form">
            <div className="fg-otp-hint" style={{ justifyContent: "center" }}>
              Code sent to <strong style={{ color: "var(--text)" }}>{email}</strong>
            </div>
            <div className="fg-otp-wrap">
              {otp.map((d, i) => (
                <input key={i} id={`fp-otp-${i}`} className="fg-otp-digit" type="text" inputMode="numeric" maxLength={1} value={d} onChange={(e) => onDigit(i, e.target.value)} />
              ))}
            </div>
            {devOtp && (
              <div className="fg-otp-hint" style={{ color: "var(--good)" }}>
                <KeyRound size={14} /> Dev code: <strong style={{ color: "var(--good)" }}>{devOtp}</strong>
              </div>
            )}
            <button className="fg-btn-primary fg-btn-block" onClick={handleVerify} disabled={verifying}>
              {verifying ? <><Loader2 size={16} className="fg-spin" /> Verifying…</> : <>Verify identity <ArrowRight size={16} /></>}
            </button>
            <button className="fg-btn-ghost fg-btn-block" onClick={resend} disabled={countdown > 0 || sending}>
              {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
            </button>
          </div>
        )}

        {step === "reset" && (
          <div className="fg-auth-form">
            <div className="fg-otp-hint" style={{ justifyContent: "center" }}>
              <CheckCircle2 size={14} style={{ color: "var(--good)" }} /> Identity verified — set a new password
            </div>
            <label className="fg-field">
              <span className="fg-field-label"><Lock size={15} /> New password</span>
              <input className="fg-input" type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="At least 6 characters" />
            </label>
            <button className="fg-btn-primary fg-btn-block" onClick={handleReset}>
              <CheckCircle2 size={16} /> Reset password
            </button>
          </div>
        )}

        {step === "done" && (
          <div className="fg-auth-form" style={{ alignItems: "center", textAlign: "center", padding: "24px 0" }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: "var(--good)", color: "#fff", display: "grid", placeItems: "center", marginBottom: 8 }}>
              <CheckCircle2 size={34} />
            </div>
            <h2 style={{ margin: "8px 0 4px", fontSize: 20 }}>Password reset</h2>
            <p style={{ color: "var(--text-dim)", margin: 0 }}>Redirecting to sign in…</p>
          </div>
        )}

        <div className="fg-auth-foot">
          <button className="fg-link-inline" onClick={() => nav("/login")}><ArrowLeft size={13} /> Back to sign in</button>
        </div>
      </div>
    </div>
  );
}
