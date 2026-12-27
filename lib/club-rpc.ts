// PostgREST rejeita RPCs com objetos simples, não necessariamente Error.
function errorRecord(error: unknown): Record<string, unknown> {
  return error !== null && typeof error === "object" ? error as Record<string, unknown> : {};
}

export function clubErrorMessage(error: unknown): string {
  const record = errorRecord(error);
  const code = typeof record.code === "string" && /^[A-Z0-9]{5,10}$/.test(record.code) ? record.code : "";
  const message = typeof record.message === "string" ? record.message.trim() : "";
  // P0001 são as mensagens de negócio emitidas pelas funções da aplicação.
  if (code === "P0001" && message) return message;
  if (code === "42883" || code === "PGRST202") return "Uma função do banco está indisponível. Verifique as migrations do Supabase (" + code + ").";
  if (code === "42501") return "Você não tem permissão para realizar esta operação.";
  if (code === "PGRST301" || code === "PGRST303") return "Sua sessão expirou. Entre novamente.";
  if (code === "23514") return "A operação não atende às regras do clube. Atualize a página e tente novamente.";
  if (error instanceof Error && message && !code) return message;
  return "Não foi possível concluir a operação." + (code ? " Código: " + code + "." : "");
}

export function parseInviteResult(data: unknown): { token: string; expiresAt: string } {
  const result = Array.isArray(data) && data.length === 1 ? errorRecord(data[0]) : {};
  const token = result.token;
  const expiresAt = result.expires_at;
  // A RPC gera 32 bytes aleatórios codificados em hexadecimal.
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token) ||
      typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt))) {
    throw new Error("O banco não retornou um convite válido. Gere um novo link.");
  }
  return { token, expiresAt };
}
