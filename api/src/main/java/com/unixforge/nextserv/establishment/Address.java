package com.unixforge.nextserv.establishment;

import jakarta.persistence.Embeddable;

@Embeddable
record Address(String city, String district, String street, int number, String zipCode) {}
