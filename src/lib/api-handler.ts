import type { NextRequest } from "next/server";
import { toErrorResponse } from "@/lib/errors";

type ApiHandler = (request: NextRequest) => Response | Promise<Response>;

export function withApi(handler: ApiHandler) {
  return async (request: NextRequest): Promise<Response> => {
    try {
      return await handler(request);
    } catch (error: unknown) {
      return toErrorResponse(error);
    }
  };
}