import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Store, Globe, Smartphone, ArrowRight } from "lucide-react";
import logo from "@/assets/goias-secretaria-admin-white.png";
import brasao from "@/assets/goias-brasao-capa.png";
import { Expresso } from "@/components/expresso/Brand";

export const Route = createFileRoute("/capa")({
  head: () => ({
    meta: [
      { title: "Capa · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Capa: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Capa · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Capa: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CapaPage,
});

function CapaPage() {
  return (
    <div className="relative -mx-3 -my-4 h-[calc(100vh-5rem)] overflow-hidden sm:-mx-6 sm:-my-6 lg:-mx-8">
      {/* Fundo esverdeado em camadas */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,oklch(0.30_0.10_150)_0%,oklch(0.42_0.13_148)_45%,oklch(0.55_0.15_145)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,oklch(0.80_0.14_85/0.25),transparent_55%),radial-gradient(circle_at_10%_90%,oklch(0.65_0.18_145/0.35),transparent_50%)]" />
      {/* Padrão sutil */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.06]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      <div className="relative flex h-full flex-col px-6 py-5 text-white sm:px-10 lg:px-14 lg:py-7">
        {/* Brasão institucional no canto superior direito */}
        <img
          src={brasao}
          alt="Brasão do Estado de Goiás"
          className="absolute right-6 top-4 h-16 w-auto drop-shadow-lg sm:right-10 sm:h-20 lg:right-14 lg:h-24"
        />

        {/* Cabeçalho institucional */}
        <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em] text-white/80">
          <span className="h-px w-10 bg-gold" />
          Governo do Estado de Goiás
        </div>

        {/* Bloco principal */}
        <div className="mt-4 max-w-5xl">
          <h1 className="font-display text-3xl font-bold leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
            Avaliação dos serviços públicos
            <br />
            <span className="text-gold">do Estado de Goiás</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
            Painel executivo de monitoramento das avaliações dos cidadãos sobre os canais de
            prestação de serviços do Programa <Expresso />.
          </p>
        </div>

        {/* PORTAL EXPRESSO */}
        <div className="mt-5 inline-flex max-w-2xl flex-col rounded-2xl border border-gold/40 bg-gold/10 p-4 backdrop-blur-sm">
          <div className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            PORTAL <Expresso />
          </div>
          <div className="mt-1 text-xs text-white/85 sm:text-sm">
            Portal único de prestação de serviços do Estado de Goiás.
          </div>
        </div>

        {/* Canais */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              Canais de prestação
            </div>
            <div className="mt-2 font-display text-lg font-bold">Unidades presenciais</div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-sm">
              <Channel icon={Building2} label="Vapt Vupt" />
              <Channel icon={Store} label="Balcão" />
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              Canais de prestação
            </div>
            <div className="mt-2 font-display text-lg font-bold">Canais digitais</div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-sm">
              <Channel icon={Globe} label="Web" />
              <Channel icon={Smartphone} label="App" />
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground shadow-lg transition hover:brightness-110"
          >
            Acessar o painel <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Rodapé com logo (sem texto "Programa EXPRESSO · 2026") */}
        <div className="mt-auto flex items-end justify-end pt-4">
          <img
            src={logo}
            alt="Governo de Goiás · Secretaria de Estado da Administração"
            className="h-10 w-auto opacity-95 drop-shadow-md sm:h-12 lg:h-14"
          />
        </div>
      </div>
    </div>
  );
}

function Channel({ icon: Icon, label }: { icon: typeof Building2; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2">
      <Icon className="h-4 w-4 text-gold" />
      <span className="font-medium">{label}</span>
    </div>
  );
}
