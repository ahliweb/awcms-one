/**
 * The one sender of the commerce admin screens (issue #699).
 *
 * Runs against a small real HTTP server that keeps one result per
 * `Idempotency-Key`, as the commerce routes do. It can save the work and then
 * lose the answer, which is what the operator sees as "could not be saved".
 */
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test
} from "bun:test";

import {
  restoreOnPageShow,
  type MessageBox
} from "../src/lib/ui/admin-form-client";
import {
  commerceFailureText,
  commerceMutateAndReload,
  commerceRequest,
  commerceSend,
  isOutcomeUnknown
} from "../src/lib/ui/commerce-send-client";

/** What the server does with the next request; "save" once the list is empty. */
type Step =
  | "save"
  | "save-and-hang-up"
  | "save-behind-a-proxy-page"
  | "busy"
  | "refuse-for-good";

let steps: Step[] = [];
let saved: { key: string; body: unknown }[] = [];
/** Keys whose refusal is kept, as the erasure request of a shopper does. */
let refused: string[] = [];
let base = "";

function answer(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "content-type": "application/json",
    connection: "close"
  });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  let text = "";
  for await (const chunk of request) text += String(chunk);
  const body: unknown = text === "" ? null : JSON.parse(text);
  const step = steps.shift() ?? "save";

  if (step === "busy") {
    // Refused before the key is read, so the server says nothing about it.
    answer(response, 503, {
      success: false,
      error: { code: "SERVICE_BUSY", details: { retryAfter: 1 } }
    });
    return;
  }

  const key = String(request.headers["idempotency-key"]);
  if (step === "refuse-for-good") refused.push(key);
  if (refused.includes(key)) {
    answer(response, 409, {
      success: false,
      error: { code: "ERASURE_REFUSED" }
    });
    return;
  }
  const known = saved.find((entry) => entry.key === key);
  if (known && JSON.stringify(known.body) !== JSON.stringify(body)) {
    answer(response, 409, {
      success: false,
      error: { code: "IDEMPOTENCY_CONFLICT" }
    });
    return;
  }
  const entry = known ?? { key, body };
  if (!known) saved.push(entry);

  if (step === "save-and-hang-up") {
    request.socket.destroy();
  } else if (step === "save-behind-a-proxy-page") {
    response.writeHead(502, {
      "content-type": "text/html",
      connection: "close"
    });
    response.end("<h1>Bad gateway</h1>");
  } else {
    answer(response, 201, {
      success: true,
      data: { number: saved.indexOf(entry) + 1 }
    });
  }
});

beforeAll(async () => {
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.close();
});
beforeEach(() => {
  steps = [];
  saved = [];
  refused = [];
});

const send = (path: string, body: unknown, sameAs?: unknown) =>
  commerceSend<{ number: number }>("POST", `${base}${path}`, body, sameAs);

describe("pressing the button again", () => {
  test("after a lost answer gives the first result back, saved once", async () => {
    steps = ["save-and-hang-up"];
    const press = () => send("/lost", { item: "coffee" });

    const first = await press();
    expect(first).toEqual({
      ok: false,
      errorCode: "NETWORK_ERROR",
      data: null
    });
    expect(await press()).toEqual({
      ok: true,
      errorCode: null,
      data: { number: 1 }
    });
    expect(saved).toHaveLength(1);
  });

  test("after a proxy answered in place of the server is the same request too", async () => {
    steps = ["save-behind-a-proxy-page"];
    const press = () => send("/proxy", { item: "coffee" });

    expect(await press()).toEqual({ ok: false, errorCode: null, data: null });
    expect((await press()).data).toEqual({ number: 1 });
    expect(saved).toHaveLength(1);
  });

  test("after a lost answer and then a refusal still does not save twice", async () => {
    steps = ["save-and-hang-up", "busy"];
    const press = () => send("/busy", { item: "coffee" });

    await press();
    expect((await press()).errorCode).toBe("SERVICE_BUSY");
    expect((await press()).data).toEqual({ number: 1 });
    expect(saved).toHaveLength(1);
  });

  test("after a refusal that the server keeps under its key asks again", async () => {
    steps = ["refuse-for-good"];
    const press = () => send("/refused", {});

    expect((await press()).errorCode).toBe("ERASURE_REFUSED");
    expect((await press()).ok).toBe(true);
  });

  test("after a success is a new request: two equal sales are two sales", async () => {
    const press = () => send("/twice", { item: "coffee" });

    expect((await press()).data).toEqual({ number: 1 });
    expect((await press()).data).toEqual({ number: 2 });
    expect(saved).toHaveLength(2);
  });
});

// The work may have been noticed as saved meanwhile, and the same words may now
// mean a second cash-in. `e2e/admin-commerce-lost-answer.e2e.ts` shows the question.
describe("pressing the button long after a lost answer", () => {
  afterEach(() => void setSystemTime());
  const later = (minutes: number) =>
    void setSystemTime(new Date(Date.now() + minutes * 60_000));

  test("asks first: the old result is not passed off as the new one's", async () => {
    steps = ["save-and-hang-up"];
    const press = () => send("/late", { amount: "50000.00" });

    await press();
    later(10);
    // Without a page nobody can answer that this is a new one, so nothing is sent.
    expect(await press()).toEqual({
      ok: false,
      errorCode: "NOT_SENT",
      data: null
    });
    expect(saved).toHaveLength(1);
  });

  test("asks after a refusal in between, too", async () => {
    steps = ["save-and-hang-up", "busy"];
    const press = () => send("/late-busy", { amount: "50000.00" });

    await press();
    expect((await press()).errorCode).toBe("SERVICE_BUSY");
    later(10);
    expect((await press()).errorCode).toBe("NOT_SENT");
  });

  test("does not ask while the operator keeps trying", async () => {
    steps = ["save-and-hang-up", "save-and-hang-up"];
    const press = () => send("/trying", { amount: "50000.00" });

    await press();
    later(1.5);
    await press();
    later(1.5);
    expect((await press()).data).toEqual({ number: 1 });
    expect(saved).toHaveLength(1);
  });

  test("does not ask when every answer came: a refusal saved nothing", async () => {
    steps = ["busy"];
    const press = () => send("/refused-before", { amount: "50000.00" });

    await press();
    later(10);
    expect((await press()).data).toEqual({ number: 1 });
  });
});

describe("what counts as the same request", () => {
  test("another body or another address does not, and the first one keeps its key meanwhile", async () => {
    steps = ["save-and-hang-up"];

    await send("/changed", { item: "coffee" });
    expect((await send("/changed", { item: "tea" })).data).toEqual({
      number: 2
    });
    expect((await send("/other", { item: "coffee" })).data).toEqual({
      number: 3
    });
    expect((await send("/changed", { item: "coffee" })).data).toEqual({
      number: 1
    });
    expect(saved).toHaveLength(3);
  });

  test("a value taken from the clock does not make it another one: the first body is sent again", async () => {
    steps = ["save-and-hang-up"];
    const typed = { validDays: 14 };

    await send("/clock", { validUntil: "2026-12-23T10:00:00.000Z" }, typed);
    const second = await send(
      "/clock",
      { validUntil: "2026-12-23T10:00:07.000Z" },
      typed
    );
    expect(second.data).toEqual({ number: 1 });
    expect(saved.map((entry) => entry.body)).toEqual([
      { validUntil: "2026-12-23T10:00:00.000Z" }
    ]);
  });

  test("a request without a body has a key as well", async () => {
    steps = ["save-and-hang-up"];
    const press = () => commerceSend("POST", `${base}/no-body`);

    await press();
    expect((await press()).ok).toBe(true);
    expect(saved).toHaveLength(1);
    expect(saved[0]!.key.length).toBeGreaterThanOrEqual(32);
  });
});

test("only commerceRequest hands out the details of a refusal", async () => {
  steps = ["busy", "busy"];

  expect(await send("/narrow", {})).toEqual({
    ok: false,
    errorCode: "SERVICE_BUSY",
    data: null
  });
  const whole = await commerceRequest("POST", `${base}/whole`, {});
  expect(whole.payload?.error?.details).toEqual({ retryAfter: 1 });
});

describe("isOutcomeUnknown: the work may be saved although no answer came", () => {
  test("a dropped connection and a reply without an error envelope are unknown", () => {
    expect(isOutcomeUnknown({ ok: false, errorCode: "NETWORK_ERROR" })).toBe(
      true
    );
    // A proxy's 502/504 page or a truncated 200 body: not JSON, so no code.
    expect(isOutcomeUnknown({ ok: false, errorCode: null })).toBe(true);
  });

  test("a coded refusal and a success are definite outcomes", () => {
    for (const errorCode of ["VALIDATION_ERROR", "BALANCE_NOT_SETTLED"]) {
      expect(isOutcomeUnknown({ ok: false, errorCode })).toBe(false);
    }
    expect(isOutcomeUnknown({ ok: true, errorCode: null })).toBe(false);
  });
});

/** The two sentences `CommerceConfirmDialog.astro` renders (issue #706). */
const SENTENCES = {
  sendUnanswered: "No answer came.",
  sendNotSent: "Nothing was sent."
};

/** A page that has the confirm dialog, without a DOM: only what is read. */
function putDialogOnThePage(): void {
  globalThis.document = {
    getElementById: (id: string) =>
      id === "commerce-confirm-dialog" ? { dataset: SENTENCES } : null
  } as unknown as Document;
}

describe("commerceFailureText: which sentence a failed send shows", () => {
  const realDocument = globalThis.document;
  beforeEach(putDialogOnThePage);
  afterEach(() => void (globalThis.document = realDocument));

  test("a dropped connection and a reply without an envelope say that no answer came", async () => {
    steps = ["save-and-hang-up", "save-behind-a-proxy-page"];
    for (const path of ["/text-lost", "/text-proxy"]) {
      const { errorCode } = await send(path, {});
      expect(commerceFailureText(errorCode, "Could not save.")).toBe(
        "No answer came."
      );
    }
  });

  test("a press that was not sent says so", () => {
    expect(commerceFailureText("NOT_SENT", "Could not save.")).toBe(
      "Nothing was sent."
    );
  });

  test("a coded refusal keeps the sentence of the screen", async () => {
    steps = ["busy"];
    const { errorCode } = await send("/text-busy", {});
    expect(commerceFailureText(errorCode, "Could not save.")).toBe(
      "Could not save."
    );
  });

  test("a page without the dialog keeps the sentence of the screen", () => {
    globalThis.document = {
      getElementById: () => null
    } as unknown as Document;
    for (const errorCode of [null, "NETWORK_ERROR", "NOT_SENT"]) {
      expect(commerceFailureText(errorCode, "Could not save.")).toBe(
        "Could not save."
      );
    }
  });
});

describe("commerceMutateAndReload", () => {
  const realDocument = globalThis.document;
  const realWindow = globalThis.window;
  let reloads = 0;
  let shown: string[] = [];
  const box: MessageBox = {
    show: (message) => void shown.push(message),
    clear: () => {}
  };
  const button = () =>
    ({ disabled: false, textContent: "Save" }) as HTMLButtonElement;

  beforeEach(() => {
    reloads = 0;
    shown = [];
    putDialogOnThePage();
    globalThis.window = {
      addEventListener: () => {},
      location: { reload: () => void (reloads += 1) }
    } as unknown as Window & typeof globalThis;
  });
  afterEach(() => {
    // The success path holds the page for the navigation; let go of it again.
    restoreOnPageShow({ persisted: true });
    globalThis.document = realDocument;
    globalThis.window = realWindow;
  });

  test("an unanswered request shows the sentence and unlocks the button; the next press reloads", async () => {
    steps = ["save-and-hang-up"];
    const control = button();
    const press = () =>
      commerceMutateAndReload(
        control,
        box,
        () => send("/reload", { item: "coffee" }),
        "Could not save.",
        "Saving"
      );

    await press();
    expect(shown).toEqual(["No answer came."]);
    expect([control.disabled, control.textContent]).toEqual([false, "Save"]);
    expect(reloads).toBe(0);

    await press();
    expect(reloads).toBe(1);
    expect(shown).toHaveLength(1);
    expect(saved).toHaveLength(1);
  });

  test("a coded refusal shows what the screen says for that code", async () => {
    steps = ["busy"];
    await commerceMutateAndReload(
      button(),
      box,
      () => send("/reload-busy", {}),
      (code) => `Refused: ${code}`
    );
    expect(shown).toEqual(["Refused: SERVICE_BUSY"]);
    expect(reloads).toBe(0);
  });
});
