# Até onde a evidência permite avançar

[Resultados por requisito](results-matrix.md) · [Protocolo](hypotheses.md)

**Dá para justificar outra prova isolada com Authkestra. A escolha do motor continua pendente.** O caminho com PostgreSQL mostrou uso único em dois processos. O caminho de navegador mostrou interoperabilidade com dois clientes. Eles usam armazenamentos diferentes e nenhum acopla a conta real à autorização.

## O que resistiu à revisão

Uma reprodução independente do [EXP-002](experiments/EXP-002/README.md) usou cache Cargo, build e banco novos. A recusa de reutilização persistiu após reinício. O token anterior permaneceu válido. Outro revisor repetiu o [EXP-004](experiments/EXP-004/README.md) com ambientes Cargo vazios. Os dois ID tokens passaram, mas o access token antigo perdeu acesso antecipadamente após girar a chave. O comportamento observado derruba a hipótese de que publicar duas chaves basta para garantir continuidade em UserInfo.

A repetição do [Config OP](experiments/EXP-006/README.md) confirmou o resultado na fixture. A revisão encontrou diferença nos metadados do navegador e da fixture. Alinhamos os métodos de autenticação e atributos anunciados, depois repetimos o fluxo dos dois clientes. Essa evidência permanece limitada aos metadados ajustados e à versão registrada.

## O que precisa mudar

1. **Escolha do motor.** [Resolver o conflito do Cargo](experiments/EXP-005/README.md) num derivado só PostgreSQL ou provar persistência alternativa com os mesmos controles. A rotação em UserInfo requer verificação com sobreposição real. Se a solução exigir manter um fork relevante, comparar novamente o serviço separado e a composição.
2. **Piloto integrado.** [O destino após TOTP](experiments/EXP-003/host/README.md) exige desacoplar onboarding e autorização. Usar uma única execução com duas abas, MFA real, decisão persistida, reautenticação concluída e RPs independentes. Hoje esses efeitos estão repartidos entre um teste do painel e uma simulação.
3. **Operação real.** Medir suspensão e revogação com sessões de produtos. Tratar os alertas, validar a distribuição e executar conformidade no perfil publicado. Os [comandos para Basic OP](experiments/EXP-006/README.md) dependem de um servidor navegável na rede da suíte. O [pré-teste](experiments/EXP-006/basic.md) mostra por que a variante estudada não coincide com S256 obrigatório e Basic exclusivo.

A etapa seguinte deve aplicar os critérios eliminatórios antes de comparar custos. Uma prova ausente em outra alternativa continua desconhecida.
