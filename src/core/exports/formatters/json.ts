import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import type { Transaction } from '@/core/domain/transaction';
import type { PromptIntent } from '@/core/ai/prompts';
import { buildPrompts } from '@/core/exports/prompt-builders';
import { estimateTokens } from '@/core/ai/token-budget';

/**
 * Canonical JSON export. Field order matches docs/exports/JSON_SCHEMA.md exactly.
 * Modern V8 preserves insertion order for string keys → JSON.stringify is deterministic.
 * Snapshot tests assert byte-equal output.
 *
 * Numbers stay in MINOR units (integers). Consumers divide by 100 when displaying.
 */

export type JsonOptions = {
  intent: PromptIntent;
};

export function formatJson(bundle: AnalysisBundle, options: JsonOptions): { content: string; tokenEstimate: number } {
  const m = bundle.current.metrics;
  const p = bundle.prior?.metrics ?? null;

  const out = {
    schemaVersion: bundle.meta.schemaVersion,
    generatedAt: bundle.meta.generatedAt,
    range: {
      start: bundle.range.start,
      end: bundle.range.end,
      label: `${bundle.range.start.slice(0, 10)} → ${bundle.range.end.slice(0, 10)}`,
    },
    metadata: {
      currency: bundle.meta.currency,
      timezone: bundle.meta.timezone,
      transactionCount: bundle.meta.transactionCount,
      sourceHash: bundle.meta.sourceHash,
    },
    metrics: {
      dailyBurn: m.dailyBurn,
      monthlyBurn: m.monthlyBurn,
      totalSpend: m.totalSpend,
      income: m.income,
      runwayMonths: finiteOrNull(m.runwayMonths),
      savingsRate: m.savingsRate,
      discretionaryRatio: m.discretionaryRatio,
      mandatoryRatio: m.mandatoryRatio,
      recurringRatio: m.recurringRatio,
      priorPeriod: p
        ? {
            dailyBurn: p.dailyBurn,
            monthlyBurn: p.monthlyBurn,
            totalSpend: p.totalSpend,
            income: p.income,
            runwayMonths: finiteOrNull(p.runwayMonths),
            savingsRate: p.savingsRate,
            discretionaryRatio: p.discretionaryRatio,
            mandatoryRatio: p.mandatoryRatio,
            recurringRatio: p.recurringRatio,
          }
        : null,
    },
    accounts: bundle.accountsSnapshot.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
      balance: a.balance,
      deltaThisPeriod: a.deltaInRange,
    })),
    categories: bundle.current.categoryBreakdown.map((c) => ({
      id: c.categoryId,
      name: c.name,
      nature: c.nature,
      total: c.total,
      percentOfSpend: c.percentOfSpend,
    })),
    topTransactions: bundle.current.topTransactions.map((t) => stripTransaction(t, bundle.tagsByTransactionId)),
    cashflow: {
      unit: bundle.current.cashflow.unit,
      points: bundle.current.cashflow.points,
    },
    recurring: bundle.recurring.map((r) => ({
      ruleId: r.ruleId,
      label: r.label,
      cadence: r.cadence,
      dayOfMonth: r.dayOfMonth,
      dayOfWeek: r.dayOfWeek,
      amount: r.amount,
      currency: r.currency,
      monthlyEquivalent: r.monthlyEquivalent,
      expectedInRange: r.expectedInRange,
      hits: r.hits,
      periodTotal: r.periodTotal,
      variance: r.variance,
      pausedAt: r.pausedAt,
    })),
    anomalies: bundle.anomalies.map((a) => ({
      transactionId: a.transactionId,
      date: a.date,
      amount: a.amount,
      currency: a.currency,
      category: a.category,
      note: a.note,
      reason: a.reason,
      detail: a.detail,
    })),
    behavioral: [], // Phase 3
    transactions: bundle.rawTransactions.map((t) => stripTransaction(t, bundle.tagsByTransactionId)),
    prompts: buildPrompts(bundle, options.intent).map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      version: p.version,
    })),
  };

  const content = JSON.stringify(out, null, 2);
  return { content, tokenEstimate: estimateTokens(content) };
}

function finiteOrNull(n: number | null): number | null {
  if (n === null) return null;
  if (!Number.isFinite(n)) return null;
  return n;
}

/**
 * Strip transaction down to the JSON schema's canonical key order. Adds tag
 * names (no internal ids) if provided.
 */
function stripTransaction(t: Transaction, tagsByTransactionId: Record<string, string[]>) {
  return {
    id: t.id,
    kind: t.kind,
    amount: t.amount,
    currency: t.currency,
    accountId: t.accountId,
    toAccountId: t.toAccountId,
    categoryId: t.categoryId,
    paymentMethod: t.paymentMethod,
    note: t.note,
    location: t.location,
    occurredAt: t.occurredAt,
    timezone: t.timezone,
    sourceRuleId: t.sourceRuleId,
    tags: tagsByTransactionId[t.id] ?? [],
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}
