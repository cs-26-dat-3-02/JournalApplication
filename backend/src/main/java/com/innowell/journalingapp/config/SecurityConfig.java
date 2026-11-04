package com.innowell.journalingapp.config;


import java.lang.annotation.Target;
import java.lang.annotation.Retention;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;

import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.ElementType;


@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

	@Retention(RetentionPolicy.RUNTIME)
	@Target({ElementType.METHOD, ElementType.TYPE})
	@PreAuthorize("hasRole(T(journal.model.organisation.UserAccount$Role).CLINIC_ADMIN.name())")
	// @PostAuthorize("")
	public @interface IsClinicAdmin {}
}
