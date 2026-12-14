import { useState } from "react";
import { Calculator, ChevronDown, ChevronRight } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import type { QuestionAnsweringResult } from "../../types/api.ts";

interface FinancialGroundingPanelProps {
  verifiedCalculations: QuestionAnsweringResult["verifiedCalculations"];
  numericalGrounding: QuestionAnsweringResult["numericalGrounding"];
  verificationErrors: string[];
}

export function FinancialGroundingPanel({
  verifiedCalculations,
  numericalGrounding,
  verificationErrors,
}: FinancialGroundingPanelProps) {
  const [expanded, setExpanded] = useState(
    verifiedCalculations.length > 0 ||
      numericalGrounding.ungroundedFigures.length > 0
  );

  const hasContent =
    verifiedCalculations.length > 0 ||
    numericalGrounding.directFigures.length > 0 ||
    numericalGrounding.derivedFigures.length > 0 ||
    numericalGrounding.ungroundedFigures.length > 0 ||
    verificationErrors.length > 0;

  if (!hasContent) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/60">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100/70"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Calculator className="h-3.5 w-3.5 text-slate-500" />
          <span>Financial Grounding &amp; Calculations</span>
          <span className="text-slate-400">
            ({verifiedCalculations.length} calc ·{" "}
            {numericalGrounding.directFigures.length} direct ·{" "}
            {numericalGrounding.derivedFigures.length} derived ·{" "}
            {numericalGrounding.ungroundedFigures.length} ungrounded)
          </span>
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {expanded ? (
        <div className="space-y-3 border-t border-slate-200 bg-white p-3.5 text-xs">
          {/* Numerical Grounding Categories */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="font-semibold text-slate-600">
                Direct Values ({numericalGrounding.directFigures.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {numericalGrounding.directFigures.length === 0 ? (
                  <span className="text-slate-400">None</span>
                ) : (
                  numericalGrounding.directFigures.map((fig) => (
                    <StatusBadge key={fig} label={fig} tone="success" />
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-600">
                Derived Values ({numericalGrounding.derivedFigures.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {numericalGrounding.derivedFigures.length === 0 ? (
                  <span className="text-slate-400">None</span>
                ) : (
                  numericalGrounding.derivedFigures.map((fig) => (
                    <StatusBadge key={fig} label={fig} tone="info" />
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="font-semibold text-slate-600">
                Ungrounded Values ({numericalGrounding.ungroundedFigures.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {numericalGrounding.ungroundedFigures.length === 0 ? (
                  <span className="text-slate-400">None</span>
                ) : (
                  numericalGrounding.ungroundedFigures.map((fig) => (
                    <StatusBadge key={fig} label={fig} tone="danger" />
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Deterministic Verified Calculations */}
          {verifiedCalculations.length > 0 ? (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="font-semibold text-slate-700">
                Verified Deterministic Calculations
              </div>
              {verifiedCalculations.map((calc, idx) => (
                <div
                  key={`${calc.label}-${idx}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-slate-900">
                      {calc.label}{" "}
                      <span className="font-mono text-[11px] text-slate-500">
                        ({calc.operation})
                      </span>
                    </div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-emerald-700">
                      {calc.formattedResult}
                    </div>
                  </div>
                  {(calc.period || calc.entity || calc.sourceIds.length > 0) ? (
                    <div className="mt-1 text-[11px] text-slate-500">
                      {calc.entity ? `Entity: ${calc.entity} · ` : ""}
                      {calc.period ? `Period: ${calc.period} · ` : ""}
                      Sources: {calc.sourceIds.join(", ")}
                    </div>
                  ) : null}

                  <ul className="mt-2 space-y-1 border-t border-slate-200 pt-2">
                    {calc.operands.map((op, opIdx) => (
                      <li
                        key={opIdx}
                        className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600"
                      >
                        <span>
                          <span className="font-mono font-semibold text-slate-800">
                            [{op.sourceId}]
                          </span>{" "}
                          {op.rowLabel} ({op.columnLabel})
                        </span>
                        <span className="font-mono tabular-nums font-medium text-slate-900">
                          {op.rawSourceValue}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}

          {/* Verification Errors */}
          {verificationErrors.length > 0 ? (
            <div className="space-y-1 border-t border-slate-100 pt-3">
              <div className="font-semibold text-rose-700">
                Verification Warnings / Errors
              </div>
              <ul className="list-disc space-y-0.5 pl-4 text-rose-700">
                {verificationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
