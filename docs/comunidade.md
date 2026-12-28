# Clube da Meia-Noite • proposta para a comunidade

A branch começa com um classificador experimental isolado em lib/reader-affinity.ts. Nenhuma descoberta fica ativa nesta etapa.

## Limites de visibilidade
- Conta individual e estante privadas por padrão. A pessoa escolhe obras, gêneros e intenções que deseja exibir. Não migrar estantes, notas, bilhetes, cofres ou presença existentes para o catálogo público.
- Criar catálogo com identidade por obra e edição. Não deduzir afinidade por título solto ou por ID de exemplar pessoal.
- Manter salas atuais como duplas privadas. Casal é uma personalização opcional. Clubes têm associações próprias, sem compartilhar dados entre grupos.
- Antes de integrar a função, filtrar candidatos no servidor por consentimento, elegibilidade, bloqueios e dispensas. Aplicar RLS e testar acesso cruzado com contas separadas. Nunca enviar ao navegador o conjunto de perfis privados ou pontuações internas.
- Primeira versão de descoberta entre adultos. Sem localização, presença, confirmação de leitura ou exposição automática de atividade.

## Piloto
1. Perfil voluntário com até cinco destaques e objetivos. Oferecer leitura individual sem criar sala. Manter progresso pessoal fora dos clubes e preservar o histórico antigo.
2. Página da obra com perguntas e respostas, marcadores de spoiler por edição/unidade e ocultação quando progressos forem incomparáveis. Mostrar grupos por obra mesmo sem sugestões pessoais.
3. Convite contextual único, recusa silenciosa, limites de envio, bloqueio bilateral, denúncia e fila de moderação antes de liberar chat. Conversas privadas apenas após aceite explícito. Sem XP por interações.
4. Avaliar conversas com resposta espontânea e leituras conjuntas iniciadas, junto com bloqueios e denúncias. Não otimizar por tempo de tela.

## Regras a revisar separadamente
Agregar XP diário, bloquear duplicatas, persistir conquistas, versionar metas e exigir acordo para trocar pactos. Simular impacto no histórico antes de qualquer recálculo.
