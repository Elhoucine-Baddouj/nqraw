// Exports nommés explicites (plutôt que `export *`) : le compilateur TypeScript émet les
// star-exports en CommonJS via un helper d'exécution (`__exportStar`) non analysable
// statiquement par les bundlers (Rollup/Vite) — ce qui casse les imports nommés côté
// apps/web. Garder cette liste à jour à chaque ajout dans un module de schémas/constantes.
export {
  FILIERES,
  SUBJECTS,
  SUBJECT_LABELS,
  PROGRAM_FOLDER_ORDER,
  orderProgramFolderNames,
  BAC_2027_DEADLINE_ISO,
  type Filiere,
  type Subject,
} from "./constants/filiere";

export {
  FILE_LIMITS,
  ASSISTANT_LIMITS,
  ACCEPTED_IMAGE_MIME_TYPES,
  ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES,
  ACCEPTED_PDF_MIME_TYPE,
  SESSION_DURATION_HOURS,
} from "./constants/limits";

export { type ProgramPublishJobData, type CodeProgramPublishJobData } from "./types/jobs";

export {
  programStagingZipKey,
  programFileStorageKey,
  codeProgramStagingZipKey,
  codeProgramFileStorageKey,
  studentSpaceFileStorageKey,
  announcementImageStorageKey,
  pdfLibraryItemStorageKey,
} from "./storage-keys";

export {
  codeProgramCodeSchema,
  codeProgramCreateSchema,
  codeProgramUpdateSchema,
  type CodeProgramCreateInput,
  type CodeProgramUpdateInput,
} from "./schemas/code-program.schema";
export { programDirectFileMetaSchema, type ProgramDirectFileMetaInput } from "./schemas/program-direct-files.schema";

export {
  studentSpaceFolderCreateSchema,
  type StudentSpaceFolderCreateInput,
} from "./schemas/student-space.schema";

export {
  announcementCreateSchema,
  announcementUpdateSchema,
  announcementCommentCreateSchema,
  pdfLibraryItemCreateSchema,
  pdfLibraryItemUpdateSchema,
  adminPaginationQuerySchema,
  type AnnouncementCreateInput,
  type AnnouncementUpdateInput,
  type AnnouncementCommentCreateInput,
  type PdfLibraryItemCreateInput,
  type PdfLibraryItemUpdateInput,
  type AdminPaginationQuery,
} from "./schemas/news.schema";

export { contactMessageSchema, type ContactMessageInput } from "./schemas/contact.schema";

export {
  studentLoginSchema,
  adminLoginSchema,
  type StudentLoginInput,
  type AdminLoginInput,
} from "./schemas/auth.schema";

export {
  usernameSchema,
  gmailSchema,
  studentPasswordSchema,
  studentCreateSchema,
  studentUpdateSchema,
  studentPasswordResetSchema,
  studentGoogleCompleteSignupSchema,
  studentForgotPasswordSchema,
  studentResetPasswordSchema,
  studentVerifyEmailCodeSchema,
  studentResendVerificationCodeSchema,
  studentAdminListQuerySchema,
  type StudentCreateInput,
  type StudentUpdateInput,
  type StudentPasswordResetInput,
  type StudentGoogleCompleteSignupInput,
  type StudentForgotPasswordInput,
  type StudentResetPasswordInput,
  type StudentVerifyEmailCodeInput,
  type StudentResendVerificationCodeInput,
  type StudentAdminListQuery,
} from "./schemas/student.schema";

export {
  assistantAskSchema,
  assistantQcmSchema,
  assistantQcmQuestionSchema,
  assistantQcmResponseSchema,
  type AssistantAskInput,
  type AssistantQcmInput,
  type AssistantQcmQuestion,
} from "./schemas/assistant.schema";
