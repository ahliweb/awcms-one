/**
 * The examples of the reports and the expense export are what the server
 * writes (issue #724). The schemas cannot see a rate with two decimals or a
 * CSV row that no report gives, so the server's own code reads the JSON example
 * here and has to give the other one.
 */
import { describe, expect, test } from "bun:test";

import { retentionWindow } from "../src/modules/commerce/application/retention-report-directory";
import {
  formatRatePercent,
  type BookingRevenueFigures
} from "../src/modules/commerce/domain/booking-revenue";
import { serializeBookingRevenueCsv } from "../src/modules/commerce/domain/booking-revenue-csv";
import { serializeExpenseCsv } from "../src/modules/commerce/domain/expense-csv";
import {
  serializeCashUpVarianceCsv,
  serializeExpenseReportCsv,
  serializeLoyaltyReportCsv,
  serializeReturnsReportCsv,
  serializeStoredValueReportCsv,
  serializeTenderCsv
} from "../src/modules/commerce/domain/operational-report-csv";
import {
  RETENTION_DEFAULT_MONTHS,
  shapeRetentionCohorts,
  type RetentionCohort
} from "../src/modules/commerce/domain/retention";
import { serializeRetentionReportCsv } from "../src/modules/commerce/domain/retention-csv";
import { responseExample } from "./support/commerce-request-conformance";

const REPORTS = "/api/v1/reports/commerce";
const EXPENSES = "/api/v1/commerce/expenses";

const CSV_REPORTS: Record<string, (report: any) => string> = {
  "operational-tenders": serializeTenderCsv,
  "operational-cash-ups": serializeCashUpVarianceCsv,
  "operational-expenses": serializeExpenseReportCsv,
  "operational-loyalty": serializeLoyaltyReportCsv,
  "operational-stored-value": serializeStoredValueReportCsv,
  "operational-returns": serializeReturnsReportCsv,
  retention: serializeRetentionReportCsv,
  "booking-revenue": serializeBookingRevenueCsv
};

// Read here and not in a test: the first call parses the whole contract.
const retention = responseExample("get", `${REPORTS}/retention`).data;
const booking = responseExample("get", `${REPORTS}/booking-revenue`).data;

describe("the examples of the reports are what the server writes", () => {
  for (const [name, serialize] of Object.entries(CSV_REPORTS)) {
    test(`${name}.csv is the file of the report in the JSON example`, () => {
      const report = responseExample("get", `${REPORTS}/${name}`).data;
      expect(serialize(report)).toBe(
        responseExample("get", `${REPORTS}/${name}.csv`, "text/csv")
      );
    });
  }

  test("expenses/export.csv holds the expense that the decision answers", () => {
    const { expense } = responseExample(
      "post",
      `${EXPENSES}/{id}/decision`
    ).data;
    expect(serializeExpenseCsv([expense])).toBe(
      responseExample("get", `${EXPENSES}/export.csv`, "text/csv")
    );
  });

  test("the retention cohorts and their months", () => {
    const now = new Date(retention.asOf);
    expect(
      shapeRetentionCohorts(
        retention.cohorts.map((cohort: RetentionCohort) => ({
          cohortMonth: cohort.cohortMonth,
          size: cohort.size,
          repeaters: cohort.repeaters,
          bookingAnchored: cohort.bookingAnchored
        })),
        now
      )
    ).toEqual(retention.cohorts);
    const { from, to } = retention;
    expect({ from, to }).toEqual(
      retentionWindow({ months: RETENTION_DEFAULT_MONTHS }, now)
    );
  });

  test("the rates of the booking revenue", () => {
    const cents = (amount: string) => BigInt(amount.replace(".", ""));
    for (const figures of [
      ...booking.days,
      booking.totals
    ] as BookingRevenueFigures[]) {
      expect({
        noShow: figures.noShowRatePercent,
        discount: figures.discountRatePercent,
        refund: figures.refundRatePercent
      }).toEqual({
        noShow: formatRatePercent(
          BigInt(figures.noShows),
          BigInt(figures.stays)
        ),
        discount: formatRatePercent(
          cents(figures.discounts),
          cents(figures.gross)
        ),
        refund: formatRatePercent(cents(figures.refunds), cents(figures.gross))
      });
    }
  });
});
