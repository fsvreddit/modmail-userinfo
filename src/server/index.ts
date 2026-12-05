import { Hono } from "hono";
import { createServer, getServerPort } from "@devvit/web/server";
import { getRequestListener } from "@hono/node-server";
import { onModMail } from "./core";
import { handleSelectFieldHasOptionChosen, handleNumberBetween0And10, handleNumberBetween1And10, handleNumberBetween0And100, handleNumberBetween0And1000 } from "./validators";
import { handleSendDelayedSummaryJob, handleCheckIfAppIsWorkingJob } from "./tasks";
import { onAppInstallOrUpgrade } from "./triggers/onAppInstallOrUpgrade";

const application = new Hono();

// Triggers
application.post("/internal/triggers/modmail", onModMail);
application.post("/internal/triggers/app-install-or-upgrade", onAppInstallOrUpgrade);

// Settings validators
application.post("/internal/validators/select-field-has-option-chosen", handleSelectFieldHasOptionChosen);
application.post("/internal/validators/numeric-field-in-range-0-100", handleNumberBetween0And100);
application.post("/internal/validators/numeric-field-in-range-0-1000", handleNumberBetween0And1000);
application.post("/internal/validators/numeric-field-in-range-0-10", handleNumberBetween0And10);
application.post("/internal/validators/numeric-field-in-range-1-10", handleNumberBetween1And10);

// Scheduler jobs
application.post("/internal/tasks/check-if-app-is-working", handleCheckIfAppIsWorkingJob);
application.post("/internal/tasks/send-delayed-summary", handleSendDelayedSummaryJob);

const server = createServer(getRequestListener(application.fetch));
server.on("error", (err) => {
    console.error(`server error; ${err.stack}`);
});

const port = getServerPort();
server.listen(port);
