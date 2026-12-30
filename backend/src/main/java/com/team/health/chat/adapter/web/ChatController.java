package com.team.health.chat.adapter.web;

import com.team.health.chat.application.ChatService;
import com.team.health.identity.application.Identity;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/chat/sessions")
class ChatController {
  private static final String AUTHORIZATION = "Authorization";
  private final ChatService chat;
  private final Identity identity;

  ChatController(ChatService chat, Identity identity) {
    this.chat = chat;
    this.identity = identity;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  ChatService.Session create(@RequestHeader(value = AUTHORIZATION, required = false) String auth) {
    return chat.create(user(auth));
  }

  @GetMapping("/{id}")
  ChatService.Result current(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                             @PathVariable UUID id) {
    return chat.current(user(auth), id);
  }

  @PostMapping("/{id}/messages")
  ChatService.Result message(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                             @PathVariable UUID id, @Valid @RequestBody ChatService.Message input) {
    return chat.message(user(auth), id, input);
  }

  @PostMapping("/{id}/handoff")
  ChatService.Session handoff(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                              @PathVariable UUID id, @Valid @RequestBody ChatService.Handoff input) {
    return chat.handoff(user(auth), id, input);
  }

  private UUID user(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }
}
