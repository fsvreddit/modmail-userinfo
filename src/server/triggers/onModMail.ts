import { context, ConversationData, GetConversationResponse, MessageData, reddit, scheduler, settings, User } from "@devvit/web/server";
import { OnModMailRequest, TriggerResponse } from "@devvit/web/shared";
import { Context } from "hono";
import { addSeconds } from "date-fns";
import { createAndSendSummaryModmail, GeneralSetting, MonitoringSetting, scheduleJobs } from "../core";
import { hasEventBeenHandled, isModerator } from "@fsvreddit/fsv-devvit-web-helpers";
import { SchedulerJob } from "../core/scheduler.js";
import { SendDelayedSummaryJobData } from "../tasks";

function getSortedMessages (conversation: ConversationData): MessageData[] {
    return Object.values(conversation.messages).sort((a, b) => {
        const dateA = new Date(a.date ?? Date.now());
        const dateB = new Date(b.date ?? Date.now());
        return dateA.getTime() - dateB.getTime();
    });
}

export const onModMail = async (c: Context): Promise<Response> => {
    const event = await c.req.json<OnModMailRequest>();

    if (!event.messageAuthor || event.messageAuthor.name === context.appSlug) {
        return c.json<TriggerResponse>({ message: "No action taken for messages from the app itself." }, 200);
    }

    if (await hasEventBeenHandled(event.messageId)) {
        console.warn("This modmail event has already been handled, skipping.");
        return c.json<TriggerResponse>({ message: "This modmail event has already been handled, skipping." }, 200);
    }

    console.log("Received a new modmail trigger event.");

    let conversationResponse: GetConversationResponse;
    try {
        conversationResponse = await reddit.modMail.getConversation({
            conversationId: event.conversationId,
        });
    } catch (error) {
        console.log("Error retrieving conversation:");
        console.log(error);
        return c.json<TriggerResponse>({ message: "Error retrieving conversation." }, 500);
    }

    if (!conversationResponse.conversation) {
        return c.json<TriggerResponse>({ message: "No conversation found." }, 404);
    }

    const messagesInConversation = getSortedMessages(conversationResponse.conversation);

    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const firstMessage = messagesInConversation[0]!;

    const username = conversationResponse.conversation.participant?.name;
    // Ensure that the modmail has a participant i.e. is about a user, and not a sub to sub modmail or internal discussion
    if (!conversationResponse.conversation.participant || !username) {
        console.log("There is no participant for the modmail conversation e.g. internal mod discussion");

        // Special handling: Schedule jobs if !monitor command is run, and this is the monitoring subreddit
        if (firstMessage.body?.includes("!monitor")) {
            const monitoringSubreddit = await settings.get<string>(MonitoringSetting.MonitoringSubreddit);
            if (context.subredditName.toLowerCase() === monitoringSubreddit?.toLowerCase()) {
                await scheduleJobs(event.conversationId);
            }
        }
        return c.json<TriggerResponse>({ message: "No participant for the modmail conversation." }, 200);
    }

    // Get the details of the user who is the "participant" (i.e. the subject of the modmail, even if they aren't the OP)
    let user: User | undefined;
    try {
        user = await reddit.getUserByUsername(username);
    } catch {
        //
    }

    if (!user) {
        console.log(`User ${username} could not be resolved. Likely shadowbanned or suspended.`);
    }

    const appSettings = await settings.getAll();

    const currentMessage = messagesInConversation.find(message => message.id && event.messageId.includes(message.id));
    if (currentMessage?.bodyMarkdown?.includes("!usersummary") && appSettings[GeneralSetting.EnableUserSummaryCommand]) {
        if (await isModerator(context.subredditName, event.messageAuthor.name)) {
            console.log("Received !usersummary command from a moderator, sending summary.");
            await createAndSendSummaryModmail(username, user, event.conversationId);
            return c.json<TriggerResponse>({ message: "User summary sent." }, 200);
        } else {
            console.log("Received !usersummary command from a non-moderator, ignoring.");
        }
    }

    // Check that the first message in the entire conversation was for this person
    if (!firstMessage.id || !event.messageId.includes(firstMessage.id)) {
        console.log("Message isn't the very first. Quitting");
        return c.json<TriggerResponse>({ message: "Message isn't the very first." }, 200);
    }

    // Check to see if conversation is already archived e.g. from a ban message
    const conversationIsArchived = conversationResponse.conversation.state?.toLowerCase() === "archived";

    if (!(appSettings[GeneralSetting.CreateSummaryOnOutgoingMessages] ?? true) && username !== event.messageAuthor.name) {
        console.log("Outgoing modmail. Skipping summary creation.");
        return c.json<TriggerResponse>({ message: "Outgoing modmail. Skipping summary creation." }, 200);
    }

    // Check if user is on the ignore list
    const usersToIgnore = appSettings[GeneralSetting.UsernamesToIgnore] as string | undefined;
    if (usersToIgnore) {
        const userList = usersToIgnore.split(",");
        if (userList.some(x => x.trim().toLowerCase() === username.toLowerCase())) {
            console.log(`User /u/${username} is on the ignore list, skipping`);
            return c.json<TriggerResponse>({ message: `User /u/${username} is on the ignore list, skipping` }, 200);
        }
    }

    // Check if user is a mod, and if app is configured to send summaries for mods
    if (!appSettings[GeneralSetting.CreateSummaryForModerators]) {
        const userIsModerator = conversationResponse.conversation.participant.isMod ?? await isModerator(context.subredditName, username);
        if (userIsModerator) {
            console.log(`${username} is a moderator of /r/${context.subredditName}, skipping`);
            return c.json<TriggerResponse>({ message: `${username} is a moderator of /r/${context.subredditName}, skipping` }, 200);
        }
    }

    // And likewise for admins
    if (conversationResponse.conversation.participant.isAdmin && !appSettings[GeneralSetting.CreateSummaryForAdmins]) {
        console.log(`${username} is an admin, skipping`);
        return c.json<TriggerResponse>({ message: `${username} is an admin, skipping` }, 200);
    }

    if (appSettings[GeneralSetting.ExcludeUsersByFlair]) {
        const flairs = appSettings[GeneralSetting.ExcludeUsersByFlair] as string | undefined ?? "";
        const flairsToIgnore = flairs.split("\n").map(x => x.trim().toLowerCase()).filter(x => x.length > 0);
        const userFlair = await user?.getUserFlairBySubreddit(context.subredditName);
        if (userFlair?.flairText) {
            if (flairsToIgnore.includes(userFlair.flairText.toLowerCase())) {
                console.log(`User /u/${username} has a flair that is on the ignore list, skipping`);
                return c.json<TriggerResponse>({ message: `User /u/${username} has a flair that is on the ignore list, skipping` }, 200);
            }
        }
    }

    const delaySendAfterBan = appSettings[GeneralSetting.DelaySendAfterBan] as boolean | undefined ?? false;
    const delaySendAfterOtherModmails = appSettings[GeneralSetting.DelaySendAfterIncomingModmails] as boolean | undefined ?? false;

    if ((conversationIsArchived && delaySendAfterBan) || (!conversationIsArchived && delaySendAfterOtherModmails)) {
        console.log("Queueing message to send 10 seconds from now.");
        await scheduler.runJob<SendDelayedSummaryJobData>({
            name: SchedulerJob.SendDelayedSummary,
            data: {
                conversationId: event.conversationId,
                jobGuid: crypto.randomUUID(),
            },
            runAt: addSeconds(new Date(), 10),
        });

        return c.json<TriggerResponse>({ message: "Message queued to send after delay" }, 200);
    }

    const summaryAdded = await createAndSendSummaryModmail(username, user, event.conversationId);
    if (!summaryAdded) {
        return c.json<TriggerResponse>({ message: "Failed to add summary" }, 200);
    }

    const copyOPAfterSummary = appSettings[GeneralSetting.CopyOPAfterSummary] as boolean | undefined ?? false;
    // If option enabled, and the message is from the participant, copy the OP's body as a new message
    if (copyOPAfterSummary && !conversationIsArchived) {
        console.log("Copying original message after summary");
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const firstMessage = Object.values(conversationResponse.conversation.messages)[0]!;
        if (firstMessage.author?.isParticipant && firstMessage.bodyMarkdown) {
            let newMessageBody = `Original message from /u/${username}:\n\n> `;
            newMessageBody += firstMessage.bodyMarkdown.split("\n").join("\n> ");
            await reddit.modMail.reply({
                body: newMessageBody,
                conversationId: event.conversationId,
                isInternal: true,
            });
        }
    }

    // If conversation was previously archived (e.g. a ban) archive it again
    if (conversationIsArchived) {
        await reddit.modMail.archiveConversation(event.conversationId);
    }

    return c.json<TriggerResponse>({ message: "Message processed successfully" }, 200);
};
