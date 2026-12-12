import { test } from "node:test";
import assert from "node:assert/strict";
import {
    addDays, addMonths, blocked, bound, clamp, day, format, isoWeek, modeFor, monthGrid, offsetText,
    parseDate, parseTime, rotate, timeSteps, valueOf, wallAt,
} from "../boundedDatePicker/dates.ts";

const today = day(2026, 11, 12); // 12 Dec 2026

test("day arithmetic crosses months, years and leap days", () => {
    assert.deepEqual(addDays(day(2026, 11, 31), 1), { y: 2027, m: 0, d: 1 });
    assert.deepEqual(addDays(today, 30), { y: 2027, m: 0, d: 11 });
    assert.deepEqual(addMonths(day(2027, 0, 31), 1), { y: 2027, m: 1, d: 28 });
    assert.deepEqual(addMonths(day(2028, 0, 31), 1), { y: 2028, m: 1, d: 29 });
    assert.deepEqual(addMonths(day(2026, 0, 15), -1), { y: 2025, m: 11, d: 15 });
});

test("ISO week numbers", () => {
    assert.equal(isoWeek(day(2026, 0, 1)), 1); // Thursday
    assert.equal(isoWeek(day(2027, 0, 1)), 53); // Friday, belongs to 2026's week 53
    assert.equal(isoWeek(day(2026, 11, 12)), 50);
    assert.equal(isoWeek(day(2024, 11, 30)), 1); // Monday of 2025's week 1
});

test("month grid starts on the user's first day of the week", () => {
    const sunday = monthGrid(2026, 11, 0);
    assert.equal(sunday.length, 6);
    assert.deepEqual(sunday[0][0], { y: 2026, m: 10, d: 29 }); // Sun 29 Nov
    assert.deepEqual(sunday[0][2], { y: 2026, m: 11, d: 1 }); // Tue 1 Dec
    const monday = monthGrid(2026, 11, 1);
    assert.deepEqual(monday[0][0], { y: 2026, m: 10, d: 30 });
    assert.deepEqual(rotate(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"], 1), ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
});

test("limits: whole numbers count from today, dates are used as they are", () => {
    const read = (v: Date) => day(v.getFullYear(), v.getMonth(), v.getDate());
    assert.deepEqual(bound(0, today, read), today);
    assert.deepEqual(bound(30, today, read), { y: 2027, m: 0, d: 11 });
    assert.deepEqual(bound(-7, today, read), { y: 2026, m: 11, d: 5 });
    assert.deepEqual(bound(new Date(2027, 1, 3), today, read), { y: 2027, m: 1, d: 3 });
    assert.equal(bound(null, today, read), undefined);
    assert.equal(bound(new Date("x"), today, read), undefined);
    const max = addDays(today, 30);
    assert.equal(blocked(day(2026, 11, 11), today, max), "before");
    assert.equal(blocked(today, today, max), undefined);
    assert.equal(blocked(day(2027, 0, 12), today, max), "after");
    assert.equal(blocked(day(1999, 0, 1)), undefined);
    assert.deepEqual(clamp(day(2030, 0, 1), today, max), max);
});

test("formats with the user's pattern", () => {
    const names = { shortMonths: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
    assert.equal(format(day(2026, 11, 4), "M/d/yyyy"), "12/4/2026");
    assert.equal(format(day(2026, 11, 4), "dd/MM/yyyy"), "04/12/2026");
    assert.equal(format(day(2026, 11, 4), "d MMM yyyy", names), "4 Dec 2026");
    assert.equal(format(day(2026, 11, 4), "yyyy'年'M'月'd'日'"), "2026年12月4日");
    assert.equal(format({ ...today, h: 0, min: 5 }, "h:mm tt"), "12:05 AM");
    assert.equal(format({ ...today, h: 13, min: 30 }, "h:mm tt"), "1:30 PM");
    assert.equal(format({ ...today, h: 9, min: 0 }, "HH:mm"), "09:00");
});

test("reads typed dates in the user's order", () => {
    const names = { months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
    assert.deepEqual(parseDate("12/24/2026", "M/d/yyyy", today), { y: 2026, m: 11, d: 24 });
    assert.deepEqual(parseDate("24/12/2026", "dd/MM/yyyy", today), { y: 2026, m: 11, d: 24 });
    assert.deepEqual(parseDate("24.12.26", "dd.MM.yyyy", today), { y: 2026, m: 11, d: 24 });
    assert.deepEqual(parseDate("24/1", "dd/MM/yyyy", today), { y: 2026, m: 0, d: 24 });
    assert.deepEqual(parseDate("1/24", "yyyy/MM/dd", today), { y: 2026, m: 0, d: 24 });
    assert.deepEqual(parseDate("2027-02-03", "M/d/yyyy", today), { y: 2027, m: 1, d: 3 });
    assert.deepEqual(parseDate("24122026", "dd/MM/yyyy", today), { y: 2026, m: 11, d: 24 });
    assert.deepEqual(parseDate("24 December 2026", "dd/MM/yyyy", today, names), { y: 2026, m: 11, d: 24 });
    assert.equal(parseDate("31/02/2026", "dd/MM/yyyy", today), undefined);
    assert.equal(parseDate("13/13/2026", "M/d/yyyy", today), undefined);
    assert.equal(parseDate("hello", "M/d/yyyy", today), undefined);
    assert.equal(parseDate("", "M/d/yyyy", today), undefined);
});

test("reads typed times", () => {
    assert.deepEqual(parseTime("9"), { h: 9, min: 0 });
    assert.deepEqual(parseTime("930"), { h: 9, min: 30 });
    assert.deepEqual(parseTime("09.30"), { h: 9, min: 30 });
    assert.deepEqual(parseTime("9:30 pm"), { h: 21, min: 30 });
    assert.deepEqual(parseTime("12 am"), { h: 0, min: 0 });
    assert.deepEqual(parseTime("12:15 PM"), { h: 12, min: 15 });
    assert.deepEqual(parseTime("9p"), { h: 21, min: 0 });
    assert.deepEqual(parseTime("21:30"), { h: 21, min: 30 });
    assert.deepEqual(parseTime("2:00 م", { am: "ص", pm: "م" }), { h: 14, min: 0 });
    assert.equal(parseTime("24:00"), undefined);
    assert.equal(parseTime("9:75"), undefined);
    assert.equal(parseTime("13 pm"), undefined);
    assert.equal(timeSteps(15).length, 96);
    assert.equal(timeSteps(7).length, 48); // unknown step falls back to 30 minutes
});

test("time zones: user local columns show the user's Dataverse zone", () => {
    const karachi = () => 300; // UTC+5
    const value = new Date(Date.UTC(2026, 11, 12, 20, 30)); // 20:30 UTC
    assert.deepEqual(wallAt(value, "zone", karachi), { y: 2026, m: 11, d: 13, h: 1, min: 30 });
    // A zone with daylight saving: New York is UTC-4 until 1 Nov 2026, then UTC-5.
    const ny = (d: Date) => (d.getTime() < Date.UTC(2026, 10, 1, 6) ? -240 : -300);
    assert.deepEqual(wallAt(new Date("2026-10-31T13:00:00Z"), "zone", ny), { y: 2026, m: 9, d: 31, h: 9, min: 0 });
    assert.deepEqual(wallAt(new Date("2026-11-02T14:00:00Z"), "zone", ny), { y: 2026, m: 10, d: 2, h: 9, min: 0 });
    // Date Only and Time Zone Independent values carry the stored clock in their UTC parts.
    assert.deepEqual(wallAt(new Date("2026-12-20T09:00:00Z"), "plain", karachi), { y: 2026, m: 11, d: 20, h: 9, min: 0 });
    // Values handed back carry the wall clock in their browser-local parts; the platform converts them.
    const out = valueOf({ y: 2026, m: 11, d: 24, h: 16, min: 5 });
    assert.deepEqual([out.getFullYear(), out.getMonth(), out.getDate(), out.getHours(), out.getMinutes()], [2026, 11, 24, 16, 5]);
    assert.equal(modeFor(1), "zone");
    assert.equal(modeFor(2), "plain");
    assert.equal(modeFor(3), "plain");
    assert.equal(offsetText(330), "UTC+05:30");
    assert.equal(offsetText(-300), "UTC-05:00");
});
