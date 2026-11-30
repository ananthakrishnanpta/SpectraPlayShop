package com.qshop.ecommerce.player;

public enum Quest {
    SIGNAL_IN("Signal in", "Create a callsign.", 40, 10, 1),
    SCOUT("Scout the floor", "Open four different pieces of gear.", 60, 0, 4),
    FIRST_DROP("First drop", "Pay for one loadout.", 100, 25, 1),
    FULL_RACK("Full rack", "Pay for a loadout with three or more pieces.", 80, 15, 1),
    HIGH_ROLLER("High roller", "Pay a single order of ₹15,000 or more.", 200, 40, 1),
    TRIO("Category trio", "Pay for gear from three categories.", 150, 30, 3);

    private final String title;
    private final String detail;
    private final int xp;
    private final int coins;
    private final int goal;

    Quest(String title, String detail, int xp, int coins, int goal) {
        this.title = title;
        this.detail = detail;
        this.xp = xp;
        this.coins = coins;
        this.goal = goal;
    }

    public String title() { return title; }
    public String detail() { return detail; }
    public int xp() { return xp; }
    public int coins() { return coins; }
    public int goal() { return goal; }
}
