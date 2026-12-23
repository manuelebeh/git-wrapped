import { readFileSync } from "node:fs";
import { type AbstractIntlMessages, createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";

// Every locale has the same messages as English, with the same arguments and tags, and each
// one parses and formats. Catches a missing key, a renamed {argument} or a broken plural.

type Messages = { [key: string]: string | Messages };

const load = (locale: string): Messages =>
  JSON.parse(readFileSync(new URL(`${locale}.json`, import.meta.url), "utf8"));

function leaves(messages: Messages, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value === "string") out.set(prefix + key, value);
    else
      for (const entry of leaves(value, `${prefix}${key}.`)) out.set(...entry);
  }
  return out;
}

/** Argument names ({name}, {name, plural, …}) and tag names (<data>) of a message. */
function slots(message: string): string[] {
  // A branch of a plural or select (`one {commit}`) is text, not an argument.
  const args = [
    ...message.matchAll(
      /(?<!(?:zero|one|two|few|many|other|yes|no|=\d+)\s*)\{\s*([A-Za-z]\w*)\s*[,}]/g,
    ),
  ].map((m) => `{${m[1]}}`);
  const tags = [...message.matchAll(/<([a-z]+)>/g)].map((m) => `<${m[1]}>`);
  return [...new Set([...args, ...tags])].sort();
}

/** Values that satisfy an English message: numbers for plurals, "yes" for selects. */
function values(message: string) {
  const out: Record<string, unknown> = {};
  for (const slot of slots(message)) {
    const name = slot.slice(1, -1);
    if (slot.startsWith("<")) out[name] = (chunks: unknown) => chunks;
    else if (new RegExp(`\\{\\s*${name}\\s*,\\s*plural`).test(message))
      out[name] = 2;
    else if (new RegExp(`\\{\\s*${name}\\s*,\\s*select`).test(message))
      out[name] = "yes";
    else out[name] = "x";
  }
  return out;
}

const english = leaves(load("en"));

describe.each(routing.locales)("messages %s", (locale) => {
  const messages = load(locale);
  const own = leaves(messages);

  it("has the same keys as English", () => {
    expect([...own.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it("keeps the arguments and tags of every English message", () => {
    for (const [key, message] of english) {
      expect(slots(own.get(key) ?? ""), key).toEqual(slots(message));
    }
  });

  it("gives the address of a Wrapped as this locale writes it (ADR-0013)", () => {
    const address = own.get("Errors.pageNotFound.message")?.match(/\/\S+/)?.[0];
    const [user, year] = address?.replace(/\.$/, "").split("/").slice(-2) ?? [];
    expect(address).toBe(`${localizedPath(locale, `/${user}/${year}`)}.`);
  });

  it("formats every message", () => {
    const errors: string[] = [];
    const t = createTranslator({
      locale,
      messages: messages as AbstractIntlMessages,
      onError: (error) => errors.push(error.message),
    });
    for (const [key, message] of english) {
      // biome-ignore lint/suspicious/noExplicitAny: keys are checked at run time here
      (t.rich as any)(key, values(message));
    }
    expect(errors).toEqual([]);
  });
});
