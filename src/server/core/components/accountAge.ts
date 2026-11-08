import { SettingsValues, User } from "@devvit/web/server";
import { differenceInDays, differenceInHours, Duration, formatDistanceToNow, formatDuration, intervalToDuration } from "date-fns";
import json2md from "json2md";
import { formatHeader } from "./componentHelpers.js";

export enum AccountAgeSetting {
    EnableOption = "enableAccountAge",
    AccountAgeFormat = "accountAgeFormat",
}

enum AccountAgeFormat {
    Approximate = "approximate",
    Exact = "exact",
}

export function getAccountAge (user: User, settings: SettingsValues): json2md.DataObject | undefined {
    if (!settings[AccountAgeSetting.EnableOption]) {
        return;
    }

    const [accountAgeFormat] = settings[AccountAgeSetting.AccountAgeFormat] as AccountAgeFormat[] | undefined ?? [AccountAgeFormat.Approximate];
    let accountAge: string;
    if (accountAgeFormat === AccountAgeFormat.Approximate) {
        accountAge = formatDistanceToNow(user.createdAt);
    } else {
        const units: (keyof Duration)[] = ["years", "months", "days"];
        if (differenceInDays(new Date(), user.createdAt) < 2) {
            units.push("hours");
        }
        if (differenceInHours(new Date(), user.createdAt) < 6) {
            units.push("minutes");
        }
        const duration = intervalToDuration({ start: user.createdAt, end: new Date() });
        accountAge = formatDuration(duration, { format: units });
    }

    return { p: `${formatHeader("Age", settings)}: ${accountAge}` };
}
