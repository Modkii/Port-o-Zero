package br.com.fiap.portaozero.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Titulo e descricao da documentacao Swagger (http://localhost:8080/swagger-ui.html).
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI portaoZeroOpenApi() {
        return new OpenAPI().info(new Info()
                .title("PortaoZero API")
                .version("1.0.0")
                .description("Challenge 2026 FIAP x ClickBus - embarque sem fila: check-in por proximidade, "
                        + "portao recomendado, QR assinado, bagagem expressa e painel do terminal."));
    }
}
