/**
 * Assimilação governada do Humanizer (blader/humanizer, MIT) no ScriptaLab.
 * Detectores determinísticos em pt-BR: só sinalizam (Zero-Tampering),
 * nunca reescrevem, nunca acrescentam fatos e respeitam trechos protegidos.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectAiSyntaxPatterns, buildLiteraryReviewPrompt } from "../src/core/literaryReview.js";
import { buildServicePlan } from "../src/core/serviceFlow.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const byCode = (text, code) =>
  detectAiSyntaxPatterns(text).humanizerFindings.filter((f) => f.code === code);

test("contraste encenado: variantes novas, sem duplicar o clichê 'não apenas'", () => {
  const text =
    "Não se trata de decorar a fórmula, mas de compreender a relação entre as grandezas. " +
    "Não é uma questão de talento, e sim de prática orientada.";
  assert.equal(byCode(text, "STAGED_CONTRAST").length, 2);
  // já coberto pelo radar de clichês (nao-apenas): não duplicar o sinal
  assert.equal(byCode("Não é apenas uma ferramenta, mas também um registro.", "STAGED_CONTRAST").length, 0);
  // contraste real, com os dois lados informativos, não é encenação
  assert.equal(byCode("A turma não perdeu os cadernos. Perdeu as chaves do armário.", "STAGED_CONTRAST").length, 0);
});

test("resíduo de chatbot sinalizado; citação entre aspas protegida", () => {
  const text = "Ótima pergunta! Espero ter ajudado. Quer que eu aprofunde algum ponto?";
  assert.equal(byCode(text, "CHATBOT_RESIDUE").length, 3);
  assert.equal(byCode('Ele escreveu "espero ter ajudado" no bilhete de despedida.', "CHATBOT_RESIDUE").length, 0);
  assert.equal(byCode("Como modelo de linguagem, não tenho acesso à internet.", "CHATBOT_RESIDUE").length, 1);
});

test("autoridade vaga sem fonte no período; com citação, não sinaliza", () => {
  assert.equal(byCode("Especialistas afirmam que a prática diária melhora o desempenho.", "VAGUE_AUTHORITY").length, 1);
  assert.equal(byCode("Estudos mostram que a revisão espaçada funciona.", "VAGUE_AUTHORITY").length, 1);
  assert.equal(
    byCode("Especialistas afirmam que a prática diária melhora o desempenho (Silva, 2020).", "VAGUE_AUTHORITY").length,
    0
  );
  assert.equal(
    byCode("Segundo Silva (2020), estudos mostram ganho consistente na turma.", "VAGUE_AUTHORITY").length,
    0
  );
});

test("frase de efeito só no fechamento do parágrafo", () => {
  const closing =
    "A turma resolveu os exercícios em duplas durante três semanas. " +
    "Isso mostra que aprender é uma jornada de descobertas.";
  assert.equal(byCode(closing, "PUNCHLINE_CLOSER").length, 1);
  const concrete =
    "Isso mostra que a turma avançou no conteúdo de frações. " +
    "Na prova seguinte, a média subiu dois pontos.";
  assert.equal(byCode(concrete, "PUNCHLINE_CLOSER").length, 0);
});

test("travessão em excesso fora de diálogo; inciso e diálogo legítimos não sinalizam", () => {
  const excess = "O plano — revisto em março — foi aplicado — sem aviso prévio — em todas as turmas da escola.";
  assert.equal(byCode(excess, "EM_DASH_EXCESS").length, 1);
  const dialogue = "— Você vem amanhã para a reunião?\n— Venho cedo, antes da primeira aula.";
  assert.equal(byCode(dialogue, "EM_DASH_EXCESS").length, 0);
  const inciso = "O Desenho Universal para a Aprendizagem (DUA) — enquanto abordagem pedagógica — oferece caminhos acessíveis.";
  assert.equal(byCode(inciso, "EM_DASH_EXCESS").length, 0);
});

test("trechos protegidos: referências e fórmulas nunca geram achado", () => {
  const text = [
    "A revisão foi feita com $x^2 = 4$ no quadro.",
    "",
    "REFERÊNCIAS",
    "",
    "ESPECIALISTAS afirmam que tudo funciona. São Paulo: Editora, 2020.",
  ].join("\n");
  assert.equal(detectAiSyntaxPatterns(text).humanizerFindings.length, 0);
});

test("alertas agregam por código e o prompt proíbe acrescentar fatos", () => {
  const text =
    "Não se trata de decorar, mas de compreender. Especialistas afirmam que funciona. " +
    "Espero ter ajudado.";
  const syn = detectAiSyntaxPatterns(text);
  const codes = syn.alerts.map((a) => a.code);
  assert.ok(codes.includes("STAGED_CONTRAST"));
  assert.ok(codes.includes("VAGUE_AUTHORITY"));
  assert.ok(codes.includes("CHATBOT_RESIDUE"));
  const { prompt } = buildLiteraryReviewPrompt(text);
  assert.ok(prompt.includes("NÃO acrescente fato"));
  assert.ok(prompt.includes("[STAGED_CONTRAST]"));
});

test("serviço 'estilo' entrega achados no relatório do arquivo (clichês e padrões novos)", () => {
  const text = "Vale ressaltar que especialistas afirmam que a prática funciona todos os dias.";
  const plan = buildServicePlan(text, ["estilo"]);
  const findings = plan.reports[0].findings;
  assert.ok(findings.some((f) => f.category === "cliche"), "clichê precisa aparecer no relatório");
  assert.ok(findings.some((f) => f.category === "VAGUE_AUTHORITY"), "padrão novo precisa aparecer no relatório");
  // relatório não propõe alteração nenhuma: só sinaliza
  assert.equal(plan.session.proposals.length, 0);
});

test("UI da aba de estilo mostra os padrões novos", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(html.includes("humanizerFindings"), "renderDeepSyntax precisa listar humanizerFindings");
});
