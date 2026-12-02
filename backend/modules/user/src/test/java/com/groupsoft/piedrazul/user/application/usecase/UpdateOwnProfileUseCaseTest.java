package com.groupsoft.piedrazul.user.application.usecase;

import com.groupsoft.piedrazul.user.application.dto.UpdateProfileRequest;
import com.groupsoft.piedrazul.user.application.exception.AuthException;
import com.groupsoft.piedrazul.user.application.exception.RegistrationException;
import com.groupsoft.piedrazul.user.domain.model.Role;
import com.groupsoft.piedrazul.user.domain.model.User;
import com.groupsoft.piedrazul.user.domain.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UpdateOwnProfileUseCaseTest {

    @Mock
    private UserRepository userRepository;

    private UpdateOwnProfileUseCase useCase;

    @BeforeEach
    void setUp() {
        useCase = new UpdateOwnProfileUseCase(userRepository);
    }

    @Test
    void updatesNameEmailAndPhone() {
        User user = patient();
        when(userRepository.findByUsernameIgnoreCase("paciente")).thenReturn(Optional.of(user));
        when(userRepository.findByEmailIgnoreCase("nuevo@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User saved = useCase.execute("paciente", new UpdateProfileRequest("  Ana   Ruiz ", "Nuevo@Example.com", " 3001112233 "));

        assertEquals("Ana Ruiz", saved.getFullName());
        assertEquals("nuevo@example.com", saved.getEmail());
        assertEquals("3001112233", saved.getPhone());
        assertUnchangedIdentity(saved);
    }

    @Test
    void rejectsAnInvalidName() {
        RegistrationException error = assertThrows(
                RegistrationException.class,
                () -> useCase.execute("paciente", new UpdateProfileRequest("A1", "ana@example.com", "3001112233"))
        );

        assertEquals("VALIDATION_ERROR", error.getCode());
        assertEquals("Usa solo letras. Se permiten espacios, tildes y la eñe.", error.getFields().get("fullName"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void rejectsAnInvalidEmail() {
        RegistrationException error = assertThrows(
                RegistrationException.class,
                () -> useCase.execute("paciente", new UpdateProfileRequest("Ana Ruiz", "correo-invalido", "3001112233"))
        );

        assertEquals("VALIDATION_ERROR", error.getCode());
        assertEquals("Ingresa un correo electrónico válido.", error.getFields().get("email"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void rejectsAnInvalidPhone() {
        RegistrationException error = assertThrows(
                RegistrationException.class,
                () -> useCase.execute("paciente", new UpdateProfileRequest("Ana Ruiz", "ana@example.com", "12345"))
        );

        assertEquals("VALIDATION_ERROR", error.getCode());
        assertEquals("El número de teléfono debe tener 10 dígitos y comenzar por 3.", error.getFields().get("phone"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void rejectsAnEmailThatBelongsToSomeoneElse() {
        when(userRepository.findByUsernameIgnoreCase("paciente")).thenReturn(Optional.of(patient()));
        when(userRepository.findByEmailIgnoreCase("otro@example.com")).thenReturn(Optional.of(User.builder()
                .id(9L)
                .username("otro")
                .email("otro@example.com")
                .build()));

        RegistrationException error = assertThrows(
                RegistrationException.class,
                () -> useCase.execute("paciente", new UpdateProfileRequest("Ana Ruiz", "otro@example.com", "3001112233"))
        );

        assertEquals("DUPLICATE", error.getCode());
        assertEquals("Este correo electrónico ya está registrado.", error.getFields().get("email"));
        verify(userRepository, never()).save(any());
    }

    @Test
    void allowsKeepingTheSameEmail() {
        User user = patient();
        when(userRepository.findByUsernameIgnoreCase("paciente")).thenReturn(Optional.of(user));
        when(userRepository.findByEmailIgnoreCase("ana@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User saved = useCase.execute("paciente", new UpdateProfileRequest("Ana Ruiz", "Ana@Example.com", "3001112233"));

        assertEquals("ana@example.com", saved.getEmail());
        assertUnchangedIdentity(saved);
    }

    @Test
    void rejectsAnInactiveUser() {
        User user = patient();
        user.setActive(false);
        when(userRepository.findByUsernameIgnoreCase("paciente")).thenReturn(Optional.of(user));

        AuthException error = assertThrows(
                AuthException.class,
                () -> useCase.execute("paciente", new UpdateProfileRequest("Ana Ruiz", "ana@example.com", "3001112233"))
        );

        assertEquals("USER_INACTIVE", error.getCode());
        verify(userRepository, never()).save(any());
    }

    private User patient() {
        return User.builder()
                .id(5L)
                .username("paciente")
                .password("hash")
                .fullName("Juan Perez")
                .email("ana@example.com")
                .documentNumber("1234567890")
                .phone("3001234567")
                .birthDate(LocalDate.of(2000, 1, 2))
                .role(Role.PATIENT)
                .active(true)
                .doctorId(4L)
                .build();
    }

    private void assertUnchangedIdentity(User saved) {
        assertEquals("paciente", saved.getUsername());
        assertEquals("hash", saved.getPassword());
        assertEquals("1234567890", saved.getDocumentNumber());
        assertEquals(LocalDate.of(2000, 1, 2), saved.getBirthDate());
        assertEquals(Role.PATIENT, saved.getRole());
        assertEquals(true, saved.isActive());
        assertEquals(4L, saved.getDoctorId());
    }
}
