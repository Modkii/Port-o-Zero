package br.com.fiap.portaozero;

import br.com.fiap.portaozero.service.DadosDemoService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Roteiro da demo de ponta a ponta, pela API (mesma sequencia do video). */
@SpringBootTest
@AutoConfigureMockMvc
class FluxoEmbarqueTest {

    private static final String ANA = "PZ-RJ1023";
    private static final String CIDA = "PZ-RJ1007";
    private static final String BRUNO = "PZ-CT1018";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private DadosDemoService dadosDemo;

    @BeforeEach
    void zerarDemo() {
        dadosDemo.recriar();
    }

    @Test
    @DisplayName("Lista os 3 perfis da demo e as viagens da Ana")
    void perfisEViagens() throws Exception {
        mvc.perform(get("/api/passageiros"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].nome").value("Ana Souza"));
        mvc.perform(get("/api/passageiros/1/bilhetes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value(ANA))
                .andExpect(jsonPath("$[0].partida.plataforma").value(12))
                .andExpect(jsonPath("$[0].qr", containsString(ANA + ".")));
    }

    @Test
    @DisplayName("Check-in recomenda o portao mais rapido e gera aviso")
    void checkinRecomendaPortao() throws Exception {
        mvc.perform(post("/api/bilhetes/{c}/checkin", ANA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHECKIN"))
                .andExpect(jsonPath("$.portaoRecomendado").value("Portão 3 · Central"));
        mvc.perform(get("/api/bilhetes/{c}/eventos", ANA))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].tipo").value("CHECKIN"));
    }

    @Test
    @DisplayName("Passageira prioritaria usa a fila preferencial")
    void prioridadeUsaFilaPreferencial() throws Exception {
        mvc.perform(post("/api/bilhetes/{c}/checkin", CIDA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recomendacao.melhor.filaPreferencial").value(true));
    }

    @Test
    @DisplayName("Troca de plataforma recalcula o portao e avisa o passageiro")
    void trocaDePlataforma() throws Exception {
        mvc.perform(post("/api/bilhetes/{c}/checkin", ANA)).andExpect(status().isOk());
        mvc.perform(put("/api/painel/partidas/1/plataforma")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"plataforma\":18}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mensagem", containsString("de 12 para 18")));
        mvc.perform(get("/api/bilhetes/{c}", ANA))
                .andExpect(jsonPath("$.partida.plataforma").value(18))
                .andExpect(jsonPath("$.portaoRecomendado").value("Portão 4 · Ala Norte"));
        mvc.perform(get("/api/bilhetes/{c}/eventos?desde=0", ANA))
                .andExpect(jsonPath("$[1].tipo").value("PLATAFORMA_ALTERADA"))
                .andExpect(jsonPath("$[1].mensagem", containsString("Portão 4")));
    }

    @Test
    @DisplayName("Validacao: fechado -> liberado -> ja utilizado")
    void validacaoNoPortao() throws Exception {
        String qr = qrDe(ANA);
        validar("{\"qr\":\"" + qr + "\",\"partidaId\":1}")
                .andExpect(jsonPath("$.resultado").value("NEGADO"))
                .andExpect(jsonPath("$.motivo").value("EMBARQUE_FECHADO"));

        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isOk());

        validar("{\"qr\":\"" + qr + "\",\"partidaId\":1}")
                .andExpect(jsonPath("$.resultado").value("LIBERADO"))
                .andExpect(jsonPath("$.poltrona").value(23));
        validar("{\"qr\":\"" + qr + "\",\"partidaId\":1}")
                .andExpect(jsonPath("$.resultado").value("NEGADO"))
                .andExpect(jsonPath("$.motivo").value("JA_EMBARCADO"));
        mvc.perform(get("/api/painel/resumo"))
                .andExpect(jsonPath("$.kpi.embarcados").value(1));
    }

    @Test
    @DisplayName("Validacao: QR adulterado e onibus errado sao negados")
    void validacaoNegada() throws Exception {
        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isOk());
        validar("{\"qr\":\"" + ANA + ".assinaturaFalsa123\",\"partidaId\":1}")
                .andExpect(jsonPath("$.motivo").value("QR_INVALIDO"));
        validar("{\"codigo\":\"" + BRUNO + "\",\"partidaId\":1}")
                .andExpect(jsonPath("$.resultado").value("NEGADO"))
                .andExpect(jsonPath("$.motivo").value("ONIBUS_ERRADO"))
                .andExpect(jsonPath("$.manual").value(true));
    }

    @Test
    @DisplayName("Bagagem: dentro da franquia gera etiqueta, acima dos 30 kg e recusada")
    void bagagem() throws Exception {
        bagagem(ANA, "BAGAGEIRO", 18, 70, 45, 28)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.aprovada").value(true))
                .andExpect(jsonPath("$.bagagem.etiqueta", containsString("PZ-BG-")));
        bagagem(ANA, "BAGAGEIRO", 15, 60, 40, 25)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aprovada").value(false))
                .andExpect(jsonPath("$.motivos[0]", containsString("30 kg")));
        bagagem(ANA, "PORTA_EMBRULHOS", 6, 40, 30, 20)
                .andExpect(jsonPath("$.aprovada").value(false));
        mvc.perform(get("/api/bilhetes/{c}/bagagens", ANA))
                .andExpect(jsonPath("$.bagagens", hasSize(1)))
                .andExpect(jsonPath("$.franquia.pesoUsadoKg").value(18.0));
    }

    @Test
    @DisplayName("Erros: bilhete inexistente 404, plataforma invalida 400, regra violada 422")
    void erros() throws Exception {
        mvc.perform(get("/api/bilhetes/PZ-XX0000"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.mensagem", notNullValue()));
        mvc.perform(put("/api/painel/partidas/1/plataforma")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"plataforma\":25}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isOk());
        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isUnprocessableEntity());
        mvc.perform(get("/api/validacoes")).andExpect(status().isMethodNotAllowed());
        mvc.perform(post("/api/validacoes").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnprocessableEntity());
    }

    private String qrDe(String codigo) throws Exception {
        String corpo = mvc.perform(get("/api/bilhetes/{c}", codigo)).andReturn().getResponse().getContentAsString();
        JsonNode no = json.readTree(corpo);
        return no.get("qr").asText();
    }

    private org.springframework.test.web.servlet.ResultActions validar(String corpo) throws Exception {
        return mvc.perform(post("/api/validacoes").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.ResultActions bagagem(String codigo, String tipo, double peso,
                                                                       int a, int l, int c) throws Exception {
        String corpo = String.format(java.util.Locale.ROOT,
                "{\"tipo\":\"%s\",\"pesoKg\":%.1f,\"alturaCm\":%d,\"larguraCm\":%d,\"comprimentoCm\":%d}",
                tipo, peso, a, l, c);
        return mvc.perform(post("/api/bilhetes/{c}/bagagens", codigo)
                .contentType(MediaType.APPLICATION_JSON).content(corpo));
    }
}
