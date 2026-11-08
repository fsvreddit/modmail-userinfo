import { context, ModNote, reddit, SettingsValues, UserNoteLabel } from "@devvit/web/server";
import { T1, T3 } from "@devvit/web/shared";
import { GeneralSetting } from "..";
import { ToolboxClient, Usernote } from "toolbox-devvit";
import { getPostOrCommentById } from "@fsvreddit/fsv-devvit-web-helpers";
import _ from "lodash";
import markdownEscape from "markdown-escape";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum ModNotesSetting {
    IncludeNativeNotes = "includeNativeNotes",
    IncludeToolboxNotes = "includeToolboxNotes",
}

interface CombinedUserNote extends Usernote {
    noteSource: "Reddit" | "Toolbox";
}

function formatNote (note: CombinedUserNote, locale: string, includeSource: boolean): string {
    let modnote = "";
    if (note.noteType) {
        modnote += `[${note.noteType}] `;
    }

    if (note.contextPermalink && note.contextPermalink !== "") {
        modnote += `[${markdownEscape(note.text)}](${note.contextPermalink})`;
    } else {
        modnote += markdownEscape(note.text);
    }

    modnote += ` by ${markdownEscape(note.moderatorUsername)} on ${note.timestamp.toLocaleDateString(locale)}`;

    if (includeSource) {
        // Include whether these are Toolbox or Native notes, if both are configured.
        modnote += ` (${note.noteSource})`;
    }

    return modnote;
}

export async function getModNotes (username: string, settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    const combinedNotesRetriever: Promise<CombinedUserNote[]>[] = [];

    const shouldIncludeNativeUsernotes = settings[ModNotesSetting.IncludeNativeNotes] as boolean | undefined ?? false;
    if (shouldIncludeNativeUsernotes) {
        combinedNotesRetriever.push(getRedditModNotesAsUserNotes(username));
    }

    const shouldIncludeToolboxUsernotes = settings[ModNotesSetting.IncludeToolboxNotes] as boolean | undefined ?? false;
    if (shouldIncludeToolboxUsernotes) {
        combinedNotesRetriever.push(getToolboxNotesAsUserNotes(username));
    }

    const notesResults = await Promise.all(combinedNotesRetriever);
    const allUserNotes = _.flatten(notesResults);

    if (allUserNotes.length === 0) {
        return;
    }

    const [locale] = settings[GeneralSetting.LocaleForDateOutput] as string[] | undefined ?? ["en-US"];

    allUserNotes.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const includeSource = shouldIncludeNativeUsernotes && shouldIncludeToolboxUsernotes;
    const result: json2md.DataObject[] = [
        { p: shouldIncludeNativeUsernotes ? `${formatHeader("Mod notes", settings)}:` : `${formatHeader("User notes", settings)}:` },
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        { ul: allUserNotes.map(note => formatNote(note, locale!, includeSource)) },
    ];

    return result;
}

function getRedditNoteTypeFromEnum (noteType: UserNoteLabel | undefined): string | undefined {
    const noteTypes: Record<UserNoteLabel, string> = {
        BOT_BAN: "Bot Ban",
        PERMA_BAN: "Permaban",
        BAN: "Ban",
        ABUSE_WARNING: "Abuse Warning",
        SPAM_WARNING: "Spam Warning",
        SPAM_WATCH: "Spam Watch",
        SOLID_CONTRIBUTOR: "Solid Contributor",
        HELPFUL_USER: "Helpful",
    };

    if (noteType) {
        return noteTypes[noteType];
    }
}

async function getUserNoteFromRedditModNote (modNote: ModNote): Promise<CombinedUserNote | undefined> {
    // Function to transform a Reddit mod note into the Toolbox Usernote format, for ease of handling.
    if (!modNote.userNote?.note) {
        return;
    }

    const noteTarget = modNote.userNote.redditId ? await getPostOrCommentById(modNote.userNote.redditId as T1 | T3) : undefined;

    return {
        noteSource: "Reddit",
        moderatorUsername: modNote.operator.name ?? "unknown",
        text: modNote.userNote.note,
        timestamp: modNote.createdAt,
        username: modNote.user.name ?? "",
        contextPermalink: noteTarget === undefined ? undefined : noteTarget.permalink,
        noteType: getRedditNoteTypeFromEnum(modNote.userNote.label),
    };
}

async function getRedditModNotesAsUserNotes (userName: string): Promise<CombinedUserNote[]> {
    try {
        let modNotes = await reddit.getModNotes({
            subreddit: context.subredditName,
            user: userName,
            filter: "NOTE",
        }).all();

        // Filter out automatic "Unbanned" notes
        const regex = /^Unbanned on \d{4}(?:-\d{2}){2}$/;
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        modNotes = modNotes.filter(note => note.userNote?.redditId || !regex.test(note.userNote?.note ?? ""));

        const results = await Promise.all(modNotes.map(modNote => getUserNoteFromRedditModNote(modNote)));
        return _.compact(results);
    } catch (error) {
        console.log(error); // This shouldn't happen any more.
        return [];
    }
}

async function getToolboxNotesAsUserNotes (userName: string): Promise<CombinedUserNote[]> {
    const toolbox = new ToolboxClient(reddit);
    try {
        const userNotes = await toolbox.getUsernotesOnUser(context.subredditName, userName);

        if (userNotes.length === 0) {
            return [];
        }

        const config = await toolbox.getConfig(context.subredditName);
        const noteTypes = _.fromPairs(config.getAllNoteTypes().map(item => [item.key, item.text]));

        const results: CombinedUserNote[] = userNotes.map(userNote => ({
            noteSource: "Toolbox",
            moderatorUsername: userNote.moderatorUsername,
            text: userNote.text,
            timestamp: userNote.timestamp,
            username: userNote.username,
            contextPermalink: userNote.contextPermalink,
            noteType: userNote.noteType ? noteTypes[userNote.noteType] : undefined,
        }));

        return results;
    } catch {
        console.log("Failed to retrieve Toolbox usernotes. The Toolbox wiki page may not exist on this subreddit.");
        return [];
    }
}
