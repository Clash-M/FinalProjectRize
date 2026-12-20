export type CalendarEventInput = {
  title: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  description: string;
  location: string;
};

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function validateEvents(events: CalendarEventInput[]) {
  if (events.length === 0) return "Add at least one event before exporting.";
  if (events.length > 200) return "A maximum of 200 events can be exported.";

  for (const [index, event] of events.entries()) {
    const eventLabel = event.title.trim() || `Event ${index + 1}`;
    if (!event.title.trim()) return `${eventLabel} needs a title.`;
    if (!isIsoDate(event.start_date)) {
      return `${eventLabel} needs a valid start date.`;
    }
    if (event.end_date && !isIsoDate(event.end_date)) {
      return `${eventLabel} needs a valid end date.`;
    }
    if (event.end_date && event.end_date < event.start_date) {
      return `${eventLabel}'s end date cannot be before its start date.`;
    }
    if (Boolean(event.start_time) !== Boolean(event.end_time)) {
      return `${eventLabel} needs both a start and end time, or neither.`;
    }
    if (
      event.start_time &&
      (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.start_time) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(event.end_time))
    ) {
      return `${eventLabel} needs valid start and end times.`;
    }
    if (
      event.start_time &&
      event.start_date === (event.end_date || event.start_date) &&
      event.end_time <= event.start_time
    ) {
      return `${eventLabel}'s end time must be after its start time.`;
    }
  }

  return "";
}
