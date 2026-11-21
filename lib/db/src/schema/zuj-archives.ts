import {
  bigint,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export type LectureChapter = {
  title: string;
  atMs: number;
};

export const archiveAuthSessionsTable = pgTable(
  "zuj_archive_auth_sessions",
  {
    sid: varchar("sid", { length: 64 }).primaryKey(),
    subject: varchar("subject", { length: 255 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    displayName: text("display_name"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("zuj_archive_auth_sessions_email_idx").on(table.email)],
);

export const archiveOidcTransactionsTable = pgTable(
  "zuj_archive_oidc_transactions",
  {
    state: varchar("state", { length: 128 }).primaryKey(),
    nonce: varchar("nonce", { length: 128 }).notNull(),
    codeVerifier: varchar("code_verifier", { length: 256 }).notNull(),
    returnTo: text("return_to").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("zuj_archive_oidc_transactions_expiry_idx").on(table.expiresAt)],
);

export const courseRecordingsTable = pgTable(
  "zuj_course_recordings",
  {
    id: varchar("id", { length: 32 }).primaryKey(),
    historyId: varchar("history_id", { length: 32 }).notNull(),
    code: varchar("code", { length: 20 }).notNull(),
    teacherEmail: varchar("teacher_email", { length: 320 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    objectPath: text("object_path").notNull(),
    fileName: varchar("file_name", { length: 200 }).notNull(),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    durationMs: bigint("duration_ms", { mode: "number" }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }).notNull(),
    chapters: jsonb("chapters").$type<LectureChapter[]>().notNull().default([]),
    status: varchar("status", { length: 16 }).notNull().default("uploading"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("zuj_course_recordings_history_idx").on(table.historyId),
    index("zuj_course_recordings_teacher_idx").on(table.teacherEmail),
    index("zuj_course_recordings_code_idx").on(table.code),
  ],
);

export const courseFilesTable = pgTable(
  "zuj_course_files",
  {
    id: varchar("id", { length: 32 }).primaryKey(),
    code: varchar("code", { length: 20 }).notNull(),
    teacherEmail: varchar("teacher_email", { length: 320 }).notNull(),
    fileName: varchar("file_name", { length: 200 }).notNull(),
    contentType: varchar("content_type", { length: 128 }).notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    objectPath: text("object_path").notNull(),
    status: varchar("status", { length: 16 }).notNull().default("uploading"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("zuj_course_files_code_created_idx").on(table.code, table.createdAt),
    index("zuj_course_files_teacher_idx").on(table.teacherEmail),
    index("zuj_course_files_status_idx").on(table.status),
  ],
);
