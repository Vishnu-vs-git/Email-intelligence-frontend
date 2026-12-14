import type { ReactNode } from "react";
import { StatusBadge } from "./StatusBadge.tsx";

interface PlaceholderPageProps {
  title: string;
  subtitle: string;
  phaseBadge: string;
  icon: ReactNode;
  routePath: string;
  plannedCapabilities: string[];
  quickLinks?: ReactNode;
}

export function PlaceholderPage({
  title,
  subtitle,
  phaseBadge,
  icon,
  routePath,
  plannedCapabilities,
  quickLinks,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            {icon}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              <StatusBadge label={phaseBadge} tone="info" />
            </div>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            <p className="mt-2 font-mono text-xs text-slate-400">Route: {routePath}</p>
          </div>
        </div>
        {quickLinks ? <div className="flex flex-wrap gap-2">{quickLinks}</div> : null}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Planned MVP Capabilities
        </h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {plannedCapabilities.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm text-slate-700"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
