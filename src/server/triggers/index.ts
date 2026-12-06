import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { onModMail } from "./onModMail.js";
import { onAppInstallOrUpgrade } from "./onAppInstallOrUpgrade.js";

export const triggerRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppInstall",
        path: "/internal/triggers/on-app-install",
        handler: onAppInstallOrUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppUpgrade",
        path: "/internal/triggers/on-app-upgrade",
        handler: onAppInstallOrUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onModMail",
        path: "/internal/triggers/on-modmail",
        handler: onModMail,
    },
];
