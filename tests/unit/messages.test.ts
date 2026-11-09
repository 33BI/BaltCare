import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import et from "../../messages/et.json";
import lt from "../../messages/lt.json";
import lv from "../../messages/lv.json";

type MessageTree = { [key: string]: string | MessageTree };

function flattenKeys(tree: MessageTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : flattenKeys(value, `${prefix}${key}.`),
  );
}

function flattenValues(tree: MessageTree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === "string" ? [value] : flattenValues(value),
  );
}

const dictionaries = { lv, lt, et } satisfies Record<string, MessageTree>;
const referenceKeys = flattenKeys(en).sort();

describe("translation dictionaries", () => {
  it.each(Object.entries(dictionaries))("%s has exactly the same keys as en", (_locale, tree) => {
    expect(flattenKeys(tree).sort()).toEqual(referenceKeys);
  });

  it.each(Object.entries({ en, ...dictionaries }))("%s has no empty values", (_locale, tree) => {
    expect(flattenValues(tree).every((value) => value.trim().length > 0)).toBe(true);
  });

  it.each(Object.entries(dictionaries))("%s preserves ICU placeholders", (_locale, tree) => {
    const placeholders = (values: string[]) =>
      values.flatMap((value) => value.match(/\{\w+\}/g) ?? []).sort();

    expect(placeholders(flattenValues(tree))).toEqual(placeholders(flattenValues(en)));
  });
});
