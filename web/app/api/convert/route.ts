import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/client-ip";
import { consumeRateLimit } from "@/lib/rate-limit";

const maxFileSizeBytes = 10 * 1024 * 1024;
const maxTotalSizeBytes = 14 * 1024 * 1024;
const maxFileCount = 5;
const maxRequestBodyBytes = maxTotalSizeBytes + 256 * 1024;
const allowedMimeTypes: Record<string, string[]> = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  html: ["text/html", "application/xhtml+xml"],
  htm: ["text/html", "application/xhtml+xml"],
};

function isFile(value: FormDataEntryValue): value is File {
  return typeof value !== "string" && typeof value.arrayBuffer === "function";
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const rateLimit = consumeRateLimit(
    `conversion:${getClientIp(request)}`,
    3,
    60 * 60 * 1000,
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many conversion requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBodyBytes) {
    return errorResponse("Uploaded files exceed the request size limit.", 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("The upload could not be read.", 400);
  }

  const entries = formData.getAll("files");
  if (entries.length === 0 || entries.length > maxFileCount) {
    return errorResponse(`Upload between 1 and ${maxFileCount} files.`, 400);
  }

  const courseYearEntry = formData.get("course_year");
  let courseYear: string | undefined;
  if (courseYearEntry !== null) {
    if (
      typeof courseYearEntry !== "string" ||
      (courseYearEntry !== "" &&
        (!/^\d{4}$/.test(courseYearEntry) ||
          Number(courseYearEntry) < 1900 ||
          Number(courseYearEntry) > 2100))
    ) {
      return errorResponse("Enter a calendar year between 1900 and 2100.", 400);
    }
    if (courseYearEntry !== "") courseYear = courseYearEntry;
  }

  const files: File[] = [];
  let totalSize = 0;
  for (const entry of entries) {
    if (!isFile(entry)) {
      return errorResponse("Every upload must be a file.", 400);
    }

    const extension = entry.name.split(".").pop()?.toLowerCase() ?? "";
    const expectedMimeTypes = allowedMimeTypes[extension];
    if (!expectedMimeTypes) {
      return errorResponse("One or more file types are not supported.", 415);
    }

    const mimeType = entry.type.toLowerCase();
    if (
      mimeType &&
      mimeType !== "application/octet-stream" &&
      !expectedMimeTypes.includes(mimeType)
    ) {
      return errorResponse("A file's type does not match its extension.", 415);
    }
    if (entry.size === 0) {
      return errorResponse("Empty files cannot be processed.", 400);
    }
    if (entry.size > maxFileSizeBytes) {
      return errorResponse("Each file must be 10 MB or smaller.", 413);
    }

    totalSize += entry.size;
    if (totalSize > maxTotalSizeBytes) {
      return errorResponse("Files must total 14 MB or less.", 413);
    }
    files.push(entry);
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

  const backendForm = new FormData();
  for (const file of files) {
    backendForm.append("files", file, file.name);
  }
  if (courseYear) backendForm.append("course_year", courseYear);

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${apiUrl}/convert`, {
      method: "POST",
      headers: { "X-Internal-Token": internalToken },
      body: backendForm,
      signal: AbortSignal.timeout(180_000),
    });
  } catch (error) {
    console.error("Unable to reach the Python conversion service.", error);
    return errorResponse(
      "Course conversion could not be reached. Please try again later.",
      502,
    );
  }

  if (!backendResponse.ok) {
    let message = "Course conversion failed. Please try again.";
    try {
      const payload: unknown = await backendResponse.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "detail" in payload &&
        typeof payload.detail === "string"
      ) {
        message = payload.detail;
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

  try {
    const payload: unknown = await backendResponse.json();
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Course conversion backend returned invalid JSON.", error);
    return errorResponse(
      "Course conversion returned an unexpected response. Please try again.",
      502,
    );
  }
}
