/** English form of `../id/push-errors.ts`. */
import type { PushErrorsCatalog } from "../id/push-errors";

export const pushErrors = {
  unexpected: "Something unexpected went wrong. Try again.",
  network: "Could not connect to the store. Check your internet connection, then try again.",
  sessionEnded: "Your sign-in session has ended. Sign in again to set up notifications.",
  accountBlocked: "Your account is blocked, so notifications cannot be turned on. Contact the store for help.",
  accountNotVerified: "Verify your email address first, before you turn on notifications.",
  unavailable:
    "Notifications are not available in this store right now. You can still see updates in your inbox and on the orders page.",
  deviceLimit: (limit: number) =>
    `You are already using ${limit} ${limit === 1 ? "device" : "devices"}, the maximum. Remove one of the devices in the list below, then turn notifications on again.`,
  endpointNotAllowed:
    "The notification service of this browser is not supported. Use the latest version of Chrome, Edge, Firefox or Safari.",
  originNotAllowed:
    "Notifications can only be turned on from the official address of this store. Open the store from its main address, then try again.",
  requestRejected: "The store could not process the request. Reload this page, then try again.",
  rateLimited: (wait: string) => `Too many attempts. Try again ${wait}.`,
  waitSoon: "in a moment",
  waitSeconds: (seconds: number) => `in ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  waitMinutes: (minutes: number) => `in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
  consentUpdated: "The consent text on this page has been updated. Reload the page, read the text, then choose again.",
  invalidData: "The notification data is not valid. Reload this page, then try again.",
  notFound: "Notifications are not available in this store.",
  tooManyAttempts: "Too many attempts. Try again in a moment.",
  storeTrouble: "The store is having a problem. Try again in a moment."
} satisfies PushErrorsCatalog;
