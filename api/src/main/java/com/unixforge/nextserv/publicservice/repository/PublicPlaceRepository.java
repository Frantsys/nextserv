package com.unixforge.nextserv.publicservice.repository;

import com.unixforge.nextserv.publicservice.model.PublicPlace;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PublicPlaceRepository extends JpaRepository<PublicPlace, UUID> {

    List<PublicPlace> findAllByOrderByNameAsc();

}
