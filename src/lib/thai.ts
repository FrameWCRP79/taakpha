const DAYS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const DAYS_LONG = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const parts = (date: string) => {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
};

/** "ส. 6 ธ.ค." */
export const shortDay = (date: string) => {
  const p = parts(date);
  return `${DAYS[p.dow]} ${p.d} ${MONTHS[p.m - 1]}`;
};
/** "เสาร์ 6 ธ.ค." */
export const longDay = (date: string) => {
  const p = parts(date);
  return `${DAYS_LONG[p.dow]} ${p.d} ${MONTHS[p.m - 1]}`;
};
/** "16:00" from "YYYY-MM-DDTHH:MM" */
export const clock = (t: string) => t.slice(11, 16);
/** Minus minutes from a local "YYYY-MM-DDTHH:MM". */
export const minus = (t: string, mins: number) => new Date(Date.parse(t + ":00Z") - mins * 60000).toISOString().slice(0, 16);
/** "วันนี้" / "พรุ่งนี้" / "ส. 6 ธ.ค." */
export const relDay = (date: string, today: string) => {
  const diff = Math.round((Date.parse(date.slice(0, 10)) - Date.parse(today.slice(0, 10))) / 86400000);
  return diff === 0 ? "วันนี้" : diff === 1 ? "พรุ่งนี้" : shortDay(date);
};
