# Estante pessoal e clubes privados

Piloto independente do fluxo de dupla. Depois de entrar na conta, use **Estante pessoal** no cabeçalho ou na tela de criação da primeira dupla. **Voltar** abre a experiência anterior. O piloto inicia vazio. A migração não copia nem altera as leituras antigas.

## Validar em homologação

1. Configure um projeto Supabase de teste com Auth e as migrações do repositório. A nova migração é `20261230000100_reader.sql`. Mantenha o schema midnight fora dos schemas expostos. A API usa a função pública reader_space, restrita a usuários autenticados.
2. Use as credenciais públicas do projeto de teste em NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Execute npm ci, npm test, npm run test:db, npm run lint, npm run build e npm run typecheck. Em npm run preview abra /clube-da-meia-noite/ e entre com duas contas em navegadores diferentes.
3. Crie uma obra com título e autor em cada conta. Verifique o isolamento. Crie uma sala com a primeira conta e compartilhe o código de uso único de 24 horas. Entre usando a segunda. Teste também uma sala sem o segundo membro.
4. Em Explorar, selecione a mesma obra e intenção em cada perfil. Verifique que o resultado deixa de aparecer após desativar e atualizar. Somente participantes atuais podem usar este recurso. A correspondência usa título, autor e formato iguais, ignorando maiúsculas. Não há catálogo canônico. Marcar spoiler oculta a mensagem na tela, sem restringir a leitura pelos membros.
5. Proponha de duas a seis cartas. O acordo pausa o placar até a aprovação e invalida convites. Uma recusa restaura o placar livre. O servidor escolhe a carta após a última aprovação. A saída de um membro cancela o acordo da semana. O criador permanece na sala. O histórico mostra até 12 disputas encerradas com acordo. A apuração ocorre no primeiro acesso após a virada semanal em Recife. Não há cron externo.
6. Teste a releitura e o limite diário. Cada 10 minutos acumulados no dia rende 10 pontos até 90. Os pontos entram quando o bloco fecha, em cada sala ativa. As sessões são manuais. Não há prova de tempo efetivo de leitura. Os bônus diários e semanais são pessoais.

## Limites do piloto

O teste de banco usa PGlite, identidades locais e roles de teste. Não valida Auth ou PostgREST reais. Atualize manualmente para sincronizar. O cronômetro é temporário e deve ser salvo antes de trocar de tela. Decorações são locais à tela. A descoberta pública, conversas diretas, denúncia e moderação não estão habilitadas. Não abrir cadastro social público sem controles de segurança. Não há migração automática de histórico da dupla, dos arquivos de demonstração ou das moedas. Use o fluxo anterior para consultar dados legados.
