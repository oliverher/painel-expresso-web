/**
 * Monta a planilha consolidada de um mês (formato lido pelo parser) a partir das
 * 4 exportações "Bruto" do mês: Vapt Vupt, Balcão, Portal Web e Canais Digitais.
 *
 * Uso:
 *   npm run compose:month -- <saida.xlsx> <bruto-vaptvupt.xlsx> <bruto-balcao.xlsx> <bruto-portal.xlsx> <bruto-canais-digitais.xlsx>
 *
 * Exemplo:
 *   npm run compose:month -- data-src/painel-dez2026.xlsx "Bruto - Vapt Vupt - dezembro 2026.xlsx" ...
 *
 * As abas recebem os nomes que o parser reconhece (Vapt Vupt, Balcão, Portal Expresso,
 * Canais Digitais); o conteúdo das células não é alterado.
 */
import { readFileSync } from "node:fs";
import * as XLSX from "xlsx";

const [out, vapt, balcao, portal, digitais] = process.argv.slice(2);
if (!out || !vapt || !balcao || !portal || !digitais) {
  console.error("Uso: compose:month <saida.xlsx> <vapt> <balcao> <portal> <canais-digitais>");
  process.exit(1);
}

const wbOut = XLSX.utils.book_new();
const add = (file: string, name: string) => {
  const wb = XLSX.read(readFileSync(file), { type: "buffer", cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.decode_range(ws["!ref"] ?? "A1").e.r;
  console.log(`${name}: ${rows} linhas de dados (${file})`);
  XLSX.utils.book_append_sheet(wbOut, ws, name);
};
add(vapt, "Vapt Vupt");
add(balcao, "Balcão");
add(digitais, "Canais Digitais");
add(portal, "Portal Expresso");
XLSX.writeFile(wbOut, out, { cellDates: true, compression: true });
console.log(`Gerado: ${out}`);
