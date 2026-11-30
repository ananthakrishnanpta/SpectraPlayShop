package com.qshop.ecommerce.payment;

import com.qshop.ecommerce.entity.Product;
import com.qshop.ecommerce.order.OrderItem;
import com.qshop.ecommerce.order.OrderRepository;
import com.qshop.ecommerce.order.OrderResponse;
import com.qshop.ecommerce.order.OrderStatus;
import com.qshop.ecommerce.order.PaymentMode;
import com.qshop.ecommerce.order.ShopOrder;
import com.qshop.ecommerce.player.PlayerResponse;
import com.qshop.ecommerce.player.PlayerService;
import com.qshop.ecommerce.repository.ProductRepository;
import com.qshop.ecommerce.security.CurrentUser;
import com.qshop.ecommerce.user.UserAccount;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    private final CurrentUser currentUser;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final PlayerService playerService;
    private final RazorpayClient razorpayClient;

    public PaymentService(
            CurrentUser currentUser,
            ProductRepository productRepository,
            OrderRepository orderRepository,
            PlayerService playerService,
            RazorpayClient razorpayClient) {
        this.currentUser = currentUser;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.playerService = playerService;
        this.razorpayClient = razorpayClient;
    }

    @Transactional
    public PaymentDtos.PaymentSessionResponse create(PaymentDtos.CheckoutRequest request) {
        UserAccount user = currentUser.require();
        Map<Long, Integer> quantities = merge(request.items());
        List<Product> products = new ArrayList<>();
        List<CheckoutQuote.Line> lines = new ArrayList<>();
        for (Long productId : quantities.keySet().stream().sorted().toList()) {
            Product product = productRepository.lockById(productId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Product not found"));
            int quantity = quantities.get(productId);
            if (product.getStockQuantity() < quantity) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        product.getName() + " has " + product.getStockQuantity() + " left");
            }
            product.setStockQuantity(product.getStockQuantity() - quantity);
            products.add(product);
            lines.add(new CheckoutQuote.Line(
                    product.getPrice(),
                    quantity,
                    product.getXpReward() == null ? 0 : product.getXpReward()));
        }

        CheckoutQuote quote = CheckoutQuote.price(lines, user.getCoins(), request.spendShards());
        if (quote.shardsSpent() > 0) {
            user.setCoins(user.getCoins() - quote.shardsSpent());
        }

        ShopOrder order = new ShopOrder();
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setSubtotal(quote.subtotal());
        order.setDiscount(quote.discount());
        order.setShardsSpent(quote.shardsSpent());
        order.setTotalAmount(quote.total());
        order.setCurrency(razorpayClient.currency());
        order.setStockHeld(true);
        for (int index = 0; index < products.size(); index++) {
            Product product = products.get(index);
            CheckoutQuote.Line line = lines.get(index);
            OrderItem item = new OrderItem();
            item.setProductId(product.getId());
            item.setName(product.getName());
            item.setCategory(product.getCategory());
            item.setUnitPrice(product.getPrice());
            item.setQuantity(line.quantity());
            item.setImageUrl(product.getImageUrl());
            item.setXpReward(product.getXpReward() == null ? 0 : product.getXpReward());
            order.addItem(item);
        }

        boolean live = razorpayClient.enabled();
        order.setPaymentMode(live ? PaymentMode.RAZORPAY : PaymentMode.TEST);
        order.setRazorpayOrderId(testId(live ? "hold_" : "order_test_"));
        orderRepository.save(order);

        if (live) {
            int paise = quote.total().movePointRight(2).setScale(0, RoundingMode.HALF_UP).intValueExact();
            String razorpayOrderId = razorpayClient.createOrder(paise, "ss" + order.getId());
            order.setRazorpayOrderId(razorpayOrderId);
        }

        int paise = quote.total().movePointRight(2).setScale(0, RoundingMode.HALF_UP).intValueExact();
        return new PaymentDtos.PaymentSessionResponse(
                live ? "razorpay" : "test",
                order.getId(),
                order.getRazorpayOrderId(),
                paise,
                order.getCurrency(),
                live ? razorpayClient.keyId() : "",
                "SpectraShop",
                quote.subtotal(),
                quote.discount(),
                quote.shardsSpent(),
                quote.total(),
                quote.gearXp()
        );
    }

    @Transactional
    public PaymentDtos.PaymentResultResponse verify(PaymentDtos.VerifyRequest request) {
        ShopOrder order = owned(request.dbOrderId());
        if (order.getPaymentMode() != PaymentMode.RAZORPAY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This order uses the local test checkout");
        }
        if (!order.getRazorpayOrderId().equals(request.razorpayOrderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order id does not match");
        }
        if (order.getStatus() == OrderStatus.PAID) {
            return settled(order);
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order is no longer payable");
        }
        String expected = Signatures.hmacSha256Hex(
                razorpayClient.keySecret(),
                request.razorpayOrderId() + "|" + request.razorpayPaymentId());
        if (!Signatures.matches(expected, request.razorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment signature did not match");
        }
        return settle(order, request.razorpayPaymentId());
    }

    @Transactional
    public PaymentDtos.PaymentResultResponse testCapture(PaymentDtos.TestCaptureRequest request) {
        ShopOrder order = owned(request.dbOrderId());
        if (order.getPaymentMode() != PaymentMode.TEST) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Razorpay test keys are set. Use the Razorpay checkout.");
        }
        if (order.getStatus() == OrderStatus.PAID) {
            return settled(order);
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order is no longer payable");
        }
        String outcome = request.outcome().trim().toLowerCase();
        if ("failed".equals(outcome)) {
            release(order);
            order.setStatus(OrderStatus.FAILED);
            order.setRazorpayPaymentId(testId("pay_test_"));
            return new PaymentDtos.PaymentResultResponse(
                    OrderResponse.from(order),
                    playerService.present(order.getUser()),
                    0,
                    0,
                    0,
                    List.of(),
                    false
            );
        }
        if (!"success".equals(outcome)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Outcome must be success or failed");
        }
        return settle(order, testId("pay_test_"));
    }

    @Transactional
    public OrderResponse cancel(PaymentDtos.CancelRequest request) {
        ShopOrder order = owned(request.dbOrderId());
        if (order.getStatus() != OrderStatus.PENDING) {
            return OrderResponse.from(order);
        }
        release(order);
        order.setStatus(OrderStatus.CANCELLED);
        return OrderResponse.from(order);
    }

    private PaymentDtos.PaymentResultResponse settle(ShopOrder order, String paymentId) {
        if (order.isRewardsGranted()) {
            return settled(order);
        }
        UserAccount user = order.getUser();
        int quantity = order.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
        int gearXp = gearXp(order);
        int coins = CheckoutQuote.coinsFromSpend(order.getTotalAmount(), quantity);
        int xpBefore = user.getXp();
        user.setXp(user.getXp() + gearXp);
        user.setCoins(user.getCoins() + coins);
        order.setStatus(OrderStatus.PAID);
        order.setRazorpayPaymentId(paymentId);
        order.setXpAwarded(gearXp);
        order.setRewardsGranted(true);
        order.setStockHeld(false);
        List<String> quests = playerService.claim(user);
        int questXp = user.getXp() - xpBefore - gearXp;
        return new PaymentDtos.PaymentResultResponse(
                OrderResponse.from(order),
                playerService.present(user),
                gearXp,
                questXp,
                coins,
                quests,
                false
        );
    }

    private PaymentDtos.PaymentResultResponse settled(ShopOrder order) {
        return new PaymentDtos.PaymentResultResponse(
                OrderResponse.from(order),
                playerService.present(order.getUser()),
                order.getXpAwarded(),
                0,
                0,
                List.of(),
                true
        );
    }

    private void release(ShopOrder order) {
        if (!order.isStockHeld()) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            productRepository.lockById(item.getProductId()).ifPresent(product ->
                    product.setStockQuantity(product.getStockQuantity() + item.getQuantity()));
        }
        if (order.getShardsSpent() > 0) {
            UserAccount buyer = order.getUser();
            buyer.setCoins(buyer.getCoins() + order.getShardsSpent());
        }
        order.setStockHeld(false);
    }

    private ShopOrder owned(Long id) {
        ShopOrder order = orderRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        UserAccount user = currentUser.require();
        if (!order.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        return order;
    }

    private Map<Long, Integer> merge(List<PaymentDtos.CheckoutItem> items) {
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (PaymentDtos.CheckoutItem item : items) {
            quantities.merge(item.productId(), item.quantity(), Integer::sum);
        }
        for (int quantity : quantities.values()) {
            if (quantity > 8) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Only 8 of each piece per loadout");
            }
        }
        return quantities;
    }

    private int gearXp(ShopOrder order) {
        int quantity = order.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
        int xp = order.getItems().stream().mapToInt(item -> item.getXpReward() * item.getQuantity()).sum();
        if (quantity >= 3) {
            xp += 40;
        }
        return xp;
    }

    private String testId(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }
}
