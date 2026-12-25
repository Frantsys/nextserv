package com.unixforge.nextserv.establishment.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.Immutable;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Immutable
@Table(name = "services")
@Getter
public class OfferedService {

    @Id
    private UUID id;

    private String name;

    private BigDecimal price;

    private int durationMinutes;

}
