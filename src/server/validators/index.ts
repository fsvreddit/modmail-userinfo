import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleSelectFieldHasOptionChosen } from "./selectFieldHasOptionChosen.js";
import { handleNumberBetween0And100, handleNumberBetween0And1000, handleNumberBetween0And10, handleNumberBetween1And10 } from "./numericFieldInRange.js";

export const validatorRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/select-field-has-option-chosen",
        handler: handleSelectFieldHasOptionChosen,
    },
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/numeric-field-in-range-0-100",
        handler: handleNumberBetween0And100,
    },
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/numeric-field-in-range-0-1000",
        handler: handleNumberBetween0And1000,
    },
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/numeric-field-in-range-0-10",
        handler: handleNumberBetween0And10,
    },
    {
        type: DevvitRouteType.SettingsValidator,
        path: "/internal/validators/numeric-field-in-range-1-10",
        handler: handleNumberBetween1And10,
    },
];
