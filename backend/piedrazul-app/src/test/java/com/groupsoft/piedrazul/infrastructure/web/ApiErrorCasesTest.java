package com.groupsoft.piedrazul.infrastructure.web;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Casos de error de la API (laboratorio de pruebas): 404 por recurso inexistente
 * y 400 por datos inválidos. Usan solo datos de prueba y el token simulado del paciente.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiErrorCasesTest {

    private static final long MISSING_ID = 999_999L;

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtDecoder jwtDecoder;

    @BeforeEach
    void token() {
        when(jwtDecoder.decode(anyString())).thenAnswer(invocation -> jwt("paciente", "PATIENT"));
    }

    @Test
    @DisplayName("CI-06 · 404: consultar franjas de un médico que no existe")
    void slotsOfUnknownDoctorAreNotFound() throws Exception {
        mockMvc.perform(get("/api/v1/doctors/{id}/slots", MISSING_ID)
                        .param("date", LocalDate.now().plusDays(3).toString())
                        .header("Authorization", "Bearer paciente"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DOCTOR_NOT_FOUND"));
    }

    @Test
    @DisplayName("CI-07 · 404: cancelar una cita que no existe")
    void cancelUnknownAppointmentIsNotFound() throws Exception {
        mockMvc.perform(post("/api/v1/appointments/{id}/cancel", MISSING_ID)
                        .header("Authorization", "Bearer paciente")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"justification\":\"No puedo asistir a la consulta\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("APPOINTMENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("CI-08 · 400: agendar sin los datos obligatorios")
    void bookingWithoutRequiredDataIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/appointments")
                        .header("Authorization", "Bearer paciente")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").exists());
    }

    @Test
    @DisplayName("CI-09 · 400: la fecha de las franjas con formato inválido")
    void slotsWithMalformedDateAreRejected() throws Exception {
        mockMvc.perform(get("/api/v1/doctors/{id}/slots", 1)
                        .param("date", "no-es-una-fecha")
                        .header("Authorization", "Bearer paciente"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }

    private Jwt jwt(String username, String role) {
        return Jwt.withTokenValue(username)
                .header("alg", "none")
                .subject(username)
                .claim("preferred_username", username)
                .claim("realm_access", Map.of("roles", List.of(role)))
                .issuedAt(Instant.parse("2026-11-23T12:00:00Z"))
                .expiresAt(Instant.parse("2026-11-23T20:00:00Z"))
                .build();
    }
}
