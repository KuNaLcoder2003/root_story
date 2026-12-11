import { describe, expect, it } from "vitest";
import { CSV_TEMPLATE, parseCsv, parseProductCsv } from "./csv";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and CRLF", () => {
    const rows = parseCsv('a,b,c\r\n"x, y","say ""hi""",3\r\n"multi\nline",,\n');
    expect(rows).toEqual([
      ["a", "b", "c"],
      ["x, y", 'say "hi"', "3"],
      ["multi\nline", "", ""],
    ]);
  });
  it("strips a BOM and skips blank lines", () => {
    expect(parseCsv("﻿name\n\nA\n")).toEqual([["name"], ["A"]]);
  });
});

describe("parseProductCsv", () => {
  it("parses the template", () => {
    const r = parseProductCsv(CSV_TEMPLATE);
    expect(r.errors).toEqual([]);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].product).toMatchObject({ slug: "jowar-puffs", category: "puffs", status: "waitlist", pricePaise: 39900, packCount: 2, facts: [["Fibre per 100g", "12.6g"], ["Palm oil", "None"]] });
    expect(r.rows[0].imageUrl).toBe("https://example.com/jowar-puffs.jpg");
  });
  it("reports row errors with line numbers and keeps good rows", () => {
    const csv = "name,category,price,image_url\nGood One,chips,49,\nBad Cat,cakes,49,\nNo Price,chips,,\nGood One,chips,49,\nBad Img,chips,49,ftp://x\n";
    const r = parseProductCsv(csv, "waitlist");
    expect(r.rows.map((x) => x.product.slug)).toEqual(["good-one"]);
    expect(r.rows[0].product.status).toBe("waitlist");
    expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5, 6]);
    expect(r.errors[2].message).toMatch(/Duplicate slug/);
  });
  it("requires the key columns", () => {
    expect(parseProductCsv("name,price\nX,1").errors[0].message).toMatch(/category/);
    expect(parseProductCsv("name").errors[0].message).toMatch(/header row/);
  });
  it("accepts prices written with ₹ and commas", () => {
    expect(parseProductCsv("name,category,price\nBig Box,box,\"₹1,299\"").rows[0].product.pricePaise).toBe(129900);
  });
});
