# Prompt · fase 4 · Síntese e decisão arquitetural

Execute a fase 4 da pesquisa do He4rt ID. Leia `docs/research/README.md` e `docs/research/4-step/README.md`. Siga as regras comuns de execução, revisão e commits. Retome do último registro e confira os insumos antes de alterar o estado da fase.

## Pergunta

Qual alternativa atende à He4rt com o menor custo sustentável de manutenção? Em quais condições deveríamos rever essa conclusão?

## Decisão baseada em evidências

1. Confira a cadeia REQ → IMPL → EXP. Registre em `decision-matrix.md` diferenças de versão, lacunas e resultados contraditórios. Identifique quais diferenças exigem repetir um experimento. Não atribua nota a resultados desconhecidos.
2. Aplique primeiro os critérios eliminatórios de segurança, conformidade, licenciamento e produto. Classifique cada candidato como elegível, descartado ou pendente, com justificativa. Separe impedimentos para o piloto de impedimentos para produção.
3. Antes de pontuar, registre em um commit a escala, os pesos, a justificativa e a regra para dados ausentes. Considere a adaptação ao Sycorax, esforço de integração, operação, manutenção upstream, governança de chaves e reversibilidade. Evite contar duas vezes o mesmo custo.
4. Compare as alternativas elegíveis pelos mesmos critérios e cite as evidências de cada nota. Publique a fórmula e os cálculos. Calcule cenários alternativos para os pesos mais influentes. Indique quando a escolha muda. Se restar apenas uma opção, explique as eliminações. Se nenhuma for elegível, documente o bloqueio.
5. Em `final-recommendation.md`, apresente a conclusão, seu grau de confiança, a melhor alternativa restante, o principal argumento contrário e a evidência que mudaria sua posição. Diferencie decisão de produto, recomendação de arquitetura e autorização para produção.

## Arquitetura e decisões

Em `architecture.md`, descreva a arquitetura sustentada pelos resultados ou, se a escolha estiver pendente, os limites comuns às alternativas. Inclua diagramas Mermaid de componentes, fluxo de login e modelo de dados.

- Identifique o dono da identidade, das concessões, das credenciais, das sessões e dos dados dos produtos. Delimite o que sai do ID e o que permanece local.
- Mostre as dependências entre crates, o papel de cada painel e a montagem no servidor. Justifique o que permanece em accounts e o que exige um novo domínio ou adaptador.
- Mapeie endpoints, conteúdo de Discovery, sessões, consentimento, revogação, armazenamento, auditoria e rotação de chaves. Diferencie caminhos obrigatórios do protocolo e escolhas locais de publicação.
- Registre componentes reutilizados, adaptados, próprios e descartados. Identifique o responsável proposto por acompanhar releases, licenças, correções e compatibilidade futura.

Crie em `decisions/` um registro de decisão arquitetural (ADR) por escolha significativa. Use nomes como `001-motor-oidc.md`. Inclua estado, problema, alternativas, requisitos, evidências, recomendação, consequências, riscos, reversibilidade e gatilhos de revisão. Preserve propostas como propostas até a decisão efetiva.

## Plano e revisão

Organize `implementation-plan.md` por entregas verificáveis. Comece pelo menor fluxo funcional entre conta e um cliente interno. Depois valide o segundo cliente e os critérios para abrir o console a terceiros. Para cada entrega, identifique dependências, escopo, critérios de aceite, testes, risco, reversão e evidência necessária para avançar.

Peça ao revisor que refaça os cálculos, reconstrua uma decisão a partir do código original e identifique a melhor objeção técnica. Registre o desfecho. Atualize o índice geral com links para a recomendação, os ADRs e as pendências. Encerre a pesquisa sem implementar o produto.

## Encerramento

Confira o critério de saída no README desta fase. Atualize o registro local e o índice geral. Entregue um resumo executivo com links para as evidências, incertezas restantes e a próxima ação. Se a solicitação era apenas para esta fase, encerre aqui.
