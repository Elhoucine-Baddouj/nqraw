import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail } from "lucide-react";
import { studentLoginSchema, type StudentLoginInput } from "@bac/shared";
import { AuthTextField } from "./AuthTextField";
import { GoogleIcon } from "./GoogleIcon";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, describeGoogleError, useStudentLogin } from "./useAuth";

export function StudentLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const login = useStudentLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentLoginInput>({ resolver: zodResolver(studentLoginSchema) });

  const googleError = describeGoogleError(searchParams.get("google_error"));
  const resetSuccess = searchParams.get("reset") === "success";

  const onSubmit = (data: StudentLoginInput) => {
    login.mutate(data, {
      onSuccess: (result) => {
        if ("pendingVerification" in result) {
          navigate("/verify-email", {
            state: { pendingToken: result.pendingToken, gmail: result.gmail, devCode: result.devCode },
          });
        } else {
          navigate("/home");
        }
      },
    });
  };

  return (
    <StudentAuthShell>
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-accent-lavender">BAC 2027 · Your study space</p>
      <h1 className="mb-6 mt-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">Sign in</h1>

      {googleError && (
        <p role="alert" className="mb-4 rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
          {googleError}
        </p>
      )}

      {resetSuccess && (
        <p role="status" className="mb-4 rounded-xl border border-accent-gold/20 bg-accent-gold/[0.07] px-3.5 py-3 text-sm text-accent-lavender/90">
          Your password has been changed. You can sign in now.
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthTextField
          id="gmail"
          label="Gmail address"
          type="email"
          autoComplete="email"
          icon={<Mail className="h-4 w-4" />}
          placeholder="you@gmail.com"
          className="!rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.gmail}
          {...register("gmail")}
        />

        <AuthTextField
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          icon={<Lock className="h-4 w-4" />}
          placeholder="Enter your password"
          className="!rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.password}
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
          {...register("password")}
        />

        <Link to="/forgot-password" className="block text-right text-xs font-medium text-accent-gold/90 transition hover:text-accent-gold hover:underline">
          Forgot password?
        </Link>

        {login.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(login.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={login.isPending}
          aria-busy={login.isPending}
          className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#08080d] shadow-[0_10px_30px_-14px_rgba(143,123,255,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {login.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            <>
              Enter your study space
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/[0.09]" />
        <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">or continue with</span>
        <div className="h-px flex-1 bg-white/[0.09]" />
      </div>

      <a
        href="/api/v1/auth/student/google"
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.13] bg-white/[0.035] px-4 py-3 text-sm font-medium text-white/85 transition hover:border-accent-gold/35 hover:bg-accent-gold/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/70"
      >
        <GoogleIcon className="h-5 w-5" />
        Continue with Google
      </a>
    </StudentAuthShell>
  );
}
