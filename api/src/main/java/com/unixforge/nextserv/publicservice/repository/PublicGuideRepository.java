package com.unixforge.nextserv.publicservice.repository;

import com.unixforge.nextserv.publicservice.model.PublicGuide;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PublicGuideRepository extends JpaRepository<PublicGuide, String> {

    List<PublicGuide> findAllByOrderByTitleAsc();

}
