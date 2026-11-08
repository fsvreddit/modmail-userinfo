import { reddit, TaskRequest, TaskResponse, User } from "@devvit/web/server";
import { hasEventBeenHandled } from "@fsvreddit/fsv-devvit-web-helpers";
import { addHours } from "date-fns";
import { Context } from "hono";
import { createAndSendSummaryModmail } from "../core";

export type SendDelayedSummaryJobData = {
    jobGuid: string;
    conversationId: string;
};

export const handleSendDelayedSummaryJob = async (c: Context): Promise<Response> => {
    const event = await c.req.json<TaskRequest<SendDelayedSummaryJobData>>();

    if (await hasEventBeenHandled(`job:${event.data.jobGuid}`, { expiration: addHours(new Date(), 1) })) {
        console.log(`Job ${event.data.jobGuid} has already been handled, skipping.`);
        return c.json<TaskResponse>({ message: `Job ${event.data.jobGuid} has already been handled, skipping.` }, 200);
    }

    console.log("Processing delayed summary.");

    try {
        const conversationResponse = await reddit.modMail.getConversation({ conversationId: event.data.conversationId });

        // Sanity checks to ensure that conversation is in the right state
        if (conversationResponse.conversation?.participant?.name) {
            const conversationIsArchived = conversationResponse.conversation.state?.toLowerCase() === "archived";

            let user: User | undefined;
            try {
                user = await reddit.getUserByUsername(conversationResponse.conversation.participant.name);
            } catch {
                //
            }

            if (!user) {
                console.log(`User ${conversationResponse.conversation.participant.name} could not be resolved. Likely shadowbanned or suspended.`);
            }

            const summaryAdded = await createAndSendSummaryModmail(conversationResponse.conversation.participant.name, user, event.data.conversationId);
            if (summaryAdded && conversationIsArchived) {
                await reddit.modMail.archiveConversation(event.data.conversationId);
            }
        }
    } catch (error) {
        // If one fails, log to console and continue
        console.log(`Error sending modmail summary for conversation ${event.data.conversationId}!`);
        console.log(error);
    }

    return c.json<TaskResponse>({ message: `Job ${event.data.jobGuid} processed.` }, 200);
};
