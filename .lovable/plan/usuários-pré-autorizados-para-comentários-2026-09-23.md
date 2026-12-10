# Usuários pré-autorizados para Comentários

## Objetivo
Liberar automaticamente o acesso aos Comentários para os 37 servidores informados, usando o e-mail institucional confirmado, sem criar solicitações e sem conceder qualquer permissão administrativa.

## Implementação
1. **Cadastro seguro no backend**
   - Criar a lista de usuários pré-autorizados com nome, órgão, e-mail, status e data de inclusão.
   - Inserir os 37 usuários como ativos, com e-mails normalizados e sem duplicidades.
   - Restringir consulta e manutenção da lista exclusivamente ao Administrador GASP/SEAD.

2. **Regra automática de acesso**
   - Autorizar Comentários quando o usuário já possui acesso aprovado ou quando seu e-mail confirmado corresponde a um cadastro ativo.
   - Comparar o endereço completo, ignorando maiúsculas/minúsculas e espaços externos.
   - Não criar perfil administrativo, função administrativa ou solicitação pendente para usuários pré-autorizados.
   - Bloquear novas solicitações para e-mails pré-autorizados ativos e orientar o usuário a entrar com esse e-mail.

3. **Gestão administrativa**
   - Manter a aba atual “Solicitações de Acesso”.
   - Adicionar a aba “Usuários Pré-Autorizados” com pesquisa por nome, e-mail ou órgão.
   - Permitir adicionar, editar, ativar, desativar e excluir registros.
   - Exibir Nome, Órgão, E-mail, Status e Data de inclusão.

4. **Integração da tela de acesso**
   - Atualizar a verificação do acesso aos Comentários para considerar a nova lista.
   - Preservar o fluxo atual para todos os demais usuários e todos os acessos já aprovados.

## Segurança e validação
- O acesso automático só será concedido após confirmação do e-mail na autenticação.
- Toda operação administrativa continuará validando a função Administrador GASP/SEAD no backend.
- Validar os 37 registros ativos, alternância ativo/inativo, pesquisa, inclusão/edição/exclusão e ausência de permissões administrativas adicionais.
- Conferir compilação e as telas afetadas em navegador, sem alterar indicadores, comentários, filtros ou layout geral.
