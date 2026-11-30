package com.qshop.ecommerce.auth;

import com.qshop.ecommerce.player.PlayerService;
import com.qshop.ecommerce.player.Quest;
import com.qshop.ecommerce.rbac.Role;
import com.qshop.ecommerce.rbac.RoleName;
import com.qshop.ecommerce.rbac.RoleRepository;
import com.qshop.ecommerce.security.JwtService;
import com.qshop.ecommerce.user.UserAccount;
import com.qshop.ecommerce.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PlayerService playerService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            PlayerService playerService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.playerService = playerService;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already uses that email");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That callsign is taken");
        }
        Role player = roleRepository.findByName(RoleName.PLAYER.name())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR, "Player role is not seeded"));

        UserAccount user = new UserAccount();
        user.setEmail(email);
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setXp(Quest.SIGNAL_IN.xp());
        user.setCoins(Quest.SIGNAL_IN.coins());
        user.getCompletedQuests().add(Quest.SIGNAL_IN.name());
        user.getRoles().add(player);
        userRepository.save(user);
        return new AuthDtos.AuthResponse(jwtService.issue(user), playerService.present(user));
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        String login = request.login().trim();
        UserAccount user = userRepository.findWithAccessByEmailIgnoreCase(login)
                .or(() -> userRepository.findWithAccessByUsernameIgnoreCase(login))
                .filter(UserAccount::isEnabled)
                .orElseThrow(() -> badLogin());
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw badLogin();
        }
        return new AuthDtos.AuthResponse(jwtService.issue(user), playerService.present(user));
    }

    private ResponseStatusException badLogin() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Email, callsign, or password is wrong");
    }
}
