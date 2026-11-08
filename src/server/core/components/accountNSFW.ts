import { SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum AccountNSFWSetting {
    EnableOption = "enableNSFWOutput",
}

export function getAccountNSFW (user: User, settings: SettingsValues): json2md.DataObject | undefined {
    if (!settings[AccountNSFWSetting.EnableOption]) {
        return;
    }

    if (user.nsfw) {
        return { p: `${formatHeader("NSFW account", settings)}: Yes` };
    }
}
