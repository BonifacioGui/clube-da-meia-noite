"use client";
import { useEffect, useState } from "react";
import { Camera, MoonStar } from "lucide-react";
import { toast } from "sonner";
import type { Book, Profile } from "@/types/reading";
import { requireSupabase } from "@/lib/supabase";

export function Portrait({user}:{user:Profile}) {
  return <span className="portrait" style={{backgroundColor:user.accent,backgroundImage:imageUrl(user.avatar)}}>{!imageUrl(user.avatar) && user.initials}</span>;
}
function imageUrl(value?:string) {
  return value && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(value) ? "url("+value+")" : undefined;
}
export function Jacket({book}:{book?:Book}) {
  const photo=imageUrl(book?.cover);
  return <div aria-hidden className="jacket" style={{backgroundImage:photo,backgroundColor:book?.color || "#334766"}}>{!photo && <><MoonStar size={22}/><strong>{book?.title || "Meia-Noite"}</strong><small>{book?.author}</small></>}</div>;
}

export function Photo({value,change,cover=false}:{value?:string;change:(value:string)=>void;cover?:boolean}) {
  const [busy,setBusy]=useState(false);
  async function choose(file:File) {
    setBusy(true);
    try {
      if(file.size>12000000) throw Error();
      const bitmap=await createImageBitmap(file);
      const canvas=document.createElement("canvas");
      const w=canvas.width=cover?300:128, h=canvas.height=cover?450:128;
      const scale=Math.max(w/bitmap.width,h/bitmap.height);
      const ctx=canvas.getContext("2d")!;
      ctx.drawImage(bitmap,(w-bitmap.width*scale)/2,(h-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);
      bitmap.close();
      const result=canvas.toDataURL("image/jpeg",.78);
      if(result.length>140000) throw Error();
      change(result);
    } catch {toast.error("Use uma imagem menor em JPG, PNG ou WebP (até 12 MB).");}
    finally {setBusy(false);}
  }
  return <div className="photo-picker">{imageUrl(value) && <span style={{backgroundImage:imageUrl(value)}}/>}<label><Camera size={16}/>{busy?"Preparando…":cover?"Escolher capa":"Escolher foto"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file) void choose(file);e.target.value="";}}/></label>{value && <button type="button" onClick={()=>change("")}>Remover</button>}</div>;
}

type Signal={user_id:string;message:string;reading_at:string|null};
export function useSignals(room?:string,user?:string,running=false) {
  const [snapshot,set]=useState<{room:string;user:string;rows:Signal[];now:number}>();
  useEffect(()=>{
    if(!room||!user)return;
    const db=requireSupabase();
    let active=true;
    async function refresh(){
      const {data,error}=await db.from("reading_signals").select("user_id,message,reading_at").eq("room_id",room);
      if(active&&!error)set({room:room!,user:user!,rows:data||[],now:Date.now()});
      return !error;
    }
    async function beat(){
      if(!active||document.hidden)return;
      if(await refresh() && running && active)await db.from("reading_signals").upsert({room_id:room,user_id:user,reading_at:new Date().toISOString()},{onConflict:"room_id,user_id",defaultToNull:false});
    }
    void beat();
    const interval=setInterval(beat,30000);
    document.addEventListener("visibilitychange",beat);
    return ()=>{active=false;clearInterval(interval);document.removeEventListener("visibilitychange",beat);
      if(running) void db.from("reading_signals").update({reading_at:null}).eq("room_id",room).eq("user_id",user).then(()=>{});
    };
  },[room,user,running]);
  const current=snapshot && snapshot.room===room && snapshot.user===user?snapshot:undefined;
  const send=async(message:string)=>{
    const {error}=await requireSupabase().from("reading_signals").upsert({room_id:room,user_id:user,message:message.trim()},{onConflict:"room_id,user_id",defaultToNull:false});
    if(error){toast.error("Não foi possível salvar o bilhete.");return false;}
    set(old=>old && {...old,rows:[...old.rows.filter(x=>x.user_id!==user),{user_id:user!,message:message.trim(),reading_at:null}]});
    toast.success(message.trim()?"Bilhete salvo":"Bilhete removido");return true;
  };
  return {ready:!!current,send,note:(id:string)=>current?.rows.find(x=>x.user_id===id)?.message || "",live:(id:string)=>!!current?.rows.some(x=>x.user_id===id&&x.reading_at&&Math.abs(current.now-Date.parse(x.reading_at))<75000)};
}
