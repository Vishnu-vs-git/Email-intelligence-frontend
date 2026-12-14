import { useState } from "react";
import { BarChart3, ImageOff, Image as ImageIcon } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge.tsx";
import { getDocumentAssetUrl } from "../../services/documents.api.ts";
import type {
  ExtractedChartRecord,
  ExtractedImageRecord,
} from "../../types/api.ts";

interface ChartAssetCardProps {
  documentId: string;
  chart: ExtractedChartRecord;
}

export function ChartAssetCard({ documentId, chart }: ChartAssetCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getDocumentAssetUrl(documentId, "chart", chart.chartKey);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="truncate">{chart.title}</span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-400">
            {chart.chartKey}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {chart.confidence !== null ? (
            <StatusBadge
              label={`${chart.confidence.toFixed(1)}% conf`}
              tone="neutral"
            />
          ) : null}
          {chart.needsReview ? (
            <StatusBadge label="Review Recommended" tone="warning" />
          ) : null}
        </div>
      </div>

      <div className="bg-slate-50 p-4">
        {imgFailed ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-4 text-center text-xs text-slate-500">
            <ImageOff className="mb-1.5 h-5 w-5 text-slate-400" />
            <span>Chart asset unavailable on storage ({chart.chartKey})</span>
          </div>
        ) : (
          <img
            src={src}
            alt={chart.title}
            onError={() => setImgFailed(true)}
            className="mx-auto max-h-72 rounded border border-slate-200 bg-white object-contain"
          />
        )}
      </div>

      {chart.rawText ? (
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <div className="font-medium text-slate-700">Visible Chart Text</div>
          <pre className="mt-1 max-h-28 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-slate-600">
            {chart.rawText}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

interface ImageAssetCardProps {
  documentId: string;
  image: ExtractedImageRecord;
}

export function ImageAssetCard({ documentId, image }: ImageAssetCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getDocumentAssetUrl(documentId, "image", image.imageKey);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-1.5 font-mono font-medium text-slate-800">
          <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
          <span>{image.imageKey}</span>
        </div>
        <span className="text-slate-500">
          {image.format.toUpperCase()} · {image.width}×{image.height}
        </span>
      </div>

      <div className="bg-slate-50 p-4">
        {imgFailed ? (
          <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-4 text-center text-xs text-slate-500">
            <ImageOff className="mb-1.5 h-5 w-5 text-slate-400" />
            <span>Image asset unavailable on storage ({image.imageKey})</span>
          </div>
        ) : (
          <img
            src={src}
            alt={`Extracted asset ${image.imageKey}`}
            onError={() => setImgFailed(true)}
            className="mx-auto max-h-64 rounded border border-slate-200 bg-white object-contain"
          />
        )}
      </div>
    </div>
  );
}
