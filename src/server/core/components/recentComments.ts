import { Comment, context, SettingsValues } from "@devvit/web/server";
import { GeneralSetting, IncludeRecentContentOption } from "..";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum RecentCommentsSetting {
    IncludeRecentComments = "includeRecentComments",
    NumberOfCommentsToInclude = "numberOfCommentsToInclude",
}

export function getRecentComments (recentComments: Comment[], settings: SettingsValues): json2md.DataObject[] | undefined {
    const [includeRecentComments] = settings[RecentCommentsSetting.IncludeRecentComments] as IncludeRecentContentOption[] | undefined ?? [IncludeRecentContentOption.None];
    const numberOfRemovedCommentsToInclude = settings[RecentCommentsSetting.NumberOfCommentsToInclude] as number | undefined ?? 3;

    if (numberOfRemovedCommentsToInclude === 0 || includeRecentComments === IncludeRecentContentOption.None) {
        return;
    }

    const [locale] = settings[GeneralSetting.LocaleForDateOutput] as string[] | undefined ?? ["en-US"];

    const filteredComments = recentComments
        .filter(comment => comment.subredditId === context.subredditId)
        .filter(comment => includeRecentComments === IncludeRecentContentOption.VisibleAndRemoved || comment.removed)
        .slice(0, numberOfRemovedCommentsToInclude);

    if (filteredComments.length === 0) {
        return;
    }

    const result: json2md.DataObject[] = [];

    let header: string;
    if (includeRecentComments === IncludeRecentContentOption.VisibleAndRemoved) {
        header = `Recent comments on ${context.subredditName}`;
    } else {
        header = `Recently removed comments on ${context.subredditName}`;
    }
    result.push({ p: `${formatHeader(header, settings)}:` });

    for (const comment of filteredComments) {
        let line = `[${comment.createdAt.toLocaleDateString(locale)}](${comment.permalink})`;
        if (includeRecentComments === IncludeRecentContentOption.VisibleAndRemoved && comment.removed) {
            line += " (removed):";
        } else {
            line += ":";
        }
        result.push({ p: line });
        result.push({ blockquote: comment.body });
    }

    result.push({ hr: {} });

    return result;
}
