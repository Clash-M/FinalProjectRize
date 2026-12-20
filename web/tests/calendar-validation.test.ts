import { describe, expect, it } from "vitest";
import {
  isPastEventStartDate,
  summarizeEvents,
  validateEvents,
  type CalendarEventInput,
} from "../lib/calendar-validation";

const validAllDayEvent: CalendarEventInput = {
  title: "Final exam",
  start_date: "2026-12-10",
  end_date: "",
  start_time: "",
  end_time: "",
  description: "",
  location: "",
};

describe("isPastEventStartDate", () => {
  const today = new Date(2026, 11, 20);

  it("flags dates before today but not today, future, or invalid dates", () => {
    expect(isPastEventStartDate("2026-12-19", today)).toBe(true);
    expect(isPastEventStartDate("2026-12-20", today)).toBe(false);
    expect(isPastEventStartDate("2026-12-21", today)).toBe(false);
    expect(isPastEventStartDate("2026-02-30", today)).toBe(false);
  });
});

describe("summarizeEvents", () => {
  it("counts events and includes multi-day end dates in the range", () => {
    expect(
      summarizeEvents([
        {
          ...validAllDayEvent,
          start_date: "2026-12-10",
          end_date: "2026-12-12",
        },
        { ...validAllDayEvent, start_date: "2026-11-05" },
      ]),
    ).toEqual({
      eventCount: 2,
      earliestDate: "2026-11-05",
      latestDate: "2026-12-12",
    });
  });

  it("returns no date range when events have no valid dates", () => {
    expect(
      summarizeEvents([{ ...validAllDayEvent, start_date: "2026-02-30" }]),
    ).toEqual({
      eventCount: 1,
      earliestDate: null,
      latestDate: null,
    });
  });
});

describe("validateEvents", () => {
  it("accepts an all-day event", () => {
    expect(validateEvents([validAllDayEvent])).toBe("");
  });

  it("accepts a valid timed event", () => {
    expect(
      validateEvents([
        {
          ...validAllDayEvent,
          start_time: "09:30",
          end_time: "10:45",
        },
      ]),
    ).toBe("");
  });

  it("rejects impossible dates", () => {
    expect(
      validateEvents([{ ...validAllDayEvent, start_date: "2026-02-29" }]),
    ).toBe("Final exam needs a valid start date.");
  });

  it("requires start and end times together", () => {
    expect(
      validateEvents([{ ...validAllDayEvent, start_time: "09:30" }]),
    ).toBe("Final exam needs both a start and end time, or neither.");
  });

  it("rejects invalid or reversed time ranges", () => {
    expect(
      validateEvents([
        {
          ...validAllDayEvent,
          start_time: "24:00",
          end_time: "25:00",
        },
      ]),
    ).toBe("Final exam needs valid start and end times.");
    expect(
      validateEvents([
        {
          ...validAllDayEvent,
          start_time: "10:00",
          end_time: "09:00",
        },
      ]),
    ).toBe("Final exam's end time must be after its start time.");
  });

  it("rejects an end date before the start date", () => {
    expect(
      validateEvents([
        {
          ...validAllDayEvent,
          start_date: "2026-12-11",
          end_date: "2026-12-10",
        },
      ]),
    ).toBe("Final exam's end date cannot be before its start date.");
  });
});
