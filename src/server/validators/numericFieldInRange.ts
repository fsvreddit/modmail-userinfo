import { SettingsValidationRequest, SettingsValidationResponse } from "@devvit/web/shared";
import type { Context } from "hono";

export const handleNumberBetween0And10 = async (c: Context) => {
    const { value } = await c.req.json<SettingsValidationRequest<number>>();

    return c.json<SettingsValidationResponse>(isNumberInRange(value, 0, 10), 200);
};

export const handleNumberBetween1And10 = async (c: Context) => {
    const { value } = await c.req.json<SettingsValidationRequest<number>>();

    return c.json<SettingsValidationResponse>(isNumberInRange(value, 1, 10), 200);
};

export const handleNumberBetween0And100 = async (c: Context) => {
    const { value } = await c.req.json<SettingsValidationRequest<number>>();

    return c.json<SettingsValidationResponse>(isNumberInRange(value, 0, 100), 200);
};

export const handleNumberBetween0And1000 = async (c: Context) => {
    const { value } = await c.req.json<SettingsValidationRequest<number>>();

    return c.json<SettingsValidationResponse>(isNumberInRange(value, 0, 1000), 200);
};

function isNumberInRange (value: number | undefined, min: number, max: number): SettingsValidationResponse {
    if (value === undefined || value < min || value > max || !Number.isInteger(value)) {
        return {
            success: false,
            error: `Value must be a whole number between ${min} and ${max}.`,
        };
    }
    return { success: true };
}
