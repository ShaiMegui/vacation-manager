import "./generated/HandlerRegistry";

import {
  APIGatewayProxyStructuredResultV2,
  buildCommonEvent,
  getRouteConfig,
  resolveHandlerRef,
  Response,
  startDevServer,
} from "commoneventframework";
import { LambdaEvent } from "commoneventframework/dist/types/commonEvent";
import { connectDatabase } from "./db/dataSource";
import { HandlerFn, InputParserFn } from "./handlers/types";
import { HttpError, toErrorResponse } from "./lib/errors";
import { isClosedRoute, secureResponse } from "./lib/exposure";
import { assertAcceptableWrite } from "./lib/request";

// CEF's loadEnv and setLambdaContext are left out on purpose: they can print environment variables,
// secrets included, to the logs. Node reads .env in development, and Lambda sets the variables itself.

/** Finds the route in root.yaml, runs its input parser, then its handler. */
async function respond(event: LambdaEvent): Promise<APIGatewayProxyStructuredResultV2> {
  const commonEvent = buildCommonEvent(event);

  const route = getRouteConfig(commonEvent);
  if (!route?.handler || isClosedRoute(route.handler)) {
    throw new HttpError(404, "ROUTE_NOT_FOUND", "This route does not exist.");
  }
  assertAcceptableWrite(commonEvent);

  const handle = resolveHandlerRef(route.handler) as HandlerFn | undefined;
  if (!handle) throw new Error(`Handler "${route.handler}" not found. Run npm run codegen.`);
  const parse = route.inputParser && (resolveHandlerRef(route.inputParser) as InputParserFn | undefined);
  // A missing parser must stop the request: running the handler anyway would skip authentication.
  if (route.inputParser && !parse) throw new Error(`Input parser "${route.inputParser}" not found.`);

  await connectDatabase();
  const input = parse ? await parse(commonEvent) : {};
  const result = await handle(input, commonEvent);
  return "statusCode" in result ? result : new Response(200, result);
}

/** Single entry point, for Lambda and for the local server. */
export const handler = async (event: LambdaEvent): Promise<APIGatewayProxyStructuredResultV2> =>
  secureResponse(await respond(event).catch(toErrorResponse));

if (process.argv.includes("--local")) {
  // CEF's local server throws outside of any request on a header it does not support, which would
  // stop the whole API.
  process.on("unhandledRejection", (error) => console.error(error));
  startDevServer(handler);
}
