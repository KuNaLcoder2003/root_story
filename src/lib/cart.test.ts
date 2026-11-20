import { describe, expect, it } from "vitest";
import { addLine, itemCount, lineFromProduct, parseStoredCart, reconcile, removeLine, setQuantity } from "./cart";
import { demoCatalog } from "./products";

const [a, b] = demoCatalog();

describe("cart", () => {
  it("adds, merges and caps quantities", () => {
    let cart = addLine([], lineFromProduct(a));
    cart = addLine(cart, lineFromProduct(a, 3));
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(4);
    cart = addLine(cart, lineFromProduct(a, 50));
    expect(cart[0].quantity).toBe(20);
    cart = addLine(cart, lineFromProduct(b));
    expect(itemCount(cart)).toBe(21);
  });
  it("sets and removes quantities", () => {
    let cart = addLine([], lineFromProduct(a, 2));
    cart = setQuantity(cart, a.id, 5);
    expect(cart[0].quantity).toBe(5);
    cart = setQuantity(cart, a.id, 0);
    expect(cart).toEqual([]);
    cart = removeLine(addLine([], lineFromProduct(a)), a.id);
    expect(cart).toEqual([]);
  });
  it("reconciles with current prices, stock and availability", () => {
    const cart = [lineFromProduct(a, 3), lineFromProduct(b, 1)];
    const current = [
      { ...a, pricePaise: a.pricePaise + 1000, stock: 2 },
      { ...b, status: "archived" as const },
    ];
    const { cart: next, changed } = reconcile(cart, current);
    expect(next).toHaveLength(1);
    expect(next[0].unitPricePaise).toBe(a.pricePaise + 1000);
    expect(next[0].quantity).toBe(2);
    expect(changed.join(" ")).toMatch(/price changed/);
    expect(changed.join(" ")).toMatch(/no longer available/);
  });
  it("survives malformed saved carts", () => {
    expect(parseStoredCart(null)).toEqual([]);
    expect(parseStoredCart("not json")).toEqual([]);
    expect(parseStoredCart('{"a":1}')).toEqual([]);
    const ok = JSON.stringify([lineFromProduct(a, 2), { productId: 1 }, { ...lineFromProduct(b), quantity: 0 }]);
    expect(parseStoredCart(ok)).toHaveLength(1);
  });
});
