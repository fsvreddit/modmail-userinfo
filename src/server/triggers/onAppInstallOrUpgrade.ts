import { context, type TaskResponse } from "@devvit/web/server";
import { Context } from "hono";
import { scheduleJobs } from "../core";

export const onAppInstallOrUpgrade = async (c: Context): Promise<Response> => {
    console.log(`App installed or upgraded. Now on ${context.appVersion}`);
    await scheduleJobs();
    return c.json<TaskResponse>({ message: "Jobs scheduled." }, 200);
};
