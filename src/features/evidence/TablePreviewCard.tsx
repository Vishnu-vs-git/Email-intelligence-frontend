import { AlertTriangle } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import type { ExtractedTableCell, ExtractedTableRecord } from "../../types/api.ts";

interface CellPresentation {
  kind: "empty" | "missing" | "zero" | "dash" | "value";
  display: string;
}

function classifyTableCellDisplay(
  cell: ExtractedTableCell | undefined
): CellPresentation {
  if (!cell) {
    return { kind: "missing", display: "[MISSING]" };
  }
  if (cell.status === "EMPTY" || cell.text === "[EMPTY]") {
    return { kind: "empty", display: "[EMPTY]" };
  }
  if (
    cell.status === "MISSING" ||
    cell.is_missing ||
    cell.text === null ||
    cell.text === undefined ||
    cell.text === "[MISSING]"
  ) {
    return { kind: "missing", display: "[MISSING]" };
  }

  const trimmed = cell.text.trim();
  if (trimmed === "") {
    return { kind: "empty", display: "[EMPTY]" };
  }
  if (cell.is_dash || trimmed === "-" || trimmed === "—" || trimmed === "--") {
    return { kind: "dash", display: trimmed };
  }
  if (/^[+-]?0(?:\.0+)?$/.test(trimmed)) {
    return { kind: "zero", display: trimmed };
  }
  return { kind: "value", display: cell.text };
}

interface TablePreviewCardProps {
  table: ExtractedTableRecord;
}

export function TablePreviewCard({ table }: TablePreviewCardProps) {
  const isNonFinancial = table.summary?.table_type === "non_financial";
  const columnLabels =
    Array.isArray(table.summary?.column_labels) &&
    table.summary.column_labels.length > 0
      ? table.summary.column_labels
      : Array.from({ length: table.numColumns }, (_, idx) => `Col ${idx + 1}`);

  const colIndexes = Array.from(
    { length: Math.max(1, table.numColumns) },
    (_, idx) => String(idx + 1)
  );

  const hasDescriptionCol = table.rows.some(
    (r) => r.description && r.description.trim().length > 0 && !isNonFinancial
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-800">
              {table.tableKey}
            </span>
            <StatusBadge
              label={isNonFinancial ? "Non-Financial Table" : "Financial Table"}
              tone={isNonFinancial ? "info" : "success"}
            />
            <StatusBadge label={table.extractionMethod} tone="neutral" />
          </div>
          <span className="text-xs text-slate-500">
            {table.rows.length} row(s) · {table.numColumns} column(s)
          </span>
        </div>

        {table.headerLines && table.headerLines.length > 0 ? (
          <div className="mt-2 space-y-0.5 text-xs text-slate-600">
            {table.headerLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        ) : null}
      </div>

      {table.rows.length === 0 ? (
        <div className="px-5 py-6 text-sm text-slate-500">
          No extracted rows present for this table.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-12 px-3 py-2.5 text-center">#</th>
                {hasDescriptionCol ? (
                  <th className="min-w-[200px] px-3 py-2.5">Description</th>
                ) : null}
                <th className="px-3 py-2.5">Notes</th>
                {colIndexes.map((colKey, idx) => (
                  <th key={colKey} className="px-3 py-2.5 text-right">
                    {columnLabels[idx] ?? `Col ${colKey}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.rows.map((row) => {
                const notes = Array.isArray(row.notes) ? row.notes : [];
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 text-center tabular-nums text-slate-400">
                      {row.rowNumber}
                    </td>

                    {hasDescriptionCol ? (
                      <td className="px-3 py-2 font-medium text-slate-800">
                        <div>{row.description}</div>
                        {row.validationStatus !== "VALID" &&
                        row.validationStatus !== "OK" ? (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{row.validationStatus}</span>
                          </span>
                        ) : null}
                      </td>
                    ) : null}

                    <td className="px-3 py-2">
                      {notes.length === 0 ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {notes.map((n, nIdx) => (
                            <span
                              key={nIdx}
                              title={
                                n.needs_review
                                  ? `Needs review (conf: ${n.ocr_confidence ?? "?"}%)`
                                  : undefined
                              }
                              className={`inline-flex rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                                n.needs_review
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : "border-slate-200 bg-slate-100 text-slate-700"
                              }`}
                            >
                              {n.text || n.original_text}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {colIndexes.map((colKey) => {
                      const cell = row.cells?.[colKey];
                      const pres = classifyTableCellDisplay(cell);
                      return (
                        <td
                          key={colKey}
                          className="whitespace-nowrap px-3 py-2 text-right font-mono tabular-nums"
                        >
                          {pres.kind === "empty" ? (
                            <span
                              title="Legitimate empty cell"
                              className="inline-flex rounded border border-dashed border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                            >
                              [EMPTY]
                            </span>
                          ) : pres.kind === "missing" ? (
                            <span
                              title="Missing or unrecovered cell value"
                              className="inline-flex rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                            >
                              [MISSING]
                            </span>
                          ) : pres.kind === "dash" ? (
                            <span
                              title="Dash placeholder"
                              className="text-slate-400"
                            >
                              {pres.display}
                            </span>
                          ) : pres.kind === "zero" ? (
                            <span
                              title="Numeric zero"
                              className="font-semibold text-slate-900"
                            >
                              {pres.display}
                            </span>
                          ) : (
                            <span className="text-slate-900">{pres.display}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
