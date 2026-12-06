import { describe, expect, it } from "vitest";
import { isValidUsername, normalizeUsername } from "./username";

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

describe("normalizeUsername", () => {
  it.each([
    ["octocat", "octocat"],
    ["  octocat ", "octocat"],
    ["@octocat", "octocat"],
    ["github.com/octocat", "octocat"],
    ["https://github.com/octocat/", "octocat"],
    ["https://www.github.com/octocat?tab=repositories", "octocat"],
  ])("reads %j as %j", (input, login) =>
    expect(normalizeUsername(input)).toBe(login),
  );

  it("leaves anything else for the login check to refuse", () => {
    expect(normalizeUsername("https://example.com/octocat")).toBe(
      "https://example.com/octocat",
    );
    expect(isValidUsername(normalizeUsername("github.com/a/b"))).toBe(false);
  });
});
