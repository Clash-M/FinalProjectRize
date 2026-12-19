import { NextResponse } from "next/server";
import { consumeRateLimit } from "@/lib/rate-limit";

const reportRecipient = "williamt38@csp.edu";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxBodyBytes = 24 * 1024;
const reportRateLimit = { limit: 5, windowMs: 15 * 60 * 1000 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function POST(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rateLimit = consumeRateLimit(
    `bug-report:${clientIp}`,
    reportRateLimit.limit,
    reportRateLimit.windowMs,
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many reports. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  let payload: unknown;

  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > maxBodyBytes) {
      return NextResponse.json(
        { error: "Request body is too large." },
        { status: 413 },
      );
    }
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    typeof payload.company_url === "string" &&
    payload.company_url.trim().length > 0
  ) {
    return NextResponse.json({ error: "Submission rejected." }, { status: 400 });
  }

  const summary =
    typeof payload.summary === "string" ? payload.summary.trim() : "";
  const details =
    typeof payload.details === "string" ? payload.details.trim() : "";
  const email =
    typeof payload.email === "string" ? payload.email.trim() : "";

  if (
    typeof payload.summary !== "string" ||
    typeof payload.details !== "string" ||
    typeof payload.email !== "string" ||
    !summary ||
    summary.length > 120 ||
    !details ||
    details.length > 5000
  ) {
    return NextResponse.json(
      { error: "Enter a summary and details within the allowed length." },
      { status: 400 },
    );
  }

  if (email && (email.length > 254 || !emailPattern.test(email))) {
    return NextResponse.json(
      { error: "Enter a valid email address or leave the field blank." },
      { status: 400 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    console.error("Bug report email is not configured.");
    return NextResponse.json(
      { error: "Bug reports are temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }

  const subjectSummary = summary.replace(/[\r\n]+/g, " ");
  const emailPayload: {
    from: string;
    to: string[];
    reply_to?: string;
    subject: string;
    text: string;
  } = {
    from,
    to: [reportRecipient],
    subject: `Course Calendar Converter bug: ${subjectSummary}`,
    text: [
      `Summary: ${summary}`,
      `Your email: ${email || "Not provided"}`,
      "",
      "What happened:",
      details,
    ].join("\n"),
  };

  if (email) {
    emailPayload.reply_to = email;
  }

  let resendResponse: Response;

  try {
    resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(emailPayload),
    });
  } catch (error) {
    console.error("Unable to reach Resend while sending a bug report.", error);
    return NextResponse.json(
      { error: "Unable to send your report right now. Please try again later." },
      { status: 502 },
    );
  }

  if (!resendResponse.ok) {
    console.error("Resend rejected a bug report.", {
      status: resendResponse.status,
    });
    return NextResponse.json(
      { error: "Unable to send your report right now. Please try again later." },
      { status: 502 },
    );
  }

  return NextResponse.json({ message: "Bug report sent successfully." });
}
