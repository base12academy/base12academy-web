import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const index=JSON.parse(fs.readFileSync(new URL('../lib/oppositions/administrativo-uma/index.json',import.meta.url)));
function harness({plan='esencial',region='andalucia',enrolled=true}={}){
 const saved=[];
 const checks=Array.from({length:10},(_,i)=>({id:`CHECK${i}`,question:`Comprobación ${i}`,options:['A','B','C','D'],answer:i%4,explanation:`Fundamento ${i}`}));
 const simulation=Array.from({length:105},(_,i)=>({id:`SIMQ${i}`,question:`Simulación ${i}`,options:['A','B','C','D'],answer:i%4,explanation:`Razón ${i}`}));
 const bank=Array.from({length:50},(_,i)=>({id:`BANK${i}`,question:`Banco ${i}`,options:['A','B','C','D'],answer:(i+1)%4,explanation:`Razón ${i}`}));
 const theme={id:'T01',title:'Constitución',blocks:[],glossary:[],rocio:[],tests:bank,checkTests:checks};
 const enrollment={id:'test-enrollment',plan_slug:plan,metadata:{autonomousModule:region}};
 function from(table){const f={};const q={select(){return q},eq(k,v){f[k]=v;return q},lte(){return q},or(){return q},in(){return q},like(){return q},order(){return q},limit(){return q},insert(v){saved.push(v);return q},is(){return q},update(v){if(region)return q;region=v.metadata.autonomousModule;return q},maybeSingle:async()=>({data:table==='course_enrollments'?enrollment:table==='opposition_materials'?{payload:f.resource_id?.startsWith('SIM')?{id:f.resource_id,title:'Modelo UMA',questions:simulation}:f.resource_id==='documents'?{documents:[{title:'Guía',minimumPlan:'esencial',blocks:[]},{title:'Simulacro',minimumPlan:'estandar',blocks:[]},{title:'Laboratorio',minimumPlan:'premium',blocks:[]}]}:theme}:null,error:null}),then(ok,bad){return Promise.resolve({data:table==='course_enrollments'&&enrolled?[enrollment]:[],error:null}).then(ok,bad)}};return q;}
 const db={auth:{getUser:async()=>({data:{user:{id:'student',email:'student@example.test'}},error:null})},from};
 class NextResponse{static json(body,opts={}){return Object.assign(new NextResponse(),{body,status:opts.status||200})}}
 const regions={andalucia:{label:'Andalucía'},galicia:{label:'Galicia'}};
 const requires={'server-only':{},openai:{default:class{}},'next/server':{NextResponse},'@/lib/supabase/server':{getSupabase:()=>db},'@/lib/course-access':{isCourseAdministrator:()=>false},'@/lib/opposition-public-preview':{},'@/lib/haciendas-universidades':{packageCourse:()=>({title:'Universidades'}),packageRegion:s=>regions[s],packageRegions:regions,plans:{esencial:'Esencial',estandar:'Estándar',premium:'Premium'}},'@/lib/haciendas-universidades-access':{getIncludedModuleEnrollment:async()=>null,getPackageEnrollment:async()=>enrolled?{enrollment,plan}:null,getPackageRegion:async()=>null}};
 const load=path=>{const ctx={exports:{},require:id=>{if(!(id in requires))throw Error(id);return requires[id]},console,process:{env:{}}};vm.createContext(ctx);vm.runInContext(ts.transpileModule(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,ctx);return ctx.exports};
 return {api:load('lib/oppositions/shared-course/server.ts'),packages:load('app/api/oposiciones/haciendas-universidades/[course]/route.ts'),documents:load('app/api/oposiciones/administrativo-uma/materials/route.ts'),saved,checks,bank,simulation,req:(query='',body=null)=>({headers:{get:()=> 'Bearer test'},nextUrl:new URL('https://base12academy.es/?'+query),json:async()=>body})};
}

test('UMA conserva 30 temas, 28 bancos y tres simulacros propios',()=>{assert.equal(index.themes.length,30);assert.equal(index.counts.bankQuestions,1400);assert.equal(index.simulations.length,3);assert.equal(index.themes[28].code,'II.1');});
test('UMA no exige elegir un módulo autonómico ajeno al programa',async()=>{const h=harness({region:null});assert.equal((await h.api.contentGET(h.req('theme=T01'),index)).status,200);});
test('Esencial recibe diez preguntas y Estándar/Premium cincuenta, sin claves',async()=>{for(const plan of ['esencial','estandar','premium']){const h=harness({plan});const r=await h.api.contentGET(h.req('theme=T01'),index);assert.equal(r.status,200);assert.equal(r.body.theme.tests.length,plan==='esencial'?10:50);assert.ok(r.body.theme.tests.every(q=>!('answer' in q)&&!('explanation' in q)));}});
test('una muestra pública no abre el tema 2 ni los simulacros',async()=>{const h=harness({enrolled:false});assert.equal((await h.api.contentGET(h.req('theme=T02'),index)).status,403);assert.equal((await h.api.contentGET(h.req('mode=simulation'),index)).status,403);});
test('Esencial no permite enviar el banco de cincuenta respuestas',async()=>{const h=harness();const r=await h.api.attemptPOST(h.req('',{theme:'T01',mode:'theme',answers:h.bank.map(q=>({id:q.id,selected:q.answer}))}),index);assert.equal(r.status,403);assert.equal(h.saved.length,0);});
test('simulacro UMA: las cinco reservas no elevan la puntuación máxima de cuarenta',async()=>{const h=harness({plan:'estandar'});const r=await h.api.attemptPOST(h.req('',{mode:'simulation',theme:'T01',simulation:'SIM01',answers:h.simulation.map(q=>({id:q.id,selected:q.answer}))}),index);assert.equal(r.status,200);assert.equal(r.body.total,100);assert.equal(r.body.reserveCount,5);assert.equal(r.body.score,40);});
test('los documentos del laboratorio respetan Esencial, Estándar y Premium',async()=>{for(const [plan,count] of [['esencial',1],['estandar',2],['premium',3]]){const h=harness({plan});const r=await h.documents.GET(h.req());assert.equal(r.status,200);assert.equal(r.body.documents.length,count);}});
test('los documentos no se entregan sin matrícula activa',async()=>{const h=harness({enrolled:false});const r=await h.documents.GET(h.req());assert.equal(r.status,403);});

test('en el banco UMA los errores no penalizan',async()=>{const h=harness({plan:'estandar'});const r=await h.api.attemptPOST(h.req('',{theme:'T01',mode:'theme',answers:h.bank.map(q=>({id:q.id,selected:(q.answer+1)%4}))}),index);assert.equal(r.status,200);assert.equal(r.body.score,0);assert.equal(r.body.incorrect,50);});
