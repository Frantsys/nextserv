package com.unixforge.nextserv.publicservice.service;

import com.unixforge.nextserv.publicservice.dto.PublicGuideResponse;
import com.unixforge.nextserv.publicservice.dto.PublicPlaceResponse;
import com.unixforge.nextserv.publicservice.repository.PublicGuideRepository;
import com.unixforge.nextserv.publicservice.repository.PublicPlaceRepository;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PublicServiceService {

    private final PublicPlaceRepository places;
    private final PublicGuideRepository guides;

    // shortcut: devolve a lista inteira, e o app filtra; paginar se passar de uns 500 órgãos
    public List<PublicPlaceResponse> places() {
        return places.findAllByOrderByNameAsc().stream().map(PublicPlaceResponse::from).toList();
    }

    public PublicPlaceResponse place(UUID id) {
        return places.findById(id).map(PublicPlaceResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Órgão não encontrado"));
    }

    public List<PublicGuideResponse> guides() {
        return guides.findAllByOrderByTitleAsc().stream().map(PublicGuideResponse::from).toList();
    }

}
