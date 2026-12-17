import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { AtSign, ArrowRight, Eye, EyeOff, LoaderCircle, Lock, Mail, Phone, User } from "lucide-react";
import { FILIERES, studentCreateSchema, type StudentCreateInput } from "@bac/shared";
import { AuthTabs } from "./AuthTabs";
import { AuthTextField } from "./AuthTextField";
import { GoogleIcon } from "./GoogleIcon";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useStudentSignup } from "./useAuth";

export function StudentSignupPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const signup = useStudentSignup();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentCreateInput>({ resolver: zodResolver(studentCreateSchema) });

  const onSubmit = (data: StudentCreateInput) => {
    signup.mutate(data, {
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
    <StudentAuthShell wide>
      <AuthTabs active="signup" />

      <h1 className="mb-6 mt-6 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">Create your account</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-x-3 gap-y-3 sm:grid-cols-2" noValidate>
        <AuthTextField
          id="fullName"
          label="Full name"
          type="text"
          autoComplete="name"
          icon={<User className="h-4 w-4" />}
          placeholder="Your full name"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.fullName}
          {...register("fullName")}
        />

        <AuthTextField
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          icon={<AtSign className="h-4 w-4" />}
          placeholder="Choose a username"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.username}
          {...register("username")}
        />

        <AuthTextField
          id="gmail"
          label="Gmail address"
          type="email"
          autoComplete="email"
          icon={<Mail className="h-4 w-4" />}
          placeholder="you@gmail.com"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.gmail}
          {...register("gmail")}
        />

        <AuthTextField
          id="phoneNumber"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          icon={<Phone className="h-4 w-4" />}
          placeholder="Your phone number"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.phoneNumber}
          {...register("phoneNumber")}
        />

        <div>
          <label htmlFor="filiere" className="mb-1 block text-sm text-white/70">Track</label>
          <select
            id="filiere"
            className="w-full rounded-xl bg-[#080b13] px-3 py-3 text-sm text-white outline-none ring-1 ring-white/[0.08] transition focus:ring-2 focus:ring-accent-gold/50"
            defaultValue=""
            {...register("filiere")}
          >
            <option value="" disabled>Select your track</option>
            {FILIERES.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}
          </select>
          {errors.filiere && <p role="alert" className="mt-1 text-sm text-red-300">{errors.filiere.message}</p>}
        </div>

        <AuthTextField
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          icon={<Lock className="h-4 w-4" />}
          placeholder="Create a password"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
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

        {signup.isError && (
          <p role="alert" className="col-span-full rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(signup.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={signup.isPending}
          aria-busy={signup.isPending}
          className="group col-span-full flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3 text-sm font-semibold text-[#171106] shadow-[0_10px_30px_-14px_rgba(243,206,122,0.75)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#06101c] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {signup.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Creating your account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3">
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
