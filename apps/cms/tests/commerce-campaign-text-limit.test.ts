/**
 * The text limit of a campaign (owner decision, 30 December 2026): a WhatsApp
 * campaign holds at most 1,000 characters, because the WhatsApp queue of the
 * core refuses a longer value and such a campaign would reach nobody. An
 * e-mail campaign keeps its 4,000.
 *
 * DB-free: the two functions that read the stored channel get a transaction
 * that answers from memory. The routes are covered by
 * `integration/commerce-campaign-segment-audience-routes.integration.test.ts`.
 */
import { readFile } from "node:fs/promises";

import { describe, expect, test } from "bun:test";

import {
  sendCampaign,
  updateCampaign
} from "../src/modules/commerce/application/campaign-directory";
import {
  EMAIL_CAMPAIGN_BODY_MAX_LENGTH,
  WHATSAPP_CAMPAIGN_BODY_MAX_LENGTH,
  campaignBodyMaxLength,
  validateCreateCampaignInput,
  type CampaignChannel
} from "../src/modules/commerce/domain/campaign-validation";
import { renderWhatsappTemplate } from "../src/modules/whatsapp-delivery/domain/whatsapp-templates";

const TENANT = "11111111-1111-4111-8111-111111111111";
const STAFF = "22222222-2222-4222-8222-222222222222";
const CAMPAIGN = "33333333-3333-4333-8333-333333333333";

function create(channel: CampaignChannel, body: string) {
  return validateCreateCampaignInput({
    channel,
    subject: channel === "email" ? "Hello" : null,
    body,
    audience: {}
  });
}

/** A transaction with one stored campaign; it records every statement. */
function memoryTx(channel: CampaignChannel, body: string, status = "draft") {
  const statements: string[] = [];
  const row = {
    id: CAMPAIGN,
    channel,
    audience: { levels: [], hasAccount: null, lastOrderSince: null },
    subject: null,
    body,
    status,
    scheduled_at: null,
    sent_at: null,
    recipient_count: null,
    created_at: new Date("2026-12-30T00:00:00Z"),
    segment_id: null,
    segment_version: null,
    segment_as_of: null
  };
  const tx = (strings: TemplateStringsArray) => {
    const text = strings.join("?");
    statements.push(text);
    return Promise.resolve(
      text.includes("awcms_commerce_campaigns") ? [row] : []
    );
  };
  return {
    tx: tx as unknown as Bun.SQL,
    writes: () =>
      statements.filter((text) => /^\s*(UPDATE|INSERT)/.test(text)).length
  };
}

describe("campaign text limit", () => {
  test("the limits are 1,000 for WhatsApp and 4,000 for e-mail", () => {
    expect(WHATSAPP_CAMPAIGN_BODY_MAX_LENGTH).toBe(1000);
    expect(EMAIL_CAMPAIGN_BODY_MAX_LENGTH).toBe(4000);
    expect(campaignBodyMaxLength("whatsapp")).toBe(1000);
    expect(campaignBodyMaxLength("email")).toBe(4000);
  });

  test("the limit is the one of the core's queue", () => {
    const template = {
      key: "commerce.campaign",
      purpose: "marketing",
      body: "{{body}}",
      variables: ["body"]
    } as unknown as Parameters<typeof renderWhatsappTemplate>[0];
    const tooLong = (length: number) =>
      renderWhatsappTemplate(template, { body: "a".repeat(length) }).tooLong;
    expect(tooLong(WHATSAPP_CAMPAIGN_BODY_MAX_LENGTH)).toEqual([]);
    expect(tooLong(WHATSAPP_CAMPAIGN_BODY_MAX_LENGTH + 1)).toEqual(["body"]);
  });

  test("create: WhatsApp takes 1,000 characters and refuses 1,001", () => {
    expect(create("whatsapp", "a".repeat(1000)).valid).toBe(true);
    expect(create("whatsapp", "a".repeat(1001))).toEqual({
      valid: false,
      errors: [
        {
          field: "body",
          message:
            "body is required and must be between 1 and 1000 characters for channel: whatsapp."
        }
      ]
    });
  });

  test("create: e-mail still takes 4,000 characters and refuses 4,001", () => {
    expect(create("email", "a".repeat(1001)).valid).toBe(true);
    expect(create("email", "a".repeat(4000)).valid).toBe(true);
    expect(create("email", "a".repeat(4001)).valid).toBe(false);
  });

  test("edit: the stored channel decides, and a refused text writes nothing", async () => {
    const edit = async (channel: CampaignChannel, length: number) => {
      const { tx, writes } = memoryTx(channel, "short");
      const outcome = await updateCampaign(tx, TENANT, STAFF, CAMPAIGN, {
        body: "a".repeat(length)
      });
      return { kind: outcome.kind, wrote: writes() > 0 };
    };
    expect(await edit("whatsapp", 1000)).toEqual({
      kind: "updated",
      wrote: true
    });
    expect(await edit("whatsapp", 1001)).toEqual({
      kind: "body_too_long",
      wrote: false
    });
    expect(await edit("email", 1001)).toEqual({ kind: "updated", wrote: true });
  });

  test("send: an older WhatsApp draft over the limit is refused and stays a draft", async () => {
    const send = async (channel: CampaignChannel, length: number) => {
      const { tx, writes } = memoryTx(channel, "a".repeat(length));
      const outcome = await sendCampaign(tx, TENANT, STAFF, CAMPAIGN, null);
      return { kind: outcome.kind, wrote: writes() > 0 };
    };
    expect(await send("whatsapp", 1000)).toEqual({ kind: "sent", wrote: true });
    expect(await send("whatsapp", 1001)).toEqual({
      kind: "body_too_long",
      wrote: false
    });
    expect(await send("email", 1001)).toEqual({ kind: "sent", wrote: true });
  });

  test("the screen takes its limits from the domain and names them", async () => {
    const screen = await readFile(
      new URL("../src/pages/admin/commerce-campaigns.astro", import.meta.url),
      "utf8"
    );
    expect(screen).not.toMatch(/maxlength=\{4000\}/);
    expect(screen).toContain(
      "maxlength={campaignBodyMaxLength(selected.channel)}"
    );
    expect(screen).toContain('aria-describedby="campaign-create-body-help"');
    expect(screen).toContain('aria-describedby="campaign-edit-body-help"');
  });
});
