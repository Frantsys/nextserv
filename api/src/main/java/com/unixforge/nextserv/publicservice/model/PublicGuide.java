package com.unixforge.nextserv.publicservice.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

import java.time.LocalDate;

/** Guia "Como fazer". Só muda por migração. */
@Entity
@Immutable
@Table(name = "public_guides")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PublicGuide {

    @Id
    private String id;

    private String title;

    private String audience;

    private String[] documents;

    private String cost;

    private String steps;

    private String source;

    private LocalDate checkedOn;

}
