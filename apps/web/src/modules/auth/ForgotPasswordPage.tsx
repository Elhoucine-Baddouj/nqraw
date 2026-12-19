import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { ArrowLeft, ArrowRight, LoaderCircle, Mail } from "lucide-react";
import { studentForgotPasswordSchema, type StudentForgotPasswordInput } from "@bac/shared";
import { AuthTextField } from "./AuthTextField";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useStudentForgotPassword } from "./useAuth";

export function ForgotPasswordPage() {
  const forgotPassword = useStudentForgotPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentForgotPasswordInput>({ resolver: zodResolver(studentForgotPasswordSchema) });

  const onSubmit = (data: StudentForgotPasswordInput) => {
    forgotPassword.mutate(data);
  };

  return (
    <StudentAuthShell>
      <h1 className="mb-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">
        Forgot password?
      </h1>
      <p className="mb-6 text-sm leading-relaxed text-white/55">
        Enter the Gmail address linked to your account and we’ll send you a reset link.
      </p>

      {forgotPassword.isSuccess ? (
        <div className="space-y-4">
          <p role="status" className="rounded-xl border border-accent-gold/20 bg-accent-gold/[0.07] px-3.5 py-3 text-sm leading-relaxed text-accent-lavender/90">
            {forgotPassword.data.message}
          </p>
          {forgotPassword.data.devResetUrl && (
            <div className="rounded-xl border border-dashed border-accent-gold/35 bg-black/15 px-3.5 py-3 text-sm">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-gold">Development reset link</p>
              <a href={forgotPassword.data.devResetUrl} className="break-all text-sm text-white/75 underline decoration-accent-gold/40 underline-offset-4 transition hover:text-accent-gold">
                Open reset link
              </a>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <AuthTextField
            id="gmail"
            label="Gmail address"
            type="email"
            autoComplete="email"
            icon={<Mail className="h-4 w-4" />}
            placeholder="you@gmail.com"
            className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
            error={errors.gmail}
            {...register("gmail")}
          />

          {forgotPassword.isError && (
            <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
              {describeAuthError(forgotPassword.error)}
            </p>
          )}

          <button
            type="submit"
            disabled={forgotPassword.isPending}
            aria-busy={forgotPassword.isPending}
            className="group flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#08080d] shadow-[0_10px_30px_-14px_rgba(143,123,255,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
          >
            {forgotPassword.isPending ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Sending reset link...
              </>
            ) : (
              <>
                Send reset link
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}

      <Link to="/login" className="mt-6 inline-flex w-full items-center justify-center gap-2 text-sm font-medium text-accent-gold/90 transition hover:text-accent-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to sign in
      </Link>
    </StudentAuthShell>
  );
}
