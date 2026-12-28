import { test } from "node:test";
import assert from "node:assert/strict";
import { kindOf, unitOf, progressText, amountText, untilText, progressFields } from "../lib/work-progress.ts";

test("obras antigas continuam em páginas sem exigir novas colunas",()=>{
  assert.equal(kindOf(undefined),"book");
  assert.equal(unitOf(null),"page");
  assert.equal(progressText(undefined,30,180),"Página 30 de 180");
  assert.deepEqual(progressFields(),{});
});
test("mangá em andamento sem total e volumes com total",()=>{
  assert.equal(progressText("chapter",45,0),"Capítulo 45");
  assert.equal(progressText("volume",2,8),"Volume 2 de 8");
  assert.equal(amountText("chapter",1),"1 capítulo");
  assert.equal(amountText("volume",3),"3 volumes");
});
test("histórico preserva a unidade de cada sessão",()=>{
  assert.equal(untilText(undefined,7)," · até a página 7");
  assert.equal(untilText("chapter",17)," · até o capítulo 17");
  assert.equal(untilText("volume",0)," · até o volume 0");
  assert.equal(untilText("volume"),"");
});
test("tipo e unidade independentes, inclusive no retorno aos padrões",()=>{
  assert.deepEqual(progressFields("manga","page"),{work_kind:"manga",progress_unit:"page"});
  assert.deepEqual(progressFields("book","chapter"),{work_kind:"book",progress_unit:"chapter"});
  assert.deepEqual(progressFields("book","page",true),{work_kind:"book",progress_unit:"page"});
});
