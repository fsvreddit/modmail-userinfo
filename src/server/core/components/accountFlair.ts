import { context, SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";
import markdownEscape from "markdown-escape";
import { formatHeader } from "./componentHelpers.js";

export enum AccountFlairSetting {
    IncludeUserFlair = "includeUserFlair",
}

export async function getAccountFlair (user: User, settings: SettingsValues): Promise<json2md.DataObject | undefined> {
    if (!settings[AccountFlairSetting.IncludeUserFlair]) {
        return;
    }

    const userFlair = await user.getUserFlairBySubreddit(context.subredditName);
    if (userFlair?.flairText) {
        return { p: `${formatHeader("User Flair", settings)}: ${markdownEscape(userFlair.flairText)}` };
    }
}
