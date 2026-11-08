import { TaskResponse } from "@devvit/web/server";
import { Context } from "hono";
import { checkIfAppIsWorking } from "../core";

export const handleCheckIfAppIsWorkingJob = async (c: Context): Promise<Response> => {
    await checkIfAppIsWorking();
    return c.json<TaskResponse>({ message: "App check completed." }, 200);
};
