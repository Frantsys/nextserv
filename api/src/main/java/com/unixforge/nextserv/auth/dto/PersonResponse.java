package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.model.Person;

import java.util.UUID;

public record PersonResponse(UUID id, String name, String relationship) {

    public static PersonResponse from(Person person) {
        return new PersonResponse(person.getId(), person.getName(), person.getRelationship());
    }

}
