"use client";
import { progressText, kinds } from "@/lib/work-progress";
import { useState } from "react";
import { Play, Plus, Dices, Gift, Feather, ChevronRight } from "lucide-react";
import { addDays,dateKey,getWeekStart } from "@/utils/domain";
import type { ReadingClub } from "@/hooks/use-reading-club";
import { Jacket,Portrait,type useSignals } from "./night";

export function Dashboard({club,signals,go}:{club:ReadingClub;signals:ReturnType<typeof useSignals>;go:(tab:"library"|"read"|"club"|"history")=>void}) {
  const [draft,edit]=useState<string|null>(null);
  const data=club.data;
  if(!data)return null;
  const {users,weeklyGoal:goal}=data;
  const book=club.currentBook();
  const me=users.find(u=>u.id===data.activeUserId);
  const week=getWeekStart();
  const percent=Math.floor(100*Math.min(1,...users.map(u=>Math.min(u.daysThisWeek/goal.days,u.minutesThisWeek/goal.minutes))));
  const remaining=me?[Math.max(0,goal.days-me.daysThisWeek),Math.max(0,goal.minutes-me.minutesThisWeek)]:[0,0];
  const pages=book?.totalPages?Math.min(100,Math.round(100*book.currentPage/book.totalPages)):0;
  return <div className="night-home">
    <section className="spotlight"><div className="sky" aria-hidden/><Jacket book={book}/>
      <div className="lead"><small>{book?kinds[book.kind??"book"]+" em leitura":"Sua estante"}</small>
      <h1>{book?.title || "O primeiro capítulo"}</h1>
      <p>{book?.author || "Escolha um livro para começar."}</p>
      {book && <div className="page-meter">{progressText(book.unit,book.currentPage,book.totalPages)}{!!book.totalPages && <> · {pages}%<progress max={100} value={pages}/></>}</div>}
      <button className="primary-button" onClick={()=>go(book?"read":"library")}>{book?<Play size={16} fill="currentColor"/>:<Plus size={18}/>}{book?"Continuar leitura":"Escolher livro"}</button></div>
    </section>
    <section className="week-panel"><div className="lunar-head"><div><small>{club.weekLabel}</small><h2>Nossa semana</h2></div><strong>{percent}%</strong><span className="luna" aria-hidden><i style={{transform:"translateX(-"+percent+"%)"}}/></span></div>
      <div className="pair">{users.map(u=><article key={u.id}><Portrait user={u}/><h3>{u.name.split(" ")[0]}</h3>
      <p>{signals.live(u.id)?"Lendo agora":club.currentBook(u.id)?.title || "Sem livro atual"}</p>
      <b>{u.daysThisWeek}/{goal.days} dias</b><progress max={goal.days} value={u.daysThisWeek}/>
      <b>{u.minutesThisWeek}/{goal.minutes} min</b><progress max={goal.minutes} value={u.minutesThisWeek}/>
      </article>)}
      {users.length<2 && <button className="empty-seat" onClick={()=>go("club")}><Plus/>Convidar para o clube</button>}</div>
      <div className="week-days">{Array.from("STQQSSD").map((letter,i)=>{
        const key=dateKey(addDays(week,i));
        const count=users.filter(u=>data.sessions.some(s=>s.profileId===u.id&&s.occurredOn===key)).length;
        return <div key={key} title={key+" · "+count+" leitores"}>{letter}<span className={"day-"+count}>{Number(key.slice(-2))}</span></div>;
      })}</div>
      <p>{remaining[0]||remaining[1]?"Sua meta · faltam "+[remaining[0]?remaining[0]+" dia"+(remaining[0]===1?"":"s"):"",remaining[1]?remaining[1]+" min":""].filter(Boolean).join(" e "):"Você cumpriu sua meta semanal!"}</p>
      {users.length===2 && <p>Azul · um leitor　Dourado · os dois</p>}
    </section>
    <section className="agreement"><header><h2>Nosso pacto</h2><button className="ghost-button" onClick={club.drawPact}><Dices size={16}/>Sortear</button></header>
      <p><Gift size={18}/>{data.pact.reward || "Recompensa a sortear"}</p><p><Feather size={18}/>{data.pact.penalty || "Consequência a sortear"}</p>
      <button className="text-link" onClick={()=>go("club")}>Metas e cofre <ChevronRight size={16}/></button>
    </section>
    {signals.ready && users.length===2 && <section className="letters"><h2>Bilhetes</h2>{users.map(u=>signals.note(u.id)&&<blockquote key={u.id}>{signals.note(u.id)}<small>{u.name}</small></blockquote>)}
    {draft===null?<button className="text-link" onClick={()=>edit(signals.note(data.activeUserId))}>{signals.note(data.activeUserId)?"Editar meu bilhete":"Deixar um bilhete"}</button>:<div className="club-form"><textarea aria-label="Seu bilhete para a dupla" maxLength={180} value={draft} onChange={e=>edit(e.target.value)}/><button className="ghost-button" disabled={!draft.trim()&&!signals.note(data.activeUserId)} onClick={async()=>{if(await signals.send(draft))edit(null);}}>{draft.trim()?"Salvar bilhete":"Remover bilhete"}</button><button onClick={()=>edit(null)}>Cancelar</button></div>}</section>}
    <button className="memory-link" onClick={()=>go("history")}>Histórico da dupla · {club.clubXp} XP <ChevronRight size={18}/></button>
  </div>;
}