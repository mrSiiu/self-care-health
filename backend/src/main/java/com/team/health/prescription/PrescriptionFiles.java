package com.team.health.prescription;

import static com.team.health.shared.ApiErrors.badRequest;

import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
class PrescriptionFiles {
  static final int MAX_BYTES = 5 * 1024 * 1024;
  private final MinioClient storage;
  private final String bucket;

  PrescriptionFiles(@Value("${prescription.storage.url:http://127.0.0.1:9000}") String url,
                    @Value("${prescription.storage.user:}") String user,
                    @Value("${prescription.storage.password:}") String password,
                    @Value("${prescription.storage.bucket:don-thuoc}") String bucket) {
    this.bucket = bucket;
    storage = user.isBlank() || password.isBlank() ? null :
        MinioClient.builder().endpoint(url).credentials(user, password).build();
  }

  String upload(MultipartFile file) {
    if (file.isEmpty() || file.getSize() > MAX_BYTES) {
      throw badRequest("Ảnh đơn thuốc phải có dung lượng từ 1 byte đến 5 MB.");
    }
    byte[] data;
    try {
      data = file.getBytes();
    } catch (IOException e) {
      throw badRequest("Không đọc được ảnh đơn thuốc.");
    }
    String type;
    String suffix;
    if (hasPrefix(data, 0xff, 0xd8, 0xff)) {
      type = "image/jpeg";
      suffix = ".jpg";
    } else if (hasPrefix(data, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
      type = "image/png";
      suffix = ".png";
    } else {
      throw badRequest("Chỉ nhận ảnh JPEG hoặc PNG.");
    }
    String key = "prescriptions/" + UUID.randomUUID() + suffix;
    try {
      client().putObject(PutObjectArgs.builder().bucket(bucket).object(key)
          .stream(new ByteArrayInputStream(data), data.length, -1).contentType(type).build());
      return key;
    } catch (Exception e) {
      throw unavailable();
    }
  }

  InputStream open(String key) {
    try {
      return client().getObject(GetObjectArgs.builder().bucket(bucket).object(key).build());
    } catch (Exception e) {
      throw unavailable();
    }
  }

  void delete(String key) {
    try {
      client().removeObject(RemoveObjectArgs.builder().bucket(bucket).object(key).build());
    } catch (Exception e) {
      // File remains private if removing a failed upload is temporarily unavailable.
    }
  }

  private MinioClient client() {
    if (storage == null) {
      throw unavailable();
    }
    return storage;
  }

  private static boolean hasPrefix(byte[] bytes, int... prefix) {
    if (bytes.length < prefix.length) {
      return false;
    }
    for (int i = 0; i < prefix.length; i++) {
      if (Byte.toUnsignedInt(bytes[i]) != prefix[i]) {
        return false;
      }
    }
    return true;
  }

  private static ResponseStatusException unavailable() {
    return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Kho ảnh đơn thuốc tạm thời không khả dụng.");
  }
}
