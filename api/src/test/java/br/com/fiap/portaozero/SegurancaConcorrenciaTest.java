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

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Bugs encontrados na bateria extrema (27/11) e agora cobertos por teste. */
@SpringBootTest
@AutoConfigureMockMvc
class SegurancaConcorrenciaTest {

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
    @DisplayName("QR (print) de bilhete cancelado nao vale para quem compra a mesma poltrona depois")
    void qrDeBilheteCanceladoNaoReaproveita() throws Exception {
        String qrAntigo = campo(mvc.perform(get("/api/bilhetes/PZ-CT1018")).andReturn().getResponse().getContentAsString(), "qr");
        mvc.perform(delete("/api/bilhetes/PZ-CT1018")).andExpect(status().isNoContent());

        String novo = mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":1,\"partidaId\":2,\"poltrona\":18}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("PZ-CT1018"))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(post("/api/painel/partidas/2/embarque")).andExpect(status().isOk());

        validar("{\"qr\":\"" + qrAntigo + "\",\"partidaId\":2}")
                .andExpect(jsonPath("$.resultado").value("NEGADO"))
                .andExpect(jsonPath("$.motivo").value("QR_INVALIDO"));
        validar("{\"qr\":\"" + campo(novo, "qr") + "\",\"partidaId\":2}")
                .andExpect(jsonPath("$.resultado").value("LIBERADO"));
    }

    @Test
    @DisplayName("Seis leituras simultaneas do mesmo QR liberam uma unica vez")
    void leiturasSimultaneas() throws Exception {
        String qr = campo(mvc.perform(get("/api/bilhetes/PZ-RJ1023")).andReturn().getResponse().getContentAsString(), "qr");
        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isOk());
        List<String> resultados = emParalelo(6, () -> campo(mvc.perform(post("/api/validacoes")
                .contentType(MediaType.APPLICATION_JSON).content("{\"qr\":\"" + qr + "\",\"partidaId\":1}"))
                .andReturn().getResponse().getContentAsString(), "resultado"));
        assertThat(resultados).filteredOn("LIBERADO"::equals).hasSize(1);
    }

    @Test
    @DisplayName("Dez malas declaradas ao mesmo tempo nao estouram os 30 kg")
    void malasSimultaneas() throws Exception {
        emParalelo(10, () -> mvc.perform(post("/api/bilhetes/PZ-RJ1023/bagagens").contentType(MediaType.APPLICATION_JSON)
                .content("{\"tipo\":\"BAGAGEIRO\",\"pesoKg\":5,\"alturaCm\":20,\"larguraCm\":20,\"comprimentoCm\":20}"))
                .andReturn().getResponse().getStatus());
        String corpo = mvc.perform(get("/api/bilhetes/PZ-RJ1023/bagagens")).andReturn().getResponse().getContentAsString();
        assertThat(json.readTree(corpo).get("franquia").get("pesoUsadoKg").asDouble()).isLessThanOrEqualTo(30.0);
    }

    @Test
    @DisplayName("Check-ins simultaneos do mesmo bilhete geram um unico aviso")
    void checkinsSimultaneos() throws Exception {
        emParalelo(5, () -> mvc.perform(post("/api/bilhetes/PZ-RJ1007/checkin")).andReturn().getResponse().getStatus());
        mvc.perform(get("/api/bilhetes/PZ-RJ1007/eventos")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    @DisplayName("E-mail com espacos nas pontas e aceito; poltrona decimal e recusada")
    void normalizacaoEntrada() throws Exception {
        mvc.perform(post("/api/passageiros").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"  Lia  \",\"email\":\"  Lia@Teste.com \",\"senha\":\"segredo1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("lia@teste.com"))
                .andExpect(jsonPath("$.nome").value("Lia"));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\" LIA@teste.com \",\"senha\":\"segredo1\"}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":2,\"partidaId\":5,\"poltrona\":30.5}"))
                .andExpect(status().isBadRequest());
    }

    private org.springframework.test.web.servlet.ResultActions validar(String corpo) throws Exception {
        return mvc.perform(post("/api/validacoes").contentType(MediaType.APPLICATION_JSON).content(corpo)).andExpect(status().isOk());
    }

    private String campo(String corpo, String nome) throws Exception {
        JsonNode no = json.readTree(corpo);
        return no.get(nome).asText();
    }

    private <T> List<T> emParalelo(int vezes, Callable<T> tarefa) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(vezes);
        try {
            List<Future<T>> futuros = new ArrayList<>();
            for (int i = 0; i < vezes; i++) {
                futuros.add(pool.submit(tarefa));
            }
            List<T> resultados = new ArrayList<>();
            for (Future<T> f : futuros) {
                resultados.add(f.get());
            }
            return resultados;
        } finally {
            pool.shutdown();
        }
    }
}
