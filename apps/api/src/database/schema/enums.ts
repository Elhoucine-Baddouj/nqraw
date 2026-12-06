import { pgEnum } from "drizzle-orm/pg-core";

export const filiereEnum = pgEnum("filiere", ["SM", "PC", "SVT"]);
