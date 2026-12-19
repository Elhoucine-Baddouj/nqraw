import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight, KeyRound, Loader2, Pencil, Plus, Trash2, UserRound, X } from "lucide-react";
import { FILIERES, type Filiere } from "@bac/shared";
import { useAdminMe, useAdminLogout } from "../auth/useAuth";
import { AdminPageHeader } from "./AdminPageHeader";
import {
  useAdminStudents,
  useChangeStudentPassword,
  useCreateStudent,
  useDeleteStudent,
  useUpdateStudent,
  describeStudentError,
} from "./students/useStudents";
import type { AdminStudent } from "./students/api";
import { StudentPanel } from "../student-shell/StudentPanel";

type StudentFields = {
  fullName: string;
  phoneNumber: string;
  gmail: string;
  username: string;
  filiere: Filiere;
};

const EMPTY_FIELDS: StudentFields = { fullName: "", phoneNumber: "", gmail: "", username: "", filiere: "SM" };

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export function AdminStudentsPage() {
  const { data: admin } = useAdminMe();
  const logout = useAdminLogout();
  const [search, setSearch] = useState("");
  const [filiere, setFiliere] = useState<Filiere | "all">("all");
  const [page, setPage] = useState(1);

  const studentsQuery = useAdminStudents({
    search: search.trim() || undefined,
    filiere: filiere === "all" ? undefined : filiere,
    page,
  });
  const students = studentsQuery.data?.items ?? [];
  const total = studentsQuery.data?.total ?? 0;
  const pageSize = studentsQuery.data?.pageSize ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };
  const updateFiliere = (value: Filiere | "all") => {
    setFiliere(value);
    setPage(1);
  };

  const [editing, setEditing] = useState<AdminStudent | null>(null);
  const [changingPasswordFor, setChangingPasswordFor] = useState<AdminStudent | null>(null);

  return (
    <div className="admin-app min-h-screen bg-black px-4 py-5 text-white sm:px-6 sm:py-7 lg:pl-[272px]">
      <div className="mx-auto max-w-[1440px] space-y-7 sm:space-y-8">
        <AdminPageHeader title="Student accounts" description="Create, find, and manage student access to the NQraw workspace." />
        <div className="hidden">
          <div>
            <h1 className="text-2xl font-semibold text-white">Admin — Students</h1>
            <p className="mt-1 text-sm text-white/50">Signed in as {admin?.username}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/program" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Program
            </Link>
            <Link to="/admin/news" className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              News
            </Link>
            <button onClick={() => logout.mutate()} className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white/70 hover:text-white">
              Sign out
            </button>
          </div>
        </div>

        <CreatePanel studentCount={total} />

        <StudentPanel eyebrow="Directory" title="Manage students" icon={UserRound} description="Search the student list, filter by track, and manage account access." action={<span className="text-xs tabular-nums text-white/40">{total} students</span>}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <input
                value={search}
                onChange={(e) => updateSearch(e.target.value)}
                placeholder="Search by name or username…"
                className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none"
              />
              <select
                value={filiere}
                onChange={(e) => updateFiliere(e.target.value as Filiere | "all")}
                className="rounded-lg bg-surface-raised px-3 py-2 text-sm text-white focus:outline-none"
              >
                <option value="all">All filières</option>
                {FILIERES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {studentsQuery.isLoading && <p className="py-6 text-center text-sm text-white/40">Loading students…</p>}
          {!studentsQuery.isLoading && students.length === 0 && (
            <p className="py-6 text-center text-sm text-white/40">No students match these filters.</p>
          )}

          <div className="space-y-2">
            {students.map((student) => (
              <article
                key={student.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-raised px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-white">
                    {initials(student.fullName) || <UserRound size={15} />}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{student.fullName}</p>
                    <p className="text-xs text-white/40">
                      <code>{student.username}</code> · {student.gmail || "no gmail"} · {student.phoneNumber || "no phone"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-accent-lavender-strong/20 px-2 py-1 text-xs font-medium text-accent-lavender-strong">
                    {student.filiere}
                  </span>
                  <button
                    onClick={() => setEditing(student)}
                    className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white"
                    title="Edit student"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => setChangingPasswordFor(student)}
                    className="rounded-lg p-2 text-white/50 hover:bg-white/10 hover:text-white"
                    title="Change password"
                  >
                    <KeyRound size={15} />
                  </button>
                  <DeleteButton student={student} />
                </div>
              </article>
            ))}
          </div>

          {total > 0 && (
            <div className="mt-4 flex items-center justify-between text-sm text-white/50">
              <span>
                Page {page} of {totalPages} · {total} students
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="flex items-center gap-1 rounded-lg bg-surface-raised px-3 py-1.5 text-white/70 hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="flex items-center gap-1 rounded-lg bg-surface-raised px-3 py-1.5 text-white/70 hover:text-white disabled:opacity-30"
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </StudentPanel>
      </div>

      {editing && <EditModal student={editing} onClose={() => setEditing(null)} />}
      {changingPasswordFor && <PasswordModal student={changingPasswordFor} onClose={() => setChangingPasswordFor(null)} />}
    </div>
  );
}

function CreatePanel({ studentCount }: { studentCount: number }) {
  const create = useCreateStudent();
  const [fields, setFields] = useState<StudentFields>(EMPTY_FIELDS);
  const [password, setPassword] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate(
      { ...fields, password },
      {
        onSuccess: () => {
          setFields(EMPTY_FIELDS);
          setPassword("");
        },
      },
    );
  };

  const set = <K extends keyof StudentFields>(key: K, value: StudentFields[K]) => setFields((current) => ({ ...current, [key]: value }));

  return (
    <StudentPanel eyebrow="Add a learner" title="Create student account" icon={UserRound} description="Create login details and assign a science track." action={<span className="text-xs tabular-nums text-white/40">{studentCount} students</span>}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name">
          <input required maxLength={120} value={fields.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="e.g. Sara El Amrani" className={inputClass} />
        </Field>
        <Field label="Phone number">
          <input required type="tel" maxLength={32} value={fields.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} placeholder="+212 6…" className={inputClass} />
        </Field>
        <Field label="Gmail address">
          <input
            required
            type="email"
            pattern="^[^\s@]+@gmail\.com$"
            title="Enter a valid @gmail.com address."
            maxLength={254}
            value={fields.gmail}
            onChange={(e) => set("gmail", e.target.value)}
            placeholder="name@gmail.com"
            className={inputClass}
          />
        </Field>
        <Field label="Unique username">
          <input
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]"
            title="3–32 letters, numbers, dots, underscores or hyphens; cannot start or end with punctuation."
            value={fields.username}
            onChange={(e) => set("username", e.target.value)}
            placeholder="sara.elamrani"
            className={inputClass}
          />
        </Field>
        <Field label="Filière">
          <select value={fields.filiere} onChange={(e) => set("filiere", e.target.value as Filiere)} className={inputClass}>
            {FILIERES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Password">
          <input required type="password" minLength={12} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 12 characters" className={inputClass} />
        </Field>

        <div className="col-span-full flex items-center justify-between pt-1">
          {create.isError && <p className="text-sm text-red-400">{describeStudentError(create.error)}</p>}
          <button
            type="submit"
            disabled={create.isPending}
            className="ml-auto flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
          >
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create student
          </button>
        </div>
      </form>
    </StudentPanel>
  );
}

function EditModal({ student, onClose }: { student: AdminStudent; onClose: () => void }) {
  const update = useUpdateStudent();
  const [fields, setFields] = useState<StudentFields>({
    fullName: student.fullName,
    phoneNumber: student.phoneNumber,
    gmail: student.gmail,
    username: student.username,
    filiere: student.filiere,
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    update.mutate({ id: student.id, input: fields }, { onSuccess: onClose });
  };

  const set = <K extends keyof StudentFields>(key: K, value: StudentFields[K]) => setFields((current) => ({ ...current, [key]: value }));

  return (
    <Modal onClose={onClose} title={`Edit ${student.fullName}`}>
      <form onSubmit={submit} className="grid gap-3">
        <Field label="Full name">
          <input required maxLength={120} value={fields.fullName} onChange={(e) => set("fullName", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Phone number">
          <input required type="tel" maxLength={32} value={fields.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Gmail address">
          <input required type="email" pattern="^[^\s@]+@gmail\.com$" maxLength={254} value={fields.gmail} onChange={(e) => set("gmail", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Username">
          <input
            required
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]"
            value={fields.username}
            onChange={(e) => set("username", e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Filière">
          <select value={fields.filiere} onChange={(e) => set("filiere", e.target.value as Filiere)} className={inputClass}>
            {FILIERES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </Field>
        {update.isError && <p className="text-sm text-red-400">{describeStudentError(update.error)}</p>}
        <ModalActions onCancel={onClose} pending={update.isPending} submitLabel="Save changes" />
      </form>
    </Modal>
  );
}

function PasswordModal({ student, onClose }: { student: AdminStudent; onClose: () => void }) {
  const changePassword = useChangeStudentPassword();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mismatch, setMismatch] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    changePassword.mutate({ id: student.id, newPassword }, { onSuccess: onClose });
  };

  return (
    <Modal onClose={onClose} title={`Change password — ${student.username}`}>
      <form onSubmit={submit} className="grid gap-3">
        <Field label="New password">
          <input required type="password" minLength={12} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Confirm new password">
          <input required type="password" minLength={12} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} />
        </Field>
        <p className="text-xs text-white/40">Use at least 12 characters. This signs the student out of any existing session.</p>
        {mismatch && <p className="text-sm text-red-400">Passwords do not match.</p>}
        {changePassword.isError && <p className="text-sm text-red-400">{describeStudentError(changePassword.error)}</p>}
        <ModalActions onCancel={onClose} pending={changePassword.isPending} submitLabel="Update password" />
      </form>
    </Modal>
  );
}

function DeleteButton({ student }: { student: AdminStudent }) {
  const deleteStudent = useDeleteStudent();
  const confirmDelete = () => {
    const accepted = window.confirm(`Remove student "${student.fullName}"? This action cannot be undone.`);
    if (accepted) deleteStudent.mutate(student.id);
  };
  return (
    <button
      onClick={confirmDelete}
      disabled={deleteStudent.isPending}
      className="rounded-lg p-2 text-white/50 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
      title="Remove student"
    >
      <Trash2 size={15} />
    </button>
  );
}

const inputClass = "w-full rounded-lg bg-surface-raised px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-medium text-white">{title}</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ onCancel, pending, submitLabel }: { onCancel: () => void; pending: boolean; submitLabel: string }) {
  return (
    <div className="mt-2 flex justify-end gap-2">
      <button type="button" onClick={onCancel} disabled={pending} className="rounded-lg bg-surface-raised px-4 py-2 text-sm text-white/70 hover:text-white">
        Cancel
      </button>
      <button type="submit" disabled={pending} className="flex items-center gap-2 rounded-lg bg-accent-lavender-strong px-4 py-2 text-sm font-medium text-background disabled:opacity-40">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </div>
  );
}
