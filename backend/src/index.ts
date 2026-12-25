import { loadEnv } from "commoneventframework";

const envReady = loadEnv();

import "./generated/HandlerRegistry";

import {
  APIGatewayProxyStructuredResultV2,
  buildCommonEvent,
  Context,
  getRouteConfig,
  resolveHandlerRef,
  Response,
  setLambdaContext,
  startDevServer,
} from "commoneventframework";
import { LambdaEvent } from "commoneventframework/dist/types/commonEvent";
import { connectDatabase } from "./db/dataSource";
import { HandlerFn, InputParserFn } from "./handlers/types";
import { HttpError, toErrorResponse } from "./lib/errors";
import { assertJsonWrite } from "./lib/request";

/** Single entry point: finds the route in root.yaml, runs its input parser, then its handler. */
export const handler = async (
  event: LambdaEvent,
  context: Context,
): Promise<APIGatewayProxyStructuredResultV2> => {
  try {
    await envReady;
    await setLambdaContext(context);
    const commonEvent = buildCommonEvent(event);

    const route = getRouteConfig(commonEvent);
    if (!route?.handler) throw new HttpError(404, "ROUTE_NOT_FOUND", "This route does not exist.");
    assertJsonWrite(commonEvent);

    const handle = resolveHandlerRef(route.handler) as HandlerFn | undefined;
    if (!handle) throw new Error(`Handler "${route.handler}" not found. Run npm run codegen.`);
    const parse = route.inputParser && (resolveHandlerRef(route.inputParser) as InputParserFn | undefined);
    // A missing parser must stop the request: running the handler anyway would skip authentication.
    if (route.inputParser && !parse) throw new Error(`Input parser "${route.inputParser}" not found.`);

    await connectDatabase();
    const input = parse ? await parse(commonEvent) : {};
    const result = await handle(input, commonEvent);
    return "statusCode" in result ? result : new Response(200, result);
  } catch (error) {
    return toErrorResponse(error);
  }
};

if (process.argv.includes("--local")) {
  startDevServer(handler);
}
