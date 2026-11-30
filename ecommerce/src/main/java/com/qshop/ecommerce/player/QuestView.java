package com.qshop.ecommerce.player;

public record QuestView(
        String code,
        String title,
        String detail,
        int progress,
        int goal,
        int xp,
        int coins,
        boolean completed
) {
}
