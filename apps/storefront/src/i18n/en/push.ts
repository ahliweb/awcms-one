/**
 * English form of `../id/push.ts` (ADR-0064 D4). The consent wording is a DRAFT
 * with its own version (`draft-2026-12`); counsel's review is a production gate
 * of the `customerPush` flag for each language a deployment builds.
 */
import type { PushCatalog } from "../id/push";
import { pushErrors } from "./push-errors";

export const push = {
  consent: {
    version: "draft-2026-12",
    tujuan: {
      order_updates: {
        label: "Order updates",
        deskripsi: "Your order is processed, shipped, completed or cancelled, and a returned item is received."
      },
      payment_updates: {
        label: "Payment updates",
        deskripsi: "A payment is received, a payment deadline passes, or a refund is completed."
      },
      support_replies: {
        label: "Replies from the store",
        deskripsi: "There is a new message from the store in your inbox."
      }
    },
    paragraf: (storeName: string): string[] => [
      `If you turn notifications on, ${storeName} sends short notices to this device only for the kinds you choose below. No kind is on until you choose it yourself.`,
      "The lock screen shows only general text, for example \"Your order has an update\". Order codes, amounts, names and addresses are never sent in a notification; you see the details in your account after you sign in.",
      "The notice is sent encrypted through the notification service of your browser's maker (for example Google, Apple, Mozilla or Microsoft). That service still knows that a notice was sent to this device, but it cannot read what the notice says.",
      "We do not send promotions by notification, and we do not record whether you open a notification.",
      "You can turn off each kind, or remove a device, at any time on this page. The browser's notification permission can only be withdrawn in your browser or device settings; this page cannot withdraw it.",
      "Notifications stop by themselves when your sign-in session ends (after about 30 days without use). You can turn them on again with one tap."
    ]
  },

  workerFallback: {
    title: "There is an update from the store",
    body: "Open your account to see it."
  },

  errors: pushErrors,

  flowErrors: {
    consentTextUnknown:
      "The consent text on this page does not match the latest version of the store yet. Reload the page, then try again.",
    noPurpose: "Choose at least one kind of notification that you want to receive.",
    keyInvalid: "Notifications are not ready in this store yet. Try again later.",
    permissionDismissed: "Notification permission has not been given yet. Tap Turn on notifications again, then choose Allow.",
    permissionDenied: "Notification permission was not given. You can change it in your browser or device settings.",
    pushService: "The notification service of this browser cannot be reached right now. Try again in a moment.",
    insecure: "The browser refused to turn on notifications on this page. Make sure you opened the site over HTTPS.",
    browser: "This browser cannot turn on notifications. Try again, or use another browser."
  },

  notices: {
    sesi_lama_belum_terkonfirmasi:
      "The previous account session could not be signed out on the server because the connection dropped. Notifications on this device are turned off; that session will end by itself."
  },

  page: {
    title: "Notifications",
    description: (storeName: string) => `Manage order and payment notifications from ${storeName}.`,
    noscript: {
      lead: "Notification settings need JavaScript turned on in your browser. You can still see order updates on the",
      ordersLink: "orders page",
      joiner: "and in your",
      inboxLink: "inbox"
    },
    heading: "Notifications",
    back: "Back to account",
    retry: "Try again",
    reload: "Reload the page",
    signInAgain: "Sign in again",
    loading: "Loading notification settings",
    ordersButton: "My orders",
    inboxButton: "Inbox",
    guest: {
      heading: "Sign in first",
      body: "You are not signed in. Sign in to your account to set up notifications.",
      signIn: "Sign in",
      register: "Create a new account"
    },
    hidden: {
      heading: "Notifications are not available yet",
      body: "This store does not offer notifications yet. Updates are still on your orders page and in your inbox."
    },
    blocked: {
      heading: "Account blocked",
      body: "Your account is blocked, so notifications cannot be set up. Contact the store for help."
    },
    unverified: {
      heading: "Email not verified",
      body: "Verify your email address first, before you turn on notifications."
    },
    serverOff: {
      heading: "Notifications are not available right now",
      notConfigured:
        "This store has not set up its notification service yet. You can still see updates on the orders page and in your inbox.",
      originNotSupported:
        "Notifications are not available for the site address you have open. Updates are still on the orders page and in your inbox.",
      brokenKey:
        "The notification service of this store is not ready yet. Try again later; updates are still on the orders page and in your inbox."
    },
    unsupported: {
      heading: "This browser does not support notifications yet",
      body: (storeName: string) =>
        `Notifications cannot be turned on in this browser. This is common in a browser that opens inside another app (for example from a link in a messaging app) or in an old browser. Open ${storeName} directly in the latest version of Chrome, Edge, Firefox or Safari.`,
      stillAvailable: "Order and payment updates are still in your account."
    },
    iosInstall: {
      heading: "Add to the Home Screen first",
      intro:
        "On iPhone and iPad, notifications can only be received by a site that has been added to the Home Screen (iOS or iPadOS 16.4 or later). A Safari tab cannot receive them.",
      openLead: "Open",
      openTail: "in Safari.",
      shareLead: "Tap the",
      shareButton: "Share",
      shareTail: "button (a box with an arrow pointing up).",
      addLead: "Choose",
      addToHome: "Add to Home Screen",
      addEnsure: ", make sure",
      openAsWebApp: "Open as Web App",
      addThenTap: "is on, then tap",
      addButton: "Add",
      reopen: (storeName: string) =>
        `Open ${storeName} from its icon on the Home Screen, then come back to this page to turn on notifications.`,
      fullGuide: "See the full guide with each step"
    },
    iosOld: {
      heading: "Your iOS version needs an update",
      body: "Notifications from a website need iOS or iPadOS 16.4 or later. Update your system in Settings → General → Software Update, then try again."
    },
    denied: {
      heading: "Notification permission is blocked",
      body: "This browser blocks notifications for this site. This page cannot change that permission; you need to allow it yourself:",
      iosLabel: "iPhone/iPad:",
      iosSteps: (storeName: string) => `Settings → Notifications → choose the ${storeName} app → Allow Notifications.`,
      androidLabel: "Android (Chrome):",
      androidSteps: "tap the icon next to the site address → Permissions → Notifications → Allow.",
      desktopLabel: "Computer:",
      desktopSteps: "click the lock icon in the address bar → Notifications → Allow.",
      afterChange: "After you change it, reload this page."
    },
    enable: {
      heading: "Turn on notifications on this device",
      versionLabel: "Consent text version:",
      legend: "Choose the kinds of notification you want to receive",
      hint: "The browser will ask for notification permission after you tap the button below. Shared device? Turn this on only on a personal device. When you sign out of your account, notifications on this device are turned off automatically.",
      submit: "Turn on notifications"
    },
    enabled: {
      heading: "Notifications are on for this device",
      legend: "Kinds of notification",
      none: "No kind is chosen, so no notification is sent to this device.",
      consentSummary: "Consent text (version",
      turnOff: "Turn off on this device",
      permissionNote:
        "The browser's notification permission is not withdrawn from this page; to withdraw it, open your browser or device settings."
    },
    devices: {
      heading: "Your devices",
      intro: "The devices registered now receive notifications for your account (maximum",
      empty: "No device is registered yet."
    }
  },

  script: {
    storeFallback: "store",
    choosePurpose: "Choose at least one kind of notification.",
    enabling: "Turning on notifications…",
    enabledNotice: "Notifications are turned on for this device.",
    purposeOn: (label: string) => `${label}: turned on.`,
    purposeOff: (label: string) => `${label}: turned off.`,
    turnedOff: "Notifications are turned off on this device.",
    turnedOffUnconfirmed:
      "Notifications are turned off on this device, but the server cannot be reached yet, so the device is still in the list. Try removing it from the device list again later.",
    thisDeviceRemoved: "This device is removed and notifications are turned off.",
    thisDeviceRemoveUnconfirmed:
      "Notifications are turned off on this device, but the server cannot be reached yet. Try removing it again later.",
    deviceRemoved: "The device is removed from the notification list.",
    unknownDeviceTitle: "Unknown device",
    unknownDevice: "unknown device",
    thisDeviceBadge: "This device",
    registeredAt: (date: string) => `Registered ${date}`,
    lastSentAt: (date: string) => `Last notification sent ${date}`,
    neverSent: "No notification sent yet",
    remove: "Remove",
    removeThis: "Remove this device",
    removeLabel: (summary: string) => `Remove ${summary} from the notification list`,
    removeThisLabel: (summary: string) => `Remove this device (${summary}) from the notification list`
  }
} satisfies PushCatalog;
