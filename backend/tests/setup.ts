import { buildCommonEvent } from "commoneventframework";
import { afterAll, afterEach, beforeEach, vi } from "vitest";
import { connectDatabase, dataSource } from "../src/db/dataSource";

// CEF looks for root.yaml next to the entry script, which is Vitest here: load it explicitly.
buildCommonEvent(
  {
    path: "/",
    method: "GET",
    body: null,
    pathParameters: {},
    queryStringParameters: {},
    headers: {},
    version: "commonEvent",
  },
  "src/root.yaml",
);
// CEF logs every event it receives.
vi.spyOn(console, "log").mockImplementation(() => {});

/** Sunday 4 April 2027, noon in Jerusalem: a plain working day, three weeks before Passover. */
const NOW = new Date("2027-04-04T09:00:00Z");

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  await connectDatabase();
  await dataSource.query(
    "TRUNCATE users, vacation_requests, request_status_history, notifications, holidays, sign_in_attempts CASCADE",
  );
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await dataSource.destroy();
});
