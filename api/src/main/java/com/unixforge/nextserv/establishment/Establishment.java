package com.unixforge.nextserv.establishment;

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
import java.util.List;
import java.util.UUID;

/** As coordenadas não são mapeadas: só a consulta de {@link EstablishmentSearch} as usa. */
@Entity
@Immutable
@Table(name = "establishments")
@Getter
class Establishment {

    @Id
    private UUID id;

    private String slug;

    private String displayName;

    private String category;

    @Embedded
    private Address address;

    private BigDecimal rating;

    @OneToMany
    @JoinColumn(name = "establishment_id")
    @OrderBy("name, id")
    private List<OfferedService> services;

}
