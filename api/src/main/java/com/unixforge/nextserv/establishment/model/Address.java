package com.unixforge.nextserv.establishment.model;

import jakarta.persistence.Embeddable;

@Embeddable
public record Address(String city, String district, String street, int number, String zipCode) {}
