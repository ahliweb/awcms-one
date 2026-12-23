/**
 * The store menu is grouped by kind (issue #647).
 *
 * Every navigation entry of `commerce` names a section, so the menu type
 * "Commerce" reads: summary, master data, programs, messages, import and
 * export, publication, administration, with the blocks of the other store
 * modules (inventory, tax, booking, CRM) between them.
 *
 * Presentation only: the last block proves that grouping neither adds nor hides
 * a link. Pure: the registry and the composer, no database.
 */
import { describe, expect, test } from "bun:test";

import { ADMIN_ICON_PATHS } from "../src/lib/ui/admin-icons";
import { listModules } from "../src/modules";
import { commerceModule } from "../src/modules/commerce/module";
import {
  applySidebarOverrides,
  buildDefaultSidebarModel,
  composeSidebarSections,
  DEFAULT_SIDEBAR_ICONS,
  type ComposedType,
  type SidebarDefaultEntry
} from "../src/modules/module-management/domain/sidebar-menu";

const registry = buildDefaultSidebarModel(listModules());
const commerce = registry.filter((entry) => entry.moduleKey === "commerce");

const permissionsOf = (entries: readonly SidebarDefaultEntry[]): string[] => [
  ...new Set(
    entries.flatMap((entry) => [
      ...(entry.requiredPermission ? [entry.requiredPermission] : []),
      ...(entry.requiredAnyPermission ?? [])
    ])
  )
];
const owner = new Set(permissionsOf(registry));

/** Every feature toggle that hides a store link, as `<module>:<feature>`. */
const toggles = [
  ...new Set(
    registry.flatMap(({ requiredFeature }) =>
      requiredFeature
        ? [`${requiredFeature.moduleKey}:${requiredFeature.feature}`]
        : []
    )
  )
];

function compose(
  entries: readonly SidebarDefaultEntry[],
  granted: ReadonlySet<string> = owner,
  disabledFeatures: readonly string[] = []
): ComposedType[] {
  return composeSidebarSections(entries, {
    grantedPermissionKeys: granted,
    tenantDisabledModuleKeys: new Set(),
    disabledFeatureKeys: new Set(disabledFeatures)
  });
}

const storeMenu = (types: readonly ComposedType[]) =>
  types.find((type) => type.typeKey === "commerce")?.groups ?? [];

describe("the store menu", () => {
  test("shows an owner every section with its links, in this order", () => {
    const sections = storeMenu(compose(registry))
      .filter((group) => group.moduleKey === "commerce")
      .map((group) => [
        group.moduleLabel,
        group.isSection,
        group.entries.map((entry) => entry.label)
      ]);

    expect(sections).toEqual([
      ["Overview", true, ["Commerce overview", "Sales reports"]],
      [
        "Catalog",
        true,
        [
          "Products",
          "Product categories",
          "Product attributes",
          "Barcodes and labels"
        ]
      ],
      ["Sales", true, ["Orders", "POS", "Registers", "Documents", "Expenses"]],
      [
        "Customers and programs",
        true,
        [
          "Customers",
          "Customer segments",
          "Loyalty",
          "Gift cards & credit",
          "Affiliates"
        ]
      ],
      [
        "Booking sales",
        true,
        ["Booking links", "Booking deposits", "Cancellation policies"]
      ],
      ["Promotion", true, ["Flash sales", "Vouchers", "Campaigns"]],
      ["Messages and reviews", true, ["Inbox", "Reviews"]],
      ["Import and export", true, ["Catalog import/export"]],
      ["Storefront", true, ["Home sliders", "Promo popup", "Testimonials"]],
      ["Administration", true, ["Store settings", "WhatsApp"]]
    ]);
  });

  test("puts the other store modules where they belong: the summary first, the administration last", () => {
    expect(
      storeMenu(compose(registry)).map((group) => group.moduleLabel)
    ).toEqual([
      "Overview",
      "Catalog",
      "Inventory",
      "Procurement",
      "Sales",
      "Tax",
      "Customers and programs",
      "Booking sales",
      "Booking",
      "Promotion",
      "CRM Follow-up",
      "CRM Leads",
      "Messages and reviews",
      "Import and export",
      "Storefront",
      "Administration"
    ]);
  });

  test("leaves no store link outside a section", () => {
    expect(commerce.length).toBeGreaterThan(25);
    expect(
      commerce.filter((entry) => !entry.sectionLabel).map((entry) => entry.path)
    ).toEqual([]);
  });

  test("uses every heading once: no two sections share it and no link repeats it", () => {
    const groups = storeMenu(compose(registry)).filter(
      (group) => group.isSection
    );
    const headings = groups.map((group) => group.moduleLabel);
    const links = groups.flatMap((group) =>
      group.entries.map((entry) => entry.label)
    );

    expect(headings).toContain("Catalog");
    expect(new Set(headings).size).toBe(headings.length);
    expect(headings.filter((heading) => links.includes(heading!))).toEqual([]);
  });

  test("draws a known icon for every link, and the same one at most twice in a section", () => {
    const sections = storeMenu(compose(registry)).filter(
      (group) => group.isSection
    );
    expect(sections.length).toBeGreaterThanOrEqual(10);

    for (const group of sections) {
      const icons = group.entries.map((entry) => entry.icon ?? "none");

      expect(icons.filter((icon) => !(icon in ADMIN_ICON_PATHS))).toEqual([]);
      expect(
        icons.filter(
          (icon) => icons.filter((other) => other === icon).length > 2
        ),
        group.moduleLabel!
      ).toEqual([]);
    }
  });
});

describe("the descriptor owns the icon, the shop owns the name", () => {
  test("no commerce icon is left in the shared default table", () => {
    const keys = new Set(
      (commerceModule.navigation ?? []).map((entry) => entry.labelKey)
    );

    expect(
      Object.keys(DEFAULT_SIDEBAR_ICONS).filter((key) => keys.has(key))
    ).toEqual([]);
  });

  /**
   * A `label` on a descriptor entry wins over the name that a shop gave the link
   * in the menu editor, so the commerce labels stay in the shared table until
   * the override layer of `sidebar-menu.ts` handles a declared label.
   */
  test("a link that the shop renamed keeps the shop's name", () => {
    for (const { path } of commerce) {
      const renamed = applySidebarOverrides(registry, {
        types: [],
        items: [
          {
            entryKey: path,
            typeKey: null,
            position: 0,
            labelOverride: "Our own name",
            hidden: false
          }
        ]
      });
      const link = storeMenu(compose(renamed))
        .flatMap((group) => group.entries)
        .find((entry) => entry.path === path);

      expect(link?.label, path).toBe("Our own name");
    }
  });
});

describe("grouping changes no permission outcome", () => {
  const ungrouped = registry.map(
    ({ sectionLabelKey: _key, sectionLabel: _label, ...entry }) => entry
  );
  const paths = (types: readonly ComposedType[]) =>
    storeMenu(types)
      .flatMap((group) => group.entries.map((entry) => entry.path))
      .sort();

  test("for every permission and every feature switch the visible links are the same", () => {
    const permissionSets = [
      new Set<string>(),
      owner,
      ...permissionsOf(commerce).map((key) => new Set([key]))
    ];
    const switches = [[], toggles, ...toggles.map((toggle) => [toggle])];
    expect(permissionSets.length).toBeGreaterThan(25);
    expect(switches.length).toBeGreaterThan(10);

    for (const granted of permissionSets) {
      for (const disabled of switches) {
        expect(paths(compose(registry, granted, disabled))).toEqual(
          paths(compose(ungrouped, granted, disabled))
        );
      }
    }
  });

  test("a section whose links are all hidden is not drawn", () => {
    const headings = storeMenu(compose(registry, owner, ["commerce:booking"]))
      .filter((group) => group.isSection)
      .map((group) => group.moduleLabel);

    expect(headings).not.toContain("Booking sales");
    expect(headings).toContain("Sales");
  });
});
