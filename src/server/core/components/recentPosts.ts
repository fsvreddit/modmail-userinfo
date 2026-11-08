import { reddit, SettingsValues } from "@devvit/web/server";
import { GeneralSetting, IncludeRecentContentOption } from "..";
import markdownEscape from "markdown-escape";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";
import { context } from "@devvit/web/server";

export enum RecentPostsSetting {
    IncludeRecentPosts = "includeRecentPosts",
    NumberOfPostsToInclude = "numberOfPostsToInclude",
    ModsToIgnoreRemovalsFrom = "modsToIgnoreRemovalsFrom",
}

export async function getRecentPosts (username: string, settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    const [includeRecentPosts] = settings[RecentPostsSetting.IncludeRecentPosts] as IncludeRecentContentOption[] | undefined ?? [IncludeRecentContentOption.None];
    const numberOfPostsToInclude = settings[RecentPostsSetting.NumberOfPostsToInclude] as number | undefined ?? 3;

    if (numberOfPostsToInclude === 0 || includeRecentPosts === IncludeRecentContentOption.None) {
        return;
    }

    const modsToIgnoreRemovalsFromSetting = settings[RecentPostsSetting.ModsToIgnoreRemovalsFrom] as string | undefined ?? "";
    const modsToIgnoreRemovalsFrom = modsToIgnoreRemovalsFromSetting.split(",").map(x => x.trim().toLowerCase());

    const [locale] = settings[GeneralSetting.LocaleForDateOutput] as string[] | undefined ?? ["en-US"];

    let recentPosts = await reddit.getPostsByUser({
        username,
        sort: "new",
        limit: 100,
    }).all();

    recentPosts = recentPosts
        .filter(post => post.subredditId === context.subredditId)
        .filter(post => (
            (includeRecentPosts === IncludeRecentContentOption.VisibleAndRemoved)
            || ((post.removed || post.spam) && post.removedBy && !modsToIgnoreRemovalsFrom.includes(post.removedBy.toLowerCase()))))
        .slice(0, numberOfPostsToInclude);

    if (recentPosts.length === 0) {
        return;
    }

    const header = `Recent ${includeRecentPosts === IncludeRecentContentOption.Removed ? "removed " : ""} posts on /r/${context.subredditName}`;
    const result: json2md.DataObject[] = [
        { p: `${formatHeader(header, settings)}:` },
        { ul: recentPosts.map(post => `[${markdownEscape(post.title)}](${post.permalink}) (${post.createdAt.toLocaleDateString(locale)})`) },
    ];

    return result;
}
