export const VIDEO_VISIT_TIMES = ["10:00", "11:30", "14:30", "16:00", "17:30"];
export function moroccoDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {timeZone:"Africa/Casablanca",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function validVideoAppointment(date: unknown, time: unknown, now = new Date()) {
  if (typeof date !== "string" || typeof time !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !VIDEO_VISIT_TIMES.includes(time)) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === date && date > moroccoDate(now) && date <= moroccoDate(new Date(now.getTime()+180*86400000));
}
