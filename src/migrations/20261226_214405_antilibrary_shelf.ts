import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Generated, then edited in three places.
//
// 1. The type's values change (reading, watching, listening become article,
//    film, music, beside the new note and book). The generator recreates the
//    enum through text; the existing rows are renamed while the column is text.
// 2. The Aeon entry gets its address on the shelf, "reason". Its theme is the
//    column default, Reality.
// 3. One row is added: the first note, so the shelf launches with both kinds.
//    Its drawing is a file in public/, not in Media, because Media re-encodes
//    uploads as JPEG and the drawing needs its transparent ground.
const NOTE = {
  title: 'Only one _resolution_ for 2027.',
  notes: [
    'Let AI do the data processing and coding. Cultivate creativity, writing and, most crucially, the [[THINKING]] process.',
    'Not because we can beat the machines. We can’t.',
    'Let X be the output.',
    '[drawing]',
    'We may not be there just yet, but I believe we very soon will be.',
    'So why then?',
    'The process of how you got there may not matter in the grander scheme of things, but it shall still damn [[matter to YOU]].',
    'Everything starts and ends in your mind.',
    'Keep it sharp. Protect it. [[Keep it YOURS.]]',
  ].join('\n\n'),
  drawing: '/images/antilibrary/resolution-drawing.webp',
  drawingAlt:
    'Hand-drawn in chalk: “One prompt” goes straight to an X in seconds. “Your mind” reaches the same X along a long tangled loop, labelled “hours of work / iterations and cognitive discomfort”.',
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_library_theme" AS ENUM('systems', 'reality', 'agency', 'power', 'connection', 'memory');
  ALTER TABLE "library" ALTER COLUMN "kind" SET DATA TYPE text;
  ALTER TABLE "library" ALTER COLUMN "kind" SET DEFAULT 'article'::text;
  UPDATE "library" SET "kind" = CASE "kind" WHEN 'watching' THEN 'film' WHEN 'listening' THEN 'music' ELSE 'article' END;
  DROP TYPE "public"."enum_library_kind";
  CREATE TYPE "public"."enum_library_kind" AS ENUM('note', 'article', 'book', 'film', 'music');
  ALTER TABLE "library" ALTER COLUMN "kind" SET DEFAULT 'article'::"public"."enum_library_kind";
  ALTER TABLE "library" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_library_kind" USING "kind"::"public"."enum_library_kind";
  ALTER TABLE "library" ALTER COLUMN "source" DROP NOT NULL;
  ALTER TABLE "library" ALTER COLUMN "url" DROP NOT NULL;
  ALTER TABLE "library" ADD COLUMN "theme" "enum_library_theme" DEFAULT 'reality' NOT NULL;
  ALTER TABLE "library" ADD COLUMN "drawing" varchar;
  ALTER TABLE "library" ADD COLUMN "drawing_alt" varchar;
  ALTER TABLE "library" ADD COLUMN "slug" varchar;
  CREATE UNIQUE INDEX "library_slug_idx" ON "library" USING btree ("slug");`)

  await db.execute(sql`
  UPDATE "library" SET "slug" = 'reason'
  WHERE "url" = 'https://aeon.co/essays/why-real-intelligence-is-something-more-than-optimisation';`)

  await db.execute(sql`
  INSERT INTO "library" ("kind", "theme", "slug", "title", "notes", "drawing", "drawing_alt", "added_at")
  VALUES ('note', 'reality', 'resolution', ${NOTE.title}, ${NOTE.notes}, ${NOTE.drawing}, ${NOTE.drawingAlt}, '2026-12-22T12:00:00Z');`)
}

// Going back drops every note and book: the old schema had no place for them.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "library" WHERE "kind" IN ('note', 'book');
  ALTER TABLE "library" ALTER COLUMN "kind" SET DATA TYPE text;
  ALTER TABLE "library" ALTER COLUMN "kind" SET DEFAULT 'reading'::text;
  UPDATE "library" SET "kind" = CASE "kind" WHEN 'film' THEN 'watching' WHEN 'music' THEN 'listening' ELSE 'reading' END;
  DROP TYPE "public"."enum_library_kind";
  CREATE TYPE "public"."enum_library_kind" AS ENUM('reading', 'watching', 'listening');
  ALTER TABLE "library" ALTER COLUMN "kind" SET DEFAULT 'reading'::"public"."enum_library_kind";
  ALTER TABLE "library" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_library_kind" USING "kind"::"public"."enum_library_kind";
  DROP INDEX "library_slug_idx";
  ALTER TABLE "library" ALTER COLUMN "source" SET NOT NULL;
  ALTER TABLE "library" ALTER COLUMN "url" SET NOT NULL;
  ALTER TABLE "library" DROP COLUMN "theme";
  ALTER TABLE "library" DROP COLUMN "drawing";
  ALTER TABLE "library" DROP COLUMN "drawing_alt";
  ALTER TABLE "library" DROP COLUMN "slug";
  DROP TYPE "public"."enum_library_theme";`)
}
