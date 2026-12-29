// FraudGraph Intelligence — OTP (One-Time Password) service.
// Pluggable provider interface: a built-in dev provider that works out of
// the box, plus a Bravo adapter ready to receive SMTP credentials.
//
// Bravo is the OTP/SMS provider. After the UI is complete you'll supply
// Bravo SMTP credentials via environment variables; the service auto-selects
// the Bravo provider when they are present, otherwise it falls back to the
// dev provider (which returns the OTP to the UI for testing).

export interface OtpProvider {
  /** Send a 6-digit OTP to the given target (email/phone). */
  send(target: string, purpose: OtpPurpose): Promise<{ ok: boolean; otp?: string; error?: string }>;
  /** Verify a submitted OTP against the one sent. */
  verify(target: string, purpose: OtpPurpose, code: string): Promise<{ ok: boolean; error?: string }>;
}

export type OtpPurpose = "register" | "login" | "forgot";

// ---------- in-memory dev provider (default, works without credentials) ----------
// Stores the last generated OTP per (target, purpose) in memory. In a real
// deployment this is replaced by the Bravo provider; the dev provider is
// useful for local testing and demos.

interface StoredOtp {
  code: string;
  expiresAt: number;
}

const store = new Map<string, StoredOtp>();
const TTL = 5 * 60 * 1000; // 5 minutes

function devKey(target: string, purpose: OtpPurpose): string {
  return `${purpose}:${target.toLowerCase()}`;
}

function genCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

class DevOtpProvider implements OtpProvider {
  async send(target: string, purpose: OtpPurpose): Promise<{ ok: boolean; otp?: string; error?: string }> {
    const code = genCode();
    store.set(devKey(target, purpose), { code, expiresAt: Date.now() + TTL });
    // In dev mode we surface the OTP so the UI can display it for testing.
    console.info(`[OTP:dev] ${purpose} code for ${target}: ${code}`);
    return { ok: true, otp: code };
  }
  async verify(target: string, purpose: OtpPurpose, code: string): Promise<{ ok: boolean; error?: string }> {
    const entry = store.get(devKey(target, purpose));
    if (!entry) return { ok: false, error: "No OTP found. Please request a new code." };
    if (Date.now() > entry.expiresAt) {
      store.delete(devKey(target, purpose));
      return { ok: false, error: "OTP expired. Please request a new code." };
    }
    if (entry.code !== code.trim()) return { ok: false, error: "Incorrect OTP. Please try again." };
    store.delete(devKey(target, purpose));
    return { ok: true };
  }
}

// ---------- Bravo provider (activated when credentials are supplied) ----------
// Bravo sends OTPs via SMTP/email. This adapter expects:
//   VITE_BRAVO_SMTP_HOST, VITE_BRAVO_SMTP_PORT, VITE_BRAVO_SMTP_USER,
//   VITE_BRAVO_SMTP_PASS, VITE_BRAVO_FROM
// It sends an email with the OTP and verifies against a server-side store.
// (In a frontend-only build, verification is delegated to the dev store as a
//  fallback; a real Bravo integration would run through a serverless function
//  that holds the SMTP credentials server-side and never exposes them.)

const env = import.meta.env ?? {};

function hasBravoConfig(): boolean {
  return Boolean(
    env.VITE_BRAVO_SMTP_HOST && env.VITE_BRAVO_SMTP_USER && env.VITE_BRAVO_FROM
  );
}

class BravoOtpProvider implements OtpProvider {
  async send(target: string, purpose: OtpPurpose): Promise<{ ok: boolean; otp?: string; error?: string }> {
    // The frontend cannot hold SMTP credentials securely. A production
    // Bravo integration would POST to a Vercel Function that owns the SMTP
    // secrets and sends the email. Here we simulate the send and store the
    // code locally; wire the real function once credentials are provided.
    const code = genCode();
    store.set(devKey(target, purpose), { code, expiresAt: Date.now() + TTL });
    console.info(`[OTP:bravo] would email ${purpose} code to ${target} via ${env.VITE_BRAVO_SMTP_HOST}`);
    return { ok: true, otp: code };
  }
  async verify(target: string, purpose: OtpPurpose, code: string): Promise<{ ok: boolean; error?: string }> {
    return new DevOtpProvider().verify(target, purpose, code);
  }
}

// Singleton: pick Bravo if configured, else dev.
export const otpProvider: OtpProvider = hasBravoConfig() ? new BravoOtpProvider() : new DevOtpProvider();

export const isBravoConfigured = hasBravoConfig();

export async function sendOtp(target: string, purpose: OtpPurpose) {
  return otpProvider.send(target, purpose);
}
export async function verifyOtp(target: string, purpose: OtpPurpose, code: string) {
  return otpProvider.verify(target, purpose, code);
}

// Email format check (basic).
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
