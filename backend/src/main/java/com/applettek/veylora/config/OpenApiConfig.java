package com.applettek.veylora.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI veyloraOpenApi() {
        final String schemeName = "firebaseBearerAuth";
        return new OpenAPI()
                .info(new Info()
                        .title("Veylora by APPLETTEK API")
                        .version("v1")
                        .description("Java 21 Spring Boot REST API for Veylora cross-border equity monitoring, watchlists, price alerts, and role-based governance.")
                        .contact(new Contact().name("APPLETTEK Engineering")))
                .addSecurityItem(new SecurityRequirement().addList(schemeName))
                .components(new Components()
                        .addSecuritySchemes(schemeName, new SecurityScheme()
                                .name(schemeName)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Firebase Authentication ID token passed as Bearer <idToken>")));
    }
}
