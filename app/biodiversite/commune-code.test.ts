import { describe, expect, it } from "vitest";
import { getCommuneCode } from "./commune-code";

describe("getCommuneCode", () => {
  it("uses Paris when the parameter is missing or empty", () => {
    expect(getCommuneCode(undefined)).toBe("75056");
    expect(getCommuneCode("")).toBe("75056");
  });

  it("uses the given code", () => {
    expect(getCommuneCode("2A004")).toBe("2A004");
  });

  it("uses the first value when the parameter is repeated", () => {
    expect(getCommuneCode(["69123", "13055"])).toBe("69123");
  });
});
