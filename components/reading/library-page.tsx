"use client";
import { kinds, units, kindOf, unitOf, progressText, untilText } from "@/lib/work-progress";
import { Jacket,Photo } from "./night";
import { useState } from "react";
import { BookOpen, Check, Edit3, Eye, Plus, Star, Trash2, UsersRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ReadingClub } from "@/hooks/use-reading-club";
import type { Book, BookStatus } from "@/types/reading";

type EditableBook = Omit<Book, "id" | "roomId" | "ownerProfileId" | "createdAt"> & { id?: string };
const emptyBook: EditableBook = { kind:"book", unit:"page", title: "", author: "", currentPage: 0, totalPages: 0, status: "Quero ler", color: "#31466f" };

function Shelf({books,editable,club,onEdit,onAdd}:{books:Book[];editable:boolean;club:ReadingClub;onEdit:(b:Book)=>void;onAdd:()=>void}) {
  const [filter,setFilter]=useState("Todos");
  const [detail,select]=useState<Book|null>(null);
  const shown=books.filter(b=>filter==="Todos"||b.status===filter);
  const sessions=club.data?.sessions.filter(s=>s.bookId===detail?.id)||[];
  return <>
    <div className="filters">{["Todos","Lendo","Quero ler","Concluído"].map(label=><button key={label} aria-pressed={label===filter} onClick={()=>setFilter(label)}>{label}</button>)}</div>
    <div className="shelf">{shown.map(book=><button key={book.id} onClick={()=>select(book)}>
      <Jacket book={book}/><strong>{book.title}</strong><span>{book.author}</span>
      <small>{kinds[book.kind??"book"]} · {book.status}</small><small>{progressText(book.unit,book.currentPage)}{book.totalPages>0?" · "+Math.round(book.currentPage/book.totalPages*100)+"%":""}</small>
      {!!book.totalPages && <progress max={book.totalPages} value={book.currentPage}/>}
    </button>)}</div>
    {!shown.length && <div className="empty-library"><BookOpen/><p>{books.length?"Nenhuma obra neste filtro.":"A estante ainda está vazia."}</p>{editable && <button className="ghost-button" onClick={onAdd}>Adicionar obra</button>}</div>}
    <Dialog open={!!detail} onOpenChange={v=>!v&&select(null)}><DialogContent className="club-dialog book-detail">{detail && <>
      <Jacket book={detail}/><DialogHeader><DialogTitle>{detail.title}</DialogTitle><DialogDescription>{detail.author} · {kinds[detail.kind??"book"]} · {progressText(detail.unit,detail.currentPage,detail.totalPages)}</DialogDescription></DialogHeader>
      {editable && <div className="book-actions">{detail.status!=="Lendo" && <button onClick={async()=>{if(await club.setCurrentBook(detail.id))select(null);}}><Star size={16}/>Marcar como lendo</button>}
      <button onClick={()=>{onEdit(detail);select(null);}}><Edit3 size={16}/>Editar</button>
      <button onClick={async()=>{if(window.confirm("Excluir esta obra da estante?")&&await club.deleteBook(detail.id))select(null);}}><Trash2 size={16}/>Excluir</button></div>}
      <strong>{sessions.length} sessões</strong>{sessions.map(s=><div key={s.id}>{s.occurredOn.split("-").reverse().join("/")} · {s.durationMinutes} min{untilText(s.unit,s.endPage)}<p>{s.note}</p></div>)}
    </>}</DialogContent></Dialog>
  </>;
}

export function LibraryPage({ club,extras }: { extras:boolean; club: ReadingClub }) {
  const [editing, setEditing] = useState<EditableBook | null>(null);
  if (!club.data || !club.activeProfile) return null;
  const books = club.data.books.filter((book) => book.ownerProfileId === club.activeProfile!.id);
  const partner = club.data.users.find((user) => user.id !== club.activeProfile!.id);
  const partnerBooks = partner ? club.data.books.filter((book) => book.ownerProfileId === partner.id) : [];
  const unit=units[editing?.unit??"page"];
  const original=books.find(b=>b.id===editing?.id);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); if (editing?.title.trim()) { if(await club.upsertBook(editing)) setEditing(null); } };
  return <div className="library-layout"><section className="library-toolbar panel-card"><div><strong>{books.length}</strong><span>obras na sua estante</span></div><div><strong>{books.filter((book) => book.status === "Concluído").length}</strong><span>histórias concluídas</span></div><button className="primary-button" onClick={() => setEditing({ ...emptyBook })}><Plus size={17} /> Adicionar obra</button></section>
    <Tabs defaultValue="mine" className="library-tabs"><TabsList><TabsTrigger value="mine">Minha estante</TabsTrigger>{partner && <TabsTrigger value="partner">Estante de {partner.name}</TabsTrigger>}</TabsList><TabsContent value="mine"><Shelf books={books} club={club} editable onEdit={setEditing} onAdd={()=>setEditing({...emptyBook})} /></TabsContent>{partner && <TabsContent value="partner"><div className="readonly-banner"><Eye size={16} /><span>Você pode acompanhar a leitura de {partner.name}, mas apenas ela pode editar a própria estante.</span></div><Shelf books={partnerBooks} club={club} editable={false} onEdit={()=>undefined} onAdd={()=>undefined} /></TabsContent>}</Tabs>
    {!partner && <section className="panel-card partner-waiting"><UsersRound size={21} /><div><strong>Sua dupla ainda não chegou</strong><p>A segunda estante aparecerá depois que o convite for aceito.</p></div></section>}
    <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}><DialogContent className="club-dialog"><DialogHeader><DialogTitle>{editing?.id ? "Editar obra" : "Nova obra na estante"}</DialogTitle><DialogDescription>Esta obra ficará associada a {club.activeProfile.name}.</DialogDescription></DialogHeader>{editing && <form className="club-form" onSubmit={submit}>{extras && <Photo cover value={editing.cover} change={cover=>setEditing({...editing,cover})}/>}<label>Título<input required value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label><label>Autor<input required value={editing.author} onChange={(event) => setEditing({ ...editing, author: event.target.value })} /></label>
      <div className="form-row">
        <label>Tipo de obra<select value={editing.kind??"book"} onChange={event=>{
          const kind=kindOf(event.target.value);
          const suggest=!editing.id && !editing.currentPage && !editing.totalPages && editing.kind==="book" && editing.unit==="page";
          setEditing({...editing,kind,unit:suggest && kind==="manga"?"chapter":editing.unit});
        }}>{Object.entries(kinds).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Progresso em<select value={editing.unit??"page"} onChange={event=>{
          const next=unitOf(event.target.value);
          if((editing.currentPage || editing.totalPages) && !window.confirm("Trocar a unidade zera a posição e o total neste formulário. Informe os novos valores antes de salvar. O histórico será mantido.")) return;
          setEditing({...editing,unit:next,currentPage:0,totalPages:0});
        }}>{Object.entries(units).map(([id,u])=><option key={id} value={id}>{u.label}</option>)}</select></label>
      </div>
      {original && original.unit!==editing.unit && <small>As leituras anteriores mantêm a unidade usada na época.</small>}
      <div className="form-row"><label>{unit.position} atual<input type="number" min="0" max={editing.totalPages||undefined} value={editing.currentPage} onChange={(event) => setEditing({ ...editing, currentPage: Number(event.target.value) })} /></label><label>Total de {unit.many}<input type="number" min="0" placeholder="Em aberto" value={editing.totalPages||""} onChange={(event) => setEditing({ ...editing, totalPages: Number(event.target.value) })} /></label></div><small>Deixe o total em branco se a obra ainda estiver em andamento.</small><label>Status<select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as BookStatus })}><option>Quero ler</option><option>Lendo</option><option>Concluído</option></select></label><button className="primary-button" type="submit"><Check size={17} /> Salvar obra</button></form>}</DialogContent></Dialog>
  </div>;
}
