import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "snapshot closed daily rankings",
  { hourUTC: 0, minuteUTC: 12 },
  internal.rankings.snapshotClosedDaily,
);

crons.monthly(
  "snapshot closed monthly rankings",
  { day: 1, hourUTC: 0, minuteUTC: 18 },
  internal.rankings.snapshotClosedMonthly,
);

export default crons;
