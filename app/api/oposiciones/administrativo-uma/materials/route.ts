import {NextRequest,NextResponse} from "next/server";
import {getSupabase} from "@/lib/supabase/server";
import {isCourseAdministrator} from "@/lib/course-access";

type ResourceDocument={id:string;title:string;minimumPlan:string;blocks:unknown[]};
const respond=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:NextRequest){
 try{
  const token=req.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!token)return respond({error:"login_required"},401);
  const db=getSupabase(),auth=await db.auth.getUser(token);
  if(auth.error||!auth.data.user)return respond({error:"login_required"},401);
  const rank:Record<string,number>={esencial:1,estandar:2,standard:2,premium:3};
  let level=isCourseAdministrator(auth.data.user.email)?3:0;
  if(!level){
   const now=new Date().toISOString();
   const {data,error}=await db.from("course_enrollments").select("plan_slug").eq("user_id",auth.data.user.id).eq("course_slug","administrativo-uma").eq("status","active").lte("starts_at",now).or(`expires_at.is.null,expires_at.gte.${now}`);
   if(error)return respond({error:"access_unavailable"},503);
   level=Math.max(0,...(data||[]).map(row=>rank[row.plan_slug]||0));
  }
  if(!level)return respond({error:"subscription_required"},403);
  const {data,error}=await db.from("opposition_materials").select("payload").eq("course_slug","administrativo-uma").eq("resource_id","documents").maybeSingle();
  if(error||!data)return respond({error:"materials_unavailable"},503);
  const documents=((data.payload as {documents:ResourceDocument[]}).documents||[]).filter(doc=>rank[doc.minimumPlan]&&rank[doc.minimumPlan]<=level);
  return respond({documents});
 }catch{return respond({error:"materials_unavailable"},503)}
}
