import { Hono } from "hono";
import { handleNumberBetween1And10 } from "./numericFieldInRange.js";

async function validate (value: unknown) {
    const app = new Hono();
    app.post("/validate", handleNumberBetween1And10);
    const response = await app.request("/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
    });
    return response.json() as Promise<{ success: boolean; error?: string }>;
}

test.each([1, 5, 10])("handleNumberBetween1And10 accepts %d", async (value) => {
    expect(await validate(value)).toEqual({ success: true });
});

test.each([0, 11, -1, 2.5, undefined])("handleNumberBetween1And10 rejects %s", async (value) => {
    expect(await validate(value)).toEqual({
        success: false,
        error: "Value must be a whole number between 1 and 10.",
    });
});
