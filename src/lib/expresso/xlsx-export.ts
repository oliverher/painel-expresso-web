import * as XLSX from "xlsx";
import { toast } from "sonner";

export type XlsxSheet = {
  name: string;
  rows: Array<Record<string, unknown>>;
  headers?: string[];
};

function slug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function todayTag() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Exporta um ou mais conjuntos de dados como .xlsx (Microsoft Excel).
 * Retorna true em sucesso, false se não havia dados.
 */
export function exportToXlsx(opts: {
  baseName: string;
  sheets: XlsxSheet[];
  successMessage?: string;
}): boolean {
  const nonEmpty = opts.sheets.filter((s) => (s.rows?.length ?? 0) > 0);
  if (!nonEmpty.length) {
    toast.error("Não há dados disponíveis para exportação com os filtros selecionados.");
    return false;
  }
  const wb = XLSX.utils.book_new();
  for (const s of nonEmpty) {
    const ws = s.headers
      ? XLSX.utils.json_to_sheet(s.rows, { header: s.headers })
      : XLSX.utils.json_to_sheet(s.rows);
    const safeName = s.name.replace(/[\\/?*\[\]:]/g, " ").slice(0, 31) || "Dados";
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }
  const filename = `${slug(opts.baseName)}_${todayTag()}.xlsx`;
  const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  const blob = new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast.success(opts.successMessage ?? `Exportação concluída: ${filename}`);
  return true;
}
