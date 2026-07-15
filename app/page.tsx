"use client";

// Tela GPS (PRD §9, Tela 1): ao abrir, uma coisa — o que fazer agora.
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUsuario } from "./usuario";
import { ProximoMovimento } from "./components/ProximoMovimento";
import { infoPrazo } from "@/lib/prazo";

const CORES = {
  verde: "text-green-700",
  amarelo: "text-yellow-600",
  vermelho: "text-red-600",
};

// Saudação com hora do dia (Experience OS, Sprint 1): o sistema fala como
// uma pessoa falaria, sem depender de conversa para funcionar.
function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 5) return "Boa noite";
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

export default function Inicio() {
  const { usuario } = useUsuario();
  const dados = useQuery(api.entregas.minhas);
  const ehGestor = usuario?.papel === "gestor" || usuario?.papel === "admin";
  // Só o gestor precisa saber se a operação já foi montada — é daqui que sai
  // o Próximo Movimento (PRD §3.9) enquanto não há entregas com ele.
  const fluxos = useQuery(api.fluxos.listar, ehGestor ? {} : "skip");
  const clientes = useQuery(api.clientes.listar, ehGestor ? {} : "skip");
  const equipe = useQuery(api.usuarios.listar, ehGestor ? {} : "skip");

  if (!usuario || !dados) {
    return <p className="text-neutral-400">Carregando…</p>;
  }

  const [proxima, ...restantes] = dados.entregas;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">
        {saudacao()}, {usuario.nome.split(" ")[0]}.
      </h1>

      {proxima ? (
        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Sua próxima entrega
          </p>
          <div className="rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
            <p className="text-lg font-semibold">{proxima.etapaNome}</p>
            <p className="text-sm text-neutral-600">Cliente: {proxima.clienteNome}</p>
            <p className={`mt-2 text-sm font-medium ${CORES[infoPrazo(proxima.prazoEm).cor]}`}>
              {infoPrazoTexto(proxima.prazoEm)}
            </p>
            <Link
              href={`/entrega/${proxima._id}`}
              className="mt-4 block rounded bg-black py-3 text-center font-semibold text-white hover:bg-neutral-800"
            >
              ABRIR ENTREGA
            </Link>
          </div>
        </section>
      ) : (
        // Princípio da Continuidade (PRD §3.9): sem entrega aberta, a tela
        // mostra o Próximo Movimento — a próxima ação natural, derivada do
        // estado do sistema. Nunca existe vazio; sempre existe continuidade.
        <MovimentoDoGestor
          ehGestor={ehGestor}
          fluxos={fluxos}
          clientes={clientes}
          equipe={equipe}
        />
      )}

      <section className="flex gap-6 text-sm text-neutral-600">
        <span>
          Hoje <b className="text-black">{dados.contadores.hoje}</b>
        </span>
        <span>
          Semana <b className="text-black">{dados.contadores.semana}</b>
        </span>
        <span>
          Atrasado{" "}
          <b className={dados.contadores.atrasadas > 0 ? "text-red-600" : "text-black"}>
            {dados.contadores.atrasadas}
          </b>
        </span>
      </section>

      {restantes.length > 0 && (
        <section>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            A seguir
          </p>
          <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
            {restantes.map((e) => (
              <li key={e._id}>
                <Link
                  href={`/entrega/${e._id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50"
                >
                  <span className="text-sm">
                    {e.etapaNome} <span className="text-neutral-400">· {e.clienteNome}</span>
                  </span>
                  <span className={`text-xs font-medium ${CORES[infoPrazo(e.prazoEm).cor]}`}>
                    {infoPrazoTexto(e.prazoEm)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function infoPrazoTexto(prazoEm: number) {
  const info = infoPrazo(prazoEm);
  return `${info.emoji} ${info.texto}`;
}

// A cadeia de movimentos do gestor até a operação rodar: método → primeira
// etapa → equipe → primeiro projeto. Depois disso, o GPS assume (a próxima
// entrega É o próximo movimento). Tudo derivado do estado — zero IA.
function MovimentoDoGestor({
  ehGestor,
  fluxos,
  clientes,
  equipe,
}: {
  ehGestor: boolean;
  fluxos: ReturnType<typeof useQuery<typeof api.fluxos.listar>>;
  clientes: ReturnType<typeof useQuery<typeof api.clientes.listar>>;
  equipe: ReturnType<typeof useQuery<typeof api.usuarios.listar>>;
}) {
  if (ehGestor && fluxos && clientes && equipe) {
    const ativos = fluxos.filter((f) => f.ativo);
    const temEtapas = ativos.some((f) => f.etapas.length > 0);

    if (ativos.length === 0) {
      return (
        <ProximoMovimento
          titulo="Coloque sua operação para funcionar."
          descricao="Você conta como sua empresa trabalha, o sistema assume a condução. Menos de 5 minutos."
          acao="COMEÇAR"
          href="/comecar"
        />
      );
    }
    if (!temEtapas) {
      return (
        <ProximoMovimento
          titulo="Defina a primeira etapa do seu método."
          descricao="Isso leva aproximadamente 2 minutos: a linha de chegada, o caminho e quem executa."
          acao="ADICIONAR PRIMEIRA ETAPA"
          href="/fluxos"
        />
      );
    }
    if (equipe.length === 1 && clientes.length === 0) {
      return (
        <ProximoMovimento
          titulo="Convide sua equipe."
          descricao="Compartilhe o código da empresa — cada pessoa entra sozinha e já recebe as entregas do próprio papel."
          acao="CONVIDAR EQUIPE"
          href="/pessoas"
        />
      );
    }
    if (clientes.length === 0) {
      return (
        <ProximoMovimento
          titulo="Crie seu primeiro projeto."
          descricao="A partir daí o sistema conduz sozinho: cria a primeira entrega, escolhe o responsável e calcula o prazo."
          acao="INICIAR PRIMEIRO PROJETO"
          href="/clientes"
        />
      );
    }
  }

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-8 text-center">
      <p className="text-lg font-medium text-green-700">Tudo em dia. ✓</p>
      <p className="mt-1 text-sm text-neutral-500">
        Quando uma etapa for entregue para você, ela aparece aqui na hora — ninguém precisa te
        avisar.
      </p>
    </div>
  );
}
