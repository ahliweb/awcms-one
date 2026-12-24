---
bump: patch
type: fix
impact: public
---

# The scheduled jobs reach only the columns they need on four tables of the core

Four migrations of the store had given the database role of the scheduled jobs a right on a whole table where the job needs some of its columns. The core and the store's own tables already go by column (issue #725).

- `sql/1084` narrows the rights of `awcms_worker`: the time zone of a tenant without its feature flags, the settings of the modules without the name of the last editor, the reversal of a tax record without its number and creation time, and a new e-mail template without its HTML body and its active switch.
- The worker still reads the settings of every module of the tenant it works for. A column list cannot name rows.
- A new test asks the database for the refused columns, and the check `security:readiness` compares the column lists with the database in both directions.
- **For an operator:** one migration. It needs no action, and jobs of the previous version keep working after it, because they use the same columns.
