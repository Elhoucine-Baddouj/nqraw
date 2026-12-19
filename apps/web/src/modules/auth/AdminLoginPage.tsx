import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, User } from "lucide-react";
import { adminLoginSchema, type AdminLoginInput } from "@bac/shared";
import { AuthTextField } from "./AuthTextField";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useAdminLogin } from "./useAuth";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const login = useAdminLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginInput>({ resolver: zodResolver(adminLoginSchema) });

  const onSubmit = (data: AdminLoginInput) => {
    login.mutate(data, { onSuccess: () => navigate("/admin/program") });
  };

  return (
    <StudentAuthShell brandSubtitle="Administrator access" backLabel="Back to application">
      <div className="mb-6 mt-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-gold">Secure area</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">Administrator sign in</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthTextField
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          icon={<User className="h-4 w-4" />}
          placeholder="Enter your admin username"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.username}
          {...register("username")}
        />

        <AuthTextField
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          icon={<Lock className="h-4 w-4" />}
          placeholder="Enter your password"
          className="auth-dark-input !rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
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

        {login.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(login.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={login.isPending}
          aria-busy={login.isPending}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#08080d] shadow-[0_10px_30px_-14px_rgba(143,123,255,0.45)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090f] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {login.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Checking credentials...
            </>
          ) : (
            <>
              Sign in to admin
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </StudentAuthShell>
  );
}
