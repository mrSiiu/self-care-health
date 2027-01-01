package com.team.health.profile.application;

import com.team.health.profile.application.AccountDetails.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccountDetailsRepository {
  List<Address> addresses(UUID owner);
  Address insertAddress(UUID owner, AddressDraft input);
  Optional<Address> updateAddress(UUID owner, UUID id, AddressDraft input);
  void removeAddress(UUID owner, UUID id);
  List<Appointment> appointments(UUID owner);
  Appointment insertAppointment(UUID owner, AppointmentDraft input);
  void removeAppointment(UUID owner, UUID id);
}
