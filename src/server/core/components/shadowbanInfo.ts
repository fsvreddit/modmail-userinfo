import { SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";

export enum ShadowbanCheckSetting {
    EnableOption = "enableShadowbanOutput",
}

export function getUserShadowbanText (username: string, user: User | undefined, settings: SettingsValues): json2md.DataObject | undefined {
    if (!settings[ShadowbanCheckSetting.EnableOption]) {
        return;
    }

    if (user) {
        // Should never happen, but just in case someone calls this from the wrong place.
        return;
    }

    return { p: `User ${username} appears to be shadowbanned or suspended.` };
}
