// Listas canônicas das unidades Vapt Vupt e Balcão (planilha "Unidades Vapt Vupt e Balcão").
import type { Channel } from "./types";

export const UNIDADES_VAPT: string[] = [
  "Admar Otto - Buriti Shopping",
  "Águas Lindas de Goiás",
  "Alexânia",
  "Alvorada do Norte",
  "Anápolis - Anashopping",
  "Anápolis Sul",
  "Anicuns",
  "Aparecida Shopping",
  "Araguaia Shopping",
  "Bela Vista de Goiás",
  "Bom Jesus de Goiás",
  "Buriti Alegre",
  "Caldas Novas",
  "Campinas",
  "Campos Belos",
  "Catalão",
  "Ceres",
  "Cidade de Goiás",
  "Cristalina",
  "Crixás",
  "Formosa",
  "Garavelo",
  "Goianésia",
  "Goianira",
  "Goiatuba",
  "Hidrolândia",
  "Inhumas",
  "Ipameri",
  "Iporá",
  "Itaberaí",
  "Itapaci",
  "Itapuranga",
  "Itauçu",
  "Itumbiara",
  "Jaraguá",
  "Luziânia - Jardim Ingá",
  "Jataí",
  "Jussara",
  "Luziânia",
  "Mangalô",
  "Minaçu",
  "Mineiros",
  "Morrinhos",
  "Mozarlândia",
  "Nerópolis",
  "Novo Gama",
  "Padre Bernardo",
  "Palmeiras de Goiás",
  "Paraúna",
  "Passeio das Águas",
  "Piracanjuba",
  "Pirenópolis",
  "Pires do Rio",
  "Planaltina",
  "Porangatu",
  "Portal Shopping",
  "Posse",
  "Praça Cívica",
  "Praça da Bíblia",
  "Quirinópolis",
  "Rialma",
  "Rio Verde",
  "Rubiataba",
  "Santa Helena de Goiás",
  "Santo Antônio do Descoberto",
  "São Luiz de Montes Belos",
  "São Miguel do Araguaia",
  "Senador Canedo",
  "Shopping Bougainville",
  "Shopping Cerrado",
  "Shopping Cidade Jardim",
  "Trindade",
  "Trindade - Maysa",
  "Valparaíso de Goiás",
  "Vapt Vupt Padrão Detran",
  "Vapt Vupt Padrão Procon",
  "Mara Rosa",
];

export const UNIDADES_BALCAO: string[] = [
  "Abadiânia",
  "Adelândia",
  "Bonópolis",
  "Cachoeira Alta",
  "Caçu",
  "Campos Lindos",
  "Carmo do Rio Verde",
  "Cristianópolis",
  "Divinópolis",
  "Flores de Goiás",
  "Formoso",
  "Gameleira de Goiás",
  "Goianápolis",
  "Indiara",
  "Matrinchã",
  "Monte Alegre de Goiás",
  "Montividiu",
  "Mundo Novo",
  "Niquelândia",
  "Nova América",
  "Nova Crixás",
  "Palminópolis",
  "Porteirão",
  "Rio Quente",
  "Santa Isabel",
  "Santa Rita do Araguaia",
  "Santo Antônio de Goiás",
  "São Luiz do Norte",
  "São Miguel do Passa Quatro",
  "São Patrício",
  "Silvânia",
  "Varjão",
  "Vianópolis",
];

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

// Apelidos explícitos para variações conhecidas no CSV (chave normalizada → nome canônico).
const ALIASES: Record<string, string> = {
  trindademaisa: "Trindade - Maysa",
  trindademaysa: "Trindade - Maysa",
  itapuranga: "Itapuranga",
  itapurangajuniorbento: "Itapuranga",
  admarotto: "Admar Otto - Buriti Shopping",
  admarottoburitishopping: "Admar Otto - Buriti Shopping",
  buritishopping: "Admar Otto - Buriti Shopping",
  luziniajardiminga: "Luziânia - Jardim Ingá",
  luzianiajardiminga: "Luziânia - Jardim Ingá",
  anapolissul: "Anápolis Sul",
  anapolissuljosemiguelhajjar: "Anápolis Sul",
  josemiguelhajjar: "Anápolis Sul",
  anapolisanashopping: "Anápolis - Anashopping",
  anashopping: "Anápolis - Anashopping",
  cidadejardim: "Shopping Cidade Jardim",
  shoppingcidadejardim: "Shopping Cidade Jardim",
  padraodetran: "Vapt Vupt Padrão Detran",
  vaptvuptpadraodetran: "Vapt Vupt Padrão Detran",
  padraoprocon: "Vapt Vupt Padrão Procon",
  vaptvuptpadraoprocon: "Vapt Vupt Padrão Procon",
  saoluisdemontesbelos: "São Luiz de Montes Belos",
  saoluizdemontesbelos: "São Luiz de Montes Belos",
  santaisabel: "Santa Isabel",
  santaizabel: "Santa Isabel",
  montevidiu: "Montividiu",
  montividiu: "Montividiu",
  vaptvuptmararosa: "Mara Rosa",
  mararosa: "Mara Rosa",
  // Bom Jesus de Goiás — variações e erros de digitação encontrados na base
  bomjesusdegoias: "Bom Jesus de Goiás",
  bomjesusdegois: "Bom Jesus de Goiás",
  bomjesusdegoas: "Bom Jesus de Goiás",
  bomjesusgoias: "Bom Jesus de Goiás",
  bomjesus: "Bom Jesus de Goiás",
  vaptvuptbomjesusdegoias: "Bom Jesus de Goiás",
};

function buildIndex(list: string[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const name of list) {
    m.set(norm(name), name);
  }
  return m;
}

const VAPT_INDEX = buildIndex(UNIDADES_VAPT);
const BALCAO_INDEX = buildIndex(UNIDADES_BALCAO);

export function canonicalUnit(channel: Channel, raw: string | undefined): string | undefined {
  if (!raw) return raw;
  const idx = channel === "vapt" ? VAPT_INDEX : channel === "balcao" ? BALCAO_INDEX : null;
  if (!idx) return raw;
  const key = norm(raw);
  if (!key) return raw;
  if (ALIASES[key]) return ALIASES[key];
  if (idx.has(key)) return idx.get(key)!;
  // Casamento estrito: só permite quando a chave indexada é um prefixo
  // do raw seguido de separador (evita colapsar "Trindade Maysa" → "Trindade").
  // Não fazemos prefix-match agressivo para preservar unidades distintas.
  return raw;
}
