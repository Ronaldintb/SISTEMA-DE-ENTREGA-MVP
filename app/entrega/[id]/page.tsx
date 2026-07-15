"use client";

// Tela da Entrega (PRD §9, Tela 2): somente os 6 campos. Máx. 3 ações.
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useUsuario } from "../../usuario";
import { PainelHermes } from "../../components/Hermes";
import { infoPrazo, dataCurta } from "@/lib/prazo";

const CORES = {
  verde: "text-green-700",
  amarelo: "text-yellow-600",
  vermelho: "text-red-600",
};

export default function TelaEntrega() {
  const params = useParams<{ id: string }>();
  const entregaId = params.id as Id<"entregas">;
  const router = useRouter();
  const { usuario } = useUsuario();

  const dados = useQuery(api.entregas.detalhe, { entregaId });
  const abrir = useMutation(api.entregas.abrir);
  const comentar = useMutation(api.entregas.comentar);
  const sugerir = useMutation(api.sugestoes.criar);

  const [registrando, setRegistrando] = useState(false);
  const [textoRegistro, setTextoRegistro] = useState("");
  // Níveis de registro (PRD §2): cada um tem um propósito. Sem "comentário".
  const [nivel, setNivel] = useState<"observacao" | "decisao" | "sugestao">("observacao");
  const [concluindo, setConcluindo] = useState(false);
  const [avisoSugestao, setAvisoSugestao] = useState(false);

  // Abrir a entrega marca o início da execução (auditado)
  useEffect(() => {
    if (dados?.entrega.status === "aguardando" && usuario?._id === dados.entrega.responsavelId) {
      abrir({ entregaId });
    }
  }, [dados?.entrega.status, usuario?._id, entregaId, abrir, dados?.entrega.responsavelId]);

  if (!dados || !usuario) return <p className="text-neutral-400">Carregando…</p>;

  const { entrega, etapa } = dados;
  // Gestor pode intervir em qualquer entrega (registrado na auditoria)
  const souResponsavel = usuario._id === entrega.responsavelId || usuario.papel === "gestor";
  const concluida = entrega.status === "concluida";
  const prazo = infoPrazo(entrega.prazoEm);

  const enviarRegistro = async () => {
    if (!textoRegistro.trim()) return;
    if (nivel === "sugestao") {
      await sugerir({ entregaId, texto: textoRegistro });
      setAvisoSugestao(true);
      setTimeout(() => setAvisoSugestao(false), 4000);
    } else {
      await comentar({
        entregaId,
        texto: textoRegistro,
        tipo: nivel === "decisao" ? "decisao" : undefined,
      });
    }
    setTextoRegistro("");
    setNivel("observacao");
    setRegistrando(false);
  };

  const decisoes = dados.comentarios.filter((c) => c.tipo === "decisao");
  const comentariosLivres = dados.comentarios.filter((c) => c.tipo !== "decisao");

  return (
    <div className="space-y-6">
      <div>
        <button onClick={() => router.push("/")} className="text-sm text-neutral-500 hover:text-black">
          ← Voltar
        </button>
        <h1 className="mt-1 text-xl font-semibold">{etapa?.nome}</h1>
        <p className="text-sm text-neutral-500">
          {concluida ? (
            <span className="font-medium text-green-700">🟢 Concluída em {dataCurta(entrega.concluidaEm!)}</span>
          ) : (
            <span className={`font-medium ${CORES[prazo.cor]}`}>
              {prazo.emoji} {prazo.texto}
            </span>
          )}{" "}
          · {dados.fluxoNome}, etapa {dados.etapaOrdem}/{dados.totalEtapas} · Cliente:{" "}
          {dados.clienteNome} · Responsável: {dados.responsavelNome}
        </p>
      </div>

      {/* A linha de chegada vem primeiro (PRD §2): o executor entende onde
          precisa chegar antes de aprender o caminho. */}
      {etapa?.resultadoEsperado ? (
        <Campo titulo="Resultado esperado">
          <p className="font-medium">{etapa.resultadoEsperado}</p>
          <p className="mt-2 border-l-2 border-neutral-300 pl-3 text-neutral-600">
            <b>Objetivo:</b> {etapa.objetivo}
          </p>
        </Campo>
      ) : (
        <Campo titulo="Objetivo">
          <p>{etapa?.objetivo}</p>
        </Campo>
      )}

      <Campo titulo="Como chegar">
        <p className="whitespace-pre-line">{etapa?.comoFazer}</p>
      </Campo>

      <Campo titulo="Contexto">
        <p className="whitespace-pre-line">{entrega.contexto}</p>
      </Campo>

      <CampoArquivos
        arquivos={dados.arquivos}
        processoId={entrega.processoId}
        entregaId={entregaId}
        podeEnviar={!concluida && souResponsavel}
      />

      {dados.conhecimentos.length > 0 && (
        <Campo titulo={`Conhecimento interno relacionado (${dados.conhecimentos.length})`}>
          <ul className="space-y-2">
            {dados.conhecimentos.map((k) => (
              <li key={k._id}>
                <details>
                  <summary className="cursor-pointer font-medium">💡 {k.titulo}</summary>
                  <p className="mt-1 whitespace-pre-line pl-5 text-neutral-700">{k.conteudo}</p>
                </details>
              </li>
            ))}
          </ul>
        </Campo>
      )}

      {decisoes.length > 0 && (
        <Campo titulo="Decisões">
          <ul className="space-y-2">
            {decisoes.map((c) => (
              <li key={c._id} className="border-l-4 border-black pl-3">
                📌 {c.texto}
                <span className="block text-xs text-neutral-500">
                  {c.autorNome} · {dataCurta(c._creationTime)}
                </span>
              </li>
            ))}
          </ul>
        </Campo>
      )}

      {comentariosLivres.length > 0 && (
        <Campo titulo="Observações">
          <ul className="space-y-2">
            {comentariosLivres.map((c) => (
              <li key={c._id}>
                <b>{c.autorNome}:</b> {c.texto}{" "}
                <span className="text-xs text-neutral-400">{dataCurta(c._creationTime)}</span>
              </li>
            ))}
          </ul>
        </Campo>
      )}

      {avisoSugestao && (
        <p className="rounded border border-green-700 bg-green-50 p-2 text-sm text-green-700">
          Sugestão registrada. Ela fica pendente junto ao método, aguardando o gestor.
        </p>
      )}

      {concluida && entrega.respostasConclusao && (
        <Campo titulo="Registro de conclusão">
          <p><b>O que foi feito:</b> {entrega.respostasConclusao.oQueFiz}</p>
          <p><b>Problemas:</b> {entrega.respostasConclusao.problemas}</p>
          <p><b>Recomendações:</b> {entrega.respostasConclusao.recomendacoes}</p>
        </Campo>
      )}

      {!concluida && souResponsavel && (
        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setRegistrando(!registrando)}
            className="flex-1 rounded border border-neutral-300 bg-white py-3 font-medium hover:bg-neutral-50"
          >
            REGISTRAR
          </button>
          <button
            onClick={() => setConcluindo(true)}
            className="flex-1 rounded bg-green-700 py-3 font-semibold text-white hover:bg-green-800"
          >
            ✓ CONCLUIR
          </button>
        </div>
      )}

      {registrando && (
        <div className="space-y-2">
          <div className="flex gap-1 text-sm">
            {(
              [
                ["observacao", "Observação"],
                ["decisao", "📌 Decisão"],
                ["sugestao", "⚙️ Sugestão de melhoria"],
              ] as const
            ).map(([valor, rotulo]) => (
              <button
                key={valor}
                onClick={() => setNivel(valor)}
                className={`rounded px-3 py-1.5 font-medium ${
                  nivel === valor
                    ? "bg-black text-white"
                    : "border border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <textarea
            value={textoRegistro}
            onChange={(e) => setTextoRegistro(e.target.value)}
            rows={3}
            className="w-full rounded border border-neutral-300 p-3 text-sm"
            placeholder={
              nivel === "decisao"
                ? "Qual decisão foi tomada e por quê? Ex: cliente pediu azul, optamos por verde porque…"
                : nivel === "sugestao"
                  ? "Como o método deveria melhorar? Ex: antes do deploy, sempre validar o DNS. Vai pendente para o gestor."
                  : "Algo rápido vinculado a esta entrega. Ex: cliente enviou logo novo."
            }
          />
          <div className="flex justify-end">
            <button
              onClick={enviarRegistro}
              className="rounded bg-black px-4 py-2 text-sm font-medium text-white"
            >
              Enviar
            </button>
          </div>
        </div>
      )}

      {/* Painel Hermes (fase 2): lateral fixa em telas largas, seção ao fim
          no restante. Contextual à entrega aberta — nunca um chat paralelo. */}
      <PainelHermes entregaId={entregaId} />

      {concluindo && etapa && (
        <ModalConclusao
          entregaId={entregaId}
          camposObrigatorios={etapa.camposObrigatorios}
          aoFechar={() => setConcluindo(false)}
          aoConcluir={() => router.push("/")}
        />
      )}
    </div>
  );
}

function CampoArquivos({
  arquivos,
  processoId,
  entregaId,
  podeEnviar,
}: {
  arquivos: { _id: string; nome: string; url: string | null }[];
  processoId: Id<"processos">;
  entregaId: Id<"entregas">;
  podeEnviar: boolean;
}) {
  const gerarUrlUpload = useMutation(api.arquivos.gerarUrlUpload);
  const registrar = useMutation(api.arquivos.registrar);
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const enviarArquivo = async (arquivo: File) => {
    setErro("");
    setEnviando(true);
    try {
      const uploadUrl = await gerarUrlUpload();
      const resposta = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": arquivo.type || "application/octet-stream" },
        body: arquivo,
      });
      const { storageId } = await resposta.json();
      await registrar({ processoId, entregaId, nome: arquivo.name, storageId });
    } catch {
      setErro("Falha ao enviar o arquivo. Tente novamente.");
    } finally {
      setEnviando(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Campo titulo={`Arquivos (${arquivos.length})`}>
      {arquivos.length === 0 && !podeEnviar && (
        <p className="text-neutral-400">Nenhum arquivo anexado.</p>
      )}
      {arquivos.length > 0 && (
        <ul className="space-y-1">
          {arquivos.map((a) => (
            <li key={a._id}>
              {a.url ? (
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline"
                >
                  📎 {a.nome}
                </a>
              ) : (
                <span>📎 {a.nome}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {podeEnviar && (
        <div className={arquivos.length > 0 ? "mt-2" : ""}>
          <input
            ref={inputRef}
            type="file"
            onChange={(e) => e.target.files?.[0] && enviarArquivo(e.target.files[0])}
            disabled={enviando}
            className="text-xs"
          />
          {enviando && <p className="mt-1 text-xs text-neutral-400">Enviando…</p>}
          {erro && <p className="mt-1 text-xs text-red-600">{erro}</p>}
        </div>
      )}
    </Campo>
  );
}

function Campo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">
        {titulo}
      </p>
      <div className="text-sm leading-relaxed">{children}</div>
    </section>
  );
}

// Modal de conclusão (PRD §9, Tela 3): checklist obrigatório + 3 perguntas.
function ModalConclusao({
  entregaId,
  camposObrigatorios,
  aoFechar,
  aoConcluir,
}: {
  entregaId: Id<"entregas">;
  camposObrigatorios: string[];
  aoFechar: () => void;
  aoConcluir: () => void;
}) {
  const concluir = useMutation(api.entregas.concluir);
  const [confirmados, setConfirmados] = useState<string[]>([]);
  const [oQueFiz, setOQueFiz] = useState("");
  const [problemas, setProblemas] = useState("");
  const [recomendacoes, setRecomendacoes] = useState("");
  const [aprendizado, setAprendizado] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const alternar = (campo: string) =>
    setConfirmados((atual) =>
      atual.includes(campo) ? atual.filter((c) => c !== campo) : [...atual, campo]
    );

  const confirmar = async () => {
    setErro("");
    setEnviando(true);
    try {
      await concluir({
        entregaId,
        oQueFiz,
        problemas,
        recomendacoes,
        camposConfirmados: confirmados,
        aprendizado: aprendizado.trim() || undefined,
      });
      aoConcluir();
    } catch (e) {
      setErro(e instanceof ConvexError ? (e.data as string) : "Erro ao concluir");
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-lg bg-white p-6">
        <h2 className="text-lg font-semibold">Concluir entrega</h2>

        {camposObrigatorios.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Confirme antes de concluir
            </p>
            {camposObrigatorios.map((campo) => (
              <label key={campo} className="flex items-center gap-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={confirmados.includes(campo)}
                  onChange={() => alternar(campo)}
                  className="h-4 w-4"
                />
                {campo}
              </label>
            ))}
          </div>
        )}

        <Pergunta rotulo="O que você fez?" valor={oQueFiz} aoMudar={setOQueFiz} />
        <Pergunta rotulo="Algum problema?" valor={problemas} aoMudar={setProblemas} />
        <Pergunta rotulo="Alguma recomendação?" valor={recomendacoes} aoMudar={setRecomendacoes} />
        <Pergunta
          rotulo="💡 Aprendeu algo que a empresa deve guardar? (opcional)"
          valor={aprendizado}
          aoMudar={setAprendizado}
        />

        {erro && (
          <p className="rounded border border-red-600 bg-red-50 p-2 text-sm text-red-600">{erro}</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={aoFechar}
            className="flex-1 rounded border border-neutral-300 py-2.5 text-sm font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={confirmar}
            disabled={enviando}
            className="flex-1 rounded bg-green-700 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {enviando ? "Enviando…" : "CONFIRMAR ENTREGA"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pergunta({
  rotulo,
  valor,
  aoMudar,
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{rotulo}</label>
      <textarea
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        rows={2}
        className="w-full rounded border border-neutral-300 p-2 text-sm"
      />
    </div>
  );
}
