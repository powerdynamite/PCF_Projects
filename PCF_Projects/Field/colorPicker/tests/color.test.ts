import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PALETTE, normalizeHex, parsePalette, readableOn } from "../ColorPicker/color.ts";

test("normalizes hex codes", () => {
    assert.equal(normalizeHex("#0f6cbd"), "#0F6CBD");
    assert.equal(normalizeHex("0F6CBD"), "#0F6CBD");
    assert.equal(normalizeHex(" #abc "), "#AABBCC");
    assert.equal(normalizeHex("fff"), "#FFFFFF");
    for (const bad of ["", null, undefined, "#12345", "#GGGGGG", "red", "#1234567", "rgb(1,2,3)"]) {
        assert.equal(normalizeHex(bad as string), null, String(bad));
    }
});

test("parses palette lists", () => {
    assert.deepEqual(parsePalette("#0F6CBD, c50f1f;#107C10\n#0f6cbd"), ["#0F6CBD", "#C50F1F", "#107C10"]);
    assert.deepEqual(parsePalette("nonsense, #12"), DEFAULT_PALETTE);
    assert.deepEqual(parsePalette(""), DEFAULT_PALETTE);
    assert.deepEqual(parsePalette(null), DEFAULT_PALETTE);
    assert.ok(DEFAULT_PALETTE.every((h) => normalizeHex(h) === h));
});

test("picks a readable check mark colour", () => {
    assert.equal(readableOn("#FFFFFF"), "#000000");
    assert.equal(readableOn("#FDE300"), "#000000");
    assert.equal(readableOn("#242424"), "#FFFFFF");
    assert.equal(readableOn("#0F6CBD"), "#FFFFFF");
});
