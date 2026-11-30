package com.qshop.ecommerce.admin;

import java.time.LocalDateTime;
import java.util.List;

public record DirectoryEntry(
        Long id,
        String username,
        String email,
        boolean enabled,
        int xp,
        int level,
        String title,
        LocalDateTime createdAt,
        List<String> roles,
        List<String> permissions
) {
}
