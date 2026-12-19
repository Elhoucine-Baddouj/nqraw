import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { studentResetPasswordSchema } from "@bac/shared";
import { AuthTextField } from "./AuthTextField";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useStudentResetPassword } from "./useAuth";

const formSchema = studentResetPasswordSchema.omit({ token: true });
type FormInput = { newPassword: string };

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [showPassword, setShowPassword] = useState(false);
  const resetPassword = useStudentResetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput>({ resolver: zodResolver(formSchema) });

  if (!token) {
    return <Navigate to="/forgot-password" replace />;
  }

  const onSubmit = (data: FormInput) => {
    resetPassword.mutate(
      { ...data, token },
      { onSuccess: () => navigate("/login?reset=success") },
    );
  };

  return (
    <StudentAuthShell>
      <h1 className="mb-6 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">
        Set a new password
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthTextField
          id="newPassword"
          label="New password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          icon={<Lock className="h-4 w-4" />}
          placeholder="Create a new password"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.newPassword}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="rounded p-1 text-white/40 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register("newPassword")}
        />

        {resetPassword.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(resetPassword.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={resetPassword.isPending}
          aria-busy={resetPassword.isPending}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#08080d] shadow-[0_10px_30px_-14px_rgba(143,123,255,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {resetPassword.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Saving password...
            </>
          ) : (
            <>
              Save new password
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <Link to="/login" className="mt-6 inline-flex w-full items-center justify-center gap-2 text-sm font-medium text-accent-gold/90 transition hover:text-accent-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to sign in
      </Link>
    </StudentAuthShell>
  );
}
