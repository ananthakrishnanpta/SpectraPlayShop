package com.qshop.ecommerce.player;

import com.qshop.ecommerce.order.OrderRepository;
import com.qshop.ecommerce.order.OrderStatus;
import com.qshop.ecommerce.order.ShopOrder;
import com.qshop.ecommerce.rbac.Permission;
import com.qshop.ecommerce.rbac.Role;
import com.qshop.ecommerce.repository.ProductRepository;
import com.qshop.ecommerce.security.CurrentUser;
import com.qshop.ecommerce.user.UserAccount;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PlayerService {

    private final CurrentUser currentUser;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public PlayerService(
            CurrentUser currentUser,
            OrderRepository orderRepository,
            ProductRepository productRepository) {
        this.currentUser = currentUser;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public PlayerResponse me() {
        return present(currentUser.require());
    }

    @Transactional
    public PlayerResponse sync() {
        UserAccount user = currentUser.require();
        claim(user);
        return present(user);
    }

    @Transactional
    public PlayerResponse scout(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
        }
        UserAccount user = currentUser.require();
        user.getScoutedProductIds().add(productId);
        claim(user);
        return present(user);
    }

    public List<String> claim(UserAccount user) {
        List<ShopOrder> paid = orderRepository.findByUserIdAndStatus(user.getId(), OrderStatus.PAID);
        List<String> unlocked = new ArrayList<>();
        for (Quest quest : Quest.values()) {
            if (progress(user, paid, quest) < quest.goal()) {
                continue;
            }
            if (user.getCompletedQuests().add(quest.name())) {
                user.setXp(user.getXp() + quest.xp());
                user.setCoins(user.getCoins() + quest.coins());
                unlocked.add(quest.title());
            }
        }
        return unlocked;
    }

    public PlayerResponse present(UserAccount user) {
        List<ShopOrder> paid = orderRepository.findByUserIdAndStatus(user.getId(), OrderStatus.PAID);
        List<String> roles = user.getRoles().stream().map(Role::getName).sorted().toList();
        List<String> permissions = user.getRoles().stream()
                .flatMap(role -> role.getPermissions().stream())
                .map(Permission::getName)
                .distinct()
                .sorted()
                .toList();
        List<QuestView> quests = new ArrayList<>();
        for (Quest quest : Quest.values()) {
            quests.add(new QuestView(
                    quest.name(),
                    quest.title(),
                    quest.detail(),
                    progress(user, paid, quest),
                    quest.goal(),
                    quest.xp(),
                    quest.coins(),
                    user.getCompletedQuests().contains(quest.name())
            ));
        }
        int level = Ranks.level(user.getXp());
        return new PlayerResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                roles,
                permissions,
                user.getXp(),
                level,
                Ranks.into(user.getXp()),
                Ranks.XP_PER_LEVEL,
                Ranks.title(level),
                user.getCoins(),
                user.getScoutedProductIds().size(),
                quests
        );
    }

    private int progress(UserAccount user, List<ShopOrder> paid, Quest quest) {
        return switch (quest) {
            case SIGNAL_IN -> 1;
            case SCOUT -> Math.min(user.getScoutedProductIds().size(), quest.goal());
            case FIRST_DROP -> paid.isEmpty() ? 0 : 1;
            case FULL_RACK -> paid.stream().anyMatch(order -> quantity(order) >= 3) ? 1 : 0;
            case HIGH_ROLLER -> paid.stream().anyMatch(order ->
                    order.getTotalAmount().compareTo(new BigDecimal("15000")) >= 0) ? 1 : 0;
            case TRIO -> Math.min(categories(paid).size(), quest.goal());
        };
    }

    private int quantity(ShopOrder order) {
        return order.getItems().stream().mapToInt(item -> item.getQuantity()).sum();
    }

    private Set<String> categories(List<ShopOrder> paid) {
        Set<String> categories = new HashSet<>();
        for (ShopOrder order : paid) {
            order.getItems().forEach(item -> categories.add(item.getCategory()));
        }
        return categories;
    }
}
