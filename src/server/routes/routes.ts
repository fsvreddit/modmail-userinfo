import { DevvitRouteDefinition } from "devvit-routes-helper";
import { triggerRoutes } from "../triggers";
import { validatorRoutes } from "../validators";
import { taskRoutes } from "../tasks";

export const routes: DevvitRouteDefinition = [
    ...triggerRoutes,
    ...validatorRoutes,
    ...taskRoutes,
];
