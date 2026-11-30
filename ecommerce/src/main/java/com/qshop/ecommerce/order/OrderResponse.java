package com.qshop.ecommerce.order;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String code,
        String buyer,
        String status,
        String paymentMode,
        BigDecimal subtotal,
        BigDecimal discount,
        int shardsSpent,
        BigDecimal totalAmount,
        String currency,
        String razorpayOrderId,
        String razorpayPaymentId,
        int xpAwarded,
        LocalDateTime createdAt,
        List<OrderItemResponse> items
) {
    public static OrderResponse from(ShopOrder order) {
        return new OrderResponse(
                order.getId(),
                "SS-" + (1000 + order.getId()),
                order.getUser().getUsername(),
                order.getStatus().name(),
                order.getPaymentMode().name(),
                order.getSubtotal(),
                order.getDiscount(),
                order.getShardsSpent(),
                order.getTotalAmount(),
                order.getCurrency(),
                order.getRazorpayOrderId(),
                order.getRazorpayPaymentId(),
                order.getXpAwarded(),
                order.getCreatedAt(),
                order.getItems().stream().map(item -> new OrderItemResponse(
                        item.getProductId(),
                        item.getName(),
                        item.getCategory(),
                        item.getUnitPrice(),
                        item.getQuantity(),
                        item.getImageUrl(),
                        item.getXpReward()
                )).toList()
        );
    }
}
