import { buildProposals, createReviewSession, renderSessionText, summarizeSession } from "./diffEngine.js";
import { propostasPortugues, analisarPortugues, resumoPortugues } from "./ptRevisor.js";
import { auditReferencesSection, formatReferencesSectionSorted } from "./abnt6023.js";
import { analyzeStyle } from "./stylometry.js";
import { detectAiSyntaxPatterns } from "./literaryReview.js";
import { collectCitations, crossCheckRefs, extractDois } from "./citationAuditor.js";
import { splitReferences } from "./abnt10520.js";

export const SERVICE_CATALOG = [
  {id:"limpeza",label:"Limpeza de artefatos de IA",kind:"correcao",description:"Remove marcas de IA, invisíveis, UTM e hífens de quebra."},
  {id:"abnt-citacoes",label:"ABNT — citações (NBR 10520)",kind:"correcao",description:"Padroniza (SOBRENOME, ano) para (Sobrenome, ano), preservando siglas."},
  {id:"portugues",label:"Português brasileiro",kind:"correcao",description:"Correções mecânicas seguras; o restante vira sinal no relatório."},
  {id:"referencias",label:"Referências — ordenar A–Z (NBR 6023)",kind:"correcao",description:"Propõe a seção REFERÊNCIAS ordenada, sem inventar dados."},
  {id:"estilo",label:"Estilo e linguagem humana",kind:"relatorio",description:"Mede ritmo, clichês e padrões robóticos. Só sinaliza, não reescreve."},
  {id:"citacoes",label:"Citações × referências e DOIs",kind:"relatorio",description:"Confere correspondência local e lista DOIs. Existência online é etapa separada e opcional."},
  {id:"formatacao",label:"Formatação ABNT/IES no arquivo final",kind:"entrega",description:"Aplica perfil, margens, fonte, entrelinha e paginação no DOCX."},
];

function nonOverlap(items){
  const sorted=[...items].sort((a,b)=>a.start-b.start||b.end-a.end); const out=[]; let cursor=-1;
  for(const p of sorted){ if(p.start>=cursor){out.push(p);cursor=p.end;} }
  return out;
}
export function buildServicePlan(text, selected=[], opts={}){
  const src=String(text||""); const sel=new Set(selected);
  let proposals=[]; const reports=[];
  if(sel.has("limpeza")) proposals.push(...buildProposals(src,{aiTags:true,utm:true,abntCitationCase:false}).map(p=>({...p,service:"limpeza"})));
  if(sel.has("abnt-citacoes")) proposals.push(...buildProposals(src,{scrubber:false,abntCitationCase:true}).map(p=>({...p,service:"abnt-citacoes"})));
  if(sel.has("portugues")){
    proposals.push(...propostasPortugues(src,{registro:opts.registro||"didatico",protegerCitacoes:true}).map(p=>({...p,service:"portugues"})));
    const a=analisarPortugues(src,{registro:opts.registro||"didatico",protegerCitacoes:true});
    reports.push({service:"portugues",title:"Português brasileiro",summary:resumoPortugues(a),findings:a.achados.filter(x=>x.fix===null).slice(0,80).map(x=>({severity:x.severidade,category:x.categoria,message:x.msg,excerpt:x.trecho}))});
  }
  if(sel.has("referencias")){
    const audit=auditReferencesSection(src);
    reports.push({service:"referencias",title:"Referências (NBR 6023)",summary:audit.has?`${audit.total} referência(s), ${audit.withIssuesCount} com alertas, ${audit.duplicates.length} duplicada(s).`:"Seção REFERÊNCIAS não encontrada.",findings:audit.entries.flatMap(e=>e.issues.map(i=>({severity:"aviso",category:e.type,message:i.message,excerpt:e.entry})))});
    const sorted=formatReferencesSectionSorted(src);
    if(sorted.changed){
      const split=splitReferences(src); const start=split.body.length;
      proposals.push({service:"referencias",category:"abnt6023_sort",label:`Ordenar ${audit.total} referências A–Z (${sorted.movedCount} deslocada(s))`,start,end:src.length,before:src.slice(start),after:sorted.text.slice(start),contextBefore:"REFERÊNCIAS",contextAfter:""});
    }
  }
  if(sel.has("estilo")){
    const s=analyzeStyle(src);
    const syn=detectAiSyntaxPatterns(src);
    const findings=[
      ...s.matches.slice(0,80).map(c=>({severity:"estilo",category:"cliche",message:`Clichê sinalizado para decisão humana: ${c.label}.`,excerpt:c.text})),
      ...syn.humanizerFindings.slice(0,80).map(f=>({severity:"estilo",category:f.code,message:`${f.label}. ${f.advice}`,excerpt:f.excerpt})),
    ];
    reports.push({service:"estilo",title:"Estilo e linguagem humana",summary:`${s.sentences.length} período(s), ${s.matches.length} clichê(s) e ${syn.humanizerFindings.length} padrão(ões) de linguagem humana sinalizado(s), sem reescrever.`,findings});
  }
  if(sel.has("citacoes")){
    const cits=collectCitations(src), dois=extractDois(src), cross=crossCheckRefs(src);
    reports.push({service:"citacoes",title:"Citações × referências e DOIs",summary:`${cits.length} citação(ões), ${dois.length} DOI(s). Verificação de existência online não executada neste fluxo local.`,findings:[...(cross.missing||[]).map(x=>({severity:"aviso",category:"citacao-sem-referencia",message:"Citação sem referência correspondente localizada.",excerpt:typeof x==="string"?x:`${x.name||x.sur||""} (${x.year||""})`})),...(cross.uncited||[]).map(x=>({severity:"aviso",category:"referencia-sem-citacao",message:"Referência sem citação localizada.",excerpt:typeof x==="string"?x:`${x.name||x.sur||""} (${x.year||""})`}))]});
  }
  proposals=nonOverlap(proposals).map((p,i)=>({...p,id:`svc_${i+1}`,status:"pending"}));
  const session=createReviewSession(src,proposals);
  return {selected:[...sel],sourceText:src,formatted:sel.has("formatacao"),session,reports,summary:summarizeSession(session)};
}
export function applyServicePlan(plan){ return renderSessionText(plan.session); }
export function serviceReportMarkdown(plan,{fileName="documento",profileId="abnt-padrao-2023"}={}){
  const s=summarizeSession(plan.session);
  const lines=[`# Relatório ScriptaLab — ${fileName}`,"",`Perfil: ${profileId}`,`Serviços: ${plan.selected.join(", ")||"nenhum"}` ,`Propostas: ${s.total} (${s.accepted} aceitas, ${s.rejected} rejeitadas, ${s.pending} pendentes)`,"","Zero-Tampering: só propostas aceitas alteram o arquivo. Zero-Retention: processamento local.",""];
  for(const r of plan.reports){lines.push(`## ${r.title}`,"",r.summary,""); for(const f of r.findings||[])lines.push(`- [${f.severity}] ${f.message}${f.excerpt?` — “${String(f.excerpt).slice(0,180)}”`:""}`); lines.push("");}
  lines.push("## Alterações propostas","");
  for(const p of plan.session.proposals)lines.push(`- [${p.status}] ${p.label}: “${String(p.before).slice(0,120)}” → “${String(p.after).slice(0,120)}”`);
  return lines.join("\n")+"\n";
}
export function outputBaseName(name="documento"){return String(name).replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{N}_-]+/gu,"-").replace(/^-+|-+$/g,"")||"documento";}
