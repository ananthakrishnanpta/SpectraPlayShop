package com.qshop.ecommerce.rbac;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RbacAccessTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void catalogIsPublicAndWritesRequirePermission() throws Exception {
        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", greaterThan(0)))
                .andExpect(jsonPath("$[0].imageUrl").exists())
                .andExpect(jsonPath("$[0].rarity").exists());

        mvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Loose Cable","description":"Spare","price":499,"stockQuantity":3}
                                """))
                .andExpect(status().isUnauthorized());

        String player = token("nova@spectrashop.dev", "Player#12345");
        mvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + player)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Loose Cable","description":"Spare","price":499,"stockQuantity":3}
                                """))
                .andExpect(status().isForbidden());

        String admin = token("quinn@spectrashop.dev", "Admin#12345");
        mvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Loose Cable","description":"Spare","price":499,"stockQuantity":3}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("Gear"));
    }

    @Test
    void staffCanReadDirectoryButCannotChangeRoles() throws Exception {
        String player = token("nova", "Player#12345");
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + player))
                .andExpect(status().isForbidden());

        String staff = token("mica@spectrashop.dev", "Staff#12345");
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + staff))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].username", hasItem("quinn")));

        mvc.perform(put("/api/admin/users/1")
                        .header("Authorization", "Bearer " + staff)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"roles":["PLAYER"],"enabled":true}
                                """))
                .andExpect(status().isForbidden());

        String admin = token("quinn", "Admin#12345");
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles", hasItem("ADMIN")))
                .andExpect(jsonPath("$.permissions", hasItem("user:manage")));
    }

    private String token(String login, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"login":"%s","password":"%s"}
                                """.formatted(login, password)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        String body = result.getResponse().getContentAsString();
        int start = body.indexOf("\"token\":\"") + 9;
        int end = body.indexOf('"', start);
        return body.substring(start, end);
    }
}
