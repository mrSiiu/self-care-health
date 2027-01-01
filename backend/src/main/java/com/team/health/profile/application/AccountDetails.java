package com.team.health.profile.application;

import static com.team.health.shared.BusinessException.missing;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class AccountDetails {
  private final AccountDetailsRepository repository;

  AccountDetails(AccountDetailsRepository repository) {
    this.repository = repository;
  }

  public List<Address> addresses(UUID owner) {
    return repository.addresses(owner);
  }

  public Address addAddress(UUID owner, AddressDraft input) {
    return repository.insertAddress(owner, input);
  }

  public Address updateAddress(UUID owner, UUID id, AddressDraft input) {
    return repository.updateAddress(owner, id, input).orElseThrow(() -> missing());
  }

  public void removeAddress(UUID owner, UUID id) {
    repository.removeAddress(owner, id);
  }

  public List<Appointment> appointments(UUID owner) {
    return repository.appointments(owner);
  }

  public Appointment addAppointment(UUID owner, AppointmentDraft input) {
    return repository.insertAppointment(owner, input);
  }

  public void removeAppointment(UUID owner, UUID id) {
    repository.removeAppointment(owner, id);
  }

  public record Address(UUID id, String recipient, String phone, String address) {}
  public record AddressDraft(@NotBlank @Size(max = 100) String recipient,
                             @NotBlank @Size(max = 24) @Pattern(regexp = "[+0-9 ()-]{7,24}") String phone,
                             @NotBlank @Size(max = 255) String address) {}
  public record Appointment(UUID id, String place, String note, LocalDate date) {}
  public record AppointmentDraft(@NotBlank @Size(max = 150) String place, @Size(max = 255) String note,
                                 @NotNull LocalDate date) {}
}
