import test from "node:test"; import assert from "node:assert/strict";
import {buildServicePlan,applyServicePlan,serviceReportMarkdown,SERVICE_CATALOG} from "../src/core/serviceFlow.js";
import {acceptAllProposals} from "../src/core/diffEngine.js";
const txt="Texto (SILVA, 2023)【1†source】.\n\nREFERÊNCIAS\n\nVYGOTSKY, L. Obra. São Paulo: Editora, 1998.\n\nMANTOAN, M. Obra. São Paulo: Editora, 2015.";
test("catálogo cobre serviços e plano nasce pendente",()=>{assert.ok(SERVICE_CATALOG.length>=7);const p=buildServicePlan(txt,["limpeza","abnt-citacoes","referencias","estilo"]);assert.ok(p.summary.total>=3);assert.equal(applyServicePlan(p),txt);});
test("só aceitas alteram e estrutura preservada",()=>{const p=buildServicePlan(txt,["limpeza","abnt-citacoes","referencias"]);p.session=acceptAllProposals(p.session);const out=applyServicePlan(p);assert.match(out,/\(Silva, 2023\)/);assert.ok(out.indexOf("MANTOAN")<out.indexOf("VYGOTSKY"));assert.doesNotMatch(out,/source/);assert.match(serviceReportMarkdown(p),/Zero-Tampering/);});

test("P2: plano guarda texto-fonte e flag de formatação",()=>{
 const sem=buildServicePlan(txt,["limpeza"]); assert.equal(sem.sourceText,txt); assert.equal(sem.formatted,false);
 const com=buildServicePlan(txt,["limpeza","formatacao"]); assert.equal(com.formatted,true);
});
