import { reddit, settings, User } from "@devvit/web/server";
import { GeneralSetting } from ".";
import { compact } from "lodash";
import json2md from "json2md";
import { getAccountAge, getAccountFlair, getAccountKarma, getAccountNSFW, getModLogEntries, getModNotes, getProportionOfSelfComments, getRecentComments, getRecentPosts, getRecentSubredditCommentCount, getRecentSubredditPostCount, getRecentSubreddits, getTopPostsByKarma, getUserBioText, getUserShadowbanText, getUserSocialLinks } from "./components";

function splitMessage (message: string, maxLength = 10000): string[] {
    const messages: string[] = [];
    let currentMessage = "";

    for (const line of message.split("\n")) {
        if ((currentMessage + line + "\n").length > maxLength) {
            messages.push(currentMessage);
            currentMessage = "";
        }
        currentMessage += line + "\n";
    }

    if (currentMessage.length > 0) {
        messages.push(currentMessage);
    }

    return messages;
}

export async function createAndSendSummaryModmail (username: string, user: User | undefined, conversationId: string): Promise<boolean> {
    const modmailMessage = await createUserSummaryModmail(username, user);
    if (!modmailMessage) {
        console.log(`Nothing to send for ${username}`);
        return false;
    }

    const splitMessages = splitMessage(modmailMessage);

    for (const message of splitMessages) {
        await reddit.modMail.reply({
            body: message,
            conversationId,
            isInternal: true,
        });
    }

    console.log(`Summary sent for ${username}`);

    return true;
}

export async function createUserSummaryModmail (username: string, user?: User): Promise<string | undefined> {
    console.log(`About to create summary modmail for ${username}`);

    const appSettings = await settings.getAll();

    let modmailMessage = "";
    const textForStartOfSummary = appSettings[GeneralSetting.TextForStartOfSummary] as string | undefined;
    if (textForStartOfSummary) {
        modmailMessage = textForStartOfSummary.replace("{{username}}", username) + "\n\n";
    }

    let components: json2md.DataObject[];
    if (user) {
        const userComments = await user.getComments({
            sort: "new",
            limit: 100,
        }).all();

        // Retrieve all components, removing any blanks
        const allComponents: (json2md.DataObject | json2md.DataObject[] | undefined)[] = [
            getAccountAge(user, appSettings),
            await getAccountKarma(user, appSettings),
            getAccountNSFW(user, appSettings),
        ];

        allComponents.push(...await Promise.all([
            getAccountFlair(user, appSettings),
            getUserBioText(user, appSettings),
            getUserSocialLinks(user, appSettings),
            getRecentSubreddits(userComments, appSettings),
            getRecentSubredditCommentCount(userComments, appSettings),
            getRecentSubredditPostCount(username, appSettings),
            getProportionOfSelfComments(userComments, appSettings),
            Promise.resolve(getRecentComments(userComments, appSettings)),
            getRecentPosts(user.username, appSettings),
            getModNotes(user.username, appSettings),
            getModLogEntries(user, appSettings),
            getTopPostsByKarma(user.username, appSettings),
        ]));

        components = compact(allComponents).flat();
    } else {
        components = compact([
            getUserShadowbanText(username, user, appSettings),
        ]);
    }

    if (components.length === 0) {
        // No components enabled, or returning data!
        console.log(`No components returned data for ${username}.`);
        return;
    }

    modmailMessage += json2md(components);

    return modmailMessage;
}
