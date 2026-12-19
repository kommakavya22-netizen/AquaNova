package com.sample.aquanova.dto;

import jakarta.validation.constraints.Size;

public record ProfileContactUpdateRequest(
        @Size(max = 40) String phoneNumber,
        @Size(max = 40) String alternatePhoneNumber,
        @Size(max = 500) String address) {
}
