package com.qshop.ecommerce.seed;

import com.qshop.ecommerce.entity.Product;
import com.qshop.ecommerce.entity.Rarity;
import com.qshop.ecommerce.payment.RazorpayClient;
import com.qshop.ecommerce.player.Quest;
import com.qshop.ecommerce.rbac.AppPermission;
import com.qshop.ecommerce.rbac.Permission;
import com.qshop.ecommerce.rbac.PermissionRepository;
import com.qshop.ecommerce.rbac.Role;
import com.qshop.ecommerce.rbac.RoleName;
import com.qshop.ecommerce.rbac.RoleRepository;
import com.qshop.ecommerce.repository.ProductRepository;
import com.qshop.ecommerce.user.UserAccount;
import com.qshop.ecommerce.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashSet;
import java.util.List;

@Component
public class ShopSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ShopSeeder.class);

    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;
    private final RazorpayClient razorpayClient;
    private final String uploadDir;

    public ShopSeeder(
            PermissionRepository permissionRepository,
            RoleRepository roleRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            PasswordEncoder passwordEncoder,
            RazorpayClient razorpayClient,
            @Value("${app.upload.dir}") String uploadDir) {
        this.permissionRepository = permissionRepository;
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
        this.razorpayClient = razorpayClient;
        this.uploadDir = uploadDir;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        reconcileAccess();
        seedUser("nova", "nova@spectrashop.dev", "Player#12345", RoleName.PLAYER, 40, 10);
        seedUser("mica", "mica@spectrashop.dev", "Staff#12345", RoleName.STAFF, 520, 30);
        seedUser("quinn", "quinn@spectrashop.dev", "Admin#12345", RoleName.ADMIN, 1280, 80);
        if (productRepository.count() == 0) {
            Path directory = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(directory);
            for (Gear gear : GEAR) {
                String fileName = gear.slug() + ".svg";
                String accent = switch (gear.rarity()) {
                    case COMMON -> "#93a39a";
                    case RARE -> "#5ce1e6";
                    case EPIC -> "#c7a0ff";
                    case LEGENDARY -> "#ffc14d";
                };
                Files.writeString(directory.resolve(fileName), CoverArt.svg(gear.category(), accent, gear.category()));
                Product product = new Product();
                product.setName(gear.name());
                product.setDescription(gear.description());
                product.setPrice(gear.price());
                product.setStockQuantity(gear.stock());
                product.setCategory(gear.category());
                product.setBrand(gear.brand());
                product.setRarity(gear.rarity());
                product.setXpReward(gear.xp());
                product.setImageUrl("/uploads/products/" + fileName);
                productRepository.save(product);
            }
            log.info("Seeded {} products into {}", GEAR.size(), directory);
        }
        if (razorpayClient.enabled()) {
            log.info("Razorpay test checkout is live for key {}", razorpayClient.keyId());
        } else {
            log.info("Razorpay keys are blank. Checkout uses the local test gateway.");
        }
    }

    private void reconcileAccess() {
        for (AppPermission permission : AppPermission.values()) {
            permissionRepository.findByName(permission.key())
                    .orElseGet(() -> permissionRepository.save(new Permission(permission.key())));
        }
        for (RoleName roleName : RoleName.values()) {
            Role role = roleRepository.findByName(roleName.name()).orElseGet(() -> new Role(roleName.name()));
            HashSet<Permission> grants = new HashSet<>();
            for (AppPermission permission : roleName.grants()) {
                grants.add(permissionRepository.findByName(permission.key()).orElseThrow());
            }
            role.getPermissions().clear();
            role.getPermissions().addAll(grants);
            roleRepository.save(role);
        }
    }

    private void seedUser(String username, String email, String password, RoleName roleName, int xp, int coins) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        Role role = roleRepository.findByName(roleName.name()).orElseThrow();
        UserAccount user = new UserAccount();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setXp(xp);
        user.setCoins(coins);
        user.getCompletedQuests().add(Quest.SIGNAL_IN.name());
        user.getRoles().add(role);
        userRepository.save(user);
    }

    private record Gear(
            String slug,
            String name,
            String description,
            String category,
            String brand,
            Rarity rarity,
            BigDecimal price,
            int stock,
            int xp
    ) {
    }

    private static final List<Gear> GEAR = List.of(
            new Gear("pulseframe", "Pulseframe Headset",
                    "Closed-back headset with a boom that stays out of the next clip.",
                    "Audio", "Spectra", Rarity.RARE, new BigDecimal("4999"), 14, 80),
            new Gear("strike-lattice", "Strike Lattice Keyboard",
                    "Hot-swap board, gasket mount, and a sound that stays in the room.",
                    "Keyboards", "Spectra", Rarity.EPIC, new BigDecimal("8499"), 9, 120),
            new Gear("glint-pro", "Glint Pro Mouse",
                    "54-gram shell, 8K polling, and skates that don't drag on cloth.",
                    "Mice", "Spectra", Rarity.RARE, new BigDecimal("3299"), 20, 60),
            new Gear("aether-pad", "Aether Pad",
                    "Hall-effect sticks and rear paddles mapped for ranked nights.",
                    "Controllers", "Northline", Rarity.EPIC, new BigDecimal("5499"), 11, 90),
            new Gear("void-27", "Void 27",
                    "27-inch 240Hz panel with a matte coat that kills the ceiling light.",
                    "Displays", "Northline", Rarity.LEGENDARY, new BigDecimal("24999"), 4, 260),
            new Gear("dockshift", "Dockshift Capture",
                    "4K pass-through capture dock for a second PC or a console.",
                    "Streaming", "Fieldnote", Rarity.LEGENDARY, new BigDecimal("11999"), 6, 180),
            new Gear("halo-mic", "Halo Mic Mini",
                    "USB mic that sits beside the monitor instead of on the boom.",
                    "Audio", "Fieldnote", Rarity.COMMON, new BigDecimal("1499"), 30, 25),
            new Gear("driftcloth", "Driftcloth Mousepad",
                    "XL cloth pad with a stitched edge that doesn't peel in a month.",
                    "Mice", "Fieldnote", Rarity.COMMON, new BigDecimal("1299"), 40, 20),
            new Gear("prism-caps", "Prism Keycaps",
                    "PBT doubleshot set in ink and lime, Cherry profile.",
                    "Keyboards", "Spectra", Rarity.COMMON, new BigDecimal("999"), 35, 15),
            new Gear("lumen-bar", "Lumen Bar",
                    "Monitor light bar with a warm and a cool channel, no desk glare.",
                    "Desk", "Northline", Rarity.RARE, new BigDecimal("2199"), 18, 40),
            new Gear("pocket-arcade", "Pocket Arcade",
                    "Handheld dock that outputs 1080p and charges the pad in the same brick.",
                    "Handhelds", "Spectra", Rarity.EPIC, new BigDecimal("6999"), 8, 110),
            new Gear("cable-loom", "Cable Loom Kit",
                    "Short sleeved cables and clips for a desk that doesn't look rented.",
                    "Desk", "Fieldnote", Rarity.COMMON, new BigDecimal("499"), 50, 10)
    );
}
