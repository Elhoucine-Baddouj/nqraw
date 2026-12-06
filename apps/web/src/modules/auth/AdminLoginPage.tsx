import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { adminLoginSchema, type AdminLoginInput } from "@bac/shared";
import { describeAuthError, useAdminLogin } from "./useAuth";

export function AdminLoginPage() {
  const navigate = useNavigate();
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-xl">
        <h1 className="text-xl font-semibold mb-6">Administrator sign in</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="username" className="block text-sm mb-1">
              Username
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              className="w-full rounded-lg bg-surface-raised px-3 py-2 outline-none focus:ring-2 focus:ring-accent-lavender"
              {...register("username")}
            />
            {errors.username && (
              <p role="alert" className="text-sm text-red-400 mt-1">
                {errors.username.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="w-full rounded-lg bg-surface-raised px-3 py-2 outline-none focus:ring-2 focus:ring-accent-lavender"
              {...register("password")}
            />
            {errors.password && (
              <p role="alert" className="text-sm text-red-400 mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          {login.isError && (
            <p role="alert" className="text-sm text-red-400">
              {describeAuthError(login.error)}
            </p>
          )}

          <button
            type="submit"
            disabled={login.isPending}
            className="w-full rounded-lg bg-accent-lavender-strong px-3 py-2 font-medium text-background disabled:opacity-60"
          >
            {login.isPending ? "Checking..." : "Sign in"}
          </button>
        </form>

        <Link to="/" className="block mt-6 text-center text-sm text-accent-lavender hover:underline">
          Back to the application
        </Link>
      </div>
    </div>
  );
}
