package br.com.fiap.portaozero;

import br.com.fiap.portaozero.exception.RegraNegocioException;
import br.com.fiap.portaozero.service.DadosDemoService;
import br.com.fiap.portaozero.service.PainelService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Painel do terminal: pagina web, cadastro de partidas e acoes do operador. */
@SpringBootTest
@AutoConfigureMockMvc
class PainelTerminalTest {

    private static final DateTimeFormatter HHMM = DateTimeFormatter.ofPattern("HH:mm");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private DadosDemoService dadosDemo;

    @BeforeEach
    void zerarDemo() {
        dadosDemo.recriar();
    }

    private static String daquiA(int minutos) {
        return LocalTime.now().plusMinutes(minutos).format(HHMM);
    }

    @Test
    @DisplayName("Partida cadastrada no painel aparece para o passageiro e aceita reserva")
    void cadastrarPartida() throws Exception {
        String corpo = "{\"destino\":\"  São José dos Campos \",\"viacao\":\"Viação Horizonte\",\"horario\":\"" + daquiA(120)
                + "\",\"plataforma\":7,\"preco\":59.9,\"capacidade\":20}";
        mvc.perform(post("/api/painel/partidas").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.destino").value("São José dos Campos"))
                .andExpect(jsonPath("$.status").value("PROGRAMADA"))
                .andExpect(jsonPath("$.capacidade").value(20))
                .andExpect(jsonPath("$.assentosLivres").value(20))
                .andExpect(jsonPath("$.preco").value(59.9));

        mvc.perform(get("/api/partidas"))
                .andExpect(jsonPath("$[*].destino", hasItem("São José dos Campos")));
        mvc.perform(get("/api/painel/resumo"))
                .andExpect(jsonPath("$.partidas[*].partida.id", hasItem(7)));

        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":2,\"partidaId\":7,\"poltrona\":20}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("PZ-SJ1020"));
        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":3,\"partidaId\":7,\"poltrona\":20}"))
                .andExpect(status().isConflict()); // poltrona ja ocupada
        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":3,\"partidaId\":7,\"poltrona\":21}"))
                .andExpect(status().is4xxClientError()); // onibus de 20 lugares nao tem poltrona 21
        mvc.perform(get("/api/partidas/7/poltronas")).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Dados invalidos dao 400 e horario que ja passou da 422")
    void validacoes() throws Exception {
        String base = "{\"destino\":\"Sorocaba\",\"viacao\":\"Viação Teste\",\"horario\":\"%s\",\"plataforma\":%d,\"preco\":%s,\"capacidade\":%d}";
        String[] invalidos = {
                String.format(base, "25:00", 3, "10", 40),
                String.format(base, "9h", 3, "10", 40),
                String.format(base, daquiA(60), 0, "10", 40),
                String.format(base, daquiA(60), 21, "10", 40),
                String.format(base, daquiA(60), 3, "-1", 40),
                String.format(base, daquiA(60), 3, "10", 5),
                String.format(base, daquiA(60), 3, "10", 61),
                "{\"destino\":\" \",\"viacao\":\"X Y\",\"horario\":\"" + daquiA(60) + "\",\"plataforma\":3,\"preco\":10,\"capacidade\":40}",
                "{}",
        };
        for (String corpo : invalidos) {
            mvc.perform(post("/api/painel/partidas").contentType(MediaType.APPLICATION_JSON).content(corpo))
                    .andExpect(status().isBadRequest());
        }
        // um horario de 7 h atras nunca vira "amanha de madrugada" (limite de 6 h); so faz sentido depois das 07:00
        if (LocalTime.now().getHour() >= 7) {
            mvc.perform(post("/api/painel/partidas").contentType(MediaType.APPLICATION_JSON)
                            .content(String.format(base, LocalTime.now().minusHours(7).format(HHMM), 3, "10", 40)))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.mensagem", containsString("já passou")));
        }
        mvc.perform(get("/api/partidas")).andExpect(jsonPath("$.length()").value(6));
    }

    @Test
    @DisplayName("Horario HH:mm vira hoje, ou madrugada seguinte se faltar ate 6 h")
    void proximoHorario() {
        LocalDateTime agora = LocalDateTime.of(2026, 11, 27, 23, 10);
        assertThat(PainelServiceAcesso.proximo("23:40", agora)).isEqualTo(LocalDateTime.of(2026, 11, 27, 23, 40));
        assertThat(PainelServiceAcesso.proximo("00:40", agora)).isEqualTo(LocalDateTime.of(2026, 11, 28, 0, 40));
        assertThatThrownBy(() -> PainelServiceAcesso.proximo("12:00", agora)).isInstanceOf(RegraNegocioException.class);
        assertThatThrownBy(() -> PainelServiceAcesso.proximo("23:10", agora)).isInstanceOf(RegraNegocioException.class);
    }

    @Test
    @DisplayName("Sigla do codigo do bilhete sai do nome do destino")
    void sigla() {
        assertThat(PainelServiceAcesso.sigla("São José dos Campos")).isEqualTo("SJ");
        assertThat(PainelServiceAcesso.sigla("Rio de Janeiro")).isEqualTo("RJ");
        assertThat(PainelServiceAcesso.sigla("Belo Horizonte")).isEqualTo("BH");
        assertThat(PainelServiceAcesso.sigla("Santos")).isEqualTo("SA");
        assertThat(PainelServiceAcesso.sigla("Itu")).isEqualTo("IT");
        assertThat(PainelServiceAcesso.sigla("<script>")).isEqualTo("SC");
        assertThat(PainelServiceAcesso.sigla("7")).hasSize(2);
    }

    @Test
    @DisplayName("Pagina do painel e servida em / e /painel")
    void paginaDoPainel() throws Exception {
        mvc.perform(get("/")).andExpect(redirectedUrl("/painel/"));
        mvc.perform(get("/painel")).andExpect(redirectedUrl("/painel/"));
        mvc.perform(get("/painel/")).andExpect(forwardedUrl("/painel/index.html"));
        mvc.perform(get("/painel/index.html")).andExpect(status().isOk())
                .andExpect(content().string(containsString("Painel do terminal")));
        mvc.perform(get("/painel/painel.js")).andExpect(status().isOk())
                .andExpect(content().string(containsString("textContent")));
        mvc.perform(get("/painel/painel.css")).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Fila do portao muda a recomendacao e valores fora da faixa dao 400")
    void filaDoPortao() throws Exception {
        mvc.perform(put("/api/painel/portoes/1/fila").contentType(MediaType.APPLICATION_JSON).content("{\"fila\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fila").value(0));
        mvc.perform(put("/api/painel/portoes/1/fila").contentType(MediaType.APPLICATION_JSON).content("{\"fila\":-1}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/painel/resumo"))
                .andExpect(jsonPath("$.portoes[0].fila").value(0));
    }

    @Test
    @DisplayName("Depois do check-in o cartao mostra o mesmo portao do aviso (sem contar o proprio passageiro)")
    void portaoEstavelDepoisDoCheckin() throws Exception {
        String checkin = mvc.perform(post("/api/bilhetes/PZ-CT1018/checkin"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        String portao = JsonPath.read(checkin, "$.portaoRecomendado");
        assertThat((String) JsonPath.read(checkin, "$.recomendacao.melhor.portaoNome")).isEqualTo(portao);
        String aviso = mvc.perform(get("/api/bilhetes/PZ-CT1018/eventos")).andReturn().getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        assertThat((String) JsonPath.read(aviso, "$[0].mensagem")).contains(portao);
        // outro portao esvazia: o caminho de quem ja esta na fila nao muda sozinho
        mvc.perform(put("/api/painel/portoes/4/fila").contentType(MediaType.APPLICATION_JSON).content("{\"fila\":0}"))
                .andExpect(status().isOk());
        String depois = mvc.perform(get("/api/bilhetes/PZ-CT1018")).andReturn().getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        assertThat((String) JsonPath.read(depois, "$.recomendacao.melhor.portaoNome")).isEqualTo(portao);
    }

    @Test
    @DisplayName("Conta demo do Bruno comeca sem viagens (para demonstrar Adicionar viagem)")
    void brunoComecaSemViagens() throws Exception {
        mvc.perform(get("/api/passageiros/2/bilhetes")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/bilhetes/PZ-CT1018")).andExpect(status().isOk())
                .andExpect(jsonPath("$.passageiro.id").value(4));
    }

    /** Acesso aos metodos estaticos package-private do servico. */
    static final class PainelServiceAcesso {
        static LocalDateTime proximo(String hhmm, LocalDateTime agora) {
            return br.com.fiap.portaozero.service.PainelServiceTestes.proximoHorario(hhmm, agora);
        }

        static String sigla(String destino) {
            return br.com.fiap.portaozero.service.PainelServiceTestes.sigla(destino);
        }
    }
}
