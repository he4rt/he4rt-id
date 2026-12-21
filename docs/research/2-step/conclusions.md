# O próximo teste que vale executar

[Comparação por requisito](reuse-matrix.md) · [Fontes](repositories.md)

**Prioridade 1.** [IMPL-001](implementations/authkestra.md) fornece autorização, troca e um adaptador PostgreSQL à parte. Testar o conjunto publicado com a feature postgres no ambiente do starter. Se for incompatível ou perder a garantia de uso único, distinguir falha do adaptador e falha do protocolo. Sem prova de persistência, não escolher o motor para o piloto.

**Prioridade 2.** Validar a fronteira com [HOST](implementations/sycorax.md). Dois clientes, duas abas e uma autenticação retomada após MFA. Confirmar emissão mínima, recusa, sessão e rotação. Se o custo envolver reconstruir interação ou formato de identidade, reabrir a comparação com [IMPL-002](implementations/composition.md).

**Prioridade 3.** Verificar a composição via APIs públicas. Descartar se exigir dependência de campos privados. Confrontar a manutenção das duas opções com [IMPL-003](implementations/hydra.md) caso seja preciso assumir um fork. Nenhum descarte dos finalistas por mera contagem de dependências. As três referências secundárias ficaram fora pelos motivos do inventário.

**Revisão independente.** O revisor seguiu a URI inválida até DirectError, distinguiu erro de escopo em retorno válido e confirmou que a tentativa de troca consome o código antes de verificar o verifier. Isso afeta a retomada após falha. A revisão também identificou um custo omitido do gerenciamento de chaves. A ficha agora discrimina rotação para o RP e para UserInfo. Incluir prova de continuidade em ambos.
