import { Comment, reddit, SettingsValues } from "@devvit/web/server";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum ProportionOfSelfCommentsSetting {
    EnableFeature = "includeProportionOfSelfComments",
}

export async function getProportionOfSelfComments (recentComments: Comment[], settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    if (!settings[ProportionOfSelfCommentsSetting.EnableFeature]) {
        return;
    }

    if (recentComments.length === 0) {
        return;
    }

    const userPosts = await reddit.getPostsByUser({
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        username: recentComments[0]!.authorName,
        sort: "new",
        limit: 1000,
    }).all();

    const userPostIds = new Set(userPosts.map(post => post.id));

    const selfComments = recentComments.filter(comment => userPostIds.has(comment.postId));

    return [
        { p: `${formatHeader("Proportion of self-comments", settings)}: ${selfComments.length} out of ${recentComments.length} (${((selfComments.length / recentComments.length) * 100).toFixed(2)}%)` },
    ];
}
