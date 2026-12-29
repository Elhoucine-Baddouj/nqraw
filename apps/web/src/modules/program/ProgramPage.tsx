import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Atom, Brain, BookOpen, Calculator, ChevronRight, Dna, FileText, Folder, KeyRound, Languages, Star, type LucideIcon } from "lucide-react";
import { SUBJECTS, type Filiere, type Subject } from "@bac/shared";
import { ApiError } from "../../lib/api-client";
import { useStudentMe } from "../auth/useAuth";
import { StudentPageHeader } from "../student-shell/StudentPageHeader";
import { useProgramCatalogue } from "./useProgram";
import { usePdfProgressStore } from "./pdfProgressStore";
import type { ProgramFileEntry, ProgramSubjectCatalogue } from "./api";
import { useCodeProgramCatalogue, describeCodeProgramError } from "./useCodeProgram";
import { useCodeProgramAccessStore } from "./codeProgramAccessStore";
import { useSubjectTimeTracker } from "../stats/useStudyTimeTracking";

const SUBJECT_ICONS: Record<Subject, LucideIcon> = {
  math: Calculator,
  physics: Atom,
  svt: Dna,
  english: Languages,
  philosophy: Brain,
};
const SUBJECT_STYLES: Record<Subject, string> = {
  math: "bg-cyan-400/10 text-cyan-400",
  physics: "bg-emerald-400/10 text-emerald-400",
  svt: "bg-amber-400/10 text-amber-400",
  english: "bg-violet-400/10 text-violet-300",
  philosophy: "bg-blue-400/10 text-blue-400",
};

function isSubject(value: string | null): value is Subject {
  return Boolean(value && (SUBJECTS as readonly string[]).includes(value));
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function openViewerPath(filiere: string, subject: string, file: ProgramFileEntry): string {
  return `/program/viewer/${file.id}?filiere=${encodeURIComponent(filiere)}&name=${encodeURIComponent(file.name)}&subject=${encodeURIComponent(subject)}`;
}

function openCodeViewerPath(code: string, subject: string, file: ProgramFileEntry): string {
  return `/program/viewer/${file.id}?code=${encodeURIComponent(code)}&name=${encodeURIComponent(file.name)}&subject=${encodeURIComponent(subject)}`;
}

export function ProgramPage() {
  const { t } = useTranslation();
  const { data: student } = useStudentMe();
  const [searchParams, setSearchParams] = useSearchParams();
  const querySubject = searchParams.get("subject");
  const selectedFiliere = (student?.filiere as Filiere | undefined) ?? undefined;
  const selectedSubject = isSubject(querySubject) ? querySubject : null;
  const { data: catalogue, isLoading, isError, error, refetch } = useProgramCatalogue(selectedFiliere);
  useSubjectTimeTracker(selectedSubject);

  const openSubject = (subject: Subject) => setSearchParams({ subject });
  const subjectData = catalogue?.subjects.find((subject) => subject.subject === selectedSubject);
  const fileCount = subjectData ? subjectData.folders.reduce((total, folder) => total + folder.files.length, 0) + subjectData.looseFiles.length : 0;
  const noPublishedProgram = isError && error instanceof ApiError && error.body.error.code === "PROGRAM_NOT_PUBLISHED";
  const showLoadError = isError && !noPublishedProgram;

  return (
    <div className="space-y-3">
      <StudentPageHeader eyebrow="BAC 2027" title="Program" />

      <section className="flex items-center justify-between gap-3 rounded-[18px] border border-white/[0.15] bg-[#202020] px-4 py-3 sm:px-5" aria-label={t("program.categoryLabel")}>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-white/55">{t("program.yourCategory")}</p>
          <p className="mt-1 text-sm font-bold text-white">{selectedFiliere ?? "…"}</p>
        </div>
      </section>
      {selectedFiliere && <p className="text-[11px] leading-5 text-white/55">{t("program.categoryHint", { filiere: selectedFiliere })}</p>}

      {(isLoading || !selectedFiliere) && <p role="status" className="py-4 text-xs text-white/45">{t("program.loading")}</p>}
      {showLoadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.15] bg-[#09090f] p-4">
          <p className="text-xs text-white/65">{t("program.loadError")}</p>
          <button onClick={() => refetch()} className="rounded-lg border border-white/[0.12] bg-[#191919] px-3 py-2 text-xs font-semibold text-white/80 hover:border-violet-300/30">{t("common.retry")}</button>
        </div>
      )}

      {!isLoading && selectedFiliere && !showLoadError && !selectedSubject && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SUBJECTS.map((subject) => {
            const Icon = SUBJECT_ICONS[subject];
            const entry = catalogue?.subjects.find((item) => item.subject === subject);
            const count = entry ? entry.folders.reduce((total, folder) => total + folder.files.length, 0) + entry.looseFiles.length : 0;
            return (
              <button
                key={subject}
                onClick={() => openSubject(subject)}
                className="group flex min-h-[82px] items-center gap-3 rounded-2xl border border-white/[0.16] bg-[#090909] px-3.5 py-3 text-left transition hover:border-white/25 hover:bg-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 sm:min-h-[82px] sm:px-4"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${SUBJECT_STYLES[subject]}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white">{t(`subjects.${subject}`)}</span>
                  <span className="mt-1 block text-[10px] text-white/50">{count === 0 ? t("program.noPublishedFiles") : t("program.publishedFileCount", { count })}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      {!isLoading && selectedFiliere && !showLoadError && selectedSubject && (
        <SubjectDetail
          filiere={selectedFiliere}
          selectedSubject={selectedSubject}
          subject={subjectData}
          subjectName={t(`subjects.${selectedSubject}`)}
          fileCount={fileCount}
          onBack={() => setSearchParams({})}
        />
      )}
      {noPublishedProgram && <p className="text-[10px] text-white/35">{t("program.noCatalogForFiliere", { filiere: selectedFiliere })}</p>}

      <CodeProgramSection />
    </div>
  );
}

function CodeProgramSection() {
  const { t } = useTranslation();
  const savedCode = useCodeProgramAccessStore((state) => state.code);
  const setSavedCode = useCodeProgramAccessStore((state) => state.setCode);
  const [codeInput, setCodeInput] = useState("");
  const [unlockedSubject, setUnlockedSubject] = useState<Subject | null>(null);
  const redeem = useCodeProgramCatalogue(savedCode);
  const catalogue = redeem.data;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) return;
    setUnlockedSubject(null);
    setSavedCode(trimmed);
  };

  const reset = () => {
    setCodeInput("");
    setUnlockedSubject(null);
    setSavedCode(null);
  };

  // Au premier rendu après un refresh, le code mémorisé se revérifie tout seul : pendant ce court
  // instant, on affiche un message plutôt que le formulaire (vide) de saisie du code.
  const isCheckingSavedCode = Boolean(savedCode) && redeem.isFetching && !catalogue;
  const subjectData = catalogue?.subjects.find((subject) => subject.subject === unlockedSubject);
  const fileCount = subjectData ? subjectData.folders.reduce((total, folder) => total + folder.files.length, 0) + subjectData.looseFiles.length : 0;

  return (
    <section className="rounded-[18px] border border-white/[0.16] bg-[#090909] p-4 sm:p-5" aria-label={t("program.codeSectionTitle")}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-300/10 text-violet-300">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-violet-300/75">{t("program.codeSectionEyebrow")}</p>
          <h2 className="text-base font-semibold text-white">{t("program.codeSectionTitle")}</h2>
        </div>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-white/55">{t("program.codeSectionHint")}</p>

      {isCheckingSavedCode && <p className="mt-3 text-xs text-white/45">{t("program.codeChecking")}</p>}

      {!catalogue && !isCheckingSavedCode && (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={codeInput}
            onChange={(event) => setCodeInput(event.target.value)}
            placeholder={t("program.codePlaceholder")}
            className="flex-1 rounded-xl border border-white/[0.14] bg-[#101010] px-3.5 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-violet-300/25"
          />
          <button
            type="submit"
            disabled={!codeInput.trim() || redeem.isFetching}
            className="shrink-0 rounded-xl bg-accent-lavender-strong px-4 py-2.5 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
          >
            {redeem.isFetching ? t("program.codeChecking") : t("program.codeUnlock")}
          </button>
        </form>
      )}
      {redeem.isError && <p className="mt-2 text-xs text-red-400">{describeCodeProgramError(redeem.error)}</p>}

      {catalogue && !unlockedSubject && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-violet-300/10 px-2 py-1 text-[9px] font-semibold text-violet-300">{catalogue.code}</span>
              <h3 className="mt-1.5 truncate text-sm font-bold text-white">{catalogue.label}</h3>
            </div>
            <button onClick={reset} className="shrink-0 text-[10px] font-semibold text-white/50 hover:text-white">{t("program.codeLockAgain")}</button>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {SUBJECTS.map((subject) => {
              const entry = catalogue.subjects.find((item) => item.subject === subject);
              const count = entry ? entry.folders.reduce((total, folder) => total + folder.files.length, 0) + entry.looseFiles.length : 0;
              return { subject, count };
            })
              .filter(({ count }) => count > 0)
              .map(({ subject, count }) => {
                const Icon = SUBJECT_ICONS[subject];
                return (
                  <button
                    key={subject}
                    onClick={() => setUnlockedSubject(subject)}
                    className="group flex min-h-[82px] items-center gap-3 rounded-2xl border border-white/[0.16] bg-black px-3.5 py-3 text-left transition hover:border-white/25 hover:bg-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70"
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${SUBJECT_STYLES[subject]}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-white">{t(`subjects.${subject}`)}</span>
                      <span className="mt-1 block text-[10px] text-white/50">{t("program.publishedFileCount", { count })}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                  </button>
                );
              })}
          </div>
          {catalogue.subjects.every((item) => item.folders.reduce((total, folder) => total + folder.files.length, 0) + item.looseFiles.length === 0) && (
            <p className="mt-3 text-[10px] text-white/35">{t("program.noPublishedFiles")}</p>
          )}
        </div>
      )}

      {catalogue && unlockedSubject && (
        <CodeSubjectDetail
          code={catalogue.code}
          selectedSubject={unlockedSubject}
          subject={subjectData}
          subjectName={t(`subjects.${unlockedSubject}`)}
          fileCount={fileCount}
          onBack={() => setUnlockedSubject(null)}
        />
      )}
    </section>
  );
}

function CodeSubjectDetail({
  code,
  selectedSubject,
  subject,
  subjectName,
  fileCount,
  onBack,
}: {
  code: string;
  selectedSubject: Subject;
  subject: ProgramSubjectCatalogue | undefined;
  subjectName: string;
  fileCount: number;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const Icon = subject ? SUBJECT_ICONS[subject.subject as Subject] ?? BookOpen : BookOpen;

  return (
    <div className="mt-4 border-t border-white/[0.09] pt-4">
      <button onClick={onBack} className="mb-4 text-[10px] font-semibold text-white/90 hover:text-violet-300">← {t("program.allSubjects")}</button>
      <div className="flex items-center gap-4">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${SUBJECT_STYLES[subject?.subject as Subject] ?? "bg-violet-300/10 text-violet-300"}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
        <div>
          <span className="inline-flex rounded-full bg-white/[0.045] px-2 py-1 text-[9px] font-semibold text-white/75">{code}</span>
          <h2 className="mt-1 text-lg font-bold text-white">{subjectName}</h2>
          <p className="mt-0.5 text-[10px] text-white/55">{t("program.publishedFileCount", { count: fileCount })}</p>
        </div>
      </div>
      {subject && fileCount > 0 ? (
        <div className="mt-4 space-y-2.5">
          {subject.folders.map((folder) => (
            <CodeFolderBlock key={folder.name} code={code} subject={selectedSubject} folderName={folder.name} files={folder.files} />
          ))}
          {subject.looseFiles.length > 0 && (
            <CodeFolderBlock code={code} subject={selectedSubject} folderName={t("program.otherFiles")} files={subject.looseFiles} />
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-white/60">{t("program.emptyFolder")}</p>
      )}
    </div>
  );
}

function CodeFolderBlock({
  code,
  subject,
  folderName,
  files,
}: {
  code: string;
  subject: Subject;
  folderName: string;
  files: ProgramFileEntry[];
}) {
  return (
    <details className="group/folder overflow-hidden rounded-xl border border-white/[0.09] bg-[#090909] open:bg-black">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 transition hover:bg-white/[0.03]">
        <span className="flex min-w-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
          <Folder className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
          <span className="truncate">{folderName}</span>
          <span className="shrink-0 text-white/30">({files.length})</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/30 transition group-open/folder:rotate-90" aria-hidden="true" />
      </summary>
      <div className="px-3.5 pb-3.5 pt-1">
        <CodeFileList code={code} subject={subject} files={files} />
      </div>
    </details>
  );
}

function CodeFileList({ code, subject, files }: { code: string; subject: Subject; files: ProgramFileEntry[] }) {
  const navigate = useNavigate();
  const favorites = usePdfProgressStore((state) => state.favorites);
  const toggleFavorite = usePdfProgressStore((state) => state.toggleFavorite);
  const isFavorite = (fileId: string) => favorites.some((favorite) => favorite.fileId === fileId);
  return (
    <ul className="space-y-1.5">
      {files.map((file) => (
        <li key={file.id} className="flex items-center justify-between rounded-xl border border-white/[0.09] bg-black px-3 py-2.5 text-sm transition hover:border-violet-300/25">
          <button onClick={() => navigate(openCodeViewerPath(code, subject, file))} className="flex min-w-0 flex-1 items-center gap-2 text-left text-white">
            <FileText className="h-4 w-4 shrink-0 text-violet-300" />
            <span className="truncate">{file.name}</span>
            <span className="shrink-0 text-[10px] text-white/40">{formatSize(file.sizeBytes)}</span>
          </button>
          <button
            onClick={() => toggleFavorite({ fileId: file.id, filiere: code, name: file.name, subject })}
            aria-pressed={isFavorite(file.id)}
            aria-label={`Save ${file.name} as favorite`}
            className="ml-2 shrink-0 text-white/35 transition hover:text-violet-300"
          >
            <Star className={`h-4 w-4 ${isFavorite(file.id) ? "fill-violet-300 text-violet-300" : ""}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function SubjectDetail({
  filiere,
  selectedSubject,
  subject,
  subjectName,
  fileCount,
  onBack,
}: {
  filiere: Filiere;
  selectedSubject: Subject;
  subject: ProgramSubjectCatalogue | undefined;
  subjectName: string;
  fileCount: number;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const Icon = subject ? SUBJECT_ICONS[subject.subject as Subject] ?? BookOpen : BookOpen;

  return (
    <section className="rounded-[18px] border border-white/[0.16] bg-[#090909] p-4 sm:p-5">
      <button onClick={onBack} className="mb-5 text-[10px] font-semibold text-white/90 hover:text-violet-300">← {t("program.allSubjects")}</button>
      <div className="flex items-center gap-4">
        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${SUBJECT_STYLES[subject?.subject as Subject] ?? "bg-violet-300/10 text-violet-300"}`}><Icon className="h-7 w-7" aria-hidden="true" /></span>
        <div>
          <span className="inline-flex rounded-full bg-white/[0.045] px-2 py-1 text-[9px] font-semibold text-white/75">{filiere}</span>
          <h2 className="mt-1 text-xl font-bold text-white">{subjectName}</h2>
          <p className="mt-0.5 text-[10px] text-white/55">{t("program.publishedFileCount", { count: fileCount })}</p>
        </div>
      </div>
      <nav aria-label={t("program.breadcrumb")} className="mt-5 flex items-center gap-2 text-xs text-white/55">
        <span>{t("program.home")}</span><ChevronRight className="h-3.5 w-3.5" /><span>{subjectName}</span>
      </nav>
      {subject && fileCount > 0 ? (
        <div className="mt-4 space-y-2.5">
          {subject.folders.map((folder) => (
            <FolderBlock key={folder.name} filiere={filiere} subject={selectedSubject} folderName={folder.name} files={folder.files} />
          ))}
          {subject.looseFiles.length > 0 && (
            <FolderBlock filiere={filiere} subject={selectedSubject} folderName={t("program.otherFiles")} files={subject.looseFiles} />
          )}
        </div>
      ) : (
        <p className="mt-1 text-xs text-white/60">{t("program.emptyFolder")}</p>
      )}
    </section>
  );
}

function FolderBlock({
  filiere,
  subject,
  folderName,
  files,
}: {
  filiere: string;
  subject: Subject;
  folderName: string;
  files: ProgramFileEntry[];
}) {
  return (
    <details className="group/folder overflow-hidden rounded-xl border border-white/[0.09] bg-[#090909] open:bg-black">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 transition hover:bg-white/[0.03]">
        <span className="flex min-w-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
          <Folder className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
          <span className="truncate">{folderName}</span>
          <span className="shrink-0 text-white/30">({files.length})</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/30 transition group-open/folder:rotate-90" aria-hidden="true" />
      </summary>
      <div className="px-3.5 pb-3.5 pt-1">
        <FileList filiere={filiere} subject={subject} files={files} />
      </div>
    </details>
  );
}

function FileList({ filiere, subject, files }: { filiere: string; subject: Subject; files: ProgramFileEntry[] }) {
  const navigate = useNavigate();
  const favorites = usePdfProgressStore((state) => state.favorites);
  const toggleFavorite = usePdfProgressStore((state) => state.toggleFavorite);
  const isFavorite = (fileId: string) => favorites.some((favorite) => favorite.fileId === fileId);
  return (
    <ul className="space-y-1.5">
      {files.map((file) => (
        <li key={file.id} className="flex items-center justify-between rounded-xl border border-white/[0.09] bg-black px-3 py-2.5 text-sm transition hover:border-violet-300/25">
          <button onClick={() => navigate(openViewerPath(filiere, subject, file))} className="flex min-w-0 flex-1 items-center gap-2 text-left text-white">
            <FileText className="h-4 w-4 shrink-0 text-violet-300" />
            <span className="truncate">{file.name}</span>
            <span className="shrink-0 text-[10px] text-white/40">{formatSize(file.sizeBytes)}</span>
          </button>
          <button
            onClick={() => toggleFavorite({ fileId: file.id, filiere, name: file.name, subject })}
            aria-pressed={isFavorite(file.id)}
            aria-label={`Save ${file.name} as favorite`}
            className="ml-2 shrink-0 text-white/35 transition hover:text-violet-300"
          >
            <Star className={`h-4 w-4 ${isFavorite(file.id) ? "fill-violet-300 text-violet-300" : ""}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}
