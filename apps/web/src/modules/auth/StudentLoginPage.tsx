import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { studentLoginSchema, type StudentLoginInput } from "@bac/shared";
import { describeAuthError, useStudentLogin } from "./useAuth";

export function StudentLoginPage() {
  const navigate = useNavigate();
  const login = useStudentLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentLoginInput>({ resolver: zodResolver(studentLoginSchema) });

  const onSubmit = (data: StudentLoginInput) => {
    login.mutate(data, { onSuccess: () => navigate("/home") });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-xl">
        <p className="text-xs uppercase tracking-wide text-accent-lavender mb-1">BAC 2027 · YOUR STUDY SPACE</p>
        <h1 className="text-xl font-semibold mb-6">Welcome back</h1>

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
            {login.isPending ? "Checking..." : "Enter study space"}
          </button>
        </form>

        <Link to="/admin/login" className="block mt-6 text-center text-sm text-accent-lavender hover:underline">
          Administrator access
        </Link>
      </div>
    </div>
  );
}
