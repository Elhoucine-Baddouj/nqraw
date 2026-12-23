/** Donnée du job BullMQ "program-publish" — partagée entre l'API (producteur) et le worker (consommateur). */
export interface ProgramPublishJobData {
  programVersionId: string;
  adminId: string;
}

/** Donnée du job BullMQ "code-program-publish" — pendant de ProgramPublishJobData pour les programmes débloqués par code. */
export interface CodeProgramPublishJobData {
  codeProgramVersionId: string;
  adminId: string;
}
