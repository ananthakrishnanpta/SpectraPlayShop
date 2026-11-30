package com.qshop.ecommerce.payment;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CheckoutQuoteTest {

    @Test
    void capsShardsAtTenPercentRoundedDown() {
        CheckoutQuote quote = CheckoutQuote.price(
                List.of(new CheckoutQuote.Line(new BigDecimal("4999"), 1, 80)),
                5000,
                true
        );
        assertEquals(new BigDecimal("4999"), quote.subtotal());
        assertEquals(499, quote.shardsSpent());
        assertEquals(new BigDecimal("4500"), quote.total());
        assertEquals(80, quote.gearXp());
    }

    @Test
    void addsSquadXpForThreePieces() {
        CheckoutQuote quote = CheckoutQuote.price(List.of(
                new CheckoutQuote.Line(new BigDecimal("499"), 1, 10),
                new CheckoutQuote.Line(new BigDecimal("999"), 1, 15),
                new CheckoutQuote.Line(new BigDecimal("1299"), 1, 20)
        ), 0, false);
        assertEquals(45 + 40, quote.gearXp());
        assertEquals(0, quote.shardsSpent());
    }

    @Test
    void signatureMatchesRazorpayPayload() {
        String secret = "test_secret";
        String payload = "order_test_1|pay_test_1";
        String signature = Signatures.hmacSha256Hex(secret, payload);
        assertEquals(true, Signatures.matches(signature, signature));
        assertEquals(false, Signatures.matches(signature, signature + "x"));
    }
}
