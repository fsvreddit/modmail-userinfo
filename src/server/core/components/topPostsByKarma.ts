import { reddit, SettingsValues } from "@devvit/web/server";
import json2md from "json2md";
import { formatDate, formatHeader } from "./componentHelpers.js";

export enum TopPostsByKarmaSetting {
    EnableOption = "enableTopPostsByKarma",
    TimeFrameInMonths = "topPostsByKarmaTimeFrameInMonths",
    TopPostsByKarmaEntries = "topPostsByKarmaEntries",
}

export async function getTopPostsByKarma (username: string, settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    if (!settings[TopPostsByKarmaSetting.EnableOption]) {
        return;
    }

    const numberOfEntries = settings[TopPostsByKarmaSetting.TopPostsByKarmaEntries] as number | undefined;
    if (!numberOfEntries || numberOfEntries <= 0) {
        return;
    }

    const topPosts = await reddit.getPostsByUser({
        username,
        sort: "top",
        limit: numberOfEntries,
    }).all();

    if (topPosts.length === 0) {
        return;
    }

    const header = formatHeader("Top posts by karma", settings);

    return [
        { p: header },
        { ul: topPosts.map(post => `${formatDate(post.createdAt, settings)} [${post.title}](${post.permalink}) on r/${post.subredditName} (${post.score} karma)`).slice(0, numberOfEntries) },
    ];
}
