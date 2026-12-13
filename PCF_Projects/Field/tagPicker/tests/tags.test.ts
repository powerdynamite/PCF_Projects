import { test } from "node:test";
import assert from "node:assert/strict";
import { addTags, readTags, removeTag, splitTags, suggest, writeTags } from "../tagPicker/tags.ts";

test("pasting 'a, b; c' gives three tags", () => {
    assert.deepEqual(splitTags("a, b; c"), ["a", "b", "c"]);
    assert.deepEqual(splitTags(" red ,\n blue\t;; green  "), ["red", "blue", "green"]);
    assert.deepEqual(splitTags(""), []);
    assert.deepEqual(splitTags(null), []);
});

test("readTags drops duplicates ignoring case, keeping the first spelling", () => {
    assert.deepEqual(readTags("Power Apps; power apps, PCF"), ["Power Apps", "PCF"]);
});

test("writeTags uses the separator and clears the column when empty", () => {
    assert.equal(writeTags(["a", "b"], "comma"), "a, b");
    assert.equal(writeTags(["a", "b"], "semicolon"), "a; b");
    assert.equal(writeTags([], "comma"), null);
});

test("addTags skips duplicates and reports them", () => {
    const r = addTags(["PCF"], "pcf, Dataverse", "comma");
    assert.deepEqual(r.tags, ["PCF", "Dataverse"]);
    assert.deepEqual(r.duplicates, ["pcf"]);
    assert.deepEqual(r.added, ["Dataverse"]);
});

test("addTags stops at the maximum number of tags", () => {
    const r = addTags(["a"], "b, c, d", "comma", 2);
    assert.deepEqual(r.tags, ["a", "b"]);
    assert.deepEqual(r.dropped, ["c", "d"]);
});

test("addTags respects the column's maximum length", () => {
    const r = addTags([], "abcd, efgh, ij", "comma", 0, 12); // "abcd, efgh" is 10, adding ", ij" makes 14
    assert.deepEqual(r.tags, ["abcd", "efgh"]);
    assert.deepEqual(r.dropped, ["ij"]);
});

test("removeTag ignores case", () => {
    assert.deepEqual(removeTag(["Red", "Blue"], "red"), ["Blue"]);
});

test("suggest hides chosen tags and ranks prefix matches first", () => {
    const opts = ["Apple", "Pineapple", "Grape", "Apricot"];
    assert.deepEqual(suggest(opts, ["Apricot"], "ap"), ["Apple", "Pineapple", "Grape"]);
    assert.deepEqual(suggest(opts, [], "", 2), ["Apple", "Pineapple"]);
});
