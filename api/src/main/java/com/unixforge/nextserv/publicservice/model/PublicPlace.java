package com.unixforge.nextserv.publicservice.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

import java.time.LocalDate;
import java.util.UUID;

/** Órgão público. Só muda por migração; campo nulo é o que a fonte não informa. */
@Entity
@Immutable
@Table(name = "public_places")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PublicPlace {

    @Id
    private UUID id;

    private String type;

    private String name;

    private String address;

    private String phone;

    private String whatsapp;

    private String hours;

    private Double latitude;

    private Double longitude;

    private String[] services;

    private String note;

    private String source;

    private LocalDate checkedOn;

}
