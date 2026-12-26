# Navegação proposta para revisão

**Três decisões para aprovar.** Ligar a aplicação ao publicador e à trilha administrativa. Separar o acesso concedido pelo membro dos cadastros que ele mantém. Oferecer ajuda no ponto em que o integrador precisa escolher um valor. O [mapa atual](information-architecture.md) e os [ensaios](task-analysis.md) explicam a ordem.

As caixas abaixo representam tarefas. Os únicos destinos novos sugeridos no admin são detalhes ou recortes de objetos que o operador já pode consultar. Em primeiro lugar, experimentar links com filtros exatos e detalhes incorporados à lista atual. As URLs públicas e os contratos OAuth, OIDC e MCP permanecem estáveis.

```mermaid
flowchart TD
    ID["Minha conta"] --> Resumo["Aplicações conectadas · Agentes MCP · Atividade"]
    ID --> Perfil["Meu perfil"]
    ID --> Seg["Segurança"]
    Seg --> Cred["Dispositivos · Fatores · Tokens pessoais"]
    ID --> Apps["Minhas aplicações"]
    Apps --> Criar["Nova aplicação"]
    Apps --> App["Aplicação e ambiente"]
    App --> Integrar["Configuração · Testar login · Credenciais"]
    App --> Projeto["Sobre o projeto · Página pública · Atividade"]
    Criar --> Ajuda["Guia na seção da tarefa"]
    Integrar --> Ajuda
    Cred --> Ajuda
    Resumo --> Ajuda
    Ajuda --> Markdown["Markdown e recursos MCP"]
    ID -. "somente administrador" .-> Admin["Administração"]
    Admin --> Contas["Contas"]
    Admin --> Lista["Aplicações"]
    Lista --> Fila["Em análise"]
    Contas -->|Apps publicados| Lista
    Lista -->|Publicador| Contas
    Contas --> Eventos["Histórico de acessos"]
    Lista --> Eventos
    Lista --> Audit["Auditoria de decisões"]
    Audit -->|Operador| Contas
    Admin --> Chaves["Chaves"]
```

## 1. Administração

**O que vale preservar.** A barra lateral já dá acesso rápido a Gestão e Segurança. Em análise continua sendo um filtro persistente de Aplicações com contador. Manter a distinção entre administração do ID e ferramentas internas do starter.

**O que deve mudar.** O cabeçalho informa o recorte atual e quantos resultados restam. Na primeira leitura da fila, dar espaço ao domínio e ao responsável. Colocar os totais globais em um resumo recolhível quando a lista estiver filtrada. Em tela larga, testar linhas alinhadas. Em 390 px, manter a ordem em blocos e ações de pelo menos 44 px, com retorno completo acessível antes de aprovar.

```text
Gestão  /  Aplicações  /  Em análise                   20 pendentes
[ Buscar por nome, domínio ou Client ID     ] [ Buscar ]  [ Filtros ]
Exibindo 1–8 de 20                                    [ Ver totais ]

Clube de Leitura 160       Produção       clube160.example.test
Publicador  Membro 160 · #160 ↗           [ Conferir cadastro ]
  Ao expandir   Projeto • Client ID • URL de retorno completa
                Histórico de acessos • Auditoria • Guia de retorno
                [ Recusar ] [ Aprovar ] → confirmar cadastro e destino
```

A expansão é uma possibilidade para dados secundários. Comparar também uma linha com ação direta que abre a confirmação completa. Não introduzir uma etapa obrigatória se o operador já tiver contexto suficiente. Aprovação e recusa permanecem individuais.

| Origem | Destino proposto | Regra de contexto |
|---|---|---|
| Conta → Apps publicados | Lista com filtro exato de publicador | Resolver conta ↔ subject no servidor. Se faltar vínculo, mostrar vazio, sem cair na lista global. |
| Aplicação → Publicador | Conta inequívoca | Nome + número, UUID disponível nos detalhes. Conservar contexto da fila, página e item. |
| Conta ou aplicação → Histórico | Eventos de acesso | Mostrar unidade, origem e filtros aplicados. Uma consulta por ID de conta deve ser distinta da busca por texto. |
| Aplicação → Auditoria | Ações sobre esse alvo | Operação legível, intervalo com fuso, alvo e operador separados. Mostrar filtros ativos e limpar um por vez. |
| Auditoria → Operador ou alvo | Conta ou aplicação de acordo com o tipo | Usar a operação para interpretar o tipo. Se o dado for antigo ou ambíguo, mostrar o valor literal sem inventar vínculo. |

Só consultar dados já autorizados na administração, em lote para o conjunto paginado. Não incluir e-mail administrativo, IDs internos de terceiros ou motivos de análise nas respostas públicas, no painel do dono ou no MCP. O vínculo de publicador prova autoria do cadastro no ID. A posse do domínio é outra questão.

**Ponto de decisão.** Testar esses caminhos com o operador antes de adotar busca global. Se a primeira escolha continuar falhando por falta de identificação do tipo de dado, experimentar busca agrupada por entidade com resultados autorizados e medir acertos. Uma paleta de comandos só merece manutenção se reduzir o custo em tarefas recorrentes observadas.

## 2. Conta e segurança

```text
Minha conta                              [ Meu perfil ] [ Segurança ]
[ Apps conectados · 88 ] [ Agentes MCP ] [ Atividade ] [ Guia MCP ↗ ]

Aplicações conectadas                        Atividade recente
[ Buscar em todas as conexões          ]     Até 8 eventos em 30 dias
Nome • domínio • última atividade            Login realizado …
[ Retirar acesso ]                           Acesso permitido …
[ Ver mais conexões ]

Agentes MCP
Nome • retorno • permissões concedidas       [ Desconectar agente ]
```

- Usar primeiro o resumo existente. Atalhos de seção movem foco e rolagem ao título. Em celular, quebrar os atalhos em linhas. Testar a primeira dobra com nome longo, operação em andamento e texto ampliado.
- Separar “Aplicações conectadas” de “Minhas aplicações”. A primeira lista responde onde a pessoa autorizou login. A segunda mostra o que ela cadastrou para outras pessoas usarem. Na troca de perfil, preservar o nome e o ambiente do cadastro.
- Em Segurança, oferecer índice para senha, métodos, recuperação, dispositivos e tokens pessoais. Indicar Segurança na rota de tokens. Permitir cancelar uma reautenticação com retorno previsível e sem aprovar o pedido.
- Em ações de alto impacto, explicitar quais sessões, agentes e tokens serão afetados antes de confirmar. Exemplo para sair dos outros dispositivos, conforme USR-02, “Você continua neste dispositivo. Os agentes MCP precisarão de nova autorização. Seus tokens pessoais continuam válidos.” Verificar o efeito específico de cada operação antes de reutilizar o texto.

## 3. Experiência de integração

O [mapa completo](developer-experience.md#referências-de-integração-dentro-do-app) especifica os destinos do painel. O padrão proposto é uma ação curta com o nome da dúvida ao lado da decisão. Mostrar apenas a ajuda que se aplica ao estado presente.

```text
Minhas aplicações  /  Clube de Leitura                Teste · Ativa
clube.example.test                       [ Como integrar ] [ Testar login ]

Configuração do cliente
URL de retorno    [ http://localhost:8000/             ]
                  [ Ver exemplos de retorno ↗ ]
Resultado         O caminho é diferente do cadastrado.
                  [ Como conferir a URL ↗ ]

Credenciais       [ Guardar o segredo no servidor ↗ ]
Sobre o projeto   Página pública desativada            [ Editar ]
Atividade         30 eventos recentes                  [ Ver histórico ]
```

Esboço de hierarquia. O comparador serve para testar localmente. Não habilitar edição de callback ou histórico além dos eventos permitidos. A entrega do segredo de uso único permanece prioritária e mascarada. Fora dela, configurar e testar aparecem antes da lista de eventos. Em produção pendente, a primeira orientação explica a análise. Em app recusado ou desativado, mostrar o estado, as ações ainda disponíveis e o caminho para a documentação.

**Contrato entre painéis**

1. Definir os destinos em helpers de URL do painel consumidor. Usar os artigos de `panel-docs/resources/markdown` como fonte editorial. Nenhum import direto entre painéis.
2. O link para outra área usa navegação nativa. Quando houver formulário, teste em andamento ou segredo de uso único, indicar nova aba e usar isolamento de janela e referenciador. O artigo recebe só caminho e seção. Nunca enviar dados digitados, endereço de callback do usuário, código, token ou rascunho na URL da ajuda.
3. Validar cada âncora contra o artigo renderizado. Se o título mudar, preservar o ID anterior ou atualizar as referências no mesmo commit. Manter o título visível sob o cabeçalho e oferecer navegação por teclado e cópia do link da seção.
4. Publicar o mesmo conteúdo para navegador, Markdown e agente. Incluir o guia Laravel/Socialite somente com instalação reproduzível e estágio de distribuição explícito. Se o build não tiver docs, configurar um destino público equivalente ou omitir a ação, com teste dos dois modos.

## 4. Regras de apresentação a aprovar

O [DESIGN.md](../../DESIGN.md) pode mudar. A [proposta por seção](design-system.md#alterações-propostas-para-designmd) registra o que incorporar e validar. Preservar a leitura atual dos artigos, os indicadores textuais, os diálogos com retorno de foco e a identidade da He4rt. Rever densidade de filas, diferenciação em telas estreitas, ajuda em formulários e rótulos entre painéis. Usar “Em análise” e “Recusada” tanto no app quanto no admin, mantendo os valores internos e a distinção entre ambiente, status e publicação.
