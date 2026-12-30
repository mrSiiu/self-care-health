package com.team.health.prescription.application;

import static com.team.health.shared.BusinessException.missing;

import com.team.health.prescription.application.PrescriptionReader.Reading;
import com.team.health.prescription.application.PrescriptionService.Header;
import com.team.health.prescription.application.PrescriptionService.View;
import com.team.health.prescription.domain.ReadingPolicy;
import com.team.health.prescription.domain.ReviewPolicy;
import com.team.health.shared.BusinessException;
import java.io.IOException;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class PrescriptionReadingService {
  private final PrescriptionRepository repository;
  private final PrescriptionImageStore files;
  private final PrescriptionReader reader;
  private final PrescriptionService prescriptions;
  private final TransactionTemplate transaction;

  PrescriptionReadingService(PrescriptionRepository repository, PrescriptionImageStore files, PrescriptionReader reader,
                             PrescriptionService prescriptions, PlatformTransactionManager transactions) {
    this.repository = repository;
    this.files = files;
    this.reader = reader;
    this.prescriptions = prescriptions;
    transaction = new TransactionTemplate(transactions);
  }

  /** Gọi AI ngoài giao dịch để không giữ khóa và kết nối CSDL trong lúc chờ. */
  public Result read(UUID id, UUID owner, int version) {
    var header = loadReadable(id, owner, version, false);
    var reading = reader.read(image(header.imageKey()), header.imageKey().endsWith(".png"));
    if (reading.isEmpty()) {
      return new Result(Outcome.KHONG_DOC_DUOC, prescriptions.view(id, owner));
    }
    transaction.executeWithoutResult(status -> save(id, owner, version, reading.get()));
    return new Result(Outcome.DA_DOC, prescriptions.view(id, owner));
  }

  private void save(UUID id, UUID owner, int version, Reading reading) {
    loadReadable(id, owner, version, true);
    int position = 0;
    for (var line : reading.lines()) {
      repository.insertReadLine(id, ++position, line);
    }
    repository.saveReading(id, reading);
  }

  private Header loadReadable(UUID id, UUID owner, int version, boolean lock) {
    var header = repository.findOwned(id, owner, lock).orElseThrow(() -> missing());
    ReviewPolicy.requireState(header.status(), "CHO_XAC_NHAN");
    ReadingPolicy.requireReadable(header.imageKey() != null, !repository.listLines(header).isEmpty(),
        repository.hasReading(id));
    ReviewPolicy.requireVersion(header.version(), version);
    return header;
  }

  private byte[] image(String key) {
    try (var stream = files.open(key)) {
      return stream.readAllBytes();
    } catch (IOException e) {
      throw new BusinessException(BusinessException.Kind.UNAVAILABLE, "Kho ảnh đơn thuốc tạm thời không khả dụng.");
    }
  }

  public enum Outcome { DA_DOC, KHONG_DOC_DUOC }
  public record Result(Outcome result, View prescription) {}
}
