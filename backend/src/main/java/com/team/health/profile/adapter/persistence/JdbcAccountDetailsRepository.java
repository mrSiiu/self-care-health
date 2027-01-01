package com.team.health.profile.adapter.persistence;

import com.team.health.profile.application.AccountDetails.*;
import com.team.health.profile.application.AccountDetailsRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcAccountDetailsRepository implements AccountDetailsRepository {
  private static final String ADDRESS_FIELDS = "id, nguoi_nhan AS recipient, dien_thoai AS phone, dia_chi AS address";
  private static final String APPOINTMENT_FIELDS = "id, noi_kham AS place, ghi_chu AS note, ngay_kham AS date";
  private final JdbcClient db;

  JdbcAccountDetailsRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Address> addresses(UUID owner) {
    return db.sql("SELECT " + ADDRESS_FIELDS + " FROM dia_chi_giao_hang WHERE nguoi_dung_id = :owner ORDER BY nguoi_nhan, id")
        .param("owner", owner).query(Address.class).list();
  }

  @Override
  public Address insertAddress(UUID owner, AddressDraft input) {
    return db.sql("""
        INSERT INTO dia_chi_giao_hang (nguoi_dung_id, nguoi_nhan, dien_thoai, dia_chi)
        VALUES (:owner, :recipient, :phone, :address)
        RETURNING
        """ + ADDRESS_FIELDS)
        .param("owner", owner).param("recipient", input.recipient().strip()).param("phone", input.phone().strip())
        .param("address", input.address().strip()).query(Address.class).single();
  }

  @Override
  public Optional<Address> updateAddress(UUID owner, UUID id, AddressDraft input) {
    return db.sql("""
        UPDATE dia_chi_giao_hang SET nguoi_nhan = :recipient, dien_thoai = :phone, dia_chi = :address
        WHERE nguoi_dung_id = :owner AND id = :id
        RETURNING
        """ + ADDRESS_FIELDS)
        .param("owner", owner).param("id", id).param("recipient", input.recipient().strip())
        .param("phone", input.phone().strip()).param("address", input.address().strip()).query(Address.class).optional();
  }

  @Override
  public void removeAddress(UUID owner, UUID id) {
    db.sql("DELETE FROM dia_chi_giao_hang WHERE nguoi_dung_id = :owner AND id = :id")
        .param("owner", owner).param("id", id).update();
  }

  @Override
  public List<Appointment> appointments(UUID owner) {
    return db.sql("SELECT " + APPOINTMENT_FIELDS + " FROM lich_tai_kham_ca_nhan WHERE nguoi_dung_id = :owner ORDER BY ngay_kham, id")
        .param("owner", owner).query(Appointment.class).list();
  }

  @Override
  public Appointment insertAppointment(UUID owner, AppointmentDraft input) {
    return db.sql("""
        INSERT INTO lich_tai_kham_ca_nhan (nguoi_dung_id, noi_kham, ghi_chu, ngay_kham)
        VALUES (:owner, :place, :note, :date)
        RETURNING
        """ + APPOINTMENT_FIELDS)
        .param("owner", owner).param("place", input.place().strip()).param("note", input.note())
        .param("date", input.date()).query(Appointment.class).single();
  }

  @Override
  public void removeAppointment(UUID owner, UUID id) {
    db.sql("DELETE FROM lich_tai_kham_ca_nhan WHERE nguoi_dung_id = :owner AND id = :id")
        .param("owner", owner).param("id", id).update();
  }
}
