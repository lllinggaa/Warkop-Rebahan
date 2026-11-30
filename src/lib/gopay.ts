/**
 * Parsing & pencocokan transaksi GoPay Merchant (diporting dari hariq21/web-kasir).
 */

export const SUCCESS_STATUSES = new Set(["SETTLEMENT", "CAPTURE"]);
const TIME_BUFFER_MS = 900_000; // 15 menit toleransi

export interface MerchantTx {
  id: string;
  status: string;
  amount: number | null;
  rawAmount: number | null;
  timeMs: number | null;
  merchantId: string;
  raw: Record<string, unknown>;
}

function normalizeText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function toInt(value: unknown): number | null {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(value) : null;

  let text = String(value).trim();
  if (!text) return null;
  text = text.replace(/Rp|IDR/gi, "").replace(/\s/g, "");

  if (/^-?\d{1,3}(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ""));
  if (/^-?\d{1,3}(,\d{3})+$/.test(text)) return Number(text.replace(/,/g, ""));

  const cleaned = text.replace(/[^\d-]/g, "");
  if (cleaned === "" || cleaned === "-") return null;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function normalizeAmount(raw: unknown, minorUnits = false): number | null {
  const base = toInt(raw);
  if (base === null) return null;
  return minorUnits ? Math.round(base / 100) : base;
}

function pickAmount(tx: Record<string, unknown>, minorUnits: boolean): number | null {
  const keys = [
    "amount",
    "gross_amount",
    "real_gross_amount",
    "grossAmount",
    "value",
    "transaction_amount",
    "transactionAmount",
    "total",
  ];
  for (const key of keys) {
    if (tx[key] !== undefined && tx[key] !== null) {
      const value = normalizeAmount(tx[key], minorUnits);
      if (value !== null) return value;
    }
  }
  return null;
}

function txId(tx: Record<string, unknown>): string {
  return normalizeText(
    tx.id ?? tx.transaction_id ?? tx.transactionId ?? tx.order_id ?? tx.orderId ?? tx.reference_id ?? tx.referenceId
  );
}

function txTimeMs(tx: Record<string, unknown>): number | null {
  const keys = [
    "transaction_time",
    "transactionTime",
    "transaction_date",
    "transactionDate",
    "transacted_at",
    "transactedAt",
    "paid_at",
    "paidAt",
    "settled_at",
    "settledAt",
    "settlement_time",
    "settlementTime",
    "created_at",
    "createdAt",
    "updated_at",
    "updatedAt",
    "timestamp",
  ];
  for (const key of keys) {
    const raw = tx[key];
    if (raw === undefined || raw === null) continue;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return raw > 1_000_000_000_000 ? raw : raw * 1000;
    }
    const text = normalizeText(raw);
    if (!text) continue;
    const parsed = Date.parse(text);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

export function normalizeTx(tx: Record<string, unknown>, minorUnits = false): MerchantTx {
  return {
    id: txId(tx),
    status: normalizeText(
      tx.status ?? tx.transaction_status ?? tx.transactionStatus ?? tx.payment_status
    ).toUpperCase(),
    amount: pickAmount(tx, minorUnits),
    rawAmount: pickAmount(tx, false),
    timeMs: txTimeMs(tx),
    merchantId: normalizeText(tx.merchant_id ?? tx.merchantId ?? tx.merchantID),
    raw: tx,
  };
}

export function extractTransactions(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
  }
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ["transactions", "data", "items", "result", "records"]) {
    const value = obj[key];
    if (Array.isArray(value)) {
      return value.filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
    }
    if (value && typeof value === "object") {
      const nested = extractTransactions(value);
      if (nested.length) return nested;
    }
  }
  for (const value of Object.values(obj)) {
    if (Array.isArray(value)) {
      const nested = value.filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
      if (nested.length) return nested;
    } else if (value && typeof value === "object") {
      const nested = extractTransactions(value);
      if (nested.length) return nested;
    }
  }
  return [];
}

export interface MatchInput {
  expectedTotal: number;
  createdAfter: number;
  usedTxIds: Set<string>;
  minorUnits?: boolean;
}

export function findMatchingTransaction(
  transactions: Record<string, unknown>[],
  { expectedTotal, createdAfter, usedTxIds, minorUnits = false }: MatchInput
): MerchantTx | null {
  let best: MerchantTx | null = null;
  let bestTime = -Infinity;

  for (const raw of transactions) {
    const tx = normalizeTx(raw, minorUnits);
    if (!SUCCESS_STATUSES.has(tx.status)) continue;

    const amountMatches =
      (tx.amount !== null && tx.amount === expectedTotal) ||
      (tx.rawAmount !== null && tx.rawAmount === expectedTotal) ||
      (tx.rawAmount !== null && tx.rawAmount === expectedTotal * 100) ||
      (tx.rawAmount !== null &&
        tx.rawAmount % 100 === 0 &&
        Math.round(tx.rawAmount / 100) === expectedTotal);

    if (!amountMatches) continue;
    if (tx.id && usedTxIds.has(tx.id)) continue;
    if (tx.timeMs !== null && tx.timeMs < createdAfter - TIME_BUFFER_MS) continue;

    const time = tx.timeMs ?? createdAfter;
    if (time >= bestTime) {
      best = tx;
      bestTime = time;
    }
  }

  return best;
}
