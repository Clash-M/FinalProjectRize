import csv
import io
import json
import os
import unittest
from datetime import date, datetime
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.testclient import TestClient
import httpx

from backend import main
from backend.main import (
    UploadedMaterial,
    build_gemini_parts,
    extract_html_text,
    parse_events,
    render_calendar_csv,
    validate_material,
)


class CalendarCsvTests(unittest.TestCase):
    def test_missing_times_export_as_all_day(self) -> None:
        events = parse_events(
            """{"events":[{"title":"Final exam","start_date":"2026-12-10",
            "end_date":"","start_time":"","end_time":"",
            "description":"","location":""}]}"""
        )

        rows = list(csv.reader(io.StringIO(render_calendar_csv(events).decode("utf-8-sig"))))

        self.assertEqual(events[0].start_date, date(2026, 12, 10))
        self.assertEqual(rows[1][0], "Final exam")
        self.assertEqual(rows[1][1], "12/10/2026")
        self.assertEqual(rows[1][2], "")
        self.assertEqual(rows[1][3], "12/10/2026")
        self.assertEqual(rows[1][5], "True")

    def test_timed_event_exports_google_calendar_times(self) -> None:
        events = parse_events(
            """{"events":[{"title":"Lecture","start_date":"2026-09-01",
            "end_date":"","start_time":"09:30","end_time":"10:45",
            "description":"Room 2","location":"Building A"}]}"""
        )

        rows = list(csv.reader(io.StringIO(render_calendar_csv(events).decode("utf-8-sig"))))

        self.assertEqual(rows[1][2], "9:30 AM")
        self.assertEqual(rows[1][4], "10:45 AM")
        self.assertEqual(rows[1][5], "False")

    def test_common_us_date_and_ampm_time_formats_are_accepted(self) -> None:
        events = parse_events(
            """{"events":[{"title":"Syllabus quiz","start_date":"9/8/2026",
            "end_date":"","start_time":"08:00 AM","end_time":"09:00 AM",
            "description":"","location":""}]}"""
        )

        rows = list(csv.reader(io.StringIO(render_calendar_csv(events).decode("utf-8-sig"))))

        self.assertEqual(rows[1][1], "09/08/2026")
        self.assertEqual(rows[1][2], "8:00 AM")
        self.assertEqual(rows[1][4], "9:00 AM")

    def test_invalid_date_is_rejected(self) -> None:
        response = (
            '{"events":[{"title":"Exam","start_date":"not-a-date",'
            '"end_date":"","start_time":"","end_time":"","description":"","location":""}]}'
        )

        with self.assertRaises(ValueError):
            parse_events(response)

    def test_invalid_gemini_time_range_is_kept_all_day_with_warning(self) -> None:
        response = (
            '{"events":[{"title":"Syllabus quiz","start_date":"2026-09-10",'
            '"end_date":"","start_time":"08:00","end_time":"08:00",'
            '"description":"","location":""}]}'
        )
        warnings: list[str] = []

        events = parse_events(response, warnings=warnings)

        self.assertIsNone(events[0].start_time)
        self.assertIsNone(events[0].end_time)
        self.assertIn("Syllabus quiz", warnings[0])
        self.assertIn("all-day event", warnings[0])

    def test_single_gemini_due_time_is_kept_all_day_with_warning(self) -> None:
        response = (
            '{"events":[{"title":"Syllabus quiz","start_date":"2026-09-10",'
            '"end_date":"","start_time":"08:00","end_time":"",'
            '"description":"","location":""}]}'
        )
        warnings: list[str] = []

        events = parse_events(response, warnings=warnings)

        self.assertIsNone(events[0].start_time)
        self.assertIsNone(events[0].end_time)
        self.assertIn("only one time", warnings[0])

    def test_invalid_time_range_remains_rejected_without_warning_collection(self) -> None:
        response = (
            '{"events":[{"title":"Lecture","start_date":"2026-09-10",'
            '"end_date":"","start_time":"10:00","end_time":"09:00",'
            '"description":"","location":""}]}'
        )

        with self.assertRaisesRegex(ValueError, "invalid event time range"):
            parse_events(response)

    def test_html_extraction_preserves_table_row_and_column_structure(self) -> None:
        html = b"""
        <table>
          <tr><th>Week</th><th>Tuesday</th></tr>
          <tr><td>9/6-12</td><td>Assignment due</td></tr>
        </table>
        """

        text = extract_html_text(html)

        self.assertIn("Week | Tuesday", text)
        self.assertIn("9/6-12 | Assignment due", text)

    def test_course_year_is_added_to_gemini_prompt(self) -> None:
        material = UploadedMaterial(
            name="schedule.html",
            extension="html",
            data=b"<table><tr><td>9/6-12</td></tr></table>",
        )

        parts = build_gemini_parts([material], course_year=2026)

        self.assertIn("Starting calendar year for dates without a year: 2026", parts[0]["text"])
        self.assertIn("9/6-12", parts[2]["text"])

    def test_current_year_is_the_default_starting_year(self) -> None:
        material = UploadedMaterial(
            name="schedule.html",
            extension="html",
            data=b"<table><tr><td>9/6-12</td></tr></table>",
        )

        parts = build_gemini_parts([material])

        self.assertIn(
            f"Starting calendar year for dates without a year: {datetime.now().year}",
            parts[0]["text"],
        )

    def test_pdf_signature_is_checked_without_mutating_allowlist(self) -> None:
        validate_material("notes.pdf", "application/pdf", b"%PDF-1.7")

        with self.assertRaises(HTTPException):
            validate_material("fake.pdf", "application/pdf", b"not a PDF")

        validate_material("again.pdf", "application/pdf", b"%PDF-1.7")


class ConversionEndpointTests(unittest.TestCase):
    def test_html_schedule_uses_year_and_keeps_table_context(self) -> None:
        event_data = {
            "events": [
                {
                    "title": "Assignment due",
                    "start_date": "2026-09-08",
                    "end_date": "",
                    "start_time": "08:00",
                    "end_time": "08:00",
                    "description": "",
                    "location": "",
                }
            ]
        }
        html = b"""
        <table>
          <tr><th>Week</th><th>Topic</th><th>Tuesday</th></tr>
          <tr>
            <td>9/6-12</td>
            <td>Computer System Components</td>
            <td>Assignment due</td>
          </tr>
        </table>
        """
        captured_parts: list[dict[str, object]] = []

        class FakeGeminiClient:
            async def __aenter__(self):
                return self

            async def __aexit__(self, exc_type, exc_value, traceback):
                return None

            async def post(self, url, headers, **kwargs):
                captured_parts.extend(kwargs["json"]["contents"][0]["parts"])
                return httpx.Response(
                    200,
                    json={
                        "candidates": [
                            {
                                "content": {
                                    "parts": [{"text": json.dumps(event_data)}]
                                }
                            }
                        ]
                    },
                )

        environment = {
            "PYTHON_BACKEND_TOKEN": "test-token",
            "GEMINI_API_KEY": "test-gemini-key",
        }
        with (
            patch.dict(os.environ, environment),
            patch("backend.main.httpx.AsyncClient", return_value=FakeGeminiClient()),
        ):
            response = TestClient(main.app).post(
                "/convert",
                headers={"X-Internal-Token": "test-token"},
                data={"course_year": "2026"},
                files=[("files", ("schedule.html", html, "text/html"))],
            )

        self.assertEqual(response.status_code, 200)
        prompt = "\n".join(
            part["text"] for part in captured_parts if isinstance(part.get("text"), str)
        )
        self.assertIn("Starting calendar year for dates without a year: 2026", prompt)
        self.assertIn(
            "9/6-12 | Computer System Components | Assignment due",
            prompt,
        )
        self.assertEqual(response.json()["events"][0]["start_date"], "2026-09-08")
        self.assertEqual(response.json()["events"][0]["start_time"], "")
        self.assertIn("invalid time range", response.json()["warnings"][0])

    def test_gemini_rejection_details_are_logged(self) -> None:
        response = httpx.Response(
            400,
            json={
                "error": {
                    "status": "INVALID_ARGUMENT",
                    "message": "The PDF could not be parsed.",
                }
            },
        )

        with self.assertLogs("backend.main", level="WARNING") as captured:
            main.log_gemini_failure(response)

        self.assertIn("HTTP 400", captured.output[0])
        self.assertIn("INVALID_ARGUMENT", captured.output[0])
        self.assertIn("The PDF could not be parsed.", captured.output[0])

    def test_internal_token_is_required(self) -> None:
        with patch.dict(os.environ, {"PYTHON_BACKEND_TOKEN": "test-token"}):
            response = TestClient(main.app).post("/convert")

        self.assertEqual(response.status_code, 401)

    def test_authenticated_pdf_returns_editable_events(self) -> None:
        event_data = {
            "events": [
                {
                    "title": "Final exam",
                    "start_date": "2026-12-10",
                    "end_date": "",
                    "start_time": "",
                    "end_time": "",
                    "description": "",
                    "location": "",
                }
            ]
        }

        class FakeGeminiClient:
            async def __aenter__(self):
                return self

            async def __aexit__(self, exc_type, exc_value, traceback):
                return None

            async def post(self, url, headers, **kwargs):
                return httpx.Response(
                    200,
                    json={
                        "candidates": [
                            {
                                "content": {
                                    "parts": [{"text": json.dumps(event_data)}]
                                }
                            }
                        ]
                    },
                )

        environment = {
            "PYTHON_BACKEND_TOKEN": "test-token",
            "GEMINI_API_KEY": "test-gemini-key",
        }
        with (
            patch.dict(os.environ, environment),
            patch("backend.main.httpx.AsyncClient", return_value=FakeGeminiClient()),
        ):
            response = TestClient(main.app).post(
                "/convert",
                headers={"X-Internal-Token": "test-token"},
                files=[("files", ("syllabus.pdf", b"%PDF-1.7", "application/pdf"))],
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["events"][0],
            {
                "title": "Final exam",
                "start_date": "2026-12-10",
                "end_date": "",
                "start_time": "",
                "end_time": "",
                "description": "",
                "location": "",
            },
        )

    def test_export_uses_edited_event_values(self) -> None:
        with patch.dict(os.environ, {"PYTHON_BACKEND_TOKEN": "test-token"}):
            response = TestClient(main.app).post(
                "/export",
                headers={"X-Internal-Token": "test-token"},
                json={
                    "events": [
                        {
                            "title": "Edited final exam",
                            "start_date": "2026-12-11",
                            "end_date": "",
                            "start_time": "09:30",
                            "end_time": "10:30",
                            "description": "Updated after review",
                            "location": "Room 2",
                        }
                    ]
                },
            )

        self.assertEqual(response.status_code, 200)
        csv_text = response.content.decode("utf-8-sig")
        self.assertIn("Edited final exam", csv_text)
        self.assertIn("12/11/2026", csv_text)
        self.assertIn("Updated after review", csv_text)


if __name__ == "__main__":
    unittest.main()
