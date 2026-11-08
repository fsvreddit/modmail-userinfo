import { Comment, context, reddit, redis, SettingsValues } from "@devvit/web/server";
import { addDays } from "date-fns";
import _ from "lodash";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum RecentSubredditSetting {
    NumberOfSubsInSummary = "numberOfSubsToIncludeInSummary",
    NumberOfCommentsToCount = "numberOfCommentsForSubList",
    SubHistoryDisplayStyle = "subHistoryDisplayStyle",
}

enum SubHistoryDisplayStyleOption {
    Bullet = "bullet",
    SingleParagraph = "singlepara",
}

async function getSubredditVisibility (subredditName: string): Promise<boolean> {
    if (subredditName.startsWith("u_")) {
        // Not a subreddit - comment on user profile
        return true;
    }

    // Check Redis cache for subreddit visibility.
    const redisKey = `subredditVisibilityCheck-${subredditName}`;
    const cachedValue = await redis.get(redisKey);
    if (cachedValue) {
        return cachedValue === "true";
    }

    let isVisible = true;
    try {
        const subreddit = await reddit.getSubredditInfoByName(subredditName);
        const subredditType = subreddit.type?.toLowerCase();
        isVisible = subredditType === "public" || subredditType === "restricted" || subredditType === "archived";

        // Cache the value for a week, unlikely to change that often.
        await redis.set(redisKey, JSON.stringify(isVisible), { expiration: addDays(new Date(), 7) });
    } catch (error) {
        // Error retrieving subreddit. Subreddit is most likely to be public but gated due to controversial topics.
        console.log(`Could not retrieve information for /r/${subredditName}`);
        console.log(error);
    }

    return isVisible;
}

interface SubCommentCount {
    subName: string;
    commentCount: number;
}

export async function getRecentSubreddits (recentComments: Comment[], settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    // Build up a list of subreddits and the count of comments in those subreddits

    const numberOfSubsToReportOn = settings[RecentSubredditSetting.NumberOfSubsInSummary] as number | undefined ?? 10;
    if (numberOfSubsToReportOn === 0) {
        return;
    }

    const numberOfCommentsToCheck = settings[RecentSubredditSetting.NumberOfCommentsToCount] as number | undefined ?? 100;
    if (numberOfCommentsToCheck === 0) {
        return;
    }

    const countedSubs = _.countBy(recentComments.slice(0, numberOfCommentsToCheck).map(x => x.subredditName));
    const subCommentCounts: SubCommentCount[] = _.toPairs(countedSubs).map(([subName, commentCount]) => ({ subName, commentCount }));

    // Filter comment list for subreddits for visibility. This is because we don't want to show counts for private subreddits
    // that this app might be installed in, but that an average person wouldn't necessarily know of. We want to protect users'
    // privacy somewhat so limit output to what a normal user would see.
    const filteredSubCommentCounts: SubCommentCount[] = [];

    if (numberOfSubsToReportOn > 0) {
        for (const subCommentItem of subCommentCounts.sort((a, b) => b.commentCount - a.commentCount)) {
            // Deliberately doing call within loop so that we can limit the number of calls made.
            const isSubVisible = await getSubredditVisibility(subCommentItem.subName);
            if (isSubVisible || subCommentItem.subName === context.subredditName) {
                filteredSubCommentCounts.push(subCommentItem);
            }

            // Stop checking more subs if we have enough entries.
            if (filteredSubCommentCounts.length >= numberOfSubsToReportOn) {
                break;
            }
        }
    }

    if (filteredSubCommentCounts.length === 0) {
        return;
    }

    const [subHistoryDisplayStyle] = settings[RecentSubredditSetting.SubHistoryDisplayStyle] as SubHistoryDisplayStyleOption[] | undefined ?? [SubHistoryDisplayStyleOption.SingleParagraph];
    const result: json2md.DataObject[] = [];

    const header = formatHeader("Recent comments across Reddit", settings);
    if (subHistoryDisplayStyle === SubHistoryDisplayStyleOption.Bullet) {
        result.push({ p: header });
        result.push({ ul: filteredSubCommentCounts.map(item => `/r/${item.subName}: ${item.commentCount}`) });
    } else {
        result.push({ p: `${header}: ${filteredSubCommentCounts.map(item => `/r/${item.subName} (${item.commentCount})`).join(", ")}` });
    }

    return result;
}
