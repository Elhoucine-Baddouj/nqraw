/** Donnée du job BullMQ "program-publish" — partagée entre l'API (producteur) et le worker (consommateur). */
export interface ProgramPublishJobData {
  programVersionId: string;
  adminId: string;
}
