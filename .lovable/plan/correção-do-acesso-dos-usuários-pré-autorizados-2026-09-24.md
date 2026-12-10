# Correção do acesso dos usuários pré-autorizados

## Objetivo
Permitir que cada usuário pré-autorizado confirme sua identidade pelo próprio e-mail institucional e entre imediatamente na área de Comentários, sem senha compartilhada e sem nova aprovação administrativa.

## Implementação
1. **Verificação segura do e-mail**
   - Criar uma verificação protegida que normalize o endereço informado e responda somente se ele está ativo na lista, sem expor a lista de usuários.
   - Manter Ana Paula Oliveira Souza Nunes e João Divino Barbosa Rodrigues com o perfil “Acesso Pleno”.

2. **Fluxo “Já possuo acesso”**
   - Ao escolher essa opção, solicitar apenas o e-mail institucional.
   - Para um e-mail pré-autorizado e ativo, enviar um link temporário, individual e de uso único para confirmação.
   - Após a confirmação, reconhecer a sessão e liberar imediatamente os Comentários; perfis de Acesso Pleno também mantêm as funções administrativas definidas.
   - Para endereço ausente ou inativo, não enviar acesso e oferecer “Solicitar acesso”.

3. **Preservação dos fluxos atuais**
   - Não criar solicitação para pré-autorizados ativos.
   - Manter a solicitação com aprovação administrativa para os demais usuários.
   - Não alterar dados, indicadores, comentários, anonimização ou outras áreas do painel.

## Validação
- Conferir usuário pré-autorizado comum, não cadastrado e inativo.
- Conferir Ana Paula e João Divino com Acesso Pleno.
- Confirmar que somente o perfil atribuído é concedido, sem permissões administrativas adicionais.
- Verificar o fluxo visível em navegador e a compilação do aplicativo.
