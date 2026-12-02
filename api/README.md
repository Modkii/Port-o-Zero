# PortãoZero · API (backend)

API REST em **Spring Boot 3.3.5 / Java 17** que guarda passageiros, partidas, bilhetes, bagagens e avisos, aplica as regras de embarque e serve o painel web do terminal. O app (pasta `mobile/`) e o painel (`/painel`) usam apenas esta API.

Visão geral do projeto e roteiro de demonstração: [`../README.md`](../README.md).

## Rodar e testar

```bash
./mvnw spring-boot:run      # sobe em http://localhost:8080 (Windows: mvnw.cmd spring-boot:run)
./mvnw test                 # 28 testes JUnit + MockMvc
```

| Endereço | O que é |
|---|---|
| `/painel` (e `/`) | Painel do terminal |
| `/swagger-ui.html` | Swagger com todas as rotas e exemplos |
| `/v3/api-docs` | Especificação OpenAPI em JSON |
| `/h2-console` | Console do banco (JDBC URL `jdbc:h2:mem:portaozero`, usuário `sa`, sem senha) |

## Configuração (`src/main/resources/application.properties`)

| Propriedade | Valor padrão | Para que serve |
|---|---|---|
| `server.port` | `8080` | Porta da API |
| `spring.datasource.url` | `jdbc:h2:mem:portaozero` | Banco H2 em memória (recriado a cada início) |
| `spring.jpa.hibernate.ddl-auto` | `create-drop` | Tabelas criadas a partir das entidades |
| `spring.jackson.deserialization.accept-float-as-int` | `false` | Número decimal onde se espera inteiro (ex.: poltrona 2.5) dá 400 em vez de arredondar |
| `portaozero.qr.segredo` | (texto de exemplo) | Chave do HMAC que assina o QR. **Troque em produção.** |
| `portaozero.kpi.segundos-validacao-manual` | `25` | Estimativa de tempo da validação manual, usada no indicador |
| `portaozero.kpi.segundos-validacao-qr` | `6` | Estimativa de tempo da validação por QR |

**Perfil Oracle** (`application-oracle.properties`): `./mvnw spring-boot:run -Dspring-boot.run.profiles=oracle`, com as variáveis `ORACLE_USER` e `ORACLE_PASSWORD`. Usa o servidor Oracle da FIAP e `ddl-auto=create`. Não foi testado nesta sprint.

## Organização do código

Pacote base: `br.com.fiap.portaozero`. Toda classe tem um comentário de cabeçalho explicando o seu papel.

| Pacote | Conteúdo |
|---|---|
| `controller` | Rotas REST (uma classe por recurso) e o `HomeController`, que abre o painel em `/` e `/painel` |
| `service` | Regras de negócio. Destaques: `BilheteService` (reserva, cancelamento, check-in), `RecomendacaoService` (portão mais rápido), `QrService` (assinatura HMAC), `ValidacaoService` (fiscal), `BagagemService` (franquia ANTT), `PainelService` (operação do terminal), `DadosDemoService` (dados de exemplo), `ExecutorSerial` (operações em série) e `Mapeador` (entidade → resposta) |
| `model` | Entidades JPA e enums de status |
| `repository` | Interfaces Spring Data JPA |
| `dto` | Records de entrada (com Bean Validation e mensagens em português) e de saída |
| `exception` | Exceções de negócio e o `GlobalExceptionHandler`, que padroniza os erros |
| `config` | CORS para o app, Swagger e o `PasswordEncoder` (BCrypt) |

## Modelo de dados

```mermaid
erDiagram
    TERMINAL ||--o{ PORTAO : tem
    TERMINAL ||--o{ PARTIDA : tem
    PARTIDA ||--o{ BILHETE : vende
    PASSAGEIRO ||--o{ BILHETE : possui
    PORTAO ||--o{ BILHETE : "recomendado para"
    BILHETE ||--o{ BAGAGEM : declara
    BILHETE ||--o{ EVENTO : recebe
```

| Entidade (tabela) | Campos principais |
|---|---|
| `Terminal` (PZ_TERMINAL) | nome, cidade |
| `Portao` (PZ_PORTAO) | nome, posicaoMetros (no saguão), filaAtual, segundosPorPessoa |
| `Partida` (PZ_PARTIDA) | viacao, origem, destino, sigla, horario, plataforma, prefixoOnibus, capacidade, preco, status |
| `Passageiro` (PZ_PASSAGEIRO) | nome, email (único), senhaHash (BCrypt), prioridade, perfilDemo |
| `Bilhete` (PZ_BILHETE) | codigo, poltrona, status, portaoRecomendado, checkinEm, embarcadoEm, tokenQr |
| `Bagagem` (PZ_BAGAGEM) | tipo, pesoKg, altura/largura/comprimento (cm), etiqueta |
| `Evento` (PZ_EVENTO) | tipo, titulo, mensagem, criadoEm (são os avisos do app) |

Restrições no banco: uma poltrona por partida (`UK_BILHETE_POLTRONA`) e uma viagem por passageiro em cada partida (`UK_BILHETE_PASSAGEIRO_PARTIDA`).

Status: bilhete `EMITIDO → CHECKIN → EMBARCADO`; partida `PROGRAMADA → EMBARQUE_ABERTO → ENCERRADA`. O embarque abre 20 minutos antes do horário.

## Regras de negócio

**Portão recomendado** (`RecomendacaoService`)
- Tempo de cada portão = fila × segundos por pessoa (15 s) + caminhada.
- Caminhada = (|posição do portão − plataforma × 10 m| + 30 m) × 1,2 s/m.
- Passageiro com prioridade conta a fila preferencial: fila ÷ 3, arredondado para cima.
- O app mostra o portão mais rápido e quanto ele economiza em relação ao mais lento.
- No check-in, o passageiro entra na fila do portão escolhido. Depois disso, o cálculo não conta o próprio passageiro, e o caminho só muda numa troca de plataforma (`PainelService.reorientar`).

**QR assinado** (`QrService`)
- Formato `CODIGO.ASSINATURA` (ex.: `PZ-RJ1023.0uhCUv0WDqZ79IrC`).
- Assinatura = HMAC-SHA256(código + token do bilhete) com a chave do servidor, em Base64 URL, com 16 caracteres.
- O token é novo a cada bilhete: se a viagem for cancelada e a poltrona vendida de novo, o QR antigo não vale.
- A comparação é feita em tempo constante, e textos com mais de 200 caracteres são recusados.

**Validação no portão** (`ValidacaoService`). Entrada `{ "qr": "...", "partidaId": 1 }` (câmera) ou `{ "codigo": "PZ-RJ1023", "partidaId": 1 }` (código digitado).

| Motivo | Resultado | Quando |
|---|---|---|
| `OK` | LIBERADO | Assinatura válida, ônibus certo, embarque aberto, bilhete não usado |
| `QR_INVALIDO` | NEGADO | Texto fora do formato ou assinatura que não confere |
| `NAO_ENCONTRADO` | NEGADO | Código que não existe |
| `ONIBUS_ERRADO` | NEGADO | Bilhete de outra partida (a mensagem diz destino, horário e plataforma certos) |
| `EMBARQUE_FECHADO` | NEGADO | O embarque ainda não foi aberto |
| `JA_EMBARCADO` | NEGADO | O bilhete já foi usado (a mensagem diz a hora) |

**Bagagem** (`BagagemService`, Res. ANTT 1.432/2006)
- Bagageiro: até 30 kg e 300 dm³ no total, cada volume com a maior medida até 100 cm.
- Porta-embrulhos: até 5 kg.
- Aprovada → 201 com a etiqueta `PZ-BG-xxxx`. Recusada → 200 com `aprovada: false` e a lista de motivos.

**Cadastro de partida** (`PainelService.cadastrarPartida`)
- Destino e viação entre 2 e 80 letras; plataforma de 1 a 20; de 10 a 60 lugares; preço de 0 a 2000.
- O horário `HH:mm` vale para hoje. Se já passou, só é aceito como madrugada seguinte quando faltam até 6 horas; senão dá 422.
- A sigla do código do bilhete vem do destino: "São José dos Campos" → `PZ-SJ…`.

**Operações em série** (`ExecutorSerial`)
- Reserva, cancelamento, check-in, bagagem, validação, ações do painel, cadastro e reinício da demo rodam uma de cada vez: trava justa + transação confirmada antes de liberar a próxima.
- Somado às restrições únicas do banco (com um tratamento que transforma violação em 409), isso garante uma poltrona por pessoa, a franquia respeitada e um QR liberado uma vez só, mesmo com pedidos simultâneos.

## Rotas

Todas devolvem JSON. Erros seguem o formato `{ "status", "erro", "mensagem", "momento" }`, com a mensagem pronta para mostrar ao usuário.

**Passageiro**

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/passageiros` | Cria conta `{ nome, email, senha, prioridade }` → 201 · 409 e-mail repetido · 400 dados inválidos |
| POST | `/api/auth/login` | Entra `{ email, senha }` → 200 · 401 |
| GET | `/api/passageiros` | Contas de demonstração |
| GET | `/api/passageiros/{id}` | Dados da conta (o app confere a sessão salva ao abrir) |
| GET | `/api/passageiros/{id}/bilhetes` | Minhas viagens, da mais próxima para a mais distante |

**Partidas e bilhetes**

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/partidas` | Partidas do dia com assentos livres e preço |
| GET | `/api/partidas/{id}/poltronas` | Capacidade, poltronas ocupadas e preferenciais |
| POST | `/api/bilhetes` | Adicionar viagem `{ passageiroId, partidaId, poltrona }` → 201 · 409 poltrona ocupada ou viagem repetida · 422 ônibus já partiu ou poltrona inexistente |
| GET | `/api/bilhetes/{codigo}` | Bilhete com QR assinado, partida, portão e recomendação |
| DELETE | `/api/bilhetes/{codigo}` | Cancela antes do embarque → 204 · 422 já embarcado |
| POST | `/api/bilhetes/{codigo}/checkin` | "Cheguei na rodoviária": check-in + portão recomendado + aviso |
| GET | `/api/bilhetes/{codigo}/eventos?desde={id}` | Avisos com id maior que `desde` (o app consulta a cada 3 s) |
| GET | `/api/bilhetes/{codigo}/bagagens` | Bagagens e uso da franquia |
| POST | `/api/bilhetes/{codigo}/bagagens` | Declara bagagem `{ tipo, pesoKg, alturaCm, larguraCm, comprimentoCm }` |

**Fiscal e painel**

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/validacoes` | Valida QR ou código → `{ resultado, motivo, mensagem, passageiro, poltrona, ... }` |
| GET | `/api/painel/resumo` | Indicadores, filas por portão e partidas com check-ins e embarcados |
| POST | `/api/painel/partidas` | Cadastra partida `{ destino, viacao, horario, plataforma, preco, capacidade }` → 201 |
| PUT | `/api/painel/partidas/{id}/plataforma` | Troca a plataforma `{ plataforma }`, recalcula portões e avisa os passageiros |
| POST | `/api/painel/partidas/{id}/embarque` | Abre o embarque e avisa os passageiros |
| PUT | `/api/painel/portoes/{id}/fila` | Ajusta a fila de um portão `{ fila }` (0 a 500) |
| POST | `/api/demo/reset` | Recria os dados de exemplo com horários a partir de agora |

**Códigos de erro:** 400 (dados inválidos ou JSON malformado), 401 (login), 404 (não encontrado, inclusive rota inexistente), 405 (método errado), 409 (conflito: poltrona, e-mail ou viagem repetida), 415 (Content-Type errado), 422 (regra de negócio violada), 500 (erro inesperado, mensagem genérica).

Exemplo:

```bash
curl -X POST http://localhost:8080/api/bilhetes/PZ-RJ1023/checkin
curl -X POST http://localhost:8080/api/validacoes \
     -H "Content-Type: application/json" \
     -d '{"codigo":"PZ-RJ1023","partidaId":1}'
```

## Dados de exemplo (`DadosDemoService`)

- Terminal Rodoviário Tietê (São Paulo) com 4 portões: Entrada Metrô (fila 35), Praça de Alimentação (8), Central (4) e Ala Norte (3).
- 6 partidas com horários relativos ao início (+25 a +150 min), cerca de 160 bilhetes no total e parte deles com check-in, para os indicadores ficarem realistas.
- Contas Ana, Bruno (sem viagens) e Dona Cida (prioridade), com senha `123456`.
- O bilhete `PZ-CT1018` (Curitiba) serve para mostrar "ônibus errado".
- Os IDs são fixos e os passageiros de enchimento começam no ID 100. Contas novas recebem o próximo ID livre.

## Testes (`src/test/java`)

| Classe | O que cobre |
|---|---|
| `FluxoEmbarqueTest` (8) | Perfis da demo, check-in com portão e aviso, fila preferencial, troca de plataforma, validação (fechado → liberado → já utilizado, QR adulterado, ônibus errado), bagagem e erros 404/400/422 |
| `CadastroViagemTest` (7) | Cadastro e login, e-mail repetido, contas demo, reservar poltrona (409 para ocupada e repetida), cancelar, lista de partidas |
| `SegurancaConcorrenciaTest` (5) | QR de bilhete cancelado, 6 leituras simultâneas do mesmo QR, 10 malas ao mesmo tempo, check-ins simultâneos, e-mail com espaços e poltrona decimal |
| `PainelTerminalTest` (8) | Cadastro de partida e validações, regra da madrugada, sigla do destino, página do painel, filas, portão estável depois do check-in, Bruno sem viagens |

Além deles, `../testes/teste-extremo-api.js` testa a API rodando, pela rede (137 casos).
