import { APIGatewayProxyStructuredResultV2 } from "commoneventframework";
import { CommonEvent } from "commoneventframework/dist/types/commonEvent";

/** Authenticates and validates. Throws an HttpError to refuse the request. */
export type InputParserFn = (event: CommonEvent) => unknown;

/** What an input parser returns, once awaited. */
export type Parsed<Parser extends (event: CommonEvent) => unknown> = Awaited<ReturnType<Parser>>;

/** Receives what the input parser returned. A plain object is sent back as a 200. */
export type HandlerFn = (
  input: unknown,
  event: CommonEvent,
) => Promise<APIGatewayProxyStructuredResultV2 | object>;
