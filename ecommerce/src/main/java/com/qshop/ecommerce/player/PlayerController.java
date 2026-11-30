package com.qshop.ecommerce.player;

import com.qshop.ecommerce.rbac.Has;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/player")
public class PlayerController {

    private final PlayerService playerService;

    public PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @GetMapping
    @PreAuthorize(Has.PLAYER_READ)
    public PlayerResponse me() {
        return playerService.me();
    }

    @PostMapping("/sync")
    @PreAuthorize(Has.PLAYER_READ)
    public PlayerResponse sync() {
        return playerService.sync();
    }

    @PostMapping("/scout/{productId}")
    @PreAuthorize(Has.PLAYER_READ)
    public PlayerResponse scout(@PathVariable Long productId) {
        return playerService.scout(productId);
    }
}
