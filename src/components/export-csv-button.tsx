"use client";

import { secondaryButton } from "@/lib/ui";
import { downloadCsv } from "@/lib/csv";

export default function ExportCsvButton({
  filename,
  csv,
  label = "Export CSV",
}: {
  filename: string;
  csv: string;
  label?: string;
}) {
  return (
    <button onClick={() => downloadCsv(filename, csv)} className={secondaryButton}>
      {label}
    </button>
  );
}
