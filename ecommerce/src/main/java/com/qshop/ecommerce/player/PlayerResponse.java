package com.qshop.ecommerce.player;

import java.util.List;

public record PlayerResponse(
        Long id,
        String username,
        String email,
        List<String> roles,
        List<String> permissions,
        int xp,
        int level,
        int xpIntoLevel,
        int xpPerLevel,
        String title,
        int coins,
        int scouted,
        List<QuestView> quests
) {
}
