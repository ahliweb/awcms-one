-- Issue #634 (ADR-0064 D6) - a customer push consent records the LANGUAGE of the
-- wording the shopper was shown.
--
-- `consent_text_version` (sql/1056) names which wording was agreed to, but not in
-- which language. Each language now has its own current version, so a correction
-- to one language does not end the grants made under the other, and the evidence
-- of a consent is readable from the row alone.
--
-- ## The DEFAULT stays
--
-- `'id'` is a true statement about every row that exists before this migration
-- (only the Indonesian wording existed) and about any caller that names no
-- language (a storefront build made before ADR-0064). Application code names the
-- column explicitly in every INSERT all the same.
--
-- ## The CHECK
--
-- Mirrors `CUSTOMER_PUSH_LOCALES` in
-- `src/modules/commerce/domain/customer-push.ts`. A new language needs a new
-- migration that widens this CHECK, and a current version in that file.
--
-- No new table, role or grant: `awcms_worker` holds a table-level SELECT
-- (sql/1058), `awcms_app` its default privileges, and the ENABLE / FORCE ROW
-- LEVEL SECURITY policy of sql/1056 covers a new column of the same table. No
-- down migration: older code ignores the column and its DEFAULT fills it.
-- Idempotent: the column and its CHECK are added together or not at all.

ALTER TABLE awcms_commerce_push_preferences
  ADD COLUMN IF NOT EXISTS consent_text_locale text NOT NULL DEFAULT 'id'
    CONSTRAINT awcms_commerce_push_preferences_locale_check
    CHECK (consent_text_locale IN ('id', 'en'));

COMMENT ON COLUMN awcms_commerce_push_preferences.consent_text_locale IS
  'Issue #634 (ADR-0064 D6) - the language of the consent wording the shopper was shown (id or en); consent_text_version is a version of THIS language. A grant is valid only while its version is the current one of its own language.';
