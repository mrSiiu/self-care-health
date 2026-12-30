package com.team.health.staff.adapter.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.team.health.staff.application.InvoiceProvider;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
class HttpInvoiceProvider implements InvoiceProvider {
  private static final int MAX_RESPONSE_BYTES = 1_500_000;
  private final RestClient client;
  private final URI endpoint;
  private final String token;
  private final ObjectMapper json;

  HttpInvoiceProvider(@Value("${staff.invoice.url:}") String url,
                      @Value("${staff.invoice.token:}") String token, ObjectMapper json) {
    this.endpoint = url.isBlank() ? null : URI.create(url);
    if (endpoint != null && (!"https".equalsIgnoreCase(endpoint.getScheme()) || endpoint.getHost() == null
        || endpoint.getUserInfo() != null || endpoint.getQuery() != null || endpoint.getFragment() != null)) {
      throw new IllegalArgumentException("Invoice gateway must be a configured HTTPS endpoint");
    }
    this.token = token;
    this.json = json;
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(3));
    factory.setReadTimeout(Duration.ofSeconds(10));
    this.client = RestClient.builder().requestFactory(factory).build();
  }

  @Override
  public boolean configured() {
    return endpoint != null && !token.isBlank();
  }

  @Override
  public Issued issue(UUID invoiceId, String snapshot) {
    return client.post().uri(endpoint).contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
        .headers(headers -> {
          headers.setBearerAuth(token);
          headers.set("Idempotency-Key", invoiceId.toString());
        }).body(snapshot).exchange((request, response) -> {
          if (!response.getStatusCode().is2xxSuccessful()) {
            throw new IOException("Invoice gateway rejected issuance");
          }
          byte[] content = response.getBody().readNBytes(MAX_RESPONSE_BYTES + 1);
          if (content.length > MAX_RESPONSE_BYTES) {
            throw new IOException("Invoice gateway response exceeded the configured limit");
          }
          return json.readValue(content, Issued.class);
        });
  }
}
