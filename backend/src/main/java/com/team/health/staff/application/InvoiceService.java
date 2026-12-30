package com.team.health.staff.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.identity.application.BranchAccess;
import com.team.health.identity.application.BranchAccess.Capability;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class InvoiceService {
  private static final Logger LOG = LoggerFactory.getLogger(InvoiceService.class);
  private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);
  private final BranchAccess access;
  private final InvoiceRepository repository;
  private final InvoiceProvider provider;
  private final TransactionTemplate transactions;

  InvoiceService(BranchAccess access, InvoiceRepository repository, InvoiceProvider provider,
                 PlatformTransactionManager manager) {
    this.access = access;
    this.repository = repository;
    this.provider = provider;
    this.transactions = new TransactionTemplate(manager);
  }

  public Invoice issue(UUID staff, UUID branch, UUID order) {
    var result = transactions.execute(status -> {
      access.require(staff, branch, Capability.INVOICE);
      repository.enqueue(staff, branch, order);
      var invoice = repository.find(branch, order).orElseThrow(() ->
          conflict("Chỉ phát hành hóa đơn cho đơn hoàn tất đã có phiếu thu xác nhận."));
      var claim = provider.configured()
          ? repository.claim(branch, order, UUID.randomUUID()).orElse(null) : null;
      // Re-read in case another caller finished between the first read and claim.
      return new Preparation(repository.find(branch, order).orElse(invoice), claim);
    });
    if (result.claim() == null) {
      return result.invoice();
    }

    InvoiceProvider.Issued issued;
    try {
      issued = provider.issue(result.claim().id(), result.claim().snapshot());
      if (!valid(issued)) {
        throw new IllegalStateException("Invalid invoice response");
      }
    } catch (RuntimeException ignored) {
      LOG.warn("Invoice gateway request failed; invoice can be retried with the same provider request ID");
      transactions.executeWithoutResult(status -> repository.retry(result.claim()));
      return readAfterIssue(staff, branch, order);
    }
    transactions.executeWithoutResult(status -> repository.issued(result.claim(), issued));
    return readAfterIssue(staff, branch, order);
  }

  private Invoice readAfterIssue(UUID staff, UUID branch, UUID order) {
    return transactions.execute(status -> read(staff, branch, order));
  }

  @Transactional
  public Invoice read(UUID staff, UUID branch, UUID order) {
    access.require(staff, branch, Capability.INVOICE);
    return repository.find(branch, order).orElseThrow(() -> missing());
  }

  @Transactional
  public byte[] printable(UUID staff, UUID branch, UUID order) {
    access.require(staff, branch, Capability.INVOICE);
    return repository.printable(branch, order).orElseThrow(() -> missing());
  }

  private boolean valid(InvoiceProvider.Issued issued) {
    return issued != null && issued.number() != null && !issued.number().isBlank() && issued.number().length() <= 80
        && issued.pdf() != null && issued.pdf().length >= PDF_SIGNATURE.length && issued.pdf().length <= 1_048_576
        && Arrays.equals(issued.pdf(), 0, PDF_SIGNATURE.length, PDF_SIGNATURE, 0, PDF_SIGNATURE.length);
  }

  private record Preparation(Invoice invoice, Claim claim) {}
  public record Invoice(UUID id, UUID orderId, String status, String invoiceNumber, OffsetDateTime issuedAt) {}
  public record Claim(UUID id, UUID attempt, String snapshot) {}
}
