package com.groupsoft.piedrazul.user.application.dto;

public record UpdateProfileRequest(
        String fullName,
        String email,
        String phone
) {
}
