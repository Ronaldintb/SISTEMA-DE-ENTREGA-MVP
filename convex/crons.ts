import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval("varredura de SLA", { minutes: 15 }, internal.alertas.varrerSLA, {});

export default crons;
