"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

function BugReportPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/bug-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: formData.get("summary"),
          email: formData.get("email"),
          details: formData.get("details"),
          company_url: formData.get("company_url"),
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to send your report right now. Please try again later.";
        setStatus({ type: "error", message });
        return;
      }

      form.reset();
      setStatus({
        type: "success",
        message: "Your report was sent. Thank you for helping us improve the app.",
      });
    } catch {
      setStatus({
        type: "error",
        message: "Unable to send your report right now. Please try again later.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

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
          onSubmit={submitReport}
          className="relative mx-auto mt-8 max-w-3xl rounded-2xl border border-[#B3BDCE]/80 bg-white p-5 shadow-[0_20px_60px_-35px_rgba(0,48,85,0.28)] sm:mt-12 sm:p-7"
        >
          <div
            aria-hidden="true"
            className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
          >
            <label htmlFor="company_url">Leave this field empty</label>
            <input
              id="company_url"
              type="text"
              name="company_url"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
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
            Submitting sends your report directly to the site owner.
          </div>

          {status && (
            <p
              className={`mt-4 text-sm ${
                status.type === "success" ? "text-green-700" : "text-red-700"
              }`}
              role={status.type === "error" ? "alert" : "status"}
            >
              {status.message}
            </p>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#003055] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1A496D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Sending..." : "Send bug report"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

const fieldClassName =
  "mt-1.5 w-full rounded-lg border border-[#B3BDCE] bg-white px-3.5 py-3 text-sm text-[#003055] outline-none transition placeholder:text-[#7A8FAA] focus:border-[#E6B220] focus:ring-4 focus:ring-[#EFCC7D]/50";

export default BugReportPage;
