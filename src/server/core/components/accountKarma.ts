import { reddit, SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum AccountKarmaSetting {
    EnableSitewideKarma = "enableAccountKarma",
    EnableLocalKarma = "enableLocalKarma",
}

export async function getAccountKarma (user: User, settings: SettingsValues): Promise<json2md.DataObject | undefined> {
    const results: json2md.DataObject[] = [];

    if (settings[AccountKarmaSetting.EnableSitewideKarma]) {
        results.push({ p: `${formatHeader("Sitewide karma", settings)}: Post ${user.linkKarma.toLocaleString()}, Comment ${user.commentKarma.toLocaleString()}` });
    }

    if (settings[AccountKarmaSetting.EnableLocalKarma]) {
        try {
            const subKarmaResponse = await reddit.getUserKarmaFromCurrentSubreddit(user.username);

            results.push({ p: `${formatHeader("Subreddit karma", settings)}: Post ${subKarmaResponse.fromPosts?.toLocaleString() ?? 0}, Comment ${subKarmaResponse.fromComments?.toLocaleString() ?? 0}` });
        } catch (error) {
            console.error("Error retrieving subreddit-specific karma:");
            console.error(error);
        }
    }

    if (results.length === 0) {
        return;
    }

    return results;
}
