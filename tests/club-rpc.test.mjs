import { test } from "node:test";
import assert from "node:assert/strict";
import { clubErrorMessage, parseInviteResult } from "../lib/club-rpc.ts";

test("mensagem de negócio de PostgREST não é descartada", () => {
  assert.equal(clubErrorMessage({ code: "P0001", message: "A sala já está completa." }), "A sala já está completa.");
  assert.equal(clubErrorMessage({ code: "P0001", message: "Convite inválido, expirado ou já utilizado." }), "Convite inválido, expirado ou já utilizado.");
});

test("erro de função ausente informa código sem detalhes internos", () => {
  assert.match(clubErrorMessage({ code: "42883", message: "function gen_random_bytes(integer) does not exist", details: "private" }), /42883/);
  assert.doesNotMatch(clubErrorMessage({ code: "42883", message: "function gen_random_bytes(integer) does not exist" }), /gen_random_bytes/);
  assert.match(clubErrorMessage({ code: "PGRST202" }), /PGRST202/);
});

test("erros desconhecidos não vazam dados; Error comum funciona", () => {
  assert.equal(clubErrorMessage({ code: "XX000", message: "private" }), "Não foi possível concluir a operação. Código: XX000.");
  assert.equal(clubErrorMessage(null), "Não foi possível concluir a operação.");
  assert.equal(clubErrorMessage(new Error("Falha de conexão")), "Falha de conexão");
});

test("convite válido preserva token e expiração", () => {
  const token = "ab".repeat(32);
  const expiresAt = "2030-01-01T00:00:00Z";
  assert.deepEqual(parseInviteResult([{ token, expires_at: expiresAt }]), { token, expiresAt });
});

test("respostas vazias, token inválido e data inválida são rejeitados", () => {
  for (const data of [null, [], [null], [{ token: "abc", expires_at: "2030-01-01" }], [{ token: "a".repeat(64), expires_at: "invalid" }], [{token: "a".repeat(64), expires_at: "2030-01-01"}, {}]]) {
    assert.throws(() => parseInviteResult(data), /convite válido/);
  }
});
