import { NextRequest, NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "request_error",
    public fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

type Handler = (request: NextRequest) => Promise<NextResponse>;

function allowedOrigin(request: NextRequest, origin: string): boolean {
  const configured = process.env.APP_ORIGIN;
  return origin === request.nextUrl.origin || (!!configured && origin === configured);
}

export function apiRoute(handler: Handler): Handler {
  return async (request) => {
    let response: NextResponse;
    const origin = request.headers.get("origin");
    try {
      if (origin && !allowedOrigin(request, origin)) {
        throw new ApiError(403, "This origin is not allowed.", "origin_denied");
      }
      if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
        const cookieToken = request.cookies.get("lifebank_csrf")?.value;
        const headerToken = request.headers.get("x-csrf-token");
        if (!cookieToken || !headerToken || cookieToken !== headerToken) {
          throw new ApiError(403, "Your security token expired. Refresh and try again.", "csrf_failed");
        }
      }
      response = await handler(request);
    } catch (error) {
      if (error instanceof ZodError) {
        response = NextResponse.json(
          {
            error: "Please correct the highlighted information.",
            code: "validation_error",
            fields: error.flatten().fieldErrors,
          },
          { status: 422 },
        );
      } else if (error instanceof ApiError) {
        response = NextResponse.json(
          { error: error.message, code: error.code, fields: error.fields },
          { status: error.status },
        );
      } else {
        console.error("API request failed", error);
        response = NextResponse.json(
          { error: "Something went wrong. Please try again.", code: "internal_error" },
          { status: 500 },
        );
      }
    }
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "no-store");
    if (origin && allowedOrigin(request, origin)) {
      response.headers.set("Access-Control-Allow-Origin", origin);
      response.headers.set("Access-Control-Allow-Credentials", "true");
      response.headers.set("Vary", "Origin");
    }
    return response;
  };
}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export async function body<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    throw new ApiError(400, "Send a valid JSON request body.", "invalid_json");
  }
  return schema.parse(value);
}

export function query<T>(request: NextRequest, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));
}

export function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

export function pathId(request: NextRequest, segment: string): string {
  const parts = request.nextUrl.pathname.split("/").filter(Boolean);
  const index = parts.indexOf(segment);
  const id = parts[index + 1];
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(400, "A valid record ID is required.", "invalid_id");
  return id;
}
