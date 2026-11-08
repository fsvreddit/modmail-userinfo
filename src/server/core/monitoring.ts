import { context, reddit, redis, scheduler, settings } from "@devvit/web/server";
import { formatDistanceToNow } from "date-fns";
import { SchedulerJob } from "./scheduler.js";

export enum MonitoringSetting {
    MonitoringSubreddit = "monitoringSubreddit",
    MonitoringWebhook = "monitoringWebhook",
}

export async function checkIfAppIsWorking () {
    const appSettings = await settings.getAll();

    const monitoringSubreddit = appSettings[MonitoringSetting.MonitoringSubreddit] as string | undefined;
    if (context.subredditName.toLowerCase() !== monitoringSubreddit) {
        return;
    }

    const webhookUrl = appSettings[MonitoringSetting.MonitoringWebhook] as string | undefined;
    if (!webhookUrl) {
        return;
    }

    const redisKey = "existingErrorStatus";
    let errorMessage: string | undefined;
    try {
        await reddit.modMail.getConversations({
            subreddits: [context.subredditName],
            state: "all",
        });
        console.log("Monitoring: App appears to be working.");
        const existingState = await redis.get(redisKey);
        if (existingState) {
            // App was down previously. Notify that all is well.
            const downSince = new Date(parseInt(existingState));
            const messageToSend = `Modmail quick user summary is back up! Approximate downtime: ${formatDistanceToNow(downSince)}`;
            await sendMessageToWebhook(webhookUrl, messageToSend);
            await redis.del(redisKey);
        }
        return;
    } catch (error) {
        errorMessage = JSON.stringify(error);
        console.log("Monitoring: Error reading modmails.");
        console.log(error);
    }

    // Is the error message anything other than a 403 Forbidden? If it is, it's likely to be platform trouble, so no need to alert.
    if (!errorMessage.includes("403 Forbidden")) {
        console.log("Monitoring: Error is not a 403 Forbidden error.");
        return;
    }

    // If we get here, we encountered an error retrieving modmails
    const existingState = await redis.get(redisKey);
    if (existingState) {
        const downSince = new Date(parseInt(existingState));
        console.log(`Monitoring: App was already down. Downtime duration: ${formatDistanceToNow(downSince)}`);
        return;
    }

    // App is newly down. Send a Discord notification if webhook is defined
    const messageToSend = `Modmail Quick User Summary appears to be down! Latest error message:\n\n${errorMessage}`;
    await sendMessageToWebhook(webhookUrl, messageToSend);

    await redis.set(redisKey, new Date().getTime().toString());
}

async function sendMessageToWebhook (webhookUrl: string, message: string) {
    const params = {
        content: message,
    };

    await fetch(
        webhookUrl,
        {
            method: "post",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(params),
        },
    );
}

export async function scheduleJobs (conversationId?: string) {
    const currentJobs = await scheduler.listJobs();

    // Remove any scheduled monitoring jobs
    const monitoringJobs = currentJobs.filter(job => job.name === SchedulerJob.MonitoringJob as string);
    if (monitoringJobs.length > 0) {
        await Promise.all(monitoringJobs.map(job => scheduler.cancelJob(job.id)));
        console.log("Scheduler: Removed existing jobs.");
    }

    // Check if we need to add a scheduled monitoring job
    const appSettings = await settings.getAll();

    const monitoringSubreddit = appSettings[MonitoringSetting.MonitoringSubreddit] as string | undefined;
    if (context.subredditName.toLowerCase() !== monitoringSubreddit) {
        console.log(`Scheduler: /r/${context.subredditName} is not a permitted monitoring subreddit.`);
        return;
    }

    await scheduler.runJob({
        name: SchedulerJob.MonitoringJob,
        cron: "*/30 * * * *", // Every half hour
    });

    console.log("Scheduler: Monitoring job has been scheduled.");

    if (conversationId) {
        await reddit.modMail.reply({
            conversationId,
            body: "A job will run every 30 minutes to check if the app is up or not.",
        });
    }
}
