import "reflect-metadata";
import { types } from "pg";
import { DataSource } from "typeorm";
import { config } from "../config";
import { Holiday } from "../entities/Holiday";
import { Notification } from "../entities/Notification";
import { RequestStatusHistory } from "../entities/RequestStatusHistory";
import { SignInAttempts } from "../entities/SignInAttempts";
import { User } from "../entities/User";
import { VacationRequest } from "../entities/VacationRequest";
import { InitialSchema1798199823714 } from "./migrations/1798199823714-InitialSchema";
import { AddSessionVersion1798301778985 } from "./migrations/1798301778985-AddSessionVersion";
import { AddSignInAttempts1798301823415 } from "./migrations/1798301823415-AddSignInAttempts";
import { ProtectAuditTrail1798301932011 } from "./migrations/1798301932011-ProtectAuditTrail";

// By default pg turns a DATE into a JavaScript Date at local midnight, which can shift the day.
types.setTypeParser(types.builtins.DATE, (value) => value);

export const dataSource = new DataSource({
  type: "postgres",
  url: config.databaseUrl,
  // Encrypted, with the server's certificate checked, as soon as the data leaves this machine.
  ssl: !config.isLocalDatabase,
  entities: [User, VacationRequest, RequestStatusHistory, Notification, Holiday, SignInAttempts],
  migrations: [
    InitialSchema1798199823714,
    AddSessionVersion1798301778985,
    AddSignInAttempts1798301823415,
    ProtectAuditTrail1798301932011,
  ],
  uuidExtension: "pgcrypto",
  installExtensions: false,
});

let connecting: Promise<DataSource> | undefined;

/** Connects on the first call and reuses the connection, also between two calls of a warm Lambda. */
export function connectDatabase(): Promise<DataSource> {
  connecting ??= dataSource.initialize().catch((error) => {
    connecting = undefined;
    throw error;
  });
  return connecting;
}
