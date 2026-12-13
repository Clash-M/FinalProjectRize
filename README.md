# FinalProjectRize

## What CollegeCourseCalendarNormalizer is
CCCN is intended to turn course materials into a CSV file that can be imported into Google Calendar. File conversion and CSV generation are not connected yet.

## Current web app
- Course Calendar Converter interface with Concordia St. Paul-inspired navy and gold colors, Merriweather Sans body text, and Oswald headings.
- Upload interface for PDF, PNG, JPG, JPEG, DOCX, and HTML files, including drag-and-drop, multiple selection, duplicate filtering, and unsupported-file feedback.
- A review step that lists selected files before conversion. The CSV preview is a placeholder, and Generate CSV is disabled until conversion is implemented.
- Bug report form at `/bug-report` for a summary, optional email, and issue details. Submitting opens a prefilled email to `williamt38@csp.edu`; the user must send it from their email app. This will be changed to send to my email automatically from my website
- The page describes the intended Google Calendar workflow: upload the generated CSV to add event dates.

## How to run
1. Clone the repository: `git clone https://github.com/Clash-M/FinalProjectRize.git`
2. Install dependencies: `npm install`
3. Set up environment variables: `cp .env.example .env`
4. Start the app: `npm run dev`


## Technology Stack
- **Frontend**: Next.js, Tailwind CSS
- **Backend**: Python
- **AI Integration**: Gemini Flash 2.5 API
- **Deployment**: Docker, Google Cloud

