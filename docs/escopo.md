# PortãoZero — Escopo do MVP (atualizado 27/11 21h45)

> Desafio ClickBus: conectar o app (digital) com o terminal rodoviário (físico).
> PortãoZero = embarque sem fila. Tudo fora deste documento NÃO entra no MVP.

## Problemas da ClickBus que atacamos
| Problema | Como o PortãoZero responde |
|---|---|
| Validação manual de bilhetes gera fila | QR assinado lido em segundos no portão (tela do Fiscal) |
| Desbalanceamento entre portões | Check-in recomenda o portão com menor tempo total (fila + caminhada) |
| Falta de informação em tempo real | Troca de plataforma / abertura de embarque chegam no app em até 3 s |
| Dependência de atendimento humano | Conta, viagens, check-in, bagagem e orientação pelo próprio app |

## Atores
- **Passageiro** — app (Expo): cria conta, adiciona viagens, faz check-in.
- **Fiscal de embarque** — tela "Fiscal" no mesmo app (acesso pela tela Entrar).
- **Operador do terminal** — painel web em http://localhost:8080/painel (servido pela própria API).

## Entidades (banco H2, dados de exemplo)
| Entidade | Campos principais |
|---|---|
| Terminal | id, nome, cidade |
| Portao | id, nome, posicao, filaAtual, segundosPorPessoa |
| Partida | id, viacao, origem, destino, sigla, horario, plataforma, prefixoOnibus, capacidade, preco, status |
| Passageiro | id, nome, email (único), senhaHash (BCrypt), prioridade, perfilDemo |
| Bilhete | id, codigo, passageiro, partida, poltrona, status, portaoRecomendado, checkinEm, embarcadoEm |
| Bagagem | id, bilhete, tipo, pesoKg, medidas, etiqueta |
| Evento | id, bilhete, tipo, titulo, mensagem, criadoEm |

Dados de exemplo: Terminal Tietê, 4 portões, 6 partidas (Campinas, Rio, Curitiba, BH, Santos, Florianópolis), contas de demonstração Ana / Bruno / Dona Cida (senha 123456) + passageiros de enchimento.

## Regras de negócio
1. **Conta**: e-mail único (409 se repetido), senha mínima de 6 caracteres guardada em hash BCrypt; login devolve 401 se e-mail/senha não conferem.
2. **Adicionar viagem** (simula a compra feita no app ClickBus): escolher partida futura e poltrona livre (1..capacidade). 409 se a poltrona já foi vendida ou se o passageiro já tem viagem naquele ônibus; 422 se o ônibus já partiu. Poltronas 1–4 indicadas para prioridade.
3. **Cancelar viagem**: só antes do embarque; libera a poltrona e tira o passageiro da fila do portão.
4. **Recomendação de portão**: tempo total = fila × segundos por pessoa + caminhada (distância × 1,2 s/m). Prioridade usa fila preferencial (fila ÷ 3). Recalcula quando a plataforma muda.
5. **QR do bilhete**: `codigo.assinatura` (HMAC-SHA256 com chave do servidor).
6. **Validação no portão**: LIBERADO só com assinatura válida, embarque aberto e bilhete não usado; senão NEGADO com motivo (QR inválido / embarque não aberto / já embarcado / ônibus errado).
7. **Bagagem (Res. ANTT 1.432/2006)**: bagageiro 30 kg e 300 dm³, maior dimensão 1 m; porta-embrulhos 5 kg. Dentro → etiqueta `PZ-BG-xxxx`.
8. **KPI do painel** (estimativa, mostrada como tal): validação manual ≈ 25 s × QR ≈ 6 s por passageiro.
9. **Cadastrar partida** (operador): destino e viação (2–80 letras), horário HH:mm, plataforma 1–20, 10–60 lugares, preço 0–2000. O horário vale para hoje; se já passou, só é aceito como madrugada seguinte quando faltam até 6 h (ex.: 23:10 cadastrando 00:40). A sigla do bilhete sai do destino ("São José dos Campos" → PZ-SJ…). A partida aparece na hora em "Nova viagem".

## API REST (Spring Boot, porta 8080)
| Método | Rota | Uso |
|---|---|---|
| POST | /api/passageiros | criar conta |
| POST | /api/auth/login | entrar |
| GET | /api/passageiros | contas de demonstração |
| GET | /api/passageiros/{id}/bilhetes | minhas viagens |
| GET | /api/partidas | partidas do dia (assentos livres, preço) |
| GET | /api/partidas/{id}/poltronas | mapa de assentos |
| POST | /api/bilhetes | adicionar viagem (reservar poltrona) |
| DELETE | /api/bilhetes/{codigo} | cancelar viagem |
| GET | /api/bilhetes/{codigo} | detalhe + QR + recomendação |
| POST | /api/bilhetes/{codigo}/checkin | "Cheguei na rodoviária" |
| GET | /api/bilhetes/{codigo}/eventos?desde={id} | avisos |
| GET/POST | /api/bilhetes/{codigo}/bagagens | bagagem |
| POST | /api/validacoes | fiscal valida QR |
| GET | /api/painel/resumo | painel |
| PUT | /api/painel/partidas/{id}/plataforma | trocar plataforma |
| POST | /api/painel/partidas/{id}/embarque | abrir embarque |
| PUT | /api/painel/portoes/{id}/fila | simular fila |
| POST | /api/painel/partidas | cadastrar partida |
| POST | /api/demo/reset | voltar ao estado inicial |

## App (Expo) — visual Liquid Glass
Fundo claro com manchas de cor; cartões, botões, cabeçalho e barra de abas flutuante em vidro (iOS 26: Liquid Glass nativo via expo-glass-effect; demais: desfoque + camada translúcida).
1. **Entrar / Criar conta** — e-mail e senha; contas de demonstração; "Sou fiscal de embarque".
2. **Minhas viagens** — viagem em foco, "Cheguei na rodoviária", portão recomendado, cancelar, outras viagens.
3. **Nova viagem** — partidas do dia com preço e assentos livres.
4. **Escolha a poltrona** — mapa 2 + corredor + 2, confirmar.
5. **Bilhete** — QR grande, salvo no celular.
6. **Bagagem** — peso e medidas, franquia ANTT, etiqueta QR.
7. **Avisos** — linha do tempo + banner.
8. **Fiscal** — câmera lê o QR (ou digita o código) → LIBERADO / NEGADO.

## Painel do terminal (web, `/painel`)
Mesmo visual de vidro do app. Atualiza sozinho a cada 3 s e mostra "sem conexão com a API" se a API cair.
- **KPIs**: bilhetes do dia, check-ins pelo app, embarcados por QR, fila economizada (com a estimativa explicada).
- **Partidas de hoje**: horário, destino, plataforma (campo + "Trocar"), status, ocupação, check-ins e embarcados, "Abrir embarque".
- **Filas por portão**: fila e espera de cada portão, botões −5 / +5 para simular o movimento (muda a recomendação do app).
- **Nova partida**: formulário com validação; erros da API aparecem embaixo do botão.
- **Atividade**: registro das ações feitas no painel. **Reiniciar demo** pede dois toques.
- Segurança: todo texto vindo da API entra na página como texto (`textContent`), então um destino como `<script>` aparece escrito e não executa.

## Roteiro da demo (vídeo)
1. Criar conta (ou entrar como Ana) → adicionar viagem: Rio 20:55, poltrona 23.
2. "Cheguei na rodoviária" → "Vá pelo Portão 3".
3. Declara mala de 18 kg → etiqueta.
4. Operador troca a plataforma no painel → alerta no app, portão recalculado.
5. Operador abre o embarque → aviso.
6. Fiscal lê o QR → LIBERADO; painel conta +1 embarcado.
7. Bilhete de outro ônibus → NEGADO "ônibus errado".

## Fora do escopo (próximos passos no pitch)
Pagamento (fica no app ClickBus), JWT/sessão no servidor, NFC/biometria, geofence real, mapa interno, IA de previsão de fila.
