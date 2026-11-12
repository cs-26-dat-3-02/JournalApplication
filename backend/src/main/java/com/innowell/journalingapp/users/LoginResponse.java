package com.innowell.journalingapp.users;

import journal.model.organisation.UserAccount.Role;

public record LoginResponse(String email, Role role) {}
