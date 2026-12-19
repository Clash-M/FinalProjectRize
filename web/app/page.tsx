"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const acceptedTypes = ".pdf,.png,.jpg,.jpeg,.docx,.html,.htm";
const maxFileSizeBytes = 10 * 1024 * 1024;
const maxTotalSizeBytes = 25 * 1024 * 1024;
const maxFileCount = 10;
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

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function hasSupportedType(file: File) {
  const supportedMimeTypes = allowedMimeTypes[fileExtension(file.name)];
  if (!supportedMimeTypes) return false;

  const mimeType = file.type.toLowerCase();
  return (
    !mimeType ||
    mimeType === "application/octet-stream" ||
    supportedMimeTypes.includes(mimeType)
  );
}

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  // The review screen is a preview only; conversion is not implemented yet.
  const [step, setStep] = useState<"upload" | "review">("upload");

  function addFiles(incoming: FileList | File[]) {
    const selected = Array.from(incoming);
    const messages: string[] = [];
    const supported = selected.filter(hasSupportedType);
    const unsupportedCount = selected.length - supported.length;
    const nonEmptyFiles = supported.filter((file) => file.size > 0);
    const emptyCount = supported.length - nonEmptyFiles.length;
    const inSizeLimit = nonEmptyFiles.filter(
      (file) => file.size <= maxFileSizeBytes,
    );
    const oversizedCount = nonEmptyFiles.length - inSizeLimit.length;
    const additions: File[] = [];
    let totalSize = files.reduce((total, file) => total + file.size, 0);
    let fileCount = files.length;
    let tooManyCount = 0;
    let totalSizeExceededCount = 0;

    for (const file of inSizeLimit) {
      const isDuplicate = [...files, ...additions].some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );
      if (isDuplicate) continue;

      if (fileCount >= maxFileCount) {
        tooManyCount += 1;
        continue;
      }
      if (totalSize + file.size > maxTotalSizeBytes) {
        totalSizeExceededCount += 1;
        continue;
      }

      additions.push(file);
      fileCount += 1;
      totalSize += file.size;
    }

    setFiles([...files, ...additions]);

    if (unsupportedCount) {
      messages.push(`${unsupportedCount} file(s) had an unsupported type.`);
    }
    if (emptyCount) messages.push(`${emptyCount} empty file(s) were skipped.`);
    if (oversizedCount) {
      messages.push(`${oversizedCount} file(s) exceed the 10 MB per-file limit.`);
    }
    if (tooManyCount) {
      messages.push(`Only ${maxFileCount} files can be selected.`);
    }
    if (totalSizeExceededCount) {
      messages.push("The 25 MB total file size limit was reached.");
    }
    setError(messages.join(" "));
  }

  function removeFile(index: number) {
    setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  }

  return (
    <main className="min-h-screen bg-[#f3f3f3] px-4 py-6 text-[#003055] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="Course Calendar Converter home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003055] text-white shadow-lg shadow-[#B3BDCE]">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                <path d="M7 3.75h6.5L19 9.2v10.05A1.75 1.75 0 0 1 17.25 21h-10.5A1.75 1.75 0 0 1 5 19.25V5.5a1.75 1.75 0 0 1 2-1.75Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M13 4v5h5M8.5 13h7M8.5 16.5h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight sm:text-lg">Course Calendar Converter</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/bug-report"
              className="text-sm font-semibold text-[#003055] underline decoration-[#E6B220] underline-offset-4 hover:text-[#1A496D]"
            >
              Report a bug
            </Link>
            <span className="hidden items-center gap-2 text-sm text-[#4A6889] sm:flex">
              <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-[#E6B220]" aria-hidden="true">
                <path d="M10 2.5 4 5v4.3c0 3.8 2.6 6.6 6 8.2 3.4-1.6 6-4.4 6-8.2V5l-6-2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="m7.5 9.8 1.7 1.7 3.4-3.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Your files stay private
            </span>
          </nav>
        </header>

        {step === "upload" ? (
          <>
        <section className="mx-auto mt-12 max-w-3xl text-center sm:mt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#EFCC7D] bg-white px-3.5 py-1.5 text-xs font-medium text-[#003055] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E6B220]" />
            Course Calendar Converter
          </span>
          <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-[#003055] sm:text-4xl md:text-5xl">
            Your course files,
            <br className="hidden sm:block" /> ready for what&apos;s next.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#4A6889] sm:text-lg">
            Bring your class materials together. Upload a file to get started
            turning course information into a clean, organized CSV you can
            upload to Google Calendar to add your event dates.
          </p>
        </section>

        <section className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#B3BDCE]/80 bg-white p-3 shadow-[0_20px_60px_-35px_rgba(0,48,85,0.28)] sm:mt-12 sm:p-7">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setIsDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              addFiles(event.dataTransfer.files);
            }}
            className={`flex min-h-64 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D] sm:px-5 sm:py-9 ${
              isDragging
                ? "border-[#E6B220] bg-[#F9EBCE]"
                : "border-[#B3BDCE] bg-[#F3F3F3]/70 hover:border-[#E6B220] hover:bg-[#F9EBCE]/60"
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EABE51] text-[#003055]">
              <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
                <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="mt-5 text-lg font-semibold text-[#003055]">
              Drop your files here
            </span>
            <span className="mt-1.5 text-sm text-[#4A6889]">
              or{" "}
              <span className="cursor-pointer font-semibold text-[#003055] underline decoration-[#E6B220] underline-offset-4">
                browse your computer
              </span>
            </span>
            <span className="mt-4 text-xs text-[#7A8FAA]">
              PDF, PNG, JPG, DOCX, or HTML · 10 MB each, 25 MB total, up to 10 files
            </span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={acceptedTypes}
            multiple
            className="sr-only"
            onChange={(event) => {
              if (event.currentTarget.files) addFiles(event.currentTarget.files);
              // Let users select the same file again after removing it.
              event.currentTarget.value = "";
            }}
            aria-label="Choose course files"
          />

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-[#F9EBCE] px-4 py-3 text-sm text-[#003055]">
              {error}
            </p>
          )}

          {files.length > 0 && (
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#003055]">
                  Selected files
                </h2>
                <span className="text-xs text-[#7A8FAA]">
                  {files.length} {files.length === 1 ? "file" : "files"}
                </span>
              </div>
              <ul className="space-y-2">
                {files.map((file, index) => (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center gap-3 rounded-xl border border-[#B3BDCE] px-3.5 py-3"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F9EBCE] text-[#003055]">
                      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                        <path d="M7 3.75h6.5L19 9.2v10.05A1.75 1.75 0 0 1 17.25 21h-10.5A1.75 1.75 0 0 1 5 19.25V5.5a1.75 1.75 0 0 1 2-1.75Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                        <path d="M13 4v5h5M8.5 14h7M8.5 17h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[#003055]">
                        {file.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#7A8FAA]">
                        {formatSize(file.size)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#7A8FAA] transition hover:bg-[#E1E8EC] hover:text-[#003055]"
                    >
                      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
                        <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => setStep("review")}
              disabled={files.length === 0}
              className="rounded-lg bg-[#003055] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1A496D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D] disabled:cursor-not-allowed disabled:bg-[#B3BDCE]"
            >
              Next
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-[#E1E8EC] pt-4 text-xs leading-5 text-[#7A8FAA] sm:flex-row sm:items-center sm:justify-between">
            <span>Multiple files welcome</span>
            <span className="flex items-center gap-1.5">
              <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M4.5 7V5.5a3.5 3.5 0 0 1 7 0V7M3.5 7h9v7h-9V7Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
              Files are only used to prepare your conversion
            </span>
          </div>
        </section>

        <p className="mx-auto mt-8 max-w-xl text-center text-sm text-[#7A8FAA]">
          Simple, tidy, and ready when you are.
        </p>
          </>
        ) : (
          <>
            <section className="mx-auto mt-12 max-w-3xl text-center sm:mt-20">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#EFCC7D] bg-white px-3.5 py-1.5 text-xs font-medium text-[#003055] shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E6B220]" />
                STEP 2 OF 2
              </span>
              <h1 className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-[#003055] sm:text-4xl md:text-5xl">
                Review your files
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#4A6889] sm:text-lg">
                Check the files you selected. You can go back to make changes
                before continuing.
              </p>
            </section>

            <section className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#B3BDCE]/80 bg-white p-5 shadow-[0_20px_60px_-35px_rgba(0,48,85,0.28)] sm:mt-12 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-[#003055]">
                  Selected files
                </h2>
                <span className="text-sm text-[#4A6889]">
                  {files.length} {files.length === 1 ? "file" : "files"}
                </span>
              </div>
              <ul className="mt-4 space-y-2">
                {files.map((file) => (
                  <li
                    key={`${file.name}-${file.size}-${file.lastModified}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[#B3BDCE] px-4 py-3"
                  >
                    <span className="min-w-0 truncate text-sm font-medium text-[#003055]">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-xs text-[#7A8FAA]">
                      {formatSize(file.size)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-xl border border-dashed border-[#B3BDCE] bg-[#F3F3F3]/70 px-5 py-8 text-center">
                <h3 className="text-lg font-semibold text-[#003055]">
                  CSV preview
                </h3>
                {/* Conversion is not connected yet, so show the intended preview area. */}
                <p className="mt-2 text-sm leading-6 text-[#4A6889]">
                  The converted course data will appear here for review before
                  you download the CSV.
                </p>
                <p className="mt-2 text-xs text-[#7A8FAA]">
                  File conversion and CSV generation are not connected yet.
                </p>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep("upload")}
                  className="rounded-lg border border-[#B3BDCE] px-5 py-3 text-sm font-semibold text-[#003055] transition hover:bg-[#F3F3F3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EFCC7D]"
                >
                  Back to files
                </button>
                <button
                  type="button"
                  disabled
                  aria-describedby="csv-generation-status"
                  className="cursor-not-allowed rounded-lg bg-[#B3BDCE] px-5 py-3 text-sm font-semibold text-white"
                >
                  Generate CSV
                </button>
              </div>
              <p
                id="csv-generation-status"
                className="mt-3 text-right text-xs text-[#7A8FAA]"
              >
                CSV generation will be available when conversion is connected.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
