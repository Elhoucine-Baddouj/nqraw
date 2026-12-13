export type PreviewDemoAuthEnvironment = Readonly<Record<string, string | undefined>>;

/**
 * Temporary preview-only demo access. This must never enable in production or
 * alongside a database-backed student account store.
 */
export function previewDemoStudentAuthEnabled(env: PreviewDemoAuthEnvironment = process.env): boolean {
  return env.NODE_ENV === "development" &&
    env.PREVIEW_DEMO_STUDENT_AUTH === "true" &&
    !env.DATABASE_URL?.trim();
}
