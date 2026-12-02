package br.com.fiap.portaozero;

import br.com.fiap.portaozero.service.DadosDemoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Conta do passageiro e cadastro de viagens (escolha de partida e poltrona). */
@SpringBootTest
@AutoConfigureMockMvc
class CadastroViagemTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private DadosDemoService dadosDemo;

    @BeforeEach
    void zerarDemo() {
        dadosDemo.recriar();
    }

    @Test
    @DisplayName("Cadastro cria a conta, login funciona e senha errada da 401")
    void cadastroELogin() throws Exception {
        mvc.perform(post("/api/passageiros").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Carla Mendes\",\"email\":\"Carla@Teste.com\",\"senha\":\"segredo1\",\"prioridade\":false}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("carla@teste.com"))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andExpect(jsonPath("$.senhaHash").doesNotExist());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"carla@teste.com\",\"senha\":\"segredo1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Carla Mendes"));

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"carla@teste.com\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("E-mail repetido da 409 e dados invalidos dao 400")
    void cadastroInvalido() throws Exception {
        mvc.perform(post("/api/passageiros").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Outra Ana\",\"email\":\"ana@portaozero.app\",\"senha\":\"123456\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/passageiros").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"X\",\"email\":\"nao-e-email\",\"senha\":\"1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem", containsString("email")));
    }

    @Test
    @DisplayName("Consulta do passageiro: 200 com e-mail, 404 se nao existe")
    void consultaPassageiro() throws Exception {
        mvc.perform(get("/api/passageiros/1")).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("ana@portaozero.app"));
        mvc.perform(get("/api/passageiros/999999")).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Conta de demonstracao entra com a senha 123456")
    void contaDemo() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ana@portaozero.app\",\"senha\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @DisplayName("Reservar poltrona livre cria a viagem; poltrona ocupada e viagem repetida dao 409")
    void reservarPoltrona() throws Exception {
        mvc.perform(get("/api/partidas/5/poltronas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capacidade").value(44))
                .andExpect(jsonPath("$.ocupadas", not(hasItem(30))));

        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":2,\"partidaId\":5,\"poltrona\":30}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("PZ-ST1030"))
                .andExpect(jsonPath("$.status").value("EMITIDO"))
                .andExpect(jsonPath("$.partida.destino").value("Santos"));

        mvc.perform(get("/api/partidas/5/poltronas")).andExpect(jsonPath("$.ocupadas", hasItem(30)));

        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":3,\"partidaId\":5,\"poltrona\":30}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":2,\"partidaId\":5,\"poltrona\":31}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem", containsString("já tem uma viagem")));
        mvc.perform(post("/api/bilhetes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passageiroId\":2,\"partidaId\":6,\"poltrona\":50}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    @DisplayName("Cancelar viagem libera a poltrona; viagem embarcada nao pode ser cancelada")
    void cancelarViagem() throws Exception {
        mvc.perform(post("/api/bilhetes/PZ-RJ1023/checkin")).andExpect(status().isOk());
        mvc.perform(delete("/api/bilhetes/PZ-RJ1023")).andExpect(status().isNoContent());
        mvc.perform(get("/api/bilhetes/PZ-RJ1023")).andExpect(status().isNotFound());
        mvc.perform(get("/api/partidas/1/poltronas")).andExpect(jsonPath("$.ocupadas", not(hasItem(23))));

        mvc.perform(post("/api/painel/partidas/1/embarque")).andExpect(status().isOk());
        mvc.perform(post("/api/validacoes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"PZ-RJ1007\",\"partidaId\":1}"))
                .andExpect(jsonPath("$.resultado").value("LIBERADO"));
        mvc.perform(delete("/api/bilhetes/PZ-RJ1007")).andExpect(status().isUnprocessableEntity());
    }

    @Test
    @DisplayName("Lista de partidas mostra assentos livres e preco")
    void partidasComLivres() throws Exception {
        mvc.perform(get("/api/partidas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].assentosLivres").isNumber())
                .andExpect(jsonPath("$[0].preco").isNumber())
                .andExpect(jsonPath("$[0].capacidade").value(44));
    }
}
