# FinalProjectRize

## What CollegeCourseCalendarNormalizer is
CCCN is intended to turn course materials into a CSV file that can be imported into Google Calendar. File conversion and CSV generation are not connected yet.

## Current web app
- Course Calendar Converter interface with Concordia St. Paul-inspired navy and gold colors, Merriweather Sans body text, and Oswald headings.
- Upload interface for PDF, PNG, JPG, JPEG, DOCX, and HTML files, including drag-and-drop, multiple selection, duplicate filtering, type checks, a 10 MB per-file limit, a 25 MB total limit, and a 10-file limit.
- A review step that lists selected files before conversion. The CSV preview is a placeholder, and Generate CSV is disabled until conversion is implemented. Which will be added next sprint.
- File conversion and AI processing are not implemented yet; selected files stay in the browser, and there is no AI endpoint to rate limit.
- Bug report form at `/bug-report` for a summary, optional email, and issue details. Reports are sent to `williamt38@csp.edu` through the Resend API.
- Bug reports enforce field and request-size limits, include a honeypot, and are limited to five submissions per IP per 15 minutes. This rate limit is in-memory per server instance; use a shared limiter or Cloud Armor for stronger limits across scaled instances.
- The page describes the intended Google Calendar workflow: upload the generated CSV to add event dates.

## How to run
1. Clone the repository: `git clone https://github.com/Clash-M/FinalProjectRize.git`
2. Install dependencies: `npm install`
3. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `.env`. The sender address must belong to a domain verified with Resend. When running the frontend from `web/`, make those variables available to the Next.js process (for example, copy the root `.env` to `web/.env.local`). Set the same variables in your Cloud Run service for production; do not put API keys in frontend-prefixed variables or commit them.
4. Start the app: `npm run dev`

## Run the frontend with Docker
Build and run the Next.js frontend from the repository root:

```bash
docker build -t course-calendar-converter ./web
docker run --rm -p 3000:8080 course-calendar-converter
```

Open [http://localhost:3000](http://localhost:3000). The image uses Next.js standalone output and runs as a non-root user.

## Build and deploy the frontend with Google Cloud Build
The frontend build config builds the Docker image from `web/`, pushes it to Artifact Registry, and deploys it to Cloud Run. The Artifact Registry repository name (`course-calendar-converter`) is separate from the GitHub source repository name (`FinalProjectRize`). First, create the Artifact Registry Docker repository (once) and make sure the active `gcloud` project is correct:

```bash
gcloud artifacts repositories create course-calendar-converter \
  --repository-format=docker \
  --location=us-central1
```

Submit the frontend source and its Cloud Build configuration:

```bash
gcloud builds submit . --config=./cloudbuild-frontend.yaml
```

By default, the config uses region `us-central1`, repository `course-calendar-converter`, and Cloud Run service name `course-calendar-converter`. The Cloud Build service account needs permission to push to Artifact Registry and deploy Cloud Run services. The deployed frontend allows unauthenticated access.

## Technology Stack
- **Frontend**: Next.js, Tailwind CSS
- **Backend**: Python
- **AI Integration**: Gemini Flash 2.5 API
- **Deployment**: Docker, Google Cloud

