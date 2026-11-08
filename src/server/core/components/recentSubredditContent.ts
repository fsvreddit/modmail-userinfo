import { Comment, context, reddit, SettingsValues } from "@devvit/web/server";
import { differenceInDays, subDays } from "date-fns";
import json2md from "json2md";
import pluralize from "pluralize";
import { formatHeader } from "./componentHelpers.js";

export enum RecentSubredditContentSetting {
    EnableCommentCount = "enableRecentSubredditComments",
    EnablePostCount = "enableRecentSubredditPosts",
    NumberOfDays = "recentSubredditCommentsDays",
}

export async function getRecentSubredditCommentCount (userComments: Comment[], settings: SettingsValues): Promise<json2md.DataObject | undefined> {
    if (!settings[RecentSubredditContentSetting.EnableCommentCount]) {
        return;
    }

    const numberOfDays = settings[RecentSubredditContentSetting.NumberOfDays] as number | undefined;
    if (!numberOfDays) {
        return;
    }

    const allComments = [...userComments];

    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const lastComment = allComments[userComments.length - 1]!;
    if (allComments.length > 0 && lastComment.createdAt > subDays(new Date(), numberOfDays)) {
        // Get more.
        const timeframe = numberOfDays < 31 ? "month" : undefined;
        const nextComments = await reddit.getCommentsByUser({
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            username: userComments[0]!.authorName,
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            after: userComments[userComments.length - 1]!.id,
            sort: "new",
            timeframe,
            limit: 1000 - allComments.length,
        }).all();

        allComments.push(...nextComments);
    }

    const subredditComments = allComments.filter(comment => comment.subredditId === context.subredditId && comment.createdAt > subDays(new Date(), numberOfDays));

    let actualNumberOfDays: number | undefined;
    if (userComments.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const oldestComment = allComments[allComments.length - 1]!;
        actualNumberOfDays = oldestComment.createdAt < subDays(new Date(), numberOfDays) ? numberOfDays : differenceInDays(new Date(), oldestComment.createdAt);
    }

    const header = `Recent comments on /r/${context.subredditName}`;
    let result = `${formatHeader(header, settings)}: ${subredditComments.length}`;

    if (actualNumberOfDays && actualNumberOfDays < numberOfDays) {
        result += ` in last ${actualNumberOfDays} ${pluralize("day", actualNumberOfDays)} (unable to look back further)`;
    } else {
        result += ` in last ${numberOfDays} ${pluralize("day", numberOfDays)}`;
    }

    return { p: result };
}

export async function getRecentSubredditPostCount (username: string, settings: SettingsValues): Promise<json2md.DataObject | undefined> {
    if (!settings[RecentSubredditContentSetting.EnableCommentCount]) {
        return;
    }

    const numberOfDays = settings[RecentSubredditContentSetting.NumberOfDays] as number | undefined;
    if (!numberOfDays) {
        return;
    }

    const timeframe = numberOfDays < 31 ? "month" : undefined;
    const posts = await reddit.getPostsByUser({
        username,
        sort: "new",
        timeframe,
        limit: 1000,
    }).all();

    const subredditPosts = posts.filter(post => post.subredditId === context.subredditId && post.createdAt > subDays(new Date(), numberOfDays));

    let actualNumberOfDays: number | undefined;
    if (posts.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const oldestPost = posts[posts.length - 1]!;
        actualNumberOfDays = oldestPost.createdAt < subDays(new Date(), numberOfDays) ? numberOfDays : differenceInDays(new Date(), oldestPost.createdAt);
    }

    const header = `Recent posts on /r/${context.subredditName}`;
    let result = `${formatHeader(header, settings)}: ${subredditPosts.length}`;

    if (actualNumberOfDays && actualNumberOfDays < numberOfDays) {
        result += ` (recent history only covers ${actualNumberOfDays} ${pluralize("day", actualNumberOfDays)})`;
    } else {
        result += ` in last ${numberOfDays} ${pluralize("day", numberOfDays)}`;
    }

    return { p: result };
}
