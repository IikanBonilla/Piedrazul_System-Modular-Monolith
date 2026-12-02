package com.groupsoft.piedrazul.user.application.usecase;

import com.groupsoft.piedrazul.user.application.dto.UpdateProfileRequest;
import com.groupsoft.piedrazul.user.application.exception.AuthException;
import com.groupsoft.piedrazul.user.application.exception.RegistrationException;
import com.groupsoft.piedrazul.user.application.validation.RegistrationRules;
import com.groupsoft.piedrazul.user.domain.model.User;
import com.groupsoft.piedrazul.user.domain.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UpdateOwnProfileUseCase {

    private final UserRepository userRepository;

    @Transactional
    public User execute(String username, UpdateProfileRequest request) {
        String fullName = RegistrationRules.normalizeName(request == null ? null : request.fullName());
        String email = RegistrationRules.normalizeEmail(request == null ? null : request.email());
        String phone = request == null || request.phone() == null ? "" : request.phone().trim();

        Map<String, String> errors = new LinkedHashMap<>();
        put(errors, "fullName", RegistrationRules.personName(fullName));
        put(errors, "email", RegistrationRules.email(email));
        put(errors, "phone", RegistrationRules.phone(phone));
        if (!errors.isEmpty()) {
            throw RegistrationException.validation(errors);
        }

        User user = userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(AuthException::notLinked);
        if (!user.isActive()) {
            throw AuthException.inactive();
        }

        userRepository.findByEmailIgnoreCase(email)
                .filter(other -> other.getUsername() == null || !other.getUsername().equalsIgnoreCase(user.getUsername()))
                .ifPresent(other -> {
                    throw RegistrationException.conflict("email", "Este correo electrónico ya está registrado.");
                });

        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        return userRepository.save(user);
    }

    private static void put(Map<String, String> errors, String field, String message) {
        if (message != null) {
            errors.put(field, message);
        }
    }
}
