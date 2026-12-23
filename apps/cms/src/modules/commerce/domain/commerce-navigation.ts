/**
 * The store menu (issue #647): every sidebar link of `commerce`, in the order
 * the menu shows them, grouped by kind.
 *
 * `order` sorts the links inside a section. The lowest number of a section also
 * places it among the other store modules, which use 10 (inventory),
 * 15 (procurement), 20 (tax), 30 to 35 (booking) and 86 to 90 (CRM).
 *
 * The icon is declared here. The label is not: it stays in `SIDEBAR_LABELS` of
 * `module-management/domain/sidebar-menu.ts`, because a label declared here
 * would win over the name that a shop gave the link in the menu editor.
 *
 * A link that `requiredFeature` names disappears while the shop has that feature
 * off. Hiding a link protects nothing: every screen and route checks again.
 */
import type { ModuleNavigationEntry } from "../../_shared/module-contract";
import { BOOKING_ADAPTER_NAVIGATION } from "./booking-adapter-navigation";
import type { CommerceFeatureKey } from "./commerce-features";

const section = (key: string, sectionLabel: string) => ({
  sectionLabelKey: `admin.layout.section_commerce_${key}`,
  sectionLabel
});

const OVERVIEW = section("overview", "Overview");
const CATALOG = section("catalog", "Catalog");
const SALES = section("sales", "Sales");
const CUSTOMERS = section("customers", "Customers and programs");
const PROMOTION = section("promotion", "Promotion");
const MESSAGES = section("messages", "Messages and reviews");
const TRANSFER = section("transfer", "Import and export");
const STOREFRONT = section("storefront", "Storefront");
const ADMINISTRATION = section("administration", "Administration");

const whileOn = (feature: CommerceFeatureKey) => ({
  requiredFeature: { moduleKey: "commerce", feature }
});

export const COMMERCE_NAVIGATION: ModuleNavigationEntry[] = [
  {
    ...OVERVIEW,
    labelKey: "admin.layout.nav_commerce_dashboard",
    path: "/admin/commerce-dashboard",
    icon: "dashboard",
    order: 0,
    // The narrowest permission that covers what the page is about; the page
    // hides each "needs attention" entry that a viewer may not read.
    requiredPermission: "commerce.orders.read"
  },
  {
    ...OVERVIEW,
    labelKey: "admin.layout.nav_commerce_reports",
    path: "/admin/commerce-reports",
    icon: "chart",
    order: 1,
    // The permission of its three read routes and of `/api/v1/reports/*`.
    requiredPermission: "reporting.dashboard.read"
  },

  {
    ...CATALOG,
    labelKey: "admin.layout.nav_commerce",
    path: "/admin/commerce",
    icon: "tag",
    order: 2,
    requiredPermission: "commerce.products.read"
  },
  {
    ...CATALOG,
    labelKey: "admin.layout.nav_commerce_categories",
    path: "/admin/commerce-categories",
    icon: "layers",
    order: 3,
    requiredPermission: "commerce.categories.read"
  },
  {
    ...CATALOG,
    labelKey: "admin.layout.nav_commerce_attributes",
    path: "/admin/commerce-attributes",
    icon: "puzzle",
    order: 4,
    requiredPermission: "commerce.attributes.read"
  },
  {
    ...CATALOG,
    labelKey: "admin.layout.nav_commerce_labels",
    path: "/admin/commerce-labels",
    icon: "tag",
    order: 5,
    requiredPermission: "commerce.barcodes.read",
    ...whileOn("barcode")
  },

  {
    ...SALES,
    labelKey: "admin.layout.nav_commerce_orders",
    path: "/admin/commerce-orders",
    icon: "inbox",
    order: 16,
    requiredPermission: "commerce.orders.read"
  },
  {
    ...SALES,
    labelKey: "admin.layout.nav_commerce_pos",
    path: "/admin/commerce-pos",
    icon: "monitor",
    order: 17,
    requiredPermission: "commerce.pos.create",
    ...whileOn("pos")
  },
  {
    ...SALES,
    labelKey: "admin.layout.nav_commerce_registers",
    path: "/admin/commerce-registers",
    icon: "layers",
    order: 18,
    requiredPermission: "commerce.register_sessions.read",
    ...whileOn("register")
  },
  {
    ...SALES,
    labelKey: "admin.layout.nav_commerce_documents",
    path: "/admin/commerce-documents",
    icon: "file",
    order: 19,
    requiredPermission: "commerce.documents.read",
    ...whileOn("documents")
  },
  {
    ...SALES,
    labelKey: "admin.layout.nav_commerce_expenses",
    path: "/admin/commerce-expenses",
    icon: "doc",
    order: 20,
    requiredPermission: "commerce.expenses.read",
    ...whileOn("expenses")
  },

  {
    ...CUSTOMERS,
    labelKey: "admin.layout.nav_commerce_customers",
    path: "/admin/commerce-customers",
    icon: "user",
    order: 21,
    requiredPermission: "commerce.customers.read"
  },
  {
    ...CUSTOMERS,
    labelKey: "admin.layout.nav_commerce_segments",
    path: "/admin/commerce-segments",
    icon: "users",
    order: 22,
    requiredPermission: "commerce.segments.read",
    ...whileOn("segments")
  },
  {
    ...CUSTOMERS,
    labelKey: "admin.layout.nav_commerce_loyalty",
    path: "/admin/commerce-loyalty",
    icon: "flag",
    order: 23,
    requiredPermission: "commerce.loyalty.read",
    ...whileOn("loyalty")
  },
  {
    ...CUSTOMERS,
    labelKey: "admin.layout.nav_commerce_stored_value",
    path: "/admin/commerce-stored-value",
    icon: "tag",
    order: 24,
    requiredPermission: "commerce.stored_value.read",
    ...whileOn("storedValue")
  },
  {
    ...CUSTOMERS,
    labelKey: "admin.layout.nav_commerce_affiliates",
    path: "/admin/commerce-affiliates",
    icon: "handshake",
    order: 25,
    requiredPermission: "commerce.affiliates.read"
  },

  ...BOOKING_ADAPTER_NAVIGATION,

  {
    ...PROMOTION,
    labelKey: "admin.layout.nav_commerce_flash_sales",
    path: "/admin/commerce-flash-sales",
    icon: "bolt",
    order: 36,
    requiredPermission: "commerce.flash_sales.read"
  },
  {
    ...PROMOTION,
    labelKey: "admin.layout.nav_commerce_vouchers",
    path: "/admin/commerce-vouchers",
    icon: "tag",
    order: 37,
    requiredPermission: "commerce.vouchers.read"
  },
  {
    ...PROMOTION,
    labelKey: "admin.layout.nav_commerce_campaigns",
    path: "/admin/commerce-campaigns",
    icon: "send",
    order: 38,
    requiredPermission: "commerce.campaigns.read",
    ...whileOn("campaigns")
  },

  {
    ...MESSAGES,
    labelKey: "admin.layout.nav_commerce_inbox",
    path: "/admin/commerce-inbox",
    icon: "chat",
    order: 91,
    requiredPermission: "commerce.conversations.read",
    ...whileOn("inbox")
  },
  {
    ...MESSAGES,
    labelKey: "admin.layout.nav_commerce_reviews",
    path: "/admin/commerce-reviews",
    icon: "check",
    order: 92,
    requiredPermission: "commerce.reviews.read"
  },

  {
    ...TRANSFER,
    labelKey: "admin.layout.nav_commerce_catalog_import",
    path: "/admin/commerce-catalog-import",
    icon: "database",
    order: 93,
    requiredPermission: "commerce.products.import"
  },

  {
    ...STOREFRONT,
    labelKey: "admin.layout.nav_commerce_sliders",
    path: "/admin/commerce-sliders",
    icon: "image",
    order: 94,
    requiredPermission: "commerce.sliders.read"
  },
  {
    ...STOREFRONT,
    labelKey: "admin.layout.nav_commerce_popup",
    path: "/admin/commerce-popup",
    icon: "ads",
    order: 95,
    requiredPermission: "commerce.popups.read"
  },
  {
    ...STOREFRONT,
    labelKey: "admin.layout.nav_commerce_testimonials",
    path: "/admin/commerce-testimonials",
    icon: "chat",
    order: 96,
    requiredPermission: "commerce.testimonials.read"
  },

  {
    ...ADMINISTRATION,
    labelKey: "admin.layout.nav_commerce_settings",
    path: "/admin/commerce-settings",
    icon: "gear",
    order: 97,
    requiredPermission: "commerce.settings.read"
  },
  {
    ...ADMINISTRATION,
    labelKey: "admin.layout.nav_commerce_whatsapp",
    path: "/admin/commerce-whatsapp",
    icon: "chat",
    order: 98,
    requiredPermission: "commerce.whatsapp.read"
  }
];
