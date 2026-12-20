# FinalProjectRize

## What CollegeCourseCalendarNormalizer is
CCCN turns course materials into a Google Calendar-compatible CSV using Gemini.

## Current web app
- Course Calendar Converter interface with Concordia St. Paul-inspired navy and gold colors, Merriweather Sans body text, and Oswald headings.
- Upload interface for PDF, PNG, JPG, JPEG, DOCX, and HTML files, including drag-and-drop, multiple selection, duplicate filtering, type checks, a 10 MB per-file limit, a 14 MB total limit, and a five-file limit.
- A file review step, followed by an editable list of Gemini-extracted events. Users can add, edit, or remove events before downloading the CSV; events with no explicit time are exported as all-day events.
- Files are sent to Gemini for extraction. Avoid uploading documents containing sensitive personal information.
- Bug report form at `/bug-report` for a summary, optional email, and issue details. Reports are sent to `williamt38@csp.edu` through the Resend API.
- Bug reports enforce field and request-size limits, include a honeypot, and are limited to five submissions per IP per 15 minutes. Conversion is limited to three requests per IP per hour. These limits are in-memory per server instance; use a shared limiter or Cloud Armor for stronger limits across scaled instances.
- The page describes the intended Google Calendar workflow: upload the generated CSV to add event dates.

## How to run
1. Clone the repository: `git clone https://github.com/Clash-M/FinalProjectRize.git`
2. Copy `.env.example` to `.env`.
3. Set `GEMINI_API_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` in `.env`. The Resend sender must be verified in the same Resend account as its API key.
4. Generate a long random `PYTHON_BACKEND_TOKEN` (for example, with `python -c "import secrets; print(secrets.token_urlsafe(32))"`) and put it in `.env`; the Next.js proxy and Python API use the same value. Set `PYTHON_API_URL=http://127.0.0.1:8000` for local development.
5. Run both services with Docker Compose: `docker compose up --build`
6. Open [http://localhost:3000](http://localhost:3000).

The Python API is a separate service. Its own request validation checks file signatures and limits; the Next.js route applies a stricter per-IP conversion limit before forwarding requests. The Gemini key is only used by the Python service, and the internal token is never exposed to browser code.

## Tests and CI

- Frontend unit tests: `cd web` then `npm test`
- Backend unit tests: `python -m unittest discover -s backend/tests -p "test_*.py" -v`
- GitHub Actions runs backend tests, frontend tests, lint, and the frontend build on every push and pull request.

## Automatic deployment to Cloud Run

After the one-time setup below, a push to `main` deploys the API and then the frontend, but only after all CI jobs pass. Pull requests and pushes to other branches do not deploy.

GitHub Actions authenticates with Workload Identity Federation; no service-account key is stored in GitHub. Run these commands in Cloud Shell, with the intended GCP project selected. You need permission to manage IAM and service accounts.

```bash
PROJECT_ID="$(gcloud config get-value project)"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
DEPLOYER_SA="github-build-submitter@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com serviceusage.googleapis.com cloudbuild.googleapis.com --project="$PROJECT_ID"

gcloud iam service-accounts create github-build-submitter --project="$PROJECT_ID"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${DEPLOYER_SA}" \
  --role=roles/cloudbuild.builds.editor
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${DEPLOYER_SA}" \
  --role=roles/serviceusage.serviceUsageConsumer

gcloud iam workload-identity-pools create github-actions \
  --project="$PROJECT_ID" --location=global \
  --display-name="GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc github \
  --project="$PROJECT_ID" --location=global \
  --workload-identity-pool=github-actions \
  --display-name="FinalProjectRize GitHub provider" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository == 'Clash-M/FinalProjectRize' && assertion.ref == 'refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER_SA" \
  --project="$PROJECT_ID" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-actions/attribute.repository/Clash-M/FinalProjectRize"

gcloud storage buckets add-iam-policy-binding "gs://${PROJECT_ID}_cloudbuild" \
  --member="serviceAccount:${DEPLOYER_SA}" \
  --role=roles/storage.objectAdmin
```

If Cloud Build reports a different source-staging bucket, grant the same bucket-level role on the bucket named in that error instead.

In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add:

- `GCP_PROJECT_ID`: the project ID printed by `gcloud config get-value project` (not the project number).
- `GCP_WORKLOAD_IDENTITY_PROVIDER`: `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-actions/providers/github`, using the project number printed above.
- `GCP_BUILD_SUBMITTER`: the service account email in `$DEPLOYER_SA`.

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

