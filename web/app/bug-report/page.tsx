"use client";

import Link from "next/link";
import type { FormEvent } from "react";

const reportEmail = "williamt38@csp.edu";

function openEmailDraft(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  // This frontend has no report API, so prepare a draft for the user's email app.
  const formData = new FormData(event.currentTarget);
  const summary = String(formData.get("summary") ?? "");
  const body = [
    `Summary: ${summary}`,
    `Your email: ${String(formData.get("email") ?? "") || "Not provided"}`,
    "",
    "What happened:",
    String(formData.get("details") ?? ""),
  ].join("\n");
  const subject = `Course Calendar Converter bug: ${summary}`;

  window.location.href = `mailto:${reportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-[#B3BDCE] bg-white px-3.5 py-3 text-sm text-[#003055] outline-none transition placeholder:text-[#7A8FAA] focus:border-[#E6B220] focus:ring-4 focus:ring-[#EFCC7D]/50";

export default function BugReportPage() {
  return (
    <main className="min-h-screen bg-[#f3f3f3] px-4 py-6 text-[#003055] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-[#B3BDCE] bg-white px-3 py-2 text-sm font-semibold text-[#003055] transition hover:bg-[#F3F3F3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D]"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="m3 9 7-6 7 6v7a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1V9Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              Home
            </Link>
            <Link
              href="/"
              className="text-sm font-semibold tracking-tight sm:text-lg"
            >
              Course Calendar Converter
            </Link>
          </div>
        </header>

        <section className="mx-auto mt-12 max-w-3xl text-center sm:mt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#EFCC7D] bg-white px-3.5 py-1.5 text-xs font-medium text-[#003055] shadow-sm">
            BUG REPORT
          </span>
          <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-[#003055] sm:text-4xl md:text-5xl">
            Tell us what went wrong
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#4A6889] sm:text-lg">
            Describe the issue so we can investigate.
          </p>
        </section>

        <form
          onSubmit={openEmailDraft}
          className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#B3BDCE]/80 bg-white p-5 shadow-[0_20px_60px_-35px_rgba(0,48,85,0.28)] sm:mt-12 sm:p-7"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-[#003055] sm:col-span-2">
              Short summary <span aria-hidden="true">*</span>
              <input
                className={fieldClassName}
                type="text"
                name="summary"
                required
                maxLength={120}
                placeholder="For example: Upload button does not respond"
              />
            </label>

            <label className="block text-sm font-semibold text-[#003055]">
              Your email (optional)
              <input
                className={fieldClassName}
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>

            <label className="block text-sm font-semibold text-[#003055] sm:col-span-2">
              What happened? <span aria-hidden="true">*</span>
              <textarea
                className={fieldClassName}
                name="details"
                required
                rows={5}
                maxLength={5000}
                placeholder="Describe what you experienced."
              />
            </label>

          </div>

          <div className="mt-6 rounded-lg bg-[#F3F3F3] px-4 py-3 text-sm leading-6 text-[#4A6889]">
            Submitting opens your email app with the report filled in. Review
            it and press Send there; this site does not send the report
            automatically.
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-[#003055] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1A496D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D]"
            >
              Open email to send report
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
