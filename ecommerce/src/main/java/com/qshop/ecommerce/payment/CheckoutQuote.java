package com.qshop.ecommerce.payment;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public record CheckoutQuote(
        BigDecimal subtotal,
        BigDecimal discount,
        int shardsSpent,
        BigDecimal total,
        int gearXp
) {
    public record Line(BigDecimal unitPrice, int quantity, int xpReward) {
    }

    public static CheckoutQuote price(List<Line> lines, int coins, boolean spendShards) {
        BigDecimal subtotal = lines.stream()
                .map(line -> line.unitPrice().multiply(BigDecimal.valueOf(line.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int shards = 0;
        if (spendShards && coins > 0 && subtotal.signum() > 0) {
            int cap = subtotal.divide(BigDecimal.TEN, 0, RoundingMode.DOWN).intValue();
            shards = Math.min(coins, Math.max(cap, 0));
        }
        BigDecimal total = subtotal.subtract(BigDecimal.valueOf(shards));
        if (total.compareTo(BigDecimal.ONE) < 0) {
            int restore = BigDecimal.ONE.subtract(total).setScale(0, RoundingMode.CEILING).intValue();
            shards = Math.max(0, shards - restore);
            total = subtotal.subtract(BigDecimal.valueOf(shards));
        }
        int quantity = lines.stream().mapToInt(Line::quantity).sum();
        int xp = lines.stream().mapToInt(line -> line.xpReward() * line.quantity()).sum();
        if (quantity >= 3) {
            xp += 40;
        }
        return new CheckoutQuote(subtotal, BigDecimal.valueOf(shards), shards, total, xp);
    }

    public static int squadBonusCoins(int quantity) {
        return quantity >= 3 ? 5 : 0;
    }

    public static int coinsFromSpend(BigDecimal total, int quantity) {
        int fromSpend = total.divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN).intValue();
        return fromSpend + squadBonusCoins(quantity);
    }
}
