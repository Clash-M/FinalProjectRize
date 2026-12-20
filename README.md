# FinalProjectRize

## What CollegeCourseCalendarNormalizer is
CCCN turns course materials into a Google Calendar-compatible CSV using Gemini.

## Current web app
- Course Calendar Converter interface with Concordia St. Paul-inspired navy and gold colors, Merriweather Sans body text, and Oswald headings.
- Upload interface for PDF, PNG, JPG, JPEG, DOCX, and HTML files, including drag-and-drop, multiple selection, duplicate filtering, type checks, a 10 MB per-file limit, a 14 MB total limit, and a five-file limit.
- A file review step, followed by an editable list of Gemini-extracted events with a live count, earliest/latest dates, and a top-of-page CSV download button. Users can add, edit, or remove events before downloading the CSV; events with no explicit time are exported as all-day events.
- Events with past start dates are flagged during review but remain editable and exportable.
- Yearless dates default to the current calendar year; the file review step accepts an optional year override.
- If Gemini returns only one time or an invalid time range, the event is kept as all-day and flagged for review instead of failing the whole conversion.
- Files are sent to Gemini for extraction. Avoid uploading documents containing sensitive personal information.
- Bug report form at `/bug-report` for a summary, optional email, and issue details. Reports are sent to `williamt38@csp.edu` through the Resend API.
- Bug reports enforce field and request-size limits, include a honeypot, and are limited to five submissions per IP per 15 minutes. Conversion is limited to three requests per IP per hour. These limits are in-memory per server instance; use a shared limiter or Cloud Armor for stronger limits across scaled instances.
- The page describes the intended Google Calendar workflow: upload the generated CSV to add event dates.

## Run locally

Live app: [Course Calendar Converter](https://course-calendar-converter-754210164471.us-central1.run.app/).

Requires Docker Desktop with Docker Compose.

1. Clone the repository and enter it:
   ```sh
   git clone https://github.com/Clash-M/FinalProjectRize.git
   cd FinalProjectRize
   ```
2. Copy `.env.example` to `.env`.
3. Set `GEMINI_API_KEY` in `.env`. Generate a random `PYTHON_BACKEND_TOKEN` with `python -c "import secrets; print(secrets.token_urlsafe(32))"` and set it in `.env`.
4. To enable bug-report emails, also set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. The sender address must be verified in the same Resend account as the API key.
5. Start the app: `docker compose up --build`
6. Open [http://localhost:3000](http://localhost:3000).

Compose starts both the frontend and Python API and configures their internal connection automatically. Stop the app with `Ctrl+C`; run `docker compose down` to remove its containers.

## Tests and CI

- Frontend unit tests: `cd web` then `npm test`
- Backend unit tests: `python -m unittest discover -s backend/tests -p "test_*.py" -v`
- GitHub Actions runs backend tests, frontend tests, lint, and the frontend build on every push and pull request.

## Automatic deployment to Cloud Run

After the one-time setup below, a push to `main` deploys the API and then the frontend, but only after all CI jobs pass. Pull requests and pushes to other branches do not deploy.

GitHub Actions authenticates with the service-account JSON key stored in GitHub Actions secrets. This long-lived key is less secure than Workload Identity Federation; restrict the service account's permissions and rotate the key regularly. The key is only used by the deploy job, which runs on pushes to `main` after CI passes.

In GitHub, open **Settings → Secrets and variables → Actions → Secrets** and add:

- `GCP_PROJECT_ID`: the GCP project ID (not the project number).
- `GCP_REGION`: the Cloud Build and Cloud Run region, currently `us-central1`.
- `GCP_SA_KEY`: the complete JSON contents of the service-account key file, not its filename or path.

The service account in `GCP_SA_KEY` needs permission to submit Cloud Builds and upload source to the Cloud Build staging bucket (typically `roles/cloudbuild.builds.editor`, `roles/serviceusage.serviceUsageConsumer`, and bucket-level `roles/storage.objectAdmin`). The Cloud Build service account must separately have the Artifact Registry, Cloud Run, and Secret Manager permissions described below. Once configured, merge to `main` to run a deployment; check the GitHub **Actions** tab for status.

The Cloud Build service account must already have the Artifact Registry, Cloud Run, and Secret Manager permissions described below. Once configured, merge to `main` to run a deployment; check the GitHub **Actions** tab for status.

## Deploy the Python API to Cloud Run

Create a Secret Manager secret named `python-backend-token` using the same random value as `PYTHON_BACKEND_TOKEN` in `.env`. Grant the API service account access to this secret and the existing `gemini-flash-api-key` secret. Build and deploy the API:

```bash
gcloud builds submit . --config=./cloudbuild-api.yaml
```

Then update the frontend Cloud Run service configuration:

- Set `PYTHON_API_URL` to the URL of the `course-calendar-converter-api` service.
- Add `PYTHON_BACKEND_TOKEN` as a Secret Manager environment-variable reference to `python-backend-token`.
- Ensure the frontend service account can access `python-backend-token`; its existing Resend secret settings remain unchanged.

Deploy the frontend with the existing Cloud Build config after setting these variables. The API endpoint requires the internal token even though the Cloud Run service allows unauthenticated network access.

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

By default, the frontend config uses region `us-central1`, repository `course-calendar-converter`, and service name `course-calendar-converter`. The API config uses service name `course-calendar-converter-api`. The Cloud Build service account needs permission to push to Artifact Registry and deploy Cloud Run services. The deployed frontend allows unauthenticated access.

## Technology Stack
- **Frontend**: Next.js, Tailwind CSS
- **Backend**: FastAPI (Python)
- **AI Integration**: Gemini 3.5 Flash-Lite API
- **Deployment**: Docker, Google Cloud

