package com.team.health.prescription.adapter.integration;

import com.team.health.prescription.application.PrescriptionImageStore;
import com.team.health.shared.BusinessException;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class PrescriptionFiles implements PrescriptionImageStore {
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

  @Override
  public void put(String key, String type, byte[] data) {
    try {
      client().putObject(PutObjectArgs.builder().bucket(bucket).object(key)
          .stream(new ByteArrayInputStream(data), data.length, -1).contentType(type).build());
    } catch (Exception e) {
      throw unavailable();
    }
  }

  @Override
  public InputStream open(String key) {
    try {
      return client().getObject(GetObjectArgs.builder().bucket(bucket).object(key).build());
    } catch (Exception e) {
      throw unavailable();
    }
  }

  @Override
  public void delete(String key) {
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

  private static BusinessException unavailable() {
    return new BusinessException(BusinessException.Kind.UNAVAILABLE, "Kho ảnh đơn thuốc tạm thời không khả dụng.");
  }
}
