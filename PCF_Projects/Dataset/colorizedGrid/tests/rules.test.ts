import { test } from "node:test";
import assert from "node:assert/strict";
import { asDay, firstMatch, normaliseColour, parseRules, splitRule, textOn } from "../colorizedGrid/rules.ts";

const today = new Date(2027, 0, 16); // 16 Jan 2027
const pick = (rules: string, raw: unknown, text = String(raw ?? "")) => firstMatch(parseRules(rules).rules, raw, text, today)?.colour;

test("text rules ignore case and accents; first match wins", () => {
    const r = "Active=green; Inactive=grey; *=blue";
    assert.equal(pick(r, 0, "active"), "green");
    assert.equal(pick(r, 1, "Inactive"), "grey");
    assert.equal(pick(r, 2, "Draft"), "blue");
    assert.equal(pick("Zurich=red", "x", "Zürich"), "red");
});

test("contains and empty", () => {
    assert.equal(pick("~urgent=red", "x", "Very URGENT case"), "red");
    assert.equal(pick("(empty)=grey:Not set", null, ""), "grey");
    assert.equal(pick("(empty)=grey", "x", "x"), undefined);
});

test("number compares and ranges use the raw value", () => {
    const r = ">=1000=green; 1..999=yellow; <=0=red";
    assert.equal(pick(r, 1000, "1,000.00"), "green");
    assert.equal(pick(r, 500, "500"), "yellow");
    assert.equal(pick(r, 0, "0"), "red");
    assert.equal(pick(r, -3, "-3"), "red");
    assert.equal(pick(r, 999.5, "999.5"), undefined);
    assert.equal(pick(">5=red", "text", "text"), undefined);
});

test("dates compare with today", () => {
    const r = "<today=red:Overdue; <=today+7=yellow:Due soon; *=green:On time";
    assert.equal(pick(r, new Date(2027, 0, 15, 23, 0)), "red");
    assert.equal(pick(r, new Date(2027, 0, 16, 9, 0)), "yellow");
    assert.equal(pick(r, new Date(2027, 0, 23)), "yellow");
    assert.equal(pick(r, new Date(2027, 0, 24)), "green");
    assert.equal(pick(r, null, ""), "green");
    assert.equal(pick("today=blue", new Date(2027, 0, 16, 18)), "blue");
    assert.equal(pick(">=today-30=teal", "2026-12-20"), "teal");
});

test("labels default to the condition", () => {
    const { rules } = parseRules("<today=red:Overdue; Active=green");
    assert.deepEqual(rules.map((r) => r.label), ["Overdue", "Active"]);
});

test("bad rules are reported, good ones kept", () => {
    const { rules, bad } = parseRules("Active=green; Broken; x=notacolour; >abc=red; =red");
    assert.equal(rules.length, 1);
    assert.deepEqual(bad, ["Broken", "x=notacolour", ">abc=red", "=red"]);
});

test("conditions may contain = and colours may be hex", () => {
    assert.deepEqual(splitRule(">=5=red:High"), { condition: ">=5", colour: "red", label: "High" });
    assert.equal(normaliseColour("#AbC"), "#aabbcc");
    assert.equal(normaliseColour("Gray"), "grey");
    assert.equal(normaliseColour("chartreuse"), "");
    assert.equal(pick("Done=#2e7d32", 1, "Done"), "#2e7d32");
});

test("readable text on custom colours", () => {
    assert.equal(textOn("#ffff00"), "#000000");
    assert.equal(textOn("#1a237e"), "#ffffff");
});

test("asDay reads dates and ISO text only", () => {
    assert.equal(asDay("2027-01-16"), asDay(new Date(2027, 0, 16)));
    assert.equal(asDay("hello"), null);
    assert.equal(asDay(5), null);
});
