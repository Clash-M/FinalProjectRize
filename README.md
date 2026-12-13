# FinalProjectRize

## What CollegeCourseCalendarNormalizer is
CCCN is intended to turn course materials into a CSV file that can be imported into Google Calendar. File conversion and CSV generation are not connected yet.

## Current web app
- Course Calendar Converter interface with Concordia St. Paul-inspired navy and gold colors, Merriweather Sans body text, and Oswald headings.
- Upload interface for PDF, PNG, JPG, JPEG, DOCX, and HTML files, including drag-and-drop, multiple selection, duplicate filtering, and unsupported-file feedback.
- A review step that lists selected files before conversion. The CSV preview is a placeholder, and Generate CSV is disabled until conversion is implemented. Which will be added next sprint.
- Bug report form at `/bug-report` for a summary, optional email, and issue details. Submitting opens a prefilled email to `williamt38@csp.edu`; the user must send it from their email app. This will be changed to send to my email automatically from my website
- The page describes the intended Google Calendar workflow: upload the generated CSV to add event dates.

## How to run
1. Clone the repository: `git clone https://github.com/Clash-M/FinalProjectRize.git`
2. Install dependencies: `npm install`
3. Set up environment variables: `cp .env.example .env`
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

