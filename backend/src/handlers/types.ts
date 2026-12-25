import { APIGatewayProxyStructuredResultV2 } from "commoneventframework";
import { CommonEvent } from "commoneventframework/dist/types/commonEvent";

/** Authenticates and validates. Throws an HttpError to refuse the request. */
export type InputParserFn = (event: CommonEvent) => unknown;

/** Receives what the input parser returned. A plain object is sent back as a 200. */
export type HandlerFn = (
  input: unknown,
  event: CommonEvent,
) => Promise<APIGatewayProxyStructuredResultV2 | object>;
