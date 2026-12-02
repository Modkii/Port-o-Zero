# PortãoZero — embarque sem fila

**Challenge 2026 FIAP × ClickBus** · Engenharia de Software · Turma 3ESOA · Sprint do 2º semestre

<!-- entrega:inicio · gerado por entrega/gerar-entrega.js a partir de entrega/dados-entrega.txt -->
**Desenvolvido por:** Gabriel Matias Simões

**Time:** PortãoZero
<!-- entrega:fim -->

---

## O desafio

A ClickBus pediu uma solução para **conectar o mundo digital (app) com o mundo físico (terminal rodoviário)**. Hoje a passagem é comprada no celular, mas no terminal o passageiro ainda enfrenta fila na validação, não sabe qual portão está mais vazio e fica sabendo de uma troca de plataforma pelo alto-falante.

| Problema no terminal | Como o PortãoZero responde |
|---|---|
| Validação manual do bilhete gera fila | QR assinado, lido em segundos pela câmera do fiscal |
| Um portão lotado e outro vazio | No check-in, o app indica o portão com menor tempo total (fila + caminhada) |
| Informação chega tarde | Troca de plataforma e abertura de embarque chegam no app em ~3 s |
| Dependência de atendimento humano | Conta, viagens, check-in e bagagem resolvidos pelo próprio app |
| Sem sinal no terminal | O bilhete com QR fica salvo no celular e funciona sem internet |

## A solução

São três partes que conversam com a mesma API:

1. **App do passageiro (Expo / React Native)**: criar conta, adicionar viagem escolhendo a poltrona, "Cheguei na rodoviária" (check-in com o portão mais rápido), bilhete com QR que funciona offline, bagagem expressa dentro da franquia da ANTT e avisos em tempo real.
2. **Modo Fiscal (no mesmo app)**: a câmera lê o QR e mostra em tela cheia **LIBERADO** (verde) ou **NEGADO** (vermelho) com o motivo: QR inválido, bilhete não encontrado, ônibus errado, já embarcado ou embarque ainda fechado.
3. **Painel do terminal (página web servida pela API)**: indicadores do dia, partidas com troca de plataforma e abertura de embarque, filas por portão, cadastro de partidas e botão para reiniciar a demonstração.

## Arquitetura

```mermaid
flowchart LR
    subgraph Celular
        APP["App do passageiro<br/>(Expo · React Native)"]
        FIS["Modo Fiscal<br/>(câmera lê o QR)"]
    end
    PAINEL["Painel do terminal<br/>(HTML/CSS/JS em /painel)"]
    API["API PortãoZero<br/>Spring Boot · porta 8080"]
    DB[("H2 em memória<br/>(Oracle opcional)")]

    APP -- "REST + avisos a cada 3 s" --> API
    FIS -- "POST /api/validacoes" --> API
    PAINEL -- "REST a cada 3 s" --> API
    API --> DB
```

Fluxo principal de embarque:

```mermaid
sequenceDiagram
    participant P as Passageiro (app)
    participant A as API
    participant O as Operador (painel)
    participant F as Fiscal (app)
    P->>A: Adicionar viagem (partida + poltrona)
    P->>A: Cheguei na rodoviária (check-in)
    A-->>P: "Vá pelo Portão 3 · Central" + QR assinado
    O->>A: Troca a plataforma / abre o embarque
    A-->>P: Aviso no app (banner em ~3 s)
    F->>A: Lê o QR do passageiro
    A-->>F: LIBERADO · poltrona 23
    A-->>P: "Embarque confirmado"
    A-->>O: +1 embarcado nos indicadores
```

## Tecnologias

| Parte | Tecnologias |
|---|---|
| API | Java 17, Spring Boot 3.3.5 (Web, Data JPA, Validation), H2, driver Oracle (perfil opcional), springdoc-openapi 2.6 (Swagger), BCrypt (spring-security-crypto), JUnit 5 + MockMvc |
| App | Expo SDK 58, React Native 0.88, React 19, React Navigation 7, AsyncStorage, expo-camera, expo-glass-effect / expo-blur (visual Liquid Glass), react-native-qrcode-svg, lucide-react-native |
| Painel | HTML, CSS e JavaScript puros, servidos pela própria API |
| Testes | JUnit (28 testes) e bateria HTTP em Node.js (137 casos) |

## Como rodar

### Pré-requisitos

- **Java 17 a 24** (o projeto foi testado com o JDK 24). O Maven vem junto no projeto (`mvnw`), não precisa instalar.
- **Node.js 20 ou mais novo** (testado com Node 22.15 e npm 10.9).
- **Celular com o app Expo Go** (versão para SDK 58), na **mesma rede Wi-Fi** do computador. Também dá para usar só o navegador.

### 1. Subir a API

```bash
cd api
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

Na primeira vez o Maven baixa as dependências (precisa de internet). Quando aparecer `Started PortaoZeroApplication`, a API está no ar:

| Endereço | O que é |
|---|---|
| http://localhost:8080/painel | Painel do terminal (`/` também abre o painel) |
| http://localhost:8080/swagger-ui.html | Documentação interativa da API (Swagger) |
| http://localhost:8080/h2-console | Console do banco H2 (JDBC URL `jdbc:h2:mem:portaozero`, usuário `sa`, sem senha) |

Os dados de exemplo são criados sempre que a API sobe. O banco fica **em memória**: ao parar a API, tudo volta ao estado inicial.

### 2. Subir o app

```bash
cd mobile
npm install
npm start
```

O `npm start` roda `scripts/iniciar.js`, que descobre o IP do computador na rede local (ignorando placas virtuais e VPNs como o Radmin) e inicia o Expo nesse endereço, na porta 8081.

- **No celular:** leia o QR que aparece no terminal com a câmera do iPhone (ou pelo Expo Go no Android).
- **No navegador:** abra http://localhost:8081. O Metro repassa as chamadas `/api` para a API na porta 8080.
- Para limpar o cache do Expo: `npm start -- --clear`.

O app descobre sozinho o endereço da API: usa o mesmo IP do Expo, na porta 8080. Se a API estiver em outro computador, use a tela **Servidor** (link "Alterar" na tela de entrada) ou crie `mobile/.env` a partir de `mobile/.env.example` com `EXPO_PUBLIC_API_URL=http://IP-DA-API:8080`.

### 3. (Opcional) Banco Oracle da FIAP

```bash
cd api
# defina ORACLE_USER e ORACLE_PASSWORD no ambiente antes
./mvnw spring-boot:run -Dspring-boot.run.profiles=oracle
```

O perfil está em `api/src/main/resources/application-oracle.properties`. Nesta sprint a demonstração foi feita com o H2; o perfil Oracle não foi testado.

### Problemas comuns

| Sintoma | O que fazer |
|---|---|
| Celular não abre o app | Celular e computador na mesma rede; libere as portas 8080 e 8081 no firewall do Windows |
| App abre, mas diz "sem conexão com o terminal" | Confira se a API está rodando e o endereço na tela **Servidor** |
| `Port 8080 was already in use` | Outro programa usa a porta 8080; feche-o ou mude `server.port` em `application.properties` |
| Horários das partidas já passaram | No painel, toque em **Reiniciar demo** (dois toques) |

## Contas de demonstração

Senha de todas: **123456**. Elas aparecem como atalhos na tela de entrada do app.

| Conta | E-mail | Situação inicial |
|---|---|---|
| Ana Souza | ana@portaozero.app | Viagem para o Rio de Janeiro, poltrona 23 (bilhete PZ-RJ1023) |
| Bruno Lima | bruno@portaozero.app | **Sem viagens**, para demonstrar "Adicionar viagem" do zero |
| Dona Cida Ferreira | cida@portaozero.app | Prioridade (fila preferencial); Rio de Janeiro, poltrona 7 (PZ-RJ1007) |

- **Fiscal:** botão "Sou fiscal de embarque" na tela de entrada (não precisa de login).
- **Ônibus errado:** o bilhete **PZ-CT1018** (Curitiba) é de outro passageiro; digite esse código no fiscal com o ônibus do Rio selecionado.
- **Horários relativos:** as partidas são criadas a partir da hora em que a API sobe ou do "Reiniciar demo": Campinas +25 min, Rio +40, Curitiba +55, Belo Horizonte +75, Santos +95 e Florianópolis +150. O embarque abre 20 minutos antes de cada partida.

## Roteiro de demonstração

1. Abra o painel (http://localhost:8080/painel) e toque em **Reiniciar demo** duas vezes.
2. No app, entre como **Bruno** → **Adicionar viagem** → escolha o Rio de Janeiro → escolha uma poltrona livre → **Confirmar**.
3. Toque em **Cheguei na rodoviária**: o app indica o portão mais rápido e quanto tempo você economiza.
4. Toque em **Declarar bagagem** e use o modelo "Mala média · 18 kg": a bagagem é aprovada e ganha uma etiqueta com QR. Tente a "Mala grande · 23 kg" para ver a recusa por excesso de peso.
5. No painel, troque a plataforma do Rio: em ~3 s o app mostra o aviso e o novo caminho.
6. No painel (ou na tela do fiscal), toque em **Abrir embarque**: o app avisa que o embarque começou.
7. Em outro aparelho (ou depois de sair da conta), entre em **Sou fiscal de embarque**, escolha o Rio e leia o QR do bilhete: **LIBERADO**. Leia de novo: **NEGADO, já utilizado**. Digite PZ-CT1018: **NEGADO, ônibus errado**.
8. Volte ao painel: embarcados e "Fila economizada" sobem.

## Funcionalidades e regras

| Função | Regras principais |
|---|---|
| Conta | E-mail único (409 se repetido), senha com 6+ caracteres guardada com BCrypt, login devolve 401 se não conferir. A sessão fica salva no aparelho e é conferida ao abrir o app. |
| Adicionar viagem | Simula a compra feita no app da ClickBus. Partida futura, poltrona livre entre 1 e a capacidade; 409 se a poltrona foi vendida no meio da escolha ou se o passageiro já tem viagem naquele ônibus. Poltronas 1 a 4 são preferenciais. |
| Cancelar | Só antes do embarque; libera a poltrona, tira o passageiro da fila do portão e invalida o QR. |
| Check-in e portão | Tempo total = fila × 15 s por pessoa + caminhada (distância × 1,2 s/m). Quem tem prioridade conta a fila preferencial (fila ÷ 3). Depois do check-in, o portão escolhido só muda se a plataforma mudar. |
| QR do bilhete | `CODIGO.ASSINATURA`, com assinatura HMAC-SHA256 feita com a chave do servidor e um token único por bilhete. Sem a chave não dá para gerar um QR válido; o QR de um bilhete cancelado não vale para quem comprar a mesma poltrona depois. |
| Validação (fiscal) | LIBERADO só com assinatura válida, ônibus certo, embarque aberto e bilhete ainda não usado. Leituras simultâneas do mesmo QR liberam uma única vez. |
| Bagagem | Res. ANTT 1.432/2006: bagageiro até 30 kg e 300 dm³, maior medida até 1 m por volume; porta-embrulhos até 5 kg. Dentro da franquia, gera etiqueta `PZ-BG-xxxx`. |
| Avisos | Check-in, troca de plataforma, embarque aberto, embarque confirmado e bagagem. O app consulta os avisos novos a cada 3 s e mostra banner, vibração e contador. |
| Sem internet | Viagens, bilhete e QR ficam salvos no aparelho (AsyncStorage). O app avisa quando está sem conexão e com dados de que horário. |
| Painel | Atualiza a cada 3 s. Trocar plataforma, abrir embarque, ajustar filas (−5/+5), cadastrar partida (aparece na hora em "Nova viagem") e reiniciar a demo. Todo texto vindo da API entra na página como texto, sem risco de injetar HTML. |
| Indicador de tempo | Minutos economizados = embarcados × (25 s da validação manual − 6 s do QR) ÷ 60. São estimativas, mostradas como tal no painel e configuráveis. |

## Testes

```bash
# testes automatizados da API (JUnit + MockMvc): 28 testes
cd api
./mvnw test                     # Windows: mvnw.cmd test

# bateria extrema via HTTP, com a API rodando: 137 casos
node testes/teste-extremo-api.js http://localhost:8080
```

A bateria zera a demonstração no começo e no fim. Ela cobre erros de entrada, concorrência (15 pessoas disputando a mesma poltrona, 6 leituras simultâneas do mesmo QR), segurança do QR, regras de bagagem, painel e 100 requisições simultâneas. O resultado da última execução fica em `testes/resultado-bateria-extrema.txt` e o relatório completo, com os bugs encontrados e corrigidos, em [`docs/relatorio-testes.md`](docs/relatorio-testes.md).

## Estrutura do projeto

```
challenge-portaozero/
├── api/                      Backend Spring Boot (detalhes em api/README.md)
│   ├── src/main/java/...     controller, service, model, repository, dto, exception, config
│   ├── src/main/resources/   application.properties, perfil Oracle e o painel (static/painel)
│   └── src/test/java/...     testes JUnit
├── mobile/                   App Expo (detalhes em mobile/README.md)
│   ├── App.js                navegação e provedores
│   ├── src/                  screens, components, context, services, hooks, utils, theme
│   └── scripts/iniciar.js    inicia o Expo no IP certo da rede
├── testes/                   bateria extrema (teste-extremo-api.js) e último resultado
└── docs/                     escopo do MVP e relatório de testes
```

## Decisões técnicas

- **QR assinado em vez de QR "puro":** um print ou um QR montado à mão não passa, porque a assinatura depende de uma chave que só o servidor tem. A comparação da assinatura é feita em tempo constante.
- **Operações em série:** check-in, reserva, cancelamento, bagagem, validação e ações do painel passam por um executor com trava (`ExecutorSerial`) que confirma a transação antes de liberar a próxima. Junto com as restrições de unicidade do banco, isso impede poltrona vendida duas vezes, franquia estourada por pedidos simultâneos e QR liberado duas vezes.
- **Avisos por consulta curta (3 s):** funciona em qualquer rede, inclusive a da faculdade, sem configurar WebSocket ou serviço de push. É a primeira coisa a trocar numa versão de produção.
- **Funcionar sem sinal:** o terminal costuma ter internet ruim, então o bilhete e o QR ficam no aparelho e o app diz claramente quando está mostrando dados salvos.
- **Banco em memória na demo:** qualquer pessoa roda o projeto sem instalar banco; "Reiniciar demo" recria tudo com horários atuais. O perfil Oracle fica pronto para o próximo passo.

## Limitações e próximos passos

- **Pagamento:** fica no app da ClickBus. Na versão real, o bilhete chegaria sozinho depois do pagamento, em vez do botão "Adicionar viagem".
- **Autenticação:** não há token (JWT); o painel e o "Abrir embarque" do fiscal não pedem login.
- **Check-in automático:** hoje é o botão "Cheguei na rodoviária"; o próximo passo é fazer isso pela localização (raio de 500 m do terminal).
- **Avisos fora do app:** hoje são banners dentro do app; o próximo passo é notificação push.
- **Outros:** integração real com a ClickBus e com as viações, mapa interno do terminal e previsão de fila.

## Documentos

- [`docs/escopo.md`](docs/escopo.md): escopo do MVP, regras de negócio e roteiro da demo
- [`docs/relatorio-testes.md`](docs/relatorio-testes.md): testes realizados, bugs encontrados e corrigidos
- [`api/README.md`](api/README.md): backend em detalhe (pacotes, modelo de dados, endpoints, configuração)
- [`mobile/README.md`](mobile/README.md): app em detalhe (telas, navegação, estado, modo offline, visual)
