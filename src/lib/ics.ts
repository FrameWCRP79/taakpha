/**
 * A calendar event file (.ics) with an alarm. Opening it adds the reminder to the
 * phone's own calendar, which then notifies — no server or push service needed.
 * Times are "floating" (no time zone), i.e. the phone's local time.
 */
const stamp = (local: string) => local.replace(/[-:]/g, "").slice(0, 13) + "00"; // YYYYMMDDTHHMM00

export function downloadReminder(title: string, localStart: string, alarmMinutesBefore: number, note: string) {
  const start = stamp(localStart);
  const endDate = new Date(Date.parse(localStart + ":00Z") + 15 * 60000).toISOString().slice(0, 16);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//taakpha//TH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@taakpha`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${start}`,
    `DTEND:${stamp(endDate)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${note.replace(/\n/g, "\\n")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    `TRIGGER:-PT${alarmMinutesBefore}M`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "taakpha-reminder.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
