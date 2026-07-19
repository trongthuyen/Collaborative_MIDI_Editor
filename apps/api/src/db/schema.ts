import { pgTable, uuid, varchar, text, integer, decimal, timestamp, boolean, unique, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { NOTE_COLOR_DEFAULT } from '../constants';

// ---- Users ----
export const usersTable = pgTable('users', {
  userId: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  displayName: varchar('display_name', { length: 255 }).notNull(),
  role: varchar('role', { length: 20 }).notNull().default('composer'),
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  twoFactorSecret: varchar('two_factor_secret', { length: 255 }),
  createdBy: varchar('created_by', { length: 255 }).notNull().default('system'),
  updatedBy: varchar('updated_by', { length: 255 }).notNull().default('system'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ---- Songs ----
export const songsTable = pgTable('songs', {
  songId: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  createdBy: varchar('created_by', { length: 255 }).notNull().default('system'),
  updatedBy: varchar('updated_by', { length: 255 }).notNull().default('system'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ---- Notes ----
export const notesTable = pgTable(
  'notes',
  {
    noteId: uuid('id').defaultRandom().primaryKey(),
    songId: uuid('song_id').notNull(),
    title: varchar('title', { length: 255 }).notNull().default('Untitled'),
    description: text('description').default(''),
    track: integer('track').notNull(),
    time: decimal('time', { precision: 6, scale: 2 }).notNull(),
    color: varchar('color', { length: 7 }).notNull().default(NOTE_COLOR_DEFAULT),
    version: integer('version').notNull().default(1),
    createdBy: varchar('created_by', { length: 255 }).notNull().default('system'),
    updatedBy: varchar('updated_by', { length: 255 }).notNull().default('system'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    uniquePosition: unique('unique_note_position').on(table.songId, table.track, table.time),
    trackCheck: check('track_range', sql`track BETWEEN 1 AND 8`),
    timeCheck: check('time_range', sql`"time" BETWEEN 0 AND 300`),
  }),
);

// ---- Note events (audit log, no FK constraints) ----
export const noteEventsTable = pgTable('note_events', {
  noteEventId: uuid('id').defaultRandom().primaryKey(),
  noteId: uuid('note_id').notNull(),
  songId: uuid('song_id').notNull(),
  action: varchar('action', { length: 10 }).notNull(),
  userId: uuid('user_id'),
  payload: text('payload').notNull(),
  createdBy: varchar('created_by', { length: 255 }).notNull().default('system'),
  updatedBy: varchar('updated_by', { length: 255 }).notNull().default('system'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
