-- Per-test results and the compile error text for each submission.
ALTER TABLE "Submission" ADD COLUMN "details" JSONB;
