package com.unixforge.nextserv.favorite;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "favorites")
class Favorite {

    @EmbeddedId
    private FavoriteId id;

}
