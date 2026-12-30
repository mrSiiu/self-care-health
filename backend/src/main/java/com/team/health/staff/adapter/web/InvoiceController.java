package com.team.health.staff.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.staff.application.InvoiceService;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pharmacist/branches/{branch}/orders/{order}/invoice")
class InvoiceController {
  private static final String AUTH = "Authorization";
  private final InvoiceService invoices;
  private final Identity identity;

  InvoiceController(InvoiceService invoices, Identity identity) {
    this.invoices = invoices;
    this.identity = identity;
  }

  @PostMapping
  InvoiceService.Invoice issue(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                               @PathVariable UUID order) {
    return invoices.issue(identity.require(auth, "DUOC_SI").id(), branch, order);
  }

  @GetMapping
  InvoiceService.Invoice read(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                              @PathVariable UUID order) {
    return invoices.read(identity.require(auth, "DUOC_SI").id(), branch, order);
  }

  @GetMapping("/pdf")
  ResponseEntity<byte[]> printable(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                                    @PathVariable UUID order) {
    return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
        .headers(headers -> {
          headers.setContentDisposition(ContentDisposition.attachment().filename("hoa-don.pdf").build());
          headers.set("X-Content-Type-Options", "nosniff");
        }).body(invoices.printable(identity.require(auth, "DUOC_SI").id(), branch, order));
  }
}
