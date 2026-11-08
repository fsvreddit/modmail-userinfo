import { context, ModNote, reddit, SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";
import { formatDate, formatHeader } from "./componentHelpers.js";
import { isT3, isT5, T1, T3, T5 } from "@devvit/web/shared";

export enum ModLogSetting {
    EnableOption = "enableModLog",
    ModLogEntries = "modLogEntries",
}

async function formatModLogEntry (entry: ModNote, settings: SettingsValues): Promise<string | undefined> {
    let action: string;
    let target: T1 | T3 | T5 | undefined;
    switch (entry.type) {
        case "APPROVAL":
            action = "approved";
            target = entry.userNote?.redditId;
            break;
        case "REMOVAL":
            action = "removed";
            target = entry.userNote?.redditId;
            break;
        case "BAN":
            action = "banned user";
            break;
        case "INVITE":
            action = "invited as a moderator";
            break;
        case "MUTE":
            action = "muted user";
            break;
        case "SPAM":
            action = "marked as spam";
            break;
        default:
            return;
    }

    if (isT5(target)) {
        return;
    }

    if (entry.operator.name) {
        action = `u/${entry.operator.name} ${action}`;
    }

    if (target) {
        if (isT3(target)) {
            action += ` a [post](https://reddit.com/comments/${target.substring(3)})`;
        } else {
            const comment = await reddit.getCommentById(target);
            action += ` a [comment](${comment.permalink})`;
        }
    }

    return `${formatDate(entry.createdAt, settings)} UTC - ${action}`;
}

export async function getModLogEntries (user: User, settings: SettingsValues): Promise<json2md.DataObject | undefined> {
    if (!settings[ModLogSetting.EnableOption]) {
        return;
    }

    const numberOfEntries = settings[ModLogSetting.ModLogEntries] as number | undefined ?? 5;

    const modNotes = await reddit.getModNotes({
        subreddit: context.subredditName,
        user: user.username,
        limit: 1000,
    }).all();

    const filteredEntries = modNotes.filter(entry => entry.type !== "NOTE").sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    if (filteredEntries.length === 0) {
        return;
    }

    const entries: string[] = [];
    for (const entry of filteredEntries) {
        if (entries.length >= numberOfEntries) {
            break;
        }

        const formattedEntry = await formatModLogEntry(entry, settings);
        if (formattedEntry) {
            entries.push(formattedEntry);
        }
    }

    if (entries.length === 0) {
        return;
    }

    const header = formatHeader("Recent mod log entries", settings);
    return [
        { p: header },
        { ul: entries },
    ];
}
