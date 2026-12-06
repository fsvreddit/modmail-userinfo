import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { SchedulerJob } from "../core/scheduler.js";
import { handleSendDelayedSummaryJob } from "./sendDelayedSummary.js";
import { handleCheckIfAppIsWorkingJob } from "./monitoring.js";

export { type SendDelayedSummaryJobData } from "./sendDelayedSummary.js";

export const taskRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.SendDelayedSummary,
        path: "/internal/tasks/send-delayed-summary",
        handler: handleSendDelayedSummaryJob,
    },
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.MonitoringJob,
        path: "/internal/tasks/check-if-app-is-working",
        handler: handleCheckIfAppIsWorkingJob,
    },
];
