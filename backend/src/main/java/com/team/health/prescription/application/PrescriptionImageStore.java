package com.team.health.prescription.application;

import java.io.InputStream;

public interface PrescriptionImageStore {
  void put(String key, String contentType, byte[] data);

  InputStream open(String key);

  void delete(String key);
}
