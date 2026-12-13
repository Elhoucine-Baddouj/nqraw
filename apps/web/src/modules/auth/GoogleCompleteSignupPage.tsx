import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AtSign, ArrowRight, BookOpen, LoaderCircle, Phone } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { FILIERES, studentGoogleCompleteSignupSchema } from "@bac/shared";
import { AuthTabs } from "./AuthTabs";
import { AuthTextField } from "./AuthTextField";
import { StudentAuthShell } from "./StudentAuthShell";
import { describeAuthError, useStudentGoogleCompleteSignup } from "./useAuth";

const profileFieldsSchema = studentGoogleCompleteSignupSchema.omit({ pendingToken: true });
type ProfileFieldsInput = { username: string; phoneNumber: string; filiere: "SM" | "PC" | "SVT" };

/** Complete the student profile required to create a new account with Google. */
export function GoogleCompleteSignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pendingToken = searchParams.get("pendingToken");
  const complete = useStudentGoogleCompleteSignup();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFieldsInput>({ resolver: zodResolver(profileFieldsSchema) });

  if (!pendingToken) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = (data: ProfileFieldsInput) => {
    complete.mutate({ ...data, pendingToken }, { onSuccess: () => navigate("/home") });
  };

  return (
    <StudentAuthShell>
      <AuthTabs active="signup" />

      <h1 className="mb-6 mt-6 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.75rem]">
        Finish creating your account
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <AuthTextField
          id="username"
          label="Username"
          type="text"
          autoComplete="username"
          icon={<AtSign className="h-4 w-4" />}
          placeholder="Choose a username"
          className="!rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.username}
          {...register("username")}
        />

        <div>
          <label htmlFor="filiere" className="mb-1 block text-sm text-white/70">
            Track
          </label>
          <div className="relative">
            <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <select
              id="filiere"
              className="w-full rounded-xl bg-[#080b13] py-3.5 pl-10 pr-3 text-sm text-white outline-none ring-1 ring-white/[0.08] transition focus:ring-2 focus:ring-accent-gold/50"
              {...register("filiere")}
              defaultValue=""
            >
              <option value="" disabled>Select your track</option>
              {FILIERES.map((filiere) => (
                <option key={filiere} value={filiere}>{filiere}</option>
              ))}
            </select>
          </div>
          {errors.filiere && <p role="alert" className="mt-1 text-sm text-red-300">{errors.filiere.message}</p>}
        </div>

        <AuthTextField
          id="phoneNumber"
          label="Phone number"
          type="tel"
          autoComplete="tel"
          icon={<Phone className="h-4 w-4" />}
          placeholder="Your phone number"
          className="!rounded-xl !bg-[#080b13] !py-3.5 !text-sm !ring-white/[0.08] placeholder:text-white/25 focus:!ring-accent-gold/50"
          error={errors.phoneNumber}
          {...register("phoneNumber")}
        />

        {complete.isError && (
          <p role="alert" className="rounded-xl border border-red-300/20 bg-red-400/[0.08] px-3.5 py-3 text-sm text-red-100/90">
            {describeAuthError(complete.error)}
          </p>
        )}

        <button
          type="submit"
          disabled={complete.isPending}
          aria-busy={complete.isPending}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-accent-gold/45 bg-accent-gold px-4 py-3.5 text-sm font-semibold text-[#171106] shadow-[0_10px_30px_-14px_rgba(243,206,122,0.75)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#06101c] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          {complete.isPending ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Creating your account...
            </>
          ) : (
            <>
              Finish sign-up
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </StudentAuthShell>
  );
}
