"use client";
/* eslint-disable @next/next/no-img-element */
import {useEffect,useState} from "react";
import Link from "next/link";
import {supabase} from "@/lib/supabaseClient";
import s from "@/components/OppositionCourse.module.css";
type Block={type:string;text:string;rows?:string[][]};
type ResourceDocument={id:string;title:string;blocks:Block[]};
export default function UmaCourseDocuments(){
 const [documents,setDocuments]=useState<ResourceDocument[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;(async()=>{
  try{
   const {data}=await supabase.auth.getSession();
   if(!data.session){if(active)setError("Inicia sesión con tu matrícula de UMA para consultar estos recursos.");return;}
   const r=await fetch("/api/oposiciones/administrativo-uma/materials",{headers:{Authorization:`Bearer ${data.session.access_token}`},cache:"no-store"});
   const payload=await r.json();
   if(active){if(r.ok)setDocuments(payload.documents);else setError(r.status===403?"Estos recursos requieren una matrícula activa de UMA.":"No se han podido cargar los recursos.");}
  }catch{if(active)setError("No se ha podido conectar con el curso.");}finally{if(active)setLoading(false);}
 })();return()=>{active=false;};},[]);
 return <main className={s.main}><Link href="/dashboard/administrativo-uma">← Volver al aula de UMA</Link><h1>Guía y recursos de UMA C1</h1><p>Consulta los recursos incluidos en tu modalidad. Las prácticas de Word y Excel se realizan en las aplicaciones correspondientes y se contrastan con sus guías.</p>{loading?<p>Cargando…</p>:error?<p role="alert">{error}</p>:documents.map(doc=><details className={s.panel} key={doc.id}><summary><strong>{doc.title}</strong></summary><div className={s.reader}>{doc.id.startsWith("practica")&&<figure><img src="/images/uma/practica-ficticia.png" alt="Logotipo ficticio para insertar en la práctica" width={220}/><figcaption>Imagen de trabajo de las prácticas; no es una imagen institucional de la UMA.</figcaption></figure>}{doc.blocks.map((b,i)=>b.type==="heading"?<h2 key={i}>{b.text}</h2>:b.type==="table"&&b.rows?<div key={i} style={{overflowX:"auto"}}><table className={s.supportTable}><tbody>{b.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=>j===0?<th key={k}>{cell}</th>:<td key={k}>{cell}</td>)}</tr>)}</tbody></table></div>:<p key={i} style={{whiteSpace:"pre-wrap"}}>{b.text}</p>)}</div></details>)}</main>;
}
