import { SettingsValues, User } from "@devvit/web/server";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";
import { getUserExtended } from "@fsvreddit/fsv-devvit-web-helpers";

export enum BioTextSetting {
    IncludeBioText = "includeBioText",
}

export async function getUserBioText (user: User, settings: SettingsValues): Promise<json2md.DataObject[] | undefined> {
    if (!settings[BioTextSetting.IncludeBioText]) {
        return;
    }

    const userExtended = await getUserExtended(user.username);
    const bioText = userExtended?.userDescription;
    if (!bioText) {
        return;
    }

    if (bioText.includes("\n\n")) {
        return [
            { p: `${formatHeader("Bio Text", settings)}:` },
            { blockquote: bioText },
        ];
    } else {
        return [{ p: `${formatHeader("Bio Text", settings)}: ${bioText}` }];
    }
}
