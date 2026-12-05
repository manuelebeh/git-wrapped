import { describe, expect, it } from "vitest";
import { isValidUsername } from "./username";

describe("isValidUsername", () => {
  it.each(["a", "octocat", "Octo-Cat", "a-b-c", "user123", "a".repeat(39)])(
    "accepts %s",
    (value) => expect(isValidUsername(value)).toBe(true),
  );
  it.each([
    "",
    "-a",
    "a-",
    "a--b",
    "a_b",
    "a.b",
    "a b",
    "é",
    "a/b",
    "a".repeat(40),
  ])("rejects %j", (value) => expect(isValidUsername(value)).toBe(false));
});
