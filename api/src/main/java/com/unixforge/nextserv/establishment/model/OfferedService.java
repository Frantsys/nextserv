package com.unixforge.nextserv.establishment.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.SQLRestriction;

import java.math.BigDecimal;
import java.util.UUID;

/** Só os que ainda são oferecidos: o removido continua na tabela por causa dos agendamentos feitos. */
@Entity
@Immutable
@SQLRestriction("removed_at IS NULL")
@Table(name = "services")
@Getter
public class OfferedService {

    @Id
    private UUID id;

    private String name;

    private BigDecimal price;

    private int durationMinutes;

}
