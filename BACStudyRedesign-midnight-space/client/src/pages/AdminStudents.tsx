import { trpc } from "@/lib/trpc";
import {
  Check,
  Filter,
  GraduationCap,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { errorText, t } from "@/lib/i18n";
import "./admin-students.css";

type Filiere = "SM" | "PC" | "SVT";
type FiliereFilter = "all" | Filiere;

type Student = {
  id: number;
  fullName: string;
  phoneNumber: string;
  email: string;
  username: string;
  filiere: Filiere;
};

type StudentFields = Omit<Student, "id">;
type CreateStudentFields = StudentFields & { password: string };

const FILIERES: Filiere[] = ["SM", "PC", "SVT"];
const EMPTY_FIELDS: StudentFields = {
  fullName: "",
  phoneNumber: "",
  email: "",
  username: "",
  filiere: "SM",
};
const EMPTY_CREATE: CreateStudentFields = { ...EMPTY_FIELDS, password: "" };

function normalizeStudent(value: unknown): Student {
  if (!value || typeof value !== "object") throw new Error(t("Student data is incomplete"));
  const row = value as Record<string, unknown>;
  const id = row.id;
  const fullName = row.fullName ?? row.displayName ?? row.name;
  const phoneNumber = row.phoneNumber ?? row.phone_number ?? row.phone;
  const email = row.email ?? row.gmail;
  const username = row.username ?? row.userName ?? row.user_name;
  const filiere = row.filiere ?? row.track ?? row.category;
  if (id === undefined || id === null || !Number.isFinite(Number(id)) || !fullName || !username || !FILIERES.includes(filiere as Filiere)) {
    throw new Error(t("Student data is incomplete"));
  }
  return {
    id: Number(id),
    fullName: String(fullName),
    phoneNumber: phoneNumber == null ? "" : String(phoneNumber),
    email: email == null ? "" : String(email),
    username: String(username),
    filiere: filiere as Filiere,
  };
}

function readStudentList(value: unknown): Student[] {
  if (value === undefined || value === null) return [];
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  const rows = Array.isArray(value) ? value : record?.students ?? record?.data;
  if (!Array.isArray(rows)) throw new Error(t("Student list response is invalid"));
  return rows.map(normalizeStudent);
}

function toStudentFields(fields: StudentFields): StudentFields {
  return {
    fullName: fields.fullName.trim(),
    phoneNumber: fields.phoneNumber.trim(),
    email: fields.email.trim().toLowerCase(),
    username: fields.username.trim().toLowerCase(),
    filiere: fields.filiere,
  };
}

function displayError(error: unknown): string {
  const message = error instanceof Error ? error.message : t("Please try again.");
  return errorText(message);
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();
}

export default function AdminStudents() {
  const studentProcedures = trpc.students;
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [filiereFilter, setFiliereFilter] = useState<FiliereFilter>("all");
  const listInput = useMemo(() => ({
    search: search.trim() || undefined,
    filiere: filiereFilter === "all" ? undefined : filiereFilter,
  }), [search, filiereFilter]);
  const studentsQuery = studentProcedures.list.useQuery(listInput, {
    select: readStudentList,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  const students: Student[] = studentsQuery.data ?? [];
  const [createFields, setCreateFields] = useState<CreateStudentFields>(EMPTY_CREATE);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editFields, setEditFields] = useState<StudentFields>(EMPTY_FIELDS);
  const [passwordStudent, setPasswordStudent] = useState<Student | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const refreshStudents = async () => utils.students.list.invalidate();
  const createStudent = studentProcedures.create.useMutation({
    onSuccess: async () => {
      setCreateFields(EMPTY_CREATE);
      await refreshStudents();
      toast.success(t("Student added"));
    },
    onError: (error: unknown) => toast.error(t("Student could not be added"), { description: displayError(error) }),
  });
  const updateStudent = studentProcedures.update.useMutation({
    onSuccess: async () => {
      setEditingStudent(null);
      await refreshStudents();
      toast.success(t("Student details updated"));
    },
    onError: (error: unknown) => toast.error(t("Student could not be updated"), { description: displayError(error) }),
  });
  const changePassword = studentProcedures.changePassword.useMutation({
    onSuccess: () => {
      setPasswordStudent(null);
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("Student password changed"));
    },
    onError: (error: unknown) => toast.error(t("Password could not be changed"), { description: displayError(error) }),
  });
  const deleteStudent = studentProcedures.delete.useMutation({
    onSuccess: async () => {
      await refreshStudents();
      toast.success(t("Student removed"));
    },
    onError: (error: unknown) => toast.error(t("Student could not be removed"), { description: displayError(error) }),
  });

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return students.filter(student => {
      const matchesQuery = !query || student.fullName.toLocaleLowerCase().includes(query) || student.username.toLocaleLowerCase().includes(query);
      return matchesQuery && (filiereFilter === "all" || student.filiere === filiereFilter);
    });
  }, [students, search, filiereFilter]);

  const usernameExists = (username: string, exceptId?: Student["id"]) => students.some(student =>
    student.id !== exceptId && student.username.toLocaleLowerCase() === username.trim().toLocaleLowerCase(),
  );

  const submitCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (usernameExists(createFields.username)) {
      toast.error(t("Username already exists"));
      return;
    }
    createStudent.mutate({ ...toStudentFields(createFields), password: createFields.password });
  };

  const beginEdit = (student: Student) => {
    setEditingStudent(student);
    setEditFields({ fullName: student.fullName, phoneNumber: student.phoneNumber, email: student.email, username: student.username, filiere: student.filiere });
  };

  const submitEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingStudent) return;
    if (usernameExists(editFields.username, editingStudent.id)) {
      toast.error(t("Username already exists"));
      return;
    }
    updateStudent.mutate({ id: editingStudent.id, ...toStudentFields(editFields) });
  };

  const beginPasswordChange = (student: Student) => {
    setPasswordStudent(student);
    setNewPassword("");
    setConfirmPassword("");
  };

  const submitPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwordStudent) return;
    if (newPassword !== confirmPassword) {
      toast.error(t("Passwords do not match"));
      return;
    }
    changePassword.mutate({ id: passwordStudent.id, password: newPassword });
  };

  const confirmDelete = (student: Student) => {
    const accepted = window.confirm(`${t("Remove student")} “${student.fullName}” ? ${t("This action cannot be undone.")}`);
    if (accepted) deleteStudent.mutate({ id: student.id });
  };

  return <div className="admin-students-page">
    <section className="admin-upload-panel admin-student-create">
      <div className="admin-panel-heading">
        <div><span><Plus size={18} /></span><div><p>{t("NEW ACCOUNT")}</p><h2>{t("Create student account")}</h2></div></div>
        <span className="admin-student-count"><UserRound size={15} /> {students.length} {t("students")}</span>
      </div>
      <p className="admin-students-intro">{t("Add a learner to the BAC Study Workspace. The username must be unique.")}</p>
      <form className="admin-student-form" onSubmit={submitCreate}>
        <StudentFieldsForm fields={createFields} onChange={fields => setCreateFields(current => ({ ...current, ...fields }))} includePassword password={createFields.password} onPasswordChange={password => setCreateFields(current => ({ ...current, password }))} idPrefix="create" />
        <div className="admin-student-form-footer">
          <span><ShieldCheck size={15} /> {t("Student credentials are managed securely by the server.")}</span>
          <button className="admin-student-primary" type="submit" disabled={createStudent.isPending}>
            {createStudent.isPending ? <Loader2 size={17} className="spin" /> : <Plus size={17} />}
            {createStudent.isPending ? t("Creating…") : t("Create student")}
          </button>
        </div>
      </form>
    </section>

    <section className="admin-student-list-panel">
      <div className="admin-student-list-heading">
        <div><p className="admin-student-eyebrow">{t("STUDENT DIRECTORY")}</p><h2>{t("Manage students")}</h2><span>{t("Search by name or username, or narrow the list by filière.")}</span></div>
        <button className="admin-student-secondary" type="button" onClick={() => studentsQuery.refetch()} disabled={studentsQuery.isFetching}>
          <RefreshCw size={15} className={studentsQuery.isFetching ? "spin" : ""} /> {t("Refresh")}
        </button>
      </div>
      <div className="admin-student-tools">
        <label className="admin-student-search"><Search size={17} /><span className="sr-only">{t("Search by name or username")}</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Search by name or username…")} /></label>
        <label className="admin-student-filter"><Filter size={16} /><span className="sr-only">{t("Filter by filière")}</span><select value={filiereFilter} onChange={event => setFiliereFilter(event.target.value as FiliereFilter)}><option value="all">{t("All filières")}</option>{FILIERES.map(filiere => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
        <span className="admin-student-result-count">{visibleStudents.length} {t("shown")}</span>
      </div>

      {studentsQuery.isPending ? <div className="admin-student-state"><Loader2 size={21} className="spin" /> {t("Loading students…")}</div> : studentsQuery.isError ? <div className="admin-student-state error" role="alert"><div><strong>{t("Students could not be loaded")}</strong><span>{displayError(studentsQuery.error)}</span></div><button className="admin-student-secondary" type="button" onClick={() => studentsQuery.refetch()}><RefreshCw size={15} /> {t("Try again")}</button></div> : visibleStudents.length === 0 ? <div className="admin-student-empty"><span><GraduationCap size={24} /></span><strong>{students.length === 0 && !search.trim() && filiereFilter === "all" ? t("No students yet") : t("No matching students")}</strong><p>{students.length === 0 && !search.trim() && filiereFilter === "all" ? t("Create the first student account using the form above.") : t("Change the search or filière filter and try again.")}</p></div> : <>
        <div className="admin-student-table-head" aria-hidden="true"><span>{t("Student")}</span><span>{t("Contact")}</span><span>{t("Username")}</span><span>{t("Filière")}</span><span>{t("Actions")}</span></div>
        <div className="admin-student-list">
          {visibleStudents.map(student => <article className="admin-student-row" key={student.id}>
            <div className="admin-student-person"><span className="admin-student-avatar">{initials(student.fullName) || <UserRound size={17} />}</span><span><strong>{student.fullName}</strong><small>{t("Student account")}</small></span></div>
            <div className="admin-student-contact"><span><Phone size={14} />{student.phoneNumber || t("No phone on file")}</span><span><Mail size={14} />{student.email || t("No Gmail on file")}</span></div>
            <div className="admin-student-username"><code>{student.username}</code></div>
            <div><span className={`admin-student-filiere filiere-${student.filiere.toLowerCase()}`}>{student.filiere}</span></div>
            <div className="admin-student-actions">
              <button className="admin-student-icon-action" type="button" onClick={() => beginEdit(student)} aria-label={`${t("Edit student")} ${student.fullName}`} title={t("Edit student")}><Pencil size={15} /><span>{t("Edit")}</span></button>
              <button className="admin-student-icon-action" type="button" onClick={() => beginPasswordChange(student)} aria-label={`${t("Change password for")} ${student.fullName}`} title={t("Change password")}><KeyRound size={15} /><span>{t("Password")}</span></button>
              <button className="admin-student-icon-action danger" type="button" onClick={() => confirmDelete(student)} disabled={deleteStudent.isPending} aria-label={`${t("Remove student")} ${student.fullName}`} title={t("Remove student")}><Trash2 size={15} /><span>{t("Delete")}</span></button>
            </div>
          </article>)}
        </div>
      </>}
    </section>

    <Dialog open={Boolean(editingStudent)} onOpenChange={open => { if (!open && !updateStudent.isPending) setEditingStudent(null); }}>
      <DialogContent className="admin-student-dialog">
        <DialogHeader><DialogTitle>{t("Edit student")}</DialogTitle><DialogDescription>{editingStudent ? `${t("Update details for")} ${editingStudent.fullName}.` : ""}</DialogDescription></DialogHeader>
        <form className="admin-student-dialog-form" onSubmit={submitEdit}>
          <StudentFieldsForm fields={editFields} onChange={setEditFields} idPrefix="edit" />
          <DialogFooter className="admin-student-dialog-actions"><button className="admin-student-secondary" type="button" onClick={() => setEditingStudent(null)} disabled={updateStudent.isPending}><X size={16} /> {t("Cancel")}</button><button className="admin-student-primary" type="submit" disabled={updateStudent.isPending}>{updateStudent.isPending ? <Loader2 size={16} className="spin" /> : <Check size={16} />}{t("Save changes")}</button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(passwordStudent)} onOpenChange={open => { if (!open && !changePassword.isPending) setPasswordStudent(null); }}>
      <DialogContent className="admin-student-dialog admin-student-password-dialog">
        <DialogHeader><DialogTitle>{t("Change student password")}</DialogTitle><DialogDescription>{passwordStudent ? `${t("Set a new password for")} ${passwordStudent.username}.` : ""}</DialogDescription></DialogHeader>
        <form className="admin-student-dialog-form" onSubmit={submitPassword}>
          <label className="admin-student-field"><span>{t("New password")}</span><input type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={event => setNewPassword(event.target.value)} /></label>
          <label className="admin-student-field"><span>{t("Confirm new password")}</span><input type="password" autoComplete="new-password" minLength={12} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>
          <p className="admin-student-hint">{t("Use at least 12 characters.")}</p>
          <DialogFooter className="admin-student-dialog-actions"><button className="admin-student-secondary" type="button" onClick={() => setPasswordStudent(null)} disabled={changePassword.isPending}><X size={16} /> {t("Cancel")}</button><button className="admin-student-primary" type="submit" disabled={changePassword.isPending}>{changePassword.isPending ? <Loader2 size={16} className="spin" /> : <KeyRound size={16} />}{t("Update password")}</button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}

function StudentFieldsForm({
  fields,
  onChange,
  includePassword = false,
  password,
  onPasswordChange,
  idPrefix,
}: {
  fields: StudentFields;
  onChange: (fields: StudentFields) => void;
  includePassword?: boolean;
  password?: string;
  onPasswordChange?: (password: string) => void;
  idPrefix: string;
}) {
  const set = <K extends keyof StudentFields>(key: K, value: StudentFields[K]) => onChange({ ...fields, [key]: value });
  return <div className="admin-student-fields-grid">
    <label className="admin-student-field"><span>{t("Full name")}</span><input id={`${idPrefix}-full-name`} autoComplete="name" required maxLength={160} value={fields.fullName} onChange={event => set("fullName", event.target.value)} placeholder={t("e.g. Sara El Amrani")} /></label>
    <label className="admin-student-field"><span>{t("Phone number")}</span><input id={`${idPrefix}-phone`} type="tel" autoComplete="tel" required maxLength={24} value={fields.phoneNumber} onChange={event => set("phoneNumber", event.target.value)} placeholder="+212 6…" /></label>
    <label className="admin-student-field"><span>{t("Gmail address")}</span><input id={`${idPrefix}-gmail`} type="email" autoComplete="email" required pattern="^[^\s@]+@gmail\.com$" title={t("Enter a valid @gmail.com address.")} maxLength={254} value={fields.email} onChange={event => set("email", event.target.value)} placeholder="name@gmail.com" /></label>
    <label className="admin-student-field"><span>{t("Unique username")}</span><input id={`${idPrefix}-username`} autoComplete="username" required minLength={3} maxLength={32} pattern="[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?" title={t("Use 3–32 letters, numbers, dots, underscores, or hyphens; start and end with a letter or number.")} value={fields.username} onChange={event => set("username", event.target.value)} placeholder="sara.elamrani" /></label>
    <label className="admin-student-field"><span>{t("Filière")}</span><select id={`${idPrefix}-filiere`} value={fields.filiere} onChange={event => set("filiere", event.target.value as Filiere)}>{FILIERES.map(filiere => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
    {includePassword && <label className="admin-student-field"><span>{t("Password")}</span><input id={`${idPrefix}-password`} type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password || ""} onChange={event => onPasswordChange?.(event.target.value)} placeholder={t("At least 12 characters")} /></label>}
  </div>;
}
