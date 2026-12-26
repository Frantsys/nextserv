package com.unixforge.nextserv.establishment.model;

import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Immutable
@Table(name = "establishments")
@Getter
public class Establishment {

    @Id
    private UUID id;

    /** A conta que cadastrou o local; nulo nos que são anteriores ao cadastro. */
    private UUID ownerId;

    private Instant createdAt;

    /** Preenchido quando o dono excluiu a conta. */
    private Instant removedAt;

    private String slug;

    private String displayName;

    private String category;

    @Embedded
    private Address address;

    /** Só os dígitos, com o DDD. */
    private String phone;

    private String description;

    private double latitude;

    private double longitude;

    /** Só vale com {@code ratingCount} maior que zero. */
    private BigDecimal rating;

    private int ratingCount;

    @OneToMany
    @JoinColumn(name = "establishment_id")
    @OrderBy("name, id")
    private List<OfferedService> services;

}
