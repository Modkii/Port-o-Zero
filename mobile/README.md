# PortãoZero · App (Expo / React Native)

App do passageiro e do fiscal de embarque, feito com **Expo SDK 58** (React Native 0.88, React 19). Roda no iPhone e no Android pelo **Expo Go** e também no navegador. Todo dado vem da API (pasta `api/`).

Visão geral do projeto e roteiro de demonstração: [`../README.md`](../README.md).

## Rodar

```bash
npm install
npm start               # celular: leia o QR do terminal · navegador: http://localhost:8081
npm start -- --clear    # mesmo comando, limpando o cache do Metro
npm run web             # só a versão web
npm run verificar       # gera o build web em dist-verificacao/ (confere se o projeto compila)
```

- **`npm start`** executa `scripts/iniciar.js`. O script escolhe o IP do computador na rede local (ignora interfaces de VPN, virtuais e Bluetooth), define `REACT_NATIVE_PACKAGER_HOSTNAME` e roda `expo start --lan --port 8081`. Assim o QR do Expo aponta para um endereço que o celular alcança.
- **`metro.config.js`** repassa as chamadas `/api/...` da versão web para a API (por padrão `http://localhost:8080`, ou o valor de `API_PROXY_TARGET`). Assim a página web e a API ficam na mesma origem.
- **Permissão de câmera** (modo Fiscal): o texto do pedido está em `app.json`, no plugin `expo-camera` e em `NSCameraUsageDescription`.

### Endereço da API (`src/config/servidor.js`)

1. O endereço escolhido na tela **Servidor** fica salvo no aparelho e vale primeiro.
2. Senão, `EXPO_PUBLIC_API_URL`, se existir um `.env` (modelo em `.env.example`).
3. Senão, na web, a própria origem da página (o Metro repassa `/api`).
4. Senão, no celular, o mesmo IP do computador que roda o Expo, na porta 8080.

## Telas e navegação (`App.js`)

```
Sem sessão:   Entrar ──► Fiscal
                   └──► Servidor (modal)
Com sessão:   Abas [ Viagens | Bilhete | Avisos ]
                   ├──► Nova viagem ──► Escolha a poltrona
                   ├──► Bagagem expressa
                   └──► Servidor (modal)
```

| Tela (`src/screens`) | O que faz |
|---|---|
| `EntrarScreen` | Entrar ou criar conta (nome, e-mail, senha, prioridade); atalhos das contas de demonstração; acesso ao modo Fiscal e à tela Servidor |
| `ViagensScreen` | Viagem em foco (status, partida, plataforma, poltrona), "Cheguei na rodoviária", portão recomendado com economia de tempo, abrir bilhete, declarar bagagem, cancelar com confirmação e lista de outras viagens. Avisa quando a conta não existe mais (demo reiniciada) |
| `NovaViagemScreen` | Partidas do dia com horário, preço e assentos livres |
| `PoltronaScreen` | Mapa 2 + corredor + 2 com livres, ocupadas e preferenciais. Se a poltrona for vendida durante a escolha, avisa e atualiza o mapa |
| `BilheteScreen` | QR grande gerado no aparelho (`react-native-qrcode-svg`), código, plataforma, poltrona, horário do embarque e portão. Troca entre bilhetes por chips e mostra o selo "Embarcado às…" depois da validação. Funciona sem internet |
| `BagagemScreen` | Modelos prontos (mala média, mala grande, mochila), peso e medidas, barras de uso da franquia ANTT, resultado aprovado/recusado e etiquetas com QR |
| `AvisosScreen` | Linha do tempo dos avisos; marca como lidos ao abrir |
| `FiscalScreen` | Escolhe o ônibus (fica salvo), mostra "embarcados X/Y" e o botão "Abrir embarque", lê o QR pela câmera (ignora o mesmo QR por 4 s) ou aceita o código digitado. Também aceita o texto completo do QR, por exemplo de um leitor USB. Resultado em tela cheia, verde ou vermelho, com vibração; contador de liberados e negados |
| `ServidorScreen` | Testa e salva o endereço da API, ou volta ao padrão |

## Estado e dados

| Arquivo | Papel |
|---|---|
| `src/context/SessaoContext.js` | Conta logada e endereço do servidor salvos no aparelho. Ao abrir, confere a conta na API: sai da sessão se ela não existir mais ou se o e-mail não bater; sem conexão, mantém a sessão |
| `src/context/AvisosContext.js` | Consulta os avisos novos de cada bilhete a cada 3 s e a lista de bilhetes a cada 10 s. Mostra banner e vibração, controla os não lidos (badge da aba) e avisa as telas para recarregar quando a viagem muda. Se o bilhete foi recriado no servidor (QR novo), troca o histórico salvo pelo do servidor |
| `src/hooks/useDadosComCache.js` | Busca na API e guarda no aparelho. Se a API falhar, devolve o último dado salvo com `offline: true` e o horário em que foi salvo |
| `src/services/api.js` | Todas as chamadas à API, com tempo limite (8 s por padrão). Erros viram `ApiError`; status 0 significa sem conexão |
| `src/services/cache.js` | Leitura e gravação no AsyncStorage (chaves `pz:passageiro`, `pz:servidor`, `pz:bilhetes:<id>`, `pz:bilhete:<codigo>`, `pz:fiscal:partida`…) |
| `src/utils/formato.js` | Datas e horas ("em 20 min", "há 2 min"), moeda, iniciais, saudação |
| `src/utils/viagens.js` | Escolhe a próxima viagem (a primeira que ainda não embarcou) |

**Modo sem conexão:** viagens, bilhetes e QR ficam salvos depois da primeira consulta. Sem internet, as telas mostram "Sem conexão com o terminal · dados salvos às HH:MM", o QR continua válido e as ações que precisam do servidor (check-in, cancelar, bagagem) explicam que é preciso tentar de novo quando o sinal voltar.

## Visual (Liquid Glass)

Tema claro, para leitura sob a luz do terminal, com violeta (marca) e verde (embarque). As cores, fontes, espaços e raios estão em `src/theme/tokens.js`, com a fonte Plus Jakarta Sans.

| Componente (`src/components`) | Uso |
|---|---|
| `Vidro` | Superfície de vidro: Liquid Glass nativo (`expo-glass-effect`) no iOS 26; nos demais, desfoque (`expo-blur`) + camada translúcida |
| `FundoVidro` | Fundo com gradiente e manchas de cor, desenhado em cada tela |
| `Tela` | Estrutura da tela (rolagem, puxar para atualizar, espaço para a barra de abas ou rodapé) |
| `BarraAbas` | Barra de abas flutuante de vidro, com badge de avisos |
| `BannerAviso` | Aviso que desce do topo quando chega um evento novo |
| `Cartao`, `Botao`, `Campo`, `Segmentos`, `Etiqueta`, `Barra`, `IconeVidro`, `IconeAviso`, `Estado`, `AvisoConexao`, `Texto` | Peças de interface reutilizadas em todas as telas |

## Dependências principais

`@react-navigation/native`, `native-stack` e `bottom-tabs` (navegação) · `@react-native-async-storage/async-storage` (dados no aparelho) · `expo-camera` (leitura do QR) · `react-native-qrcode-svg` + `react-native-svg` (desenho do QR) · `expo-glass-effect`, `expo-blur`, `expo-linear-gradient` (visual) · `expo-haptics` (vibração) · `lucide-react-native` (ícones) · `@expo-google-fonts/plus-jakarta-sans` (fonte).
