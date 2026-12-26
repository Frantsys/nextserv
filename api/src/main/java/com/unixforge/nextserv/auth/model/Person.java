package com.unixforge.nextserv.auth.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

/** Alguém da família, para quem a conta também agenda. */
@Entity
@Table(name = "account_people")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Person {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID accountId;

    private String name;

    private String relationship;

    public Person(UUID accountId, String name, String relationship) {
        this.accountId = accountId;
        change(name, relationship);
    }

    public void change(String name, String relationship) {
        this.name = name;
        this.relationship = relationship;
    }

}
