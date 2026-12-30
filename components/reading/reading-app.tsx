"use client";

import { ReaderSpace } from "../reader/space";
import { useMemo, useState } from "react";
import { Award, BookHeart, BookOpen, CircleUserRound, Flame, History, Home, LibraryBig, MoonStar, Play, Settings2, Sparkles, UsersRound } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { Portrait, useSignals } from "./night";
import { Dashboard } from "@/components/reading/dashboard";
import { LibraryPage } from "@/components/reading/library-page";
import { AchievementsPage } from "@/components/reading/achievements-page";
import { ProfilePage } from "@/components/reading/profile-page";
import { ReadingDialog } from "@/components/reading/reading-dialog";
import { OnboardingPage } from "@/components/reading/onboarding-page";
import { HistoryPage } from "@/components/reading/history-page";
import { ClubPage } from "@/components/reading/club-page";
import { useReadingClub } from "@/hooks/use-reading-club";
import { useReadingClubTools } from "@/hooks/use-reading-club-tools";
import { useAuth } from "@/hooks/use-auth";
import { AuthPage } from "@/components/reading/auth-page";
import { BackendSetupPage } from "@/components/reading/backend-setup-page";

type Tab = "home" | "library" | "read" | "achievements" | "history" | "club" | "profile";
const navItems = [
  { id: "home", label: "Início", icon: Home }, { id: "library", label: "Estante", icon: LibraryBig },
  { id: "read", label: "Ler", icon: Play }, { id: "achievements", label: "Conquistas", icon: Award },
  { id: "history", label: "Histórico", icon: History }, { id: "club", label: "Clube", icon: Settings2 }, { id: "profile", label: "Perfil", icon: CircleUserRound },
] as const;
const pageMeta = {
  home: { eyebrow: "NOSSA SEMANA", title: "A constância fica melhor a dois.", description: "", icon: UsersRound },
  library: { eyebrow: "ESTANTES DO CLUBE", title: "Biblioteca", description: "Sua leitura e a estante da sua dupla", icon: BookHeart },
  achievements: { eyebrow: "SALA DE TROFÉUS", title: "Conquistas", description: "Pequenos marcos de uma grande jornada", icon: Sparkles },
  history: { eyebrow: "MEMÓRIA DO CLUBE", title: "Histórico", description: "Leituras e pactos da dupla", icon: History },
  club: { eyebrow: "NOSSO ESPAÇO", title: "Clube", description: "Convite, metas, pactos e cofre da sala", icon: Settings2 },
  profile: { eyebrow: "SUA CONTA", title: "Perfil", description: "Identidade, segurança e sessão", icon: CircleUserRound },
};

export function ReadingApp({ inviteToken }: { inviteToken?: string }) {
  const auth = useAuth();
  const [pilot,setPilot] = useState<string>();
  const club = useReadingClub(auth.user);
  useReadingClubTools(club);
  const [tab, setTab] = useState<Exclude<Tab, "read">>("home");
  const [readerOpen, setReaderOpen] = useState(false);
  const [live,setLive]=useState(false);
  const signals=useSignals(club.room?.id,club.activeProfile?.id,live && readerOpen);
  const meta = useMemo(() => pageMeta[tab], [tab]);
  const navigate = (next: Tab) => {
    if (next === "read" && club.currentBook()) return setReaderOpen(true);
    if(next==="read") next="library";
    setTab(next); window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!auth.configured) return <BackendSetupPage />;
  if (auth.loading || !club.hydrated && auth.user) return <div className="app-loading"><MoonStar size={28} /><p>Abrindo o clube…</p></div>;
  if (!auth.user) return <><AuthPage inviteToken={inviteToken} /><Toaster position="top-center" /></>;
  if (!inviteToken && pilot===auth.user.id) return <ReaderSpace key={auth.user.id} back={()=>setPilot(undefined)} logout={auth.signOut}/>;
  const enter = <button className="reader-enter" onClick={()=>setPilot(auth.user!.id)}><BookOpen size={16}/> Estante pessoal</button>;
  if (club.storageError && !club.activeProfile) return <div className="app-loading"><MoonStar size={28} /><p>{club.storageError}</p><button className="ghost-button" onClick={() => void club.refresh()}>Tentar novamente</button></div>;
  if (!club.data) return <>{!inviteToken && enter}<OnboardingPage club={club} inviteToken={inviteToken} /><Toaster position="top-center" /></>;

  return (
    <div className="app-shell">
      <div className="ambient-glow ambient-one" /><div className="ambient-glow ambient-two" />
      <aside className="side-nav">
        <button className="brand" onClick={() => navigate("home")} aria-label="Ir para o início">
          <span className="brand-mark"><MoonStar size={21} /></span><span><b>Clube da</b><strong>Meia-Noite</strong></span>
        </button>
        <nav aria-label="Navegação principal">
          {navItems.filter((item) => item.id !== "read").map((item) => { const Icon = item.icon; return (
            <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => navigate(item.id)}><Icon size={19} strokeWidth={1.8} /><span>{item.label}</span></button>
          ); })}
        </nav>
        <div className="side-cta"><span className="seal"><BookOpen size={19} /></span><p>Nível {club.activeProgress.level}</p><strong>{club.activeProgress.name}</strong><div className="mini-progress"><i style={{ width: `${club.activeProgress.progress}%` }} /></div><small>{club.activeProgress.xp} / {club.activeProgress.nextXp} XP</small></div>
        <button className="read-now" onClick={() => navigate("read")}><Play size={17} fill="currentColor" /> {club.currentBook()?"Continuar leitura":"Escolher livro"}</button>
      </aside>
      <main className="main-area">
        <header className="topbar"><div className="mobile-brand"><MoonStar size={19} /><span>Meia-Noite</span></div><div className="top-actions">{club.storageError && <div className="storage-warning">{club.storageError}</div>}{!inviteToken && enter}<div className="pill-stat"><Flame size={16} /> {club.data.coupleStreak} semanas</div><div className="avatar-stack" aria-label="Membros da sala">{club.data.users.map((user) => <Portrait key={user.id} user={user}/>)}</div></div></header>
        {tab!=="home" && <section className="page-heading"><div><p className="eyebrow"><meta.icon size={14} /> {meta.eyebrow}</p><h1>{meta.title}</h1><p>{meta.description}</p></div></section>}
        {tab === "home" && <Dashboard club={club} signals={signals} go={navigate} />}
        {tab === "library" && <LibraryPage club={club} extras={signals.ready} />}
        {tab === "achievements" && <AchievementsPage club={club} />}
        {tab === "history" && <HistoryPage club={club} />}
        {tab === "club" && <ClubPage club={club} />}
        {tab === "profile" && <ProfilePage go={navigate} club={club} email={auth.user.email ?? ""} onSignOut={auth.signOut} />}
      </main>
      <nav className="bottom-nav" aria-label="Navegação mobile">
        {navItems.filter(item=>item.id!=="achievements" && item.id!=="history").map((item) => { const Icon = item.icon; if (item.id === "read") return <button key={item.id} className="read-tab" onClick={() => navigate("read")} aria-label="Começar a ler"><span><Icon size={23} fill="currentColor" /></span><small>Ler</small></button>; return <button key={item.id} className={tab === item.id || (item.id==="profile" && (tab==="history"||tab==="achievements")) ? "active" : ""} onClick={() => navigate(item.id)}><Icon size={20} /><small>{item.label}</small></button>; })}
      </nav>
      <ReadingDialog key={club.activeProfile?.id} setLive={setLive} open={readerOpen} onOpenChange={setReaderOpen} club={club} />
      <Toaster position="top-center" />
    </div>
  );
}
