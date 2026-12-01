/**
 * The DNS manifest's pure half (issue #537): the manifest parser and the
 * diff. No provider, no network, no file other than the shipped example.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { diffZone, zoneHasDrift } from "../tools/dns-manifest/diff.ts";
import { parseManifest, qualifyName } from "../tools/dns-manifest/manifest.ts";
import {
  MANAGED_MARKER,
  isManagedComment,
  managedComment,
  normalizeContent
} from "../tools/dns-manifest/records.ts";

const ZONE = "example.com";

function desired(overrides = {}) {
  return {
    type: "A",
    name: ZONE,
    content: "192.0.2.10",
    ttl: "auto",
    proxied: false,
    comment: "",
    ...overrides
  };
}

let nextId = 0;
function existing(overrides = {}) {
  nextId += 1;
  return {
    id: `rec-${nextId}`,
    type: "A",
    name: ZONE,
    content: "192.0.2.10",
    ttl: "auto",
    proxied: false,
    comment: MANAGED_MARKER,
    ...overrides
  };
}

function summary(plan) {
  const line = (r) => `${r.type} ${r.name} ${r.content}`;
  return {
    create: plan.creates.map((a) => line(a.record)),
    update: plan.updates.map((a) => `${line(a.record)} [${a.changes.map((c) => c.field).join(",")}]`),
    delete: plan.deletes.map((a) => line(a.existing)),
    unchanged: plan.unchanged.map((a) => line(a.record)),
    conflict: plan.conflicts.map((a) => line(a.record))
  };
}

describe("the managed marker", () => {
  test("only a comment that starts with the marker is managed", () => {
    expect(isManagedComment(MANAGED_MARKER)).toBe(true);
    expect(isManagedComment(`${MANAGED_MARKER} storefront origin`)).toBe(true);
    expect(isManagedComment("")).toBe(false);
    expect(isManagedComment(null)).toBe(false);
    expect(isManagedComment(undefined)).toBe(false);
    expect(isManagedComment("storefront origin")).toBe(false);
    // The marker elsewhere in the comment, or as the prefix of a longer word, is not a claim.
    expect(isManagedComment(`note ${MANAGED_MARKER}`)).toBe(false);
    expect(isManagedComment(`${MANAGED_MARKER}-v2`)).toBe(false);
  });

  test("the written comment is the marker followed by the operator's note", () => {
    expect(managedComment("")).toBe(MANAGED_MARKER);
    expect(managedComment("  mail  ")).toBe(`${MANAGED_MARKER} mail`);
    expect(isManagedComment(managedComment("mail"))).toBe(true);
  });
});

describe("diffZone", () => {
  test("an empty zone and a manifest: everything is a create", () => {
    const plan = diffZone(ZONE, [desired(), desired({ type: "CNAME", name: `www.${ZONE}`, content: ZONE })], []);
    expect(summary(plan)).toEqual({
      create: ["A example.com 192.0.2.10", "CNAME www.example.com example.com"],
      update: [],
      delete: [],
      unchanged: [],
      conflict: []
    });
    expect(zoneHasDrift(plan)).toBe(true);
  });

  test("the exact create / update / delete / unchanged set for a mixed zone", () => {
    const manifest = [
      desired(), // unchanged
      desired({ name: `api.${ZONE}`, content: "192.0.2.20", ttl: 300 }), // ttl differs -> update
      desired({ name: `app.${ZONE}`, content: "192.0.2.31" }), // content differs -> update in place
      desired({ type: "TXT", name: ZONE, content: "v=spf1 -all", comment: "mail policy" }), // create
      desired({ type: "MX", name: ZONE, content: "mail.example.net", priority: 10 }) // priority differs
    ];
    const zone = [
      existing(),
      existing({ name: `api.${ZONE}`, content: "192.0.2.20", ttl: 3600 }),
      existing({ name: `app.${ZONE}`, content: "192.0.2.30" }),
      existing({ name: `old.${ZONE}`, content: "192.0.2.99" }), // managed, not in the manifest -> delete
      existing({ type: "MX", name: ZONE, content: "mail.example.net", priority: 20 }),
      existing({ type: "TXT", name: `_dmarc.${ZONE}`, content: "v=DMARC1; p=none", comment: "set by hand" })
    ];

    const plan = diffZone(ZONE, manifest, zone);

    expect(summary(plan)).toEqual({
      create: ["TXT example.com v=spf1 -all"],
      update: [
        "A api.example.com 192.0.2.20 [ttl]",
        "A app.example.com 192.0.2.31 [content]",
        "MX example.com mail.example.net [priority]"
      ],
      delete: ["A old.example.com 192.0.2.99"],
      unchanged: ["A example.com 192.0.2.10"],
      conflict: []
    });
    expect(plan.unmanagedCount).toBe(1);
    expect(plan.updates[1].changes).toEqual([{ field: "content", from: "192.0.2.30", to: "192.0.2.31" }]);
    expect(zoneHasDrift(plan)).toBe(true);
  });

  test("a zone that already matches has no drift", () => {
    const plan = diffZone(
      ZONE,
      [desired({ comment: "origin" })],
      [existing({ comment: `${MANAGED_MARKER} origin` }), existing({ name: `x.${ZONE}`, comment: "" })]
    );
    expect(summary(plan).unchanged).toEqual(["A example.com 192.0.2.10"]);
    expect(zoneHasDrift(plan)).toBe(false);
  });

  test("a changed comment alone is an update", () => {
    const plan = diffZone(ZONE, [desired({ comment: "new note" })], [existing({ comment: `${MANAGED_MARKER} old note` })]);
    expect(plan.updates.map((a) => a.changes.map((c) => c.field))).toEqual([["comment"]]);
  });

  test("presentation differences are not drift", () => {
    const plan = diffZone(
      ZONE,
      [
        desired({ type: "CNAME", name: `www.${ZONE}`, content: "example.net" }),
        desired({ type: "TXT", name: ZONE, content: "v=spf1 -all" }),
        desired({ type: "AAAA", name: ZONE, content: "2001:db8::10" })
      ],
      [
        existing({ type: "CNAME", name: `WWW.${ZONE}.`, content: "Example.NET." }),
        existing({ type: "TXT", name: ZONE, content: '"v=spf1 -all"' }),
        existing({ type: "AAAA", name: ZONE, content: "2001:DB8::10" })
      ]
    );
    expect(zoneHasDrift(plan)).toBe(false);
    expect(plan.unchanged).toHaveLength(3);
  });

  test("several records at one name are matched by content, and the surplus is deleted", () => {
    const plan = diffZone(
      ZONE,
      [desired({ content: "192.0.2.1" }), desired({ content: "192.0.2.2" })],
      [existing({ content: "192.0.2.2" }), existing({ content: "192.0.2.3" }), existing({ content: "192.0.2.4" })]
    );
    expect(summary(plan)).toEqual({
      create: [],
      update: ["A example.com 192.0.2.1 [content]"],
      delete: ["A example.com 192.0.2.4"],
      unchanged: ["A example.com 192.0.2.2"],
      conflict: []
    });
  });

  describe("unmanaged records are never planned for change", () => {
    const UNMANAGED_COMMENTS = ["", "created in the dashboard", `note ${MANAGED_MARKER}`, `${MANAGED_MARKER}-other-tool`];

    test.each(UNMANAGED_COMMENTS)("an empty manifest deletes nothing unmanaged (comment %p)", (comment) => {
      const plan = diffZone(ZONE, [], [existing({ comment }), existing({ type: "TXT", content: "x", comment })]);
      expect(plan.deletes).toEqual([]);
      expect(plan.updates).toEqual([]);
      expect(plan.unmanagedCount).toBe(2);
      expect(zoneHasDrift(plan)).toBe(false);
    });

    test("a manifest record identical to an unmanaged one is a conflict, never an update or an adoption", () => {
      const hand = existing({ comment: "created in the dashboard", ttl: 3600 });
      const plan = diffZone(ZONE, [desired({ ttl: 300 })], [hand]);
      expect(summary(plan)).toEqual({
        create: [],
        update: [],
        delete: [],
        unchanged: [],
        conflict: ["A example.com 192.0.2.10"]
      });
      expect(plan.conflicts[0].existing).toBe(hand);
      expect(zoneHasDrift(plan)).toBe(true);
    });

    test("a different content at the same name is created beside the unmanaged record, which stays", () => {
      const plan = diffZone(ZONE, [desired({ content: "192.0.2.50" })], [existing({ comment: "" })]);
      expect(summary(plan).create).toEqual(["A example.com 192.0.2.50"]);
      expect(plan.updates).toEqual([]);
      expect(plan.deletes).toEqual([]);
    });

    test("a CNAME meeting an unmanaged record at its name is a conflict, in both directions", () => {
      const www = `www.${ZONE}`;
      const cnameWanted = diffZone(
        ZONE,
        [desired({ type: "CNAME", name: www, content: ZONE })],
        [existing({ name: www, comment: "" })]
      );
      expect(summary(cnameWanted).conflict).toEqual(["CNAME www.example.com example.com"]);

      const addressWanted = diffZone(
        ZONE,
        [desired({ name: www })],
        [existing({ type: "CNAME", name: www, content: "example.net", comment: "" })]
      );
      expect(summary(addressWanted).conflict).toEqual(["A www.example.com 192.0.2.10"]);
    });

    test("no action of any plan ever points at an unmanaged record as something to write", () => {
      const zone = [
        existing({ comment: "" }),
        existing({ name: `a.${ZONE}`, comment: "by hand" }),
        existing({ name: `b.${ZONE}` }),
        existing({ type: "CNAME", name: `c.${ZONE}`, content: "example.org", comment: "by hand" })
      ];
      const manifests = [
        [],
        [desired()],
        [desired({ content: "192.0.2.77" }), desired({ name: `a.${ZONE}`, content: "192.0.2.78" })],
        [desired({ name: `c.${ZONE}` }), desired({ type: "CNAME", name: `a.${ZONE}`, content: "example.org" })]
      ];
      for (const manifest of manifests) {
        const plan = diffZone(ZONE, manifest, zone);
        for (const action of [...plan.updates, ...plan.deletes]) {
          expect(isManagedComment(action.existing.comment)).toBe(true);
        }
      }
    });
  });

  test("the plan is the same whatever order the inputs arrive in", () => {
    const manifest = [desired({ name: `b.${ZONE}` }), desired({ name: `a.${ZONE}` }), desired({ type: "TXT", content: "t" })];
    const zone = [existing({ name: `z.${ZONE}` }), existing({ name: `y.${ZONE}` })];
    const forward = summary(diffZone(ZONE, manifest, zone));
    const backward = summary(diffZone(ZONE, [...manifest].reverse(), [...zone].reverse()));
    expect(backward).toEqual(forward);
  });
});

describe("parseManifest", () => {
  const minimal = (records, zone = {}) =>
    JSON.stringify({ version: 1, provider: "cloudflare", zones: [{ name: ZONE, records, ...zone }] });

  test("names are qualified against the zone", () => {
    expect(qualifyName("@", ZONE)).toBe(ZONE);
    expect(qualifyName("www", ZONE)).toBe(`www.${ZONE}`);
    expect(qualifyName(`WWW.${ZONE}.`, ZONE)).toBe(`www.${ZONE}`);
    expect(qualifyName("a.b", ZONE)).toBe(`a.b.${ZONE}`);
  });

  test("defaults: ttl auto, not proxied, empty comment", () => {
    const result = parseManifest(minimal([{ type: "a", name: "@", content: "192.0.2.10" }]));
    expect(result.ok).toBe(true);
    expect(result.manifest.zones[0].records).toEqual([
      { type: "A", name: ZONE, content: "192.0.2.10", ttl: "auto", proxied: false, comment: "" }
    ]);
  });

  test.each([
    ["not JSON", "{", /not valid JSON/],
    ["wrong version", JSON.stringify({ version: 2, provider: "cloudflare", zones: [{ name: ZONE, records: [] }] }), /"version" must be 1/],
    ["no zones", JSON.stringify({ version: 1, provider: "cloudflare", zones: [] }), /"zones" must be a non-empty array/],
    ["unknown record field", minimal([{ type: "A", name: "@", content: "192.0.2.1", ttI: 60 }]), /unknown field "ttI"/],
    ["unsupported type", minimal([{ type: "SRV", name: "@", content: "x" }]), /"type" must be one of/],
    ["bad IPv4", minimal([{ type: "A", name: "@", content: "999.0.2.1" }]), /IPv4 address/],
    ["bad IPv6", minimal([{ type: "AAAA", name: "@", content: "192.0.2.1" }]), /IPv6 address/],
    ["ttl too small", minimal([{ type: "A", name: "@", content: "192.0.2.1", ttl: 5 }]), /"ttl" must be "auto" or/],
    ["proxied TXT", minimal([{ type: "TXT", name: "@", content: "x", proxied: true }]), /only A, AAAA and CNAME/],
    ["proxied with a ttl", minimal([{ type: "A", name: "@", content: "192.0.2.1", proxied: true, ttl: 300 }]), /use "auto"/],
    ["MX without priority", minimal([{ type: "MX", name: "@", content: "mail.example.net" }]), /needs a whole-number "priority"/],
    ["priority on an A", minimal([{ type: "A", name: "@", content: "192.0.2.1", priority: 1 }]), /only valid on an MX/],
    ["comment too long", minimal([{ type: "A", name: "@", content: "192.0.2.1", comment: "x".repeat(90) }]), /"comment" is too long/],
    [
      "duplicate record",
      minimal([
        { type: "A", name: "@", content: "192.0.2.1" },
        { type: "A", name: ZONE, content: "192.0.2.1" }
      ]),
      /listed twice/
    ],
    [
      "CNAME sharing a name",
      minimal([
        { type: "CNAME", name: "www", content: "example.net" },
        { type: "A", name: "www", content: "192.0.2.1" }
      ]),
      /a CNAME cannot share its name/
    ],
    ["bad zone id", minimal([], { zoneId: "has space" }), /"zoneId" must be/]
  ])("refuses %s", (_label, text, pattern) => {
    const result = parseManifest(text);
    expect(result.ok).toBe(false);
    expect(result.errors.join("\n")).toMatch(pattern);
  });

  test("every problem is reported, not only the first", () => {
    const result = parseManifest(
      minimal([
        { type: "A", name: "@", content: "nope" },
        { type: "MX", name: "@", content: "mail.example.net" }
      ])
    );
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  test("TXT quoting is normalised, a multi-string TXT is left alone", () => {
    expect(normalizeContent("TXT", '"v=spf1 -all"')).toBe("v=spf1 -all");
    expect(normalizeContent("TXT", '"a" "b"')).toBe('"a" "b"');
  });
});

describe("the shipped example manifest", () => {
  const RESERVED = /(^|\.)example\.(com|net|org)$/;
  const text = readFileSync("tools/dns-manifest/manifest.example.json", "utf8");

  test("it is a valid manifest", () => {
    const result = parseManifest(text);
    expect(result.errors ?? []).toEqual([]);
    expect(result.manifest.zones.length).toBeGreaterThan(0);
    expect(result.manifest.zones.flatMap((zone) => zone.records).length).toBeGreaterThan(0);
  });

  test("it names only RFC 2606 example domains and documentation addresses", () => {
    const { manifest } = parseManifest(text);
    for (const zone of manifest.zones) {
      expect(zone.name).toMatch(RESERVED);
      for (const record of zone.records) {
        expect(record.name).toMatch(RESERVED);
        if (record.type === "CNAME" || record.type === "MX") expect(record.content).toMatch(RESERVED);
        // RFC 5737 and RFC 3849: addresses reserved for documentation.
        if (record.type === "A") expect(record.content).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d+$/);
        if (record.type === "AAAA") expect(record.content).toMatch(/^2001:db8:/);
      }
    }
    // Nothing that looks like a host name anywhere in the data (the file's own
    // "$comment" names a document, so it is set aside) is outside the reserved set.
    const { $comment: _note, ...data } = JSON.parse(text);
    for (const host of JSON.stringify(data).match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/gi) ?? []) {
      expect(host.toLowerCase()).toMatch(RESERVED);
    }
  });
});
