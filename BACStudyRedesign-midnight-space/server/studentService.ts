import type { StudentIdentity } from "../drizzle/schema";
import type { ProgramCategory } from "../shared/program";
import {
  changeStudentPassword as changeStudentPasswordRecord,
  createStudentAccount,
  deleteStudentAccount,
  updateStudentAccount,
} from "./db";
import { hashStudentPassword } from "./studentPassword";

export class StudentUsernameConflictError extends Error {
  constructor() {
    super("That username is already in use.");
    this.name = "StudentUsernameConflictError";
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const details = error as { code?: unknown; errno?: unknown };
  return details.code === "ER_DUP_ENTRY" || details.errno === 1062;
}

export async function createManagedStudent(input: {
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  filiere: ProgramCategory;
  password: string;
}): Promise<StudentIdentity> {
  const passwordHash = await hashStudentPassword(input.password);
  try {
    const student = await createStudentAccount({
      username: input.username,
      fullName: input.fullName,
      email: input.email,
      phoneNumber: input.phoneNumber,
      filiere: input.filiere,
      passwordHash,
    });
    if (!student) throw new Error("Student account could not be created.");
    return student;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new StudentUsernameConflictError();
    throw new Error("Student account could not be created.");
  }
}

export async function updateManagedStudent(input: {
  id: number;
  username?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  filiere?: ProgramCategory;
}): Promise<StudentIdentity | undefined> {
  try {
    return await updateStudentAccount(input);
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new StudentUsernameConflictError();
    throw new Error("Student account could not be updated.");
  }
}

export async function resetManagedStudentPassword(id: number, password: string): Promise<boolean> {
  const passwordHash = await hashStudentPassword(password);
  try {
    return await changeStudentPasswordRecord(id, passwordHash);
  } catch {
    throw new Error("Student password could not be changed.");
  }
}

export async function deleteManagedStudent(id: number): Promise<boolean> {
  try {
    return await deleteStudentAccount(id);
  } catch {
    throw new Error("Student account could not be deleted.");
  }
}
