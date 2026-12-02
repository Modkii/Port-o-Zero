# PortãoZero — Relatório de testes (27/11/2026)

## Resumo
| Bateria | Resultado |
|---|---|
| Testes automatizados da API (JUnit + MockMvc, `mvnw test`) | **27/27** passando (6 do painel no Passo 7 + 1 do portão estável no Passo 8) |
| Bateria extrema via HTTP (`testes/teste-extremo-api.js`) | **137/137** passando, rodada de novo no Passo 8 (24 casos do painel no Passo 7; na 1ª rodada do Passo 4c: 101/111) |
| Testes de interface (app na web, tela de celular 375×812) | todos os cenários abaixo ok |
| Compilação do app (bundle web e iOS) | sem erros |

## Bugs encontrados e corrigidos
| # | Problema | Gravidade | Correção |
|---|---|---|---|
| 1 | 6 leituras simultâneas do mesmo QR liberavam 6 vezes | Crítica | Operações que alteram dados rodam uma por vez, com o commit dentro da trava (`ExecutorSerial`) |
| 2 | QR (print) de bilhete cancelado valia para quem comprasse a mesma poltrona depois | Crítica | Cada bilhete tem um token próprio na assinatura HMAC do QR |
| 3 | 10 malas enviadas ao mesmo tempo somavam 50 kg (franquia de 30 kg) | Alta | Serialização (item 1) |
| 4 | Check-ins simultâneos geravam avisos repetidos | Média | Serialização (item 1) |
| 5 | E-mail com espaço nas pontas era recusado | Média | Normalização no DTO antes da validação |
| 6 | Poltrona "2.5" virava poltrona 2 | Baixa | `accept-float-as-int=false` (vira 400) |
| 7 | Requisição com método errado devolvia 500 | Baixa | Tratamento 405/415/400 |
| 8 | Sessão de conta apagada (após reset) ficava presa em erro | Média | Tela "Sua conta não foi encontrada" + "Entrar novamente" |
| 9 | Após reset, número de conta reaproveitado podia mostrar viagens de outra pessoa | Alta | App confere a conta (id + e-mail) antes de abrir a área logada; descarta bilhetes de outro dono; limpa o cache ao sair |
| 10 | Na web, ícones e campos dentro do vidro ficavam invisíveis | Média | Camadas do vidro com `zIndex: -1` |
| 11 | Textos cortados (horário, rótulos, linha de outras viagens) | Baixa | Ajustes de layout |
Proteção extra: o banco recusa poltrona repetida e viagem repetida por pessoa (restrições de unicidade → 409).

## O que a bateria extrema cobre (113 casos)
- HTTP: rota inexistente, método errado, content-type errado, JSON malformado, corpo vazio, CORS, Swagger.
- Conta: e-mail normalizado, caixa diferente, duplicado, limites de nome/e-mail/senha, unicode/emoji, injeção SQL, `<script>`, senha errada, e-mail inexistente (mesma mensagem), resposta sem senha/hash.
- Partidas/poltronas: ordenação, livres coerentes com o mapa, ids inválidos.
- Reserva: poltrona 0/-1/45/61/texto/decimal, passageiro/partida inexistentes, poltrona ocupada, viagem repetida, **15 pessoas disputando a mesma poltrona ao mesmo tempo (só 1 vence)**, reservas paralelas em poltronas diferentes.
- Check-in: inexistente, minúsculas, idempotência, **5 simultâneos**, eventos com `desde` inválido/negativo/enorme.
- Bagagem: limites exatos (30 kg, 1 m, 300 dm³, 5 kg), peso zero/negativo, tipo inválido, **10 malas simultâneas**.
- Validação: sem dados, embarque fechado, QR adulterado, assinatura trocada, QR gigante (20 mil caracteres), ônibus errado, **6 leituras simultâneas**, já embarcado, código manual, **QR de bilhete cancelado**.
- Cancelamento: inexistente, embarcado, libera fila e poltrona, cancelar duas vezes.
- Painel: plataforma 0/21/igual/inexistente, fila -1/501/inexistente, KPI coerente.
- Carga: 100 requisições simultâneas sem erro (~70 ms).

## Passo 7 — painel do terminal (27/11 21h45)
- **JUnit (`PainelTerminalTest`)**: partida cadastrada aparece em `/api/partidas` e no resumo e aceita reserva (código PZ-SJ1020); poltrona acima da capacidade é recusada; 9 corpos inválidos → 400; horário de 7 h atrás → 422; regra da madrugada (23:10 → 00:40 aceita, 12:00 recusada); sigla do destino; `/` e `/painel` redirecionam para `/painel/`; fila do portão.
- **Bateria HTTP**: os mesmos casos via rede + destino com HTML guardado como texto, 10 cadastros em paralelo com IDs únicos, abrir embarque duas vezes (422) e reset apagando as partidas novas.
- **Navegador (painel + app lado a lado)**: troquei a plataforma do Rio de 12 para 14 no painel e o banner "Mudança de plataforma" apareceu no app da Ana em menos de 3 s, com a plataforma já trocada no cartão; partida cadastrada pelo formulário apareceu em "Nova viagem" com 40 lugares livres; "Abrir embarque" mudou o status; QR validado subiu "Embarcados por QR" para 1 e "Fila economizada" para 0,3 min; destino `<img onerror>` ficou escrito na tabela, sem executar; sem API o selo vira "sem conexão" e os dados continuam na tela.
- **Bug de layout corrigido**: em telas de 1024 a 1440 px a tabela de partidas empurrava a página para o lado e cortava "Abrir embarque". Juntei check-in e embarque numa coluna, apertei o espaçamento e só uso duas colunas a partir de 1380 px. A tabela cabe inteira em 1024 e 1440 px.
- **Passo 6 (câmera) conferido sem iPhone**: tirei um print do QR desenhado pelo app, decodifiquei com OpenCV e deu exatamente o QR da API (`PZ-RJ1023.<assinatura>`); esse texto validado deu LIBERADO, o mesmo print de novo deu NEGADO (já embarcado) e com 1 caractere trocado deu NEGADO (QR inválido). Falta só o teste físico da câmera no iPhone.

## Passo 8 — teste ponta a ponta de todas as funções (27/11 21h55)
Feito no navegador em tamanho de celular (375×812), com o painel aberto em outra aba e a API real.

| Área | O que foi testado | Resultado |
|---|---|---|
| Entrar | campos vazios, senha errada, contas de demonstração (Ana, Bruno, Dona Cida) | mensagens certas; entrada ok |
| Criar conta | e-mail repetido, senha com 3 letras, conta válida | "Já existe uma conta…", "Mínimo de 6 caracteres", conta criada e já logada |
| Sessão | recarregar a página, sair, conta apagada pelo "Reiniciar demo" | continua logado; sai; tela "Sua conta não foi encontrada" + "Entrar novamente" |
| Servidor | endereço errado, "Usar o padrão" | "Não respondeu…"; volta ao padrão e salva |
| Estados vazios | Viagens, Bilhete e Avisos sem viagem | textos e botão "Adicionar viagem" |
| Nova viagem / poltrona | lista com preço e lugares livres, poltrona ocupada, poltrona tomada por outra pessoa no meio da escolha, confirmar | ocupada não seleciona; conflito avisa e repinta o mapa; viagem criada |
| Várias viagens | segunda viagem, trocar a viagem em foco, cancelar com confirmação | "Outras viagens" ok; cancelada some e a poltrona volta a ficar livre |
| Check-in | passageiro comum e prioridade | portão recomendado; Dona Cida usa a fila preferencial |
| Bagagem | mala de 18 kg, depois mala de 23 kg | aprovada com etiqueta QR; recusada "ficaria em 41,0 kg" |
| Bilhete | QR, troca entre bilhetes, embarcado | QR por bilhete; selo "Embarcado às…" |
| Avisos | troca de plataforma e abertura de embarque pelo painel, embarque confirmado | banner em até ~3 s, cartão atualizado, lista e contador ok |
| Fiscal | embarque fechado, abrir embarque pela tela, liberado, já utilizado, ônibus errado, não encontrado, código em minúsculas, QR adulterado, QR completo digitado, trocar de ônibus | todos os motivos certos; contadores e "embarcados X/Y" sobem |
| Sem conexão | API "fora" no meio do uso | aviso "Sem conexão… dados salvos às…", bilhete com QR continua na tela, check-in avisa para tentar depois; ao voltar, funciona |
| Painel | trocar plataforma, abrir embarque, filas, nova partida, reiniciar demo, celular (375 px) | ok; em 375 px a tabela rola dentro do cartão |
| Compilação | `expo export` para iOS e Android | os dois exportam sem erro; console do app sem erros de JavaScript |

**Bugs encontrados e corrigidos no Passo 8**
1. **Portão diferente no aviso e no cartão** (servidor): depois do check-in, o cartão recalculava o portão contando o próprio passageiro na fila e podia mandar para outro portão (Bruno: aviso "Portão 2", cartão "Portão 3"). Agora o passageiro não conta a si mesmo e, depois do check-in, o caminho fica no portão escolhido (só muda com troca de plataforma). Teste novo `portaoEstavelDepoisDoCheckin`.
2. **Avisos antigos depois de "Reiniciar demo"** (app): o sininho continuava com avisos de antes do reinício. Agora, quando o bilhete é recriado no servidor (QR novo), o app troca o histórico salvo pelo do servidor, sem banner falso.
3. **Avisos sumiam ao abrir o app sem conexão** (app): a lista salva era apagada porque a lista de bilhetes vinha vazia. Agora fica como estava até a conexão voltar.
4. **Fiscal: QR completo digitado não validava** (app): o campo transformava tudo em maiúsculas e mandava como código. Agora um texto com "." é enviado como QR (útil para leitor de código USB) e o QR adulterado dá "QR inválido".
5. **Painel: digitar a plataforma juntava com o número antigo** ("12" + "19" = "1219"). Agora o campo seleciona o número ao receber o foco.

**Não testado (precisa do aparelho):** a leitura pela câmera do iPhone no modo Fiscal. O caminho foi provado decodificando o QR desenhado pelo app (Passo 6). O Expo avisa que `expo` 58.0.26 tem versão mais nova recomendada (~58.1.0); o app compila e roda, então não atualizei às vésperas da entrega.

## Testes de interface (app)
Entrar: campos vazios, e-mail inválido, senha errada, e-mail repetido no cadastro · criar conta · contas de demonstração · sessão mantida ao recarregar · conta com prioridade (fila preferencial) · adicionar viagem (lista → mapa → confirmar) · **conflito de poltrona** (outra pessoa reservou antes: mensagem + mapa atualizado) · cancelar com confirmação · outras viagens · **API desligada**: faixa "sem conexão", dados salvos, cancelar recusado com segurança, lista de partidas salva, app reabre logado · servidor inválido não é salvo · conta apagada · conta reaproveitada.

## Limitações conhecidas (MVP)
- Sem token/JWT: as rotas por passageiroId não exigem login no servidor.
- Banco H2 em memória: reiniciar a API apaga contas criadas (as de demonstração voltam).
- Serialização das alterações vale para uma instância da API; com várias instâncias, usar lock no banco.
- Liquid Glass nativo só em iOS 26+; o visual no iPhone não foi conferido por mim (testes de interface feitos na web).
