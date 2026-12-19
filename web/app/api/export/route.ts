import { NextResponse } from "next/server";

const maxRequestBodyBytes = 768 * 1024;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(contentLength) &&
    contentLength > maxRequestBodyBytes
  ) {
    return errorResponse("The edited event data is too large to export.", 413);
  }

  let body: string;
  try {
    body = await request.text();
  } catch {
    return errorResponse("The edited event data could not be read.", 400);
  }
  if (new TextEncoder().encode(body).byteLength > maxRequestBodyBytes) {
    return errorResponse("The edited event data is too large to export.", 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return errorResponse("The edited event data is invalid.", 400);
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("events" in payload) ||
    !Array.isArray(payload.events)
  ) {
    return errorResponse("Provide a list of edited events to export.", 400);
  }

  const apiUrl = process.env.PYTHON_API_URL?.replace(/\/+$/, "");
  const internalToken = process.env.PYTHON_BACKEND_TOKEN;
  if (!apiUrl || !internalToken) {
    console.error("Course conversion backend is not configured.");
    return errorResponse(
      "Course conversion is temporarily unavailable. Please try again later.",
      503,
    );
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${apiUrl}/export`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Token": internalToken,
      },
      body,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.error("Unable to reach the Python export service.", error);
    return errorResponse(
      "Calendar export could not be reached. Please try again later.",
      502,
    );
  }

  if (!backendResponse.ok) {
    let message = "Calendar export failed. Please check the edited events.";
    try {
      const errorPayload: unknown = await backendResponse.json();
      if (
        typeof errorPayload === "object" &&
        errorPayload !== null &&
        "detail" in errorPayload &&
        typeof errorPayload.detail === "string"
      ) {
        message = errorPayload.detail;
      }
    } catch {
      // Keep the generic error when the backend response is not JSON.
    }

    return errorResponse(
      message,
      backendResponse.status >= 400 && backendResponse.status < 500
        ? backendResponse.status
        : 502,
    );
  }

  return new Response(await backendResponse.arrayBuffer(), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="course-calendar-events.csv"',
      "Cache-Control": "no-store",
    },
  });
}
