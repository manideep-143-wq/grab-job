import { genId } from "./format";
import type { GrabJobDatabase, LedgerEntry } from "./types";

interface JournalLine {
  accountId: string;
  direction: "DEBIT" | "CREDIT";
  amountMinor: number;
}

/**
 * Append a balanced double-entry journal to the immutable ledger.
 * Enforces: SUM(DEBIT) === SUM(CREDIT) and all amounts are positive integers (paise).
 */
export function postBalancedJournal(
  db: GrabJobDatabase,
  params: {
    referenceType: LedgerEntry["referenceType"];
    referenceId: string;
    description: string;
    lines: JournalLine[];
    createdAt?: string;
  }
): string {
  const createdAt = params.createdAt ?? new Date().toISOString();
  const journalId = genId("jrn");

  const nonZeroLines = params.lines.filter((l) => l.amountMinor > 0);
  if (nonZeroLines.length < 2) {
    throw new Error("Double-entry journal requires at least two non-zero lines.");
  }

  let debitTotal = 0;
  let creditTotal = 0;
  for (const line of nonZeroLines) {
    if (!Number.isInteger(line.amountMinor) || line.amountMinor <= 0) {
      throw new Error(`Invalid ledger amountMinor: ${line.amountMinor}`);
    }
    if (line.direction === "DEBIT") debitTotal += line.amountMinor;
    else creditTotal += line.amountMinor;
  }

  if (debitTotal !== creditTotal) {
    throw new Error(
      `Unbalanced ledger journal rejected: debits=${debitTotal}, credits=${creditTotal} (${params.description})`
    );
  }

  for (const line of nonZeroLines) {
    db.ledgerEntries.push({
      id: genId("led"),
      journalId,
      accountId: line.accountId,
      direction: line.direction,
      amountMinor: line.amountMinor,
      currency: "INR",
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      description: params.description,
      createdAt,
    });
  }

  return journalId;
}

/**
 * Liability/Credit-normal balance (CREDIT - DEBIT): escrow, student payable, platform revenue, company wallet.
 */
export function getCreditBalance(db: GrabJobDatabase, accountId: string): number {
  let bal = 0;
  for (const e of db.ledgerEntries) {
    if (e.accountId !== accountId) continue;
    bal += e.direction === "CREDIT" ? e.amountMinor : -e.amountMinor;
  }
  return bal;
}

export function getLedgerReconciliation(db: GrabJobDatabase): {
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  discrepancyMinor: number;
  isBalanced: boolean;
  totalEscrowLockedMinor: number;
  totalPlatformRevenueMinor: number;
  totalStudentPayableMinor: number;
  totalPaidOutMinor: number;
  journalCount: number;
} {
  let totalDebitsMinor = 0;
  let totalCreditsMinor = 0;
  const journals = new Set<string>();
  const accountBalances = new Map<string, number>();

  for (const e of db.ledgerEntries) {
    journals.add(e.journalId);
    if (e.direction === "DEBIT") totalDebitsMinor += e.amountMinor;
    else totalCreditsMinor += e.amountMinor;

    const prev = accountBalances.get(e.accountId) ?? 0;
    accountBalances.set(e.accountId, prev + (e.direction === "CREDIT" ? e.amountMinor : -e.amountMinor));
  }

  let totalEscrowLockedMinor = 0;
  let totalStudentPayableMinor = 0;
  for (const [acc, bal] of accountBalances.entries()) {
    if (acc.startsWith("JOB_ESCROW:")) totalEscrowLockedMinor += bal;
    if (acc.startsWith("STUDENT_PAYABLE:")) totalStudentPayableMinor += bal;
  }

  const totalPlatformRevenueMinor = accountBalances.get("PLATFORM_REVENUE_FEES") ?? 0;
  const totalPaidOutMinor = db.payouts
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + p.amountMinor, 0);

  const discrepancyMinor = totalDebitsMinor - totalCreditsMinor;

  return {
    totalDebitsMinor,
    totalCreditsMinor,
    discrepancyMinor,
    isBalanced: discrepancyMinor === 0,
    totalEscrowLockedMinor,
    totalPlatformRevenueMinor,
    totalStudentPayableMinor,
    totalPaidOutMinor,
    journalCount: journals.size,
  };
}
