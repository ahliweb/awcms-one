/**
 * The one sender of the commerce admin screens for a request that carries an
 * `Idempotency-Key` (issue #699).
 *
 * The key belongs to the REQUEST, not to the click. While a request has not
 * succeeded, every press sends the same body under the same key. A press after a
 * lost answer therefore gets the first result back instead of saving the work
 * twice. A success ends that, so two equal sales in a row are two sales.
 *
 * A refusal does not end it. With one exception, the server stores a key only
 * together with a success, so keeping the key costs nothing, while a new one
 * would save the work twice when the refusal follows a lost answer (a server
 * that is busy for a moment, for example).
 *
 * The memory lasts as long as the page. After a reload the operator sees in the
 * list whether the work was saved.
 *
 * On a page that stays open, the same words can mean a new action an hour later:
 * a second cash-in of the same amount. Under the kept key the server would answer
 * with the first one, and the screen would report something as saved that is not.
 * A late press therefore asks the operator whether it is a new request.
 *
 * A screen must not say that saving failed when no answer came (issue #706):
 * {@link commerceFailureText} picks the sentence for that. Only a request sent
 * from here gets it, because only its key makes a second press safe.
 */
import { newKey } from "./admin-idempotency-key";
import {
  confirmNewRequest,
  senderWords
} from "./commerce-confirm-dialog-client";
import {
  mutateAndReload,
  sendJsonRequest,
  type JsonMutationMethod,
  type JsonRequestResult,
  type MessageBox,
  type MutationOutcome
} from "./admin-form-client";

/** The one refusal that the server records under its key; a new press asks again. */
const RECORDED_REFUSAL = "ERASURE_REFUSED";

/** Longer than it takes to read the message and press again, or to wait for the Wi-Fi. */
const RETRY_WINDOW_MS = 2 * 60_000;

type Attempt = {
  readonly key: string;
  readonly body: unknown;
  /** When an answer last failed to come; stays when a refusal follows. */
  unansweredAt?: number;
};

/** What was sent and has not succeeded yet, with the key it was sent under. */
const unfinished = new Map<string, Attempt>();

/**
 * Sends one request and answers the whole envelope, for a screen that shows
 * which field was refused. Every other screen uses {@link commerceSend}.
 *
 * `sameAs` says what makes two presses the same request when the body holds a
 * value taken from the clock: what the operator typed. The body of the first
 * press is then sent again.
 */
export async function commerceRequest(
  method: JsonMutationMethod,
  url: string,
  body?: unknown,
  sameAs: unknown = body
): Promise<JsonRequestResult> {
  const request = JSON.stringify([method, url, sameAs]);
  let attempt = unfinished.get(request);
  if (
    attempt?.unansweredAt !== undefined &&
    Date.now() - attempt.unansweredAt > RETRY_WINDOW_MS
  ) {
    if (!(await confirmNewRequest())) {
      return { ok: false, errorCode: "NOT_SENT", payload: null };
    }
    attempt = undefined;
  }
  attempt ??= { key: newKey(), body };
  unfinished.set(request, attempt);

  const result = await sendJsonRequest(method, url, attempt.body, {
    "Idempotency-Key": attempt.key
  });
  if (result.ok || result.errorCode === RECORDED_REFUSAL) {
    unfinished.delete(request);
  } else if (isOutcomeUnknown(result)) {
    attempt.unansweredAt = Date.now();
  }

  return result;
}

/** As {@link commerceRequest}, but answers only the verdict and the data. */
export async function commerceSend<TData>(
  method: JsonMutationMethod,
  url: string,
  body?: unknown,
  sameAs: unknown = body
): Promise<{ ok: boolean; errorCode: string | null; data: TData | null }> {
  const { ok, errorCode, payload } = await commerceRequest(
    method,
    url,
    body,
    sameAs
  );

  return {
    ok,
    errorCode,
    data: ok ? ((payload?.data as TData | undefined) ?? null) : null
  };
}

/**
 * True when no answer came that says what happened, so the work may be saved: a
 * dropped connection, or a reply without the server's envelope (a proxy's 502
 * page, a truncated body).
 */
export function isOutcomeUnknown(result: {
  readonly ok: boolean;
  readonly errorCode: string | null;
}): boolean {
  return (
    !result.ok &&
    (result.errorCode === null || result.errorCode === "NETWORK_ERROR")
  );
}

/**
 * The sentence for a request of this sender that did not succeed: "no answer
 * came", "nothing was sent" (the operator said no to the late question), or
 * `refusal`, the screen's own sentence. A page without the confirm dialog, which
 * carries the two shared sentences, gets `refusal` too.
 */
export function commerceFailureText(
  errorCode: string | null,
  refusal: string
): string {
  if (errorCode === "NOT_SENT") return senderWords()?.sendNotSent || refusal;
  if (!isOutcomeUnknown({ ok: false, errorCode })) return refusal;
  return senderWords()?.sendUnanswered || refusal;
}

/** `mutateAndReload` for a `send` that goes through this sender. */
export function commerceMutateAndReload(
  button: HTMLButtonElement | null,
  box: MessageBox,
  send: () => Promise<MutationOutcome>,
  failure: string | ((errorCode: string | null) => string),
  busyLabel?: string
): Promise<void> {
  return mutateAndReload(
    button,
    box,
    send,
    (code) =>
      commerceFailureText(
        code,
        typeof failure === "string" ? failure : failure(code)
      ),
    busyLabel
  );
}
