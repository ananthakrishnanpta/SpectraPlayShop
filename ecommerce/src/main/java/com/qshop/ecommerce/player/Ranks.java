package com.qshop.ecommerce.player;

public final class Ranks {

    public static final int XP_PER_LEVEL = 400;

    private Ranks() {
    }

    public static int level(int xp) {
        return 1 + Math.max(0, xp) / XP_PER_LEVEL;
    }

    public static int into(int xp) {
        return Math.max(0, xp) % XP_PER_LEVEL;
    }

    public static String title(int level) {
        return switch (level) {
            case 1 -> "Recruit";
            case 2 -> "Runner";
            case 3 -> "Operative";
            case 4 -> "Specter";
            case 5, 6 -> "Legend";
            case 7 -> "Apex";
            default -> level > 7 ? "Mythic" : "Recruit";
        };
    }
}
