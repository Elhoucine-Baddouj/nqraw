import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router";
import { ArrowRight, LoaderCircle, Mail } from "lucide-react";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useStudentResendVerificationCode, useStudentVerifyEmailCode } from "./useAuth";

interface VerifyEmailLocationState {
  pendingToken: string;
  gmail: string;
  devCode?: string;
}

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const state = location.state as VerifyEmailLocationState | null;
  const [code, setCode] = useState("");
  const verifyCode = useStudentVerifyEmailCode();
  const resendCode = useStudentResendVerificationCode();

  if (!state?.pendingToken) {
    return (
      <StudentAuthShell>
        <h1 className="mb-6 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">
          Email verification
        </h1>
        <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
          We lost track of your sign-up session. Please sign up or log in again.
        </p>
      </StudentAuthShell>
    );
  }

  const { pendingToken, gmail, devCode } = state;

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    verifyCode.mutate(
      { pendingToken, code },
      {
        onSuccess: (profile) => {
          queryClient.setQueryData(["auth", "student", "me"], profile);
          navigate("/home");
        },
      },
    );
  };

  const onResend = () => {
    resendCode.mutate({ pendingToken });
  };

  return (
    <StudentAuthShell>
      <h1 className="mb-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">
        Verify your email
      </h1>
      <p className="mb-6 flex items-center gap-2 text-sm text-white/60">
        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
        We sent a 6-digit code to <span className="font-medium text-white/85">{gmail}</span>
      </p>

      {devCode && (
        <p role="status" className="mb-4 rounded-xl border border-accent-gold/20 bg-accent-gold/[0.07] px-3.5 py-3 text-sm text-accent-lavender/90">
          Dev mode (no SMTP configured): your code is <span className="font-mono font-semibold">{devCode}</span>
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="code" className="mb-1 block text-sm text-white/70">
            Verification code
          </label>
          <input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="w-full rounded-xl bg-[#080b13] px-3.5 py-3.5 text-center text-lg font-mono tracking-[0.5em] text-white outline-none ring-1 ring-white/[0.08] transition focus:ring-2 focus:ring-accent-gold/50"
          />
        </div>

        {verifyCode.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(verifyCode.error)}
          </p>
        )}

        {resendCode.isSuccess && (
          <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-400/[0.08] px-3.5 py-3 text-sm text-emerald-100/90">
            {resendCode.data.alreadyVerified
              ? "This email is already verified. You can log in now."
              : "A new code has been sent to your email."}
            {resendCode.data.devCode && (
              <>
                {" "}Dev code: <span className="font-mono font-semibold">{resendCode.data.devCode}</span>
              </>
            )}
          </p>
        )}

        {resendCode.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(resendCode.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={verifyCode.isPending || code.length !== 6}
          aria-busy={verifyCode.isPending}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#08080d] shadow-[0_10px_30px_-14px_rgba(143,123,255,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {verifyCode.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Verifying...
            </>
          ) : (
            <>
              Verify and continue
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onResend}
          disabled={resendCode.isPending}
          className="w-full text-center text-xs font-medium text-accent-gold/90 transition hover:text-accent-gold hover:underline disabled:opacity-60"
        >
          {resendCode.isPending ? "Sending..." : "Resend code"}
        </button>
      </form>
    </StudentAuthShell>
  );
}
