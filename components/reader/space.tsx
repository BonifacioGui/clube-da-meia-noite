"use client";
import { Compass } from "lucide-react";
import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  BookOpen,
  Library,
  Users,
  User,
  MoonStar,
  Star,
  RefreshCw,
  ArrowLeft,
  Plus,
  Check,
  Clock,
} from "lucide-react";
import { requireSupabase } from "@/lib/supabase";
import {
  kinds,
  units,
  progressText,
  type Kind,
  type Unit,
} from "@/lib/work-progress";
import { scene, stages, threshold } from "./scene";

type Work = {
  id: string;
  title: string;
  author: string;
  kind: Kind;
  unit: Unit;
  total: number | null;
  pos: number;
  cycle: number;
  state: string;
  favorite: boolean;
};
type Club = {
  id: string;
  title: string;
  mode: string;
  capacity: number;
  goal: number;
  owner: boolean;
  members: { name: string; mine: boolean; score: number }[];
  agreement: null | {
    active: boolean;
    accepted: boolean;
    choices: string[];
    count: number;
  };
  shared: { work: string; aim: string }[];
  matches: { nickname: string; title: string; author: string; aim: string }[];
  messages: {
    spoiler: boolean;
    nickname: string;
    body: string;
    sent: string;
  }[];
  vault: { monday: string; prize: string | null; winners: string }[];
};
type Data = {
  nickname: string;
  bio: string;
  books: Work[];
  clubs: Club[];
  xp: number;
  minutes: number;
  week: string;
  token: string | null;
  tokenClub?: unknown;
  history: {
    title: string;
    day: string;
    minutes: number;
    xp: number;
    unit: Unit;
    pos: number;
    recorded: string;
  }[];
};
const tabs = ["Início", "Estante", "Clubes", "Explorar", "Perfil"];
const icons = [BookOpen, Library, Users, Compass, User];
const modes = ["Competitivo", "Cooperativo", "Híbrido"];
const states = ["Lendo", "Quero ler", "Pausado", "Concluído", "Abandonado"];
const date = (s: string) => s.split("-").reverse().join("/");
const fields = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form));
function Cover({ book: b }: { book: Work }) {
  return (
    <div className={"volume " + b.kind} aria-hidden>
      <MoonStar />
      <strong>{b.title}</strong>
      <small>{b.author}</small>
    </div>
  );
}
function Timer() {
  const [start, setStart] = useState<number>(),
    [elapsed, setElapsed] = useState(0),
    [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!start) return;
    const t = setInterval(
      () => setSeconds(elapsed + Math.floor((Date.now() - start) / 1000)),
      500,
    );
    return () => clearInterval(t);
  }, [start, elapsed]);
  return (
    <>
      <button
        type="button"
        className="plain"
        onClick={() => {
          if (start) {
            setElapsed(seconds);
            setStart(undefined);
          } else setStart(Date.now());
        }}
      >
        <Clock size={16} />
        {start ? "Pausar" : seconds ? "Retomar" : "Cronometrar"} ·{" "}
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </button>
      <label>
        Minutos lidos
        <input
          required
          min="1"
          max="600"
          type="number"
          name="minutes"
          key={Math.floor(seconds / 60)}
          defaultValue={Math.floor(seconds / 60) || ""}
        />
      </label>
    </>
  );
}
function Retreat({ xp }: { xp: number }) {
  const n = threshold.filter((t) => xp >= t).length - 1;
  const [on, set] = useState([true, true, true]);
  return (
    <article>
      <div className="rline">
        <h2>{stages[n]}</h2>
        <span>{n + 1} / 6</span>
      </div>
      <div
        className="roomPic"
        role="img"
        aria-label={stages[n]}
        style={{
          backgroundImage:
            'url("data:image/svg+xml,' +
            encodeURIComponent(
              scene(n, ...(on as [boolean, boolean, boolean])),
            ) +
            '")',
        }}
      />
      <div className="rline">
        {["Luminária", "Gato", "Estrelas"].map(
          (item, i) =>
            (i === 0 || n > i) && (
              <button
                key={item}
                className="plain"
                aria-pressed={on[i]}
                onClick={() => set(on.map((v, j) => (i === j ? !v : v)))}
              >
                {on[i] && <Check size={14} />}
                {item}
              </button>
            ),
        )}
      </div>
      {n < 5 && (
        <p>
          Faltam {threshold[n + 1] - xp} XP para {stages[n + 1]}.
        </p>
      )}
    </article>
  );
}
export function ReaderSpace({
  back,
  logout,
}: {
  back: () => void;
  logout: () => void;
}) {
  const [data, set] = useState<Data>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [msg, say] = useState(""),
    [tab, choose] = useState(0),
    [book, select] = useState(""),
    [room, pick] = useState(""),
    [query, search] = useState(""),
    [hidden, hide] = useState(false);
  const pending = useRef(false);
  async function run(action = "load", payload: Record<string, unknown> = {}) {
    if (pending.current) return false;
    pending.current = true;
    wait(true);
    fail("");
    say("");
    try {
      const { data: res, error: e } = await requireSupabase().rpc(
        "reader_space",
        { action, payload },
      );
      if (e) {
        fail(
          e.code === "PGRST202"
            ? "A estante pessoal ainda não foi ativada neste servidor. Sua dupla continua disponível."
            : e.code === "P0001"
              ? e.message
              : e.code === "P0002"
                ? "Convite inválido, expirado ou já utilizado."
                : "Não foi possível salvar ou carregar. Atualize e confira os dados.",
        );
        return false;
      }
      const next = res as Data;
      set({ ...next, tokenClub: payload.club });
      if (action === "create" || action === "join") pick(next.clubs[0].id);
      if (action === "read") {
        say("Leitura salva · +" + (next.xp - (data?.xp ?? 0)) + " XP");
        select("");
        choose(0);
        window.scrollTo(0, 0);
      } else if (action !== "load") say("Alteração salva");
      return true;
    } catch {
      fail("Conexão interrompida. Atualize antes de tentar novamente.");
      return false;
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    void Promise.resolve().then(() => run()); // Load only on account mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function nav(i: number) {
    choose(i);
    select("");
    fail("");
    say("");
    window.scrollTo(0, 0);
  }
  function submit(action: string, extra: Record<string, unknown> = {}) {
    return async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const payload = { ...fields(form), ...extra };
      if (await run(action, payload)) {
        if (
          action === "book" ||
          action === "message" ||
          action === "join" ||
          action === "create"
        ) {
          form.reset();
          search("");
          form.closest("details")?.removeAttribute("open");
        }
      }
    };
  }
  const b = data?.books.find((x) => x.id === book),
    active = data?.books.find((x) => ["Lendo", "Relendo"].includes(x.state)),
    c = data?.clubs.find((x) => x.id === room) ?? data?.clubs[0],
    a = c?.agreement;
  const rows =
    data?.books.filter((x) =>
      (x.title + " " + x.author)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    ) ?? [];
  const score = c?.members.reduce((s, m) => s + m.score, 0) ?? 0;
  function read(w: Work) {
    nav(1);
    select(w.id);
  }
  return (
    <div className="reader">
      <div className="rwrap">
        <header>
          <button onClick={back}>
            <ArrowLeft size={17} />
            Voltar
          </button>
          <b>
            <MoonStar size={19} />
            Meia-Noite
          </b>
          <button aria-label="Atualizar" disabled={busy} onClick={() => run()}>
            <RefreshCw size={18} />
          </button>
        </header>
        {(msg || error || busy) && (
          <div className="rnotice" role="status">
            {error || msg || "Sincronizando…"}
          </div>
        )}
        {data && (
          <>
            <nav>
              {tabs.map((t, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={t}
                    aria-current={i === tab ? "page" : undefined}
                    onClick={() => nav(i)}
                  >
                    <Icon size={20} />
                    {t}
                  </button>
                );
              })}
            </nav>
            <fieldset disabled={busy}>
              {tab === 0 && (
                <>
                  <small>MINHA LEITURA</small>
                  <h1>Olá, {data.nickname}.</h1>
                  <section className="rhero">
                    {active ? (
                      <>
                        <Cover book={active} />
                        <div>
                          <small>
                            {kinds[active.kind]} · {active.state}
                          </small>
                          <h2>{active.title}</h2>
                          <p>{active.author}</p>
                          <p>
                            {progressText(
                              active.unit,
                              active.pos,
                              active.total ?? 0,
                            )}
                          </p>
                          {active.total && (
                            <progress max={active.total} value={active.pos} />
                          )}
                          <button className="cta" onClick={() => read(active)}>
                            Registrar leitura
                          </button>
                        </div>
                      </>
                    ) : (
                      <div>
                        <h2>Sua próxima história</h2>
                        <p>
                          Guarde suas leituras aqui, mesmo sem entrar em uma
                          sala. A estante da dupla permanece separada.
                        </p>
                        <button className="cta" onClick={() => nav(1)}>
                          Abrir estante
                        </button>
                      </div>
                    )}
                  </section>
                  <div className="rgrid">
                    <article>
                      <small>MISSÃO DIÁRIA</small>
                      <h2>{data.minutes} min hoje</h2>
                      <progress value={Math.min(15, data.minutes)} max="15" />
                      <p>
                        {data.minutes >= 15
                          ? "Missão cumprida · +15 XP"
                          : "Leia mais " +
                            (15 - data.minutes) +
                            " min para ganhar 15 XP."}
                      </p>
                    </article>
                    <article>
                      <small>
                        NÍVEL {1 + Math.floor(data.xp / 100)} · {data.xp} XP
                      </small>
                      <h2>
                        {
                          stages[
                            threshold.filter((t) => t <= data.xp).length - 1
                          ]
                        }
                      </h2>
                      <button className="plain" onClick={() => nav(4)}>
                        Minha biblioteca →
                      </button>
                    </article>
                  </div>
                  <button className="rrow" onClick={() => nav(2)}>
                    <Users />
                    {c ? c.title : "Criar ou entrar em um clube"}
                    <span>→</span>
                  </button>
                </>
              )}
              {tab === 1 && !b && (
                <>
                  <div className="rline">
                    <h1>Estante pessoal</h1>
                    <span>{data.books.length} obras</span>
                  </div>
                  <details open={!data.books.length || undefined}>
                    <summary>
                      <Plus /> Adicionar obra
                    </summary>
                    <form onSubmit={submit("book")}>
                      <label>
                        Título
                        <input required maxLength={120} name="title" />
                      </label>
                      <label>
                        Autor
                        <input maxLength={100} name="author" />
                      </label>
                      <div className="rgrid">
                        <label>
                          Formato
                          <select name="kind">
                            {Object.entries(kinds).map(([k, v]) => (
                              <option value={k} key={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Registrar por
                          <select name="unit">
                            {Object.entries(units).map(([k, v]) => (
                              <option value={k} key={k}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Posição atual
                          <input
                            name="pos"
                            min="0"
                            type="number"
                            defaultValue="0"
                          />
                        </label>
                        <label>
                          Total opcional
                          <input
                            name="total"
                            type="number"
                            min="1"
                            max="1000000"
                          />
                        </label>
                      </div>
                      <label>
                        Situação
                        <select name="state">
                          {states.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <button className="cta">Guardar na estante</button>
                    </form>
                  </details>
                  {data.books.length > 0 && (
                    <input
                      type="search"
                      value={query}
                      placeholder="Buscar título ou autor"
                      aria-label="Buscar"
                      onChange={(e) => search(e.target.value)}
                    />
                  )}
                  <div className="shelves">
                    {rows.map((w) => (
                      <button key={w.id} onClick={() => read(w)}>
                        <Cover book={w} />
                        <b>
                          {w.favorite ? "★ " : ""}
                          {w.title}
                        </b>
                        <p>
                          {w.state} · {progressText(w.unit, w.pos)}
                        </p>
                      </button>
                    ))}
                  </div>
                  {!rows.length && query && <p>Nenhuma obra encontrada.</p>}
                </>
              )}
              {tab === 1 && b && (
                <>
                  <button className="plain" onClick={() => select("")}>
                    ← Estante
                  </button>
                  <div className="rline">
                    <h1>{b.title}</h1>
                    <button
                      aria-label="Favorito"
                      aria-pressed={b.favorite}
                      onClick={() => run("favorite", { id: b.id })}
                    >
                      <Star fill={b.favorite ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <p>
                    {b.state} · {progressText(b.unit, b.pos, b.total ?? 0)}
                  </p>
                  {b.state !== "Concluído" && (!b.total || b.pos < b.total) && (
                    <form
                      onSubmit={(e) =>
                        submit("read", {
                          id: b.id,
                          request: crypto.randomUUID(),
                          cycle: b.cycle,
                          from: b.pos,
                        })(e)
                      }
                    >
                      <label>
                        {units[b.unit].position} até onde leu
                        <input
                          name="pos"
                          type="number"
                          required
                          min={b.pos + 1}
                          max={b.total ?? 1000000}
                        />
                      </label>
                      <Timer />
                      <button className="cta">Salvar leitura</button>
                    </form>
                  )}
                  <div className="rline">
                    {[
                      ...states,
                      ...(b.state === "Concluído" ? ["Relendo"] : []),
                    ]
                      .filter((x) => x !== b.state)
                      .map((x) => (
                        <button
                          key={x}
                          className="plain"
                          onClick={() => run("status", { id: b.id, state: x })}
                        >
                          {x === "Relendo" ? "Iniciar releitura" : x}
                        </button>
                      ))}
                  </div>
                </>
              )}
              {tab === 2 && (
                <>
                  <h1>Clubes privados</h1>
                  <details>
                    <summary>Criar sala</summary>
                    <form onSubmit={submit("create")}>
                      <label>
                        Nome da sala
                        <input required maxLength={60} name="title" />
                      </label>
                      <label>
                        Participantes
                        <select name="capacity">
                          <option value="2">Dupla</option>
                          <option value="12">Grupo de até 12</option>
                        </select>
                      </label>
                      <label>
                        Modo
                        <select name="mode">
                          {modes.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Meta coletiva em pontos (cooperativo e híbrido)
                        <input
                          type="number"
                          required
                          min="10"
                          max="10000"
                          defaultValue="200"
                          name="goal"
                        />
                      </label>
                      <button className="cta">Criar sala privada</button>
                    </form>
                  </details>
                  <details>
                    <summary>Usar código de convite</summary>
                    <form onSubmit={submit("join")}>
                      <label>
                        Código de uso único
                        <input name="code" required maxLength={36} />
                      </label>
                      <p>
                        O grupo verá seu apelido e sua pontuação desde a
                        entrada. Seus livros e anotações ficam privados.
                      </p>
                      <button className="cta">Entrar</button>
                    </form>
                  </details>
                  {c && (
                    <section key={c.id}>
                      <select
                        aria-label="Sala atual"
                        value={c.id}
                        onChange={(e) => {
                          pick(e.target.value);
                          hide(false);
                        }}
                      >
                        {data.clubs.map((v) => (
                          <option value={v.id} key={v.id}>
                            {v.title}
                          </option>
                        ))}
                      </select>
                      <article>
                        <small>
                          {c.mode} · {c.members.length} de {c.capacity}{" "}
                          participantes
                        </small>
                        <h2>Semana de {date(data.week)}</h2>
                        {c.mode !== "Competitivo" && (
                          <>
                            <progress
                              max={c.goal}
                              value={Math.min(score, c.goal)}
                            />
                            <p>
                              {score} de {c.goal} pontos coletivos
                            </p>
                          </>
                        )}
                        {c.mode !== "Cooperativo" && (
                          <button
                            className="plain"
                            onClick={() => hide(!hidden)}
                          >
                            {hidden ? "Mostrar placar" : "Ocultar placar"}
                          </button>
                        )}
                        {!hidden &&
                          c.members.map((m, i) => (
                            <div className="rrow" key={i}>
                              {m.name}
                              {m.mine ? " · você" : ""}
                              <span>
                                {c.mode !== "Cooperativo" && m.score + " pts"}
                              </span>
                            </div>
                          ))}
                        <p>
                          10 pontos por 10 minutos acumulados no dia, até 90. Os
                          bônus pessoais não mudam a disputa. A semana vira na
                          segunda, no horário de Recife.
                        </p>
                        {c.owner && !a && c.members.length < c.capacity && (
                          <>
                            <button
                              className="cta"
                              onClick={() => run("invite", { club: c.id })}
                            >
                              Gerar código de convite
                            </button>
                            <p>
                              Uso único por 24 horas. Gerar outro invalida o
                              anterior.
                            </p>
                            {data.token && c.id === data.tokenClub && (
                              <input
                                aria-label="Código gerado"
                                readOnly
                                onFocus={(e) => e.target.select()}
                                value={data.token}
                              />
                            )}
                          </>
                        )}
                      </article>
                      {a ? (
                        <article>
                          <small>
                            ACORDO · {a.count}/{c.members.length} ACEITES
                          </small>
                          <h2>
                            {a.active ? "Carta reservada" : "Revisar proposta"}
                          </h2>
                          {a.choices.map((x) => (
                            <p key={x}>✧ {x}</p>
                          ))}
                          <p>
                            {a.active
                              ? "O resultado aparece no cofre após o domingo."
                              : "A pontuação desta disputa começa após o último aceite. Recusar retorna ao placar livre."}
                          </p>
                          {!a.active && (
                            <div className="rline">
                              {!a.accepted && (
                                <button
                                  className="cta"
                                  onClick={() =>
                                    run("agree", {
                                      club: c.id,
                                      choices: a.choices,
                                    })
                                  }
                                >
                                  Aceitar
                                </button>
                              )}
                              <button
                                onClick={() =>
                                  run("decline", {
                                    club: c.id,
                                    choices: a.choices,
                                  })
                                }
                              >
                                Recusar proposta
                              </button>
                            </div>
                          )}
                        </article>
                      ) : (
                        c.owner &&
                        c.members.length >= 2 && (
                          <details>
                            <summary>Propor cartas surpresa</summary>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const choices = String(
                                  fields(e.currentTarget).cards,
                                )
                                  .split("\n")
                                  .map((x) => x.trim())
                                  .filter(Boolean);
                                if (
                                  choices.length < 2 ||
                                  choices.length > 6 ||
                                  new Set(choices).size !== choices.length ||
                                  choices.some((x) => x.length > 110)
                                )
                                  return fail(
                                    "Escolha de 2 a 6 cartas diferentes com até 110 caracteres cada.",
                                  );
                                void run("propose", { club: c.id, choices });
                              }}
                            >
                              <label>
                                Uma recompensa por linha
                                <textarea
                                  rows={4}
                                  required
                                  name="cards"
                                  defaultValue={
                                    "Escolher o filme da noite\nEscolher a próxima leitura"
                                  }
                                />
                              </label>
                              <p>
                                Ao propor, você aceita as opções. A sala pausa
                                convites e só conta pontos da disputa após o
                                último aceite.
                              </p>
                              <button className="cta">Propor ao grupo</button>
                            </form>
                          </details>
                        )
                      )}
                      <p>
                        {c.mode === "Competitivo"
                          ? "Ganha quem fizer mais pontos."
                          : c.mode === "Híbrido"
                            ? "A meta do grupo libera o prêmio para quem liderar."
                            : "O prêmio é coletivo se a meta for atingida."}{" "}
                        Empates dividem o prêmio. Sair cancela o acordo atual.
                      </p>
                      <details>
                        <summary>Cofre de disputas</summary>
                        {!c.vault.length && (
                          <p>
                            Os últimos 12 acordos encerrados aparecerão aqui.
                          </p>
                        )}
                        {c.vault.map((v) => (
                          <article key={v.monday}>
                            {date(v.monday)} · {v.winners}
                            <p>{v.prize ?? "Sem recompensa"}</p>
                          </article>
                        ))}
                      </details>
                      <details>
                        <summary>Conversa da sala</summary>
                        <p>Use Atualizar para receber novas mensagens.</p>
                        {c.messages.map((m, i) =>
                          m.spoiler ? (
                            <details key={m.sent}>
                              <summary>{m.nickname} · Revelar spoiler</summary>
                              <p>{m.body}</p>
                            </details>
                          ) : (
                            <p key={i}>
                              <b>{m.nickname}</b> · {m.body}
                            </p>
                          ),
                        )}
                        <form onSubmit={submit("message", { club: c.id })}>
                          <label className="rcheck">
                            <input type="checkbox" name="spoiler" />
                            Contém spoiler
                          </label>
                          <input
                            name="body"
                            aria-label="Mensagem"
                            placeholder="Escreva ao grupo"
                            required
                            maxLength={500}
                          />
                          <button className="cta">Enviar</button>
                        </form>
                      </details>
                      {!c.owner && (
                        <button
                          className="plain"
                          onClick={() => {
                            if (
                              confirm(
                                "Sair cancela o acordo desta semana para todos. Continuar?",
                              )
                            )
                              void run("leave", { club: c.id });
                          }}
                        >
                          Sair da sala
                        </button>
                      )}
                    </section>
                  )}
                </>
              )}
              {tab === 3 && (
                <>
                  <small>ENTRELINHAS</small>
                  <h1>Leituras em comum</h1>
                  <p>
                    Descubra quem quer conversar sobre a mesma obra dentro de
                    uma sala privada. A participação é opcional e independente
                    para cada clube.
                  </p>
                  {!c ? (
                    <button className="cta" onClick={() => nav(2)}>
                      Abrir clubes
                    </button>
                  ) : (
                    <section key={c.id}>
                      <select
                        aria-label="Explorar sala"
                        value={c.id}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {data.clubs.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.title}
                          </option>
                        ))}
                      </select>
                      <article>
                        <small>
                          {c.shared.length ? "ATIVO NESTA SALA" : "DESATIVADO"}
                        </small>
                        <h2>{c.title}</h2>
                        {c.shared.length > 0 && (
                          <>
                            <p>
                              {c.shared[0].aim} ·{" "}
                              {data.books
                                .filter((w) =>
                                  c.shared.some((i) => i.work === w.id),
                                )
                                .map((w) => w.title)
                                .join(", ")}
                            </p>
                            <button
                              className="plain"
                              onClick={() => run("unshare", { club: c.id })}
                            >
                              Parar de compartilhar
                            </button>
                          </>
                        )}
                        {!data.books.some((w) => w.author) ? (
                          <button className="plain" onClick={() => nav(1)}>
                            Cadastre uma obra com autor →
                          </button>
                        ) : (
                          <details key={JSON.stringify(c.shared)}>
                            <summary>Escolher obras e interesse</summary>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const f = new FormData(e.currentTarget);
                                void run("share", {
                                  club: c.id,
                                  aim: f.get("aim"),
                                  works: f.getAll("works"),
                                });
                              }}
                            >
                              <label>
                                Quero
                                <select
                                  name="aim"
                                  defaultValue={c.shared[0]?.aim}
                                >
                                  <option>Conversar</option>
                                  <option>Ler em companhia</option>
                                  <option>Trocar indicações</option>
                                </select>
                              </label>
                              <p>
                                Selecione de uma a cinco obras com autor. Quem
                                escolher o mesmo título, autor, formato e
                                interesse verá seu apelido e essa afinidade. Seu
                                progresso fica privado.
                              </p>
                              {data.books
                                .filter((w) => w.author)
                                .map((w) => (
                                  <label className="rcheck" key={w.id}>
                                    <input
                                      type="checkbox"
                                      name="works"
                                      value={w.id}
                                      defaultChecked={c.shared.some(
                                        (i) => i.work === w.id,
                                      )}
                                    />
                                    {w.title} · {w.author}
                                  </label>
                                ))}
                              <button className="cta">
                                Compartilhar nesta sala
                              </button>
                            </form>
                          </details>
                        )}
                      </article>
                      {c.matches.map((m, i) => (
                        <article key={i}>
                          <small>{m.aim}</small>
                          <h2>
                            {m.nickname} · {m.title}
                          </h2>
                          <p>{m.author}</p>
                          <button className="plain" onClick={() => nav(2)}>
                            Ir ao clube →
                          </button>
                        </article>
                      ))}
                      {c.shared.length > 0 && !c.matches.length && (
                        <p>Ainda não há correspondências nesta sala.</p>
                      )}
                    </section>
                  )}
                </>
              )}
              {tab === 4 && (
                <>
                  <h1>{data.nickname}</h1>
                  <p>{data.bio}</p>
                  <details>
                    <summary>Editar perfil</summary>
                    <form onSubmit={submit("profile")}>
                      <label>
                        Apelido nos clubes
                        <input
                          required
                          maxLength={32}
                          name="nickname"
                          defaultValue={data.nickname}
                        />
                      </label>
                      <label>
                        Sobre mim · privado
                        <textarea
                          maxLength={180}
                          name="bio"
                          defaultValue={data.bio}
                        />
                      </label>
                      <button className="cta">Salvar</button>
                    </form>
                  </details>
                  <Retreat xp={data.xp} />
                  <h2>Favoritos</h2>
                  <div className="shelves">
                    {data.books
                      .filter((w) => w.favorite)
                      .map((w) => (
                        <button key={w.id} onClick={() => read(w)}>
                          <Cover book={w} />
                          {w.title}
                        </button>
                      ))}
                  </div>
                  {!data.books.some((w) => w.favorite) && (
                    <p>
                      Use a estrela na estante para escolher até cinco obras.
                    </p>
                  )}
                  <details>
                    <summary>Últimas leituras</summary>
                    {data.history.map((s) => (
                      <div className="rrow" key={s.recorded}>
                        <div>
                          {s.title}
                          <p>
                            {date(s.day)} · {progressText(s.unit, s.pos)} ·{" "}
                            {s.minutes} min
                          </p>
                        </div>
                        <span>+{s.xp} XP</span>
                      </div>
                    ))}
                  </details>
                  <p>
                    15 XP extras ao ler 15 minutos no dia. Bônus de 40 XP ao ler
                    pelo menos 10 minutos em cinco dias da semana.
                  </p>
                  <button className="plain" onClick={logout}>
                    Sair da conta
                  </button>
                </>
              )}
            </fieldset>
          </>
        )}
      </div>
    </div>
  );
}
