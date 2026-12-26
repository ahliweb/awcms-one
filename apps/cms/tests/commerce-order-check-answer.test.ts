/**
 * What the payment provider said about an order survives the one reload that
 * shows it (issue #720). If that reload never comes, the answer must not turn up
 * later and pass for a new one.
 */
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test
} from "bun:test";

import {
  keepCheckAnswer,
  takeCheckAnswer
} from "../src/lib/ui/commerce-order-check-answer";

const ANSWER = { orderId: "order-1", sentence: "Order A-1: “Paid”." };
const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");

let stored: Map<string, string>;
const useStorage = (storage: Partial<Storage>) =>
  Object.defineProperty(globalThis, "sessionStorage", {
    value: storage,
    configurable: true
  });

describe("the kept answer of a status check", () => {
  beforeEach(() => {
    setSystemTime(new Date("2026-12-24T02:00:00Z"));
    stored = new Map();
    useStorage({
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => void stored.set(key, value),
      removeItem: (key) => void stored.delete(key)
    });
  });
  afterAll(() => {
    setSystemTime();
    if (original) {
      Object.defineProperty(globalThis, "sessionStorage", original);
    } else {
      Reflect.deleteProperty(globalThis, "sessionStorage");
    }
  });

  test("it is given back once, also after a slow reload", () => {
    keepCheckAnswer(ANSWER);
    setSystemTime(new Date("2026-12-24T02:00:59Z"));

    expect(takeCheckAnswer()).toMatchObject(ANSWER);
    expect(takeCheckAnswer()).toBeNull();
  });

  test("it is dropped when the reload came more than a minute later", () => {
    keepCheckAnswer(ANSWER);
    setSystemTime(new Date("2026-12-24T02:01:01Z"));

    expect(takeCheckAnswer()).toBeNull();
    expect(stored.size).toBe(0);
  });

  test("a storage that refuses or holds something else is no error", () => {
    keepCheckAnswer(ANSWER);
    for (const key of stored.keys()) stored.set(key, "{");
    expect(takeCheckAnswer()).toBeNull();

    const refuse = () => {
      throw new Error("storage is blocked");
    };
    useStorage({ getItem: refuse, setItem: refuse, removeItem: refuse });
    expect(() => keepCheckAnswer(ANSWER)).not.toThrow();
    expect(takeCheckAnswer()).toBeNull();
  });
});
