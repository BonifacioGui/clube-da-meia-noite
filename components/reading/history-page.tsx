import { untilText } from "@/lib/work-progress";
import { BookOpen, CalendarCheck, CheckCircle2, Clock3, History, XCircle } from "lucide-react";
import type { ReadingClub } from "@/hooks/use-reading-club";
import { addDays, dateKey, parseDateKey } from "@/utils/domain";

const dayLabel = (value: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", year: "numeric" }).format(parseDateKey(value)).replaceAll(" de ", " ");
const weekLabel = (value: string) => `${dayLabel(value)} — ${dayLabel(dateKey(addDays(parseDateKey(value), 6)))}`;

export function HistoryPage({ club }: { club: ReadingClub }) {
  if (!club.data || !club.room) return null;
  const results = club.state.weeklyResults.filter((result) => result.roomId === club.room!.id).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  const month=dateKey(new Date()).slice(0,7);
  const recent=club.data.sessions.filter(s=>s.occurredOn.startsWith(month));
  const together=new Set(recent.map(s=>s.occurredOn).filter(day=>club.data!.users.length===2&&club.data!.users.every(u=>recent.some(s=>s.occurredOn===day&&s.profileId===u.id))));
  return <div className="history-layout">
    <section className="panel-card recap"><h2>Este mês no clube</h2><p>{recent.length} sessões · {recent.reduce((sum,s)=>sum+s.durationMinutes,0)} min · {together.size} dias de leitura em dupla</p>
    <p>{club.data.completedWeeklyGoals} metas em dupla desde o início</p></section>
    <section className="panel-card history-section"><div className="section-title"><div><span className="overline">LINHA DO TEMPO</span><h2>Histórico de leitura</h2></div><History size={21} /></div><div className="history-list">{club.data.sessions.map((session) => { const user = club.state.profiles.find((item) => item.id === session.profileId); const book = club.data!.books.find((item) => item.id === session.bookId); return <article key={session.id}><span className="history-icon" style={{ background: user?.accent }}><BookOpen size={15} /></span><div><strong>{user?.name ?? "Leitor"} · {book?.title ?? "Livro removido"}</strong><p>{session.note || "Sessão sem anotação."}</p><small>{dayLabel(session.occurredOn)}{untilText(session.unit,session.endPage)}</small></div><b><Clock3 size={13} /> {session.durationMinutes} min</b></article>; })}{club.data.sessions.length === 0 && <div className="history-empty"><BookOpen size={26} /><h3>Nenhuma sessão registrada</h3><p>As leituras salvas aparecerão aqui em ordem cronológica.</p></div>}</div></section>
    <section className="panel-card history-section"><div className="section-title"><div><span className="overline">PACTOS ENCERRADOS</span><h2>Resultados semanais</h2></div><CalendarCheck size={21} /></div><div className="weekly-history">{results.map((result) => <article key={result.id}><header><strong>{weekLabel(result.weekStart)}</strong><span className={`outcome outcome-${result.outcome}`}>{result.outcome === "both_met" ? "Dupla cumpriu" : result.outcome === "one_met" ? "Uma pessoa cumpriu" : "Meta não cumprida"}</span></header>{Object.keys(result.memberResults).map((profileId) => { const profile = club.state.profiles.find((item) => item.id === profileId); return <div key={profileId}>{result.memberResults[profileId] ? <CheckCircle2 className="result-met" size={15} /> : <XCircle size={15} />}<span>{profile?.name ?? "Leitor"}</span><small>{result.memberResults[profileId] ? "cumpriu" : "não cumpriu"}</small></div>; })}</article>)}{results.length === 0 && <div className="history-empty"><CalendarCheck size={26} /><h3>Nenhuma semana fechada</h3><p>Quando o pacto for encerrado, o resultado ficará registrado aqui.</p></div>}</div></section>
  </div>;
}
