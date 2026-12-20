package com.wigstore.wigstore.service;

import com.wigstore.wigstore.event.WigCreatedEvent;
import org.springframework.context.ApplicationEventPublisher;
import com.wigstore.wigstore.model.HairType;
import com.wigstore.wigstore.model.User;
import com.wigstore.wigstore.model.Wig;
import com.wigstore.wigstore.repository.CartItemRepository;
import com.wigstore.wigstore.repository.OrderItemRepository;
import com.wigstore.wigstore.repository.WigRepository;
import com.wigstore.wigstore.repository.WishlistItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;


@Service
public class WigService {

    private final WigRepository wigRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final WigImageService imageService;
    private final ApplicationEventPublisher events;

    public WigService(WigRepository wigRepository,
                      OrderItemRepository orderItemRepository,
                      CartItemRepository cartItemRepository,
                      WishlistItemRepository wishlistItemRepository,
                      WigImageService imageService,
                      ApplicationEventPublisher events) {
        this.wigRepository = wigRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartItemRepository = cartItemRepository;
        this.wishlistItemRepository = wishlistItemRepository;
        this.imageService = imageService;
        this.events = events;
    }

    // what customers browse: only visible wigs, with optional filters (null = ignore that filter)
    public List<Wig> browse(HairType hairType, String color,
                            BigDecimal minPrice, BigDecimal maxPrice,
                            Integer minLength, Integer maxLength, Integer density) {
        return wigRepository.findByActiveTrue().stream()
                .filter(w -> hairType == null || w.getHairType() == hairType)
                .filter(w -> color == null || w.getColor().equalsIgnoreCase(color))
                .filter(w -> minPrice == null || w.getPriceUsd().compareTo(minPrice) >= 0)
                .filter(w -> maxPrice == null || w.getPriceUsd().compareTo(maxPrice) <= 0)
                .filter(w -> minLength == null || w.getLengthInches() >= minLength)
                .filter(w -> maxLength == null || w.getLengthInches() <= maxLength)
                .filter(w -> density == null || w.getDensityPercent() == density)
                .toList();
    }

    public Wig getWig(Long id) {
        return wigRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Wig not found"));
    }

    public List<Wig> getAllForSeller() {
        return wigRepository.findAll();   // includes hidden ones
    }

   @Transactional
public Wig createWig(Wig wig, User seller) {
    validate(wig);
    wig.setCreatedBy(seller);
    Wig saved = wigRepository.save(wig);
    events.publishEvent(new WigCreatedEvent(saved));
    return saved;
}

    @Transactional
    public Wig updateWig(Long id, Wig updates) {
        validate(updates);
        Wig wig = getWig(id);
        wig.setName(updates.getName());
        wig.setDescription(updates.getDescription());
        wig.setPriceUsd(updates.getPriceUsd());
        wig.setColor(updates.getColor());
        wig.setLengthInches(updates.getLengthInches());
        wig.setDensityPercent(updates.getDensityPercent());
        wig.setHairType(updates.getHairType());
        wig.setStockQuantity(updates.getStockQuantity());
        return wigRepository.save(wig);
    }

    // "delete" = hide (soft delete), so old orders keep working
    @Transactional
    public void deactivateWig(Long id) {
        Wig wig = getWig(id);
        wig.setActive(false);
        wigRepository.save(wig);
    }

    // Delete for good. Only allowed if nobody has ever ordered the wig, so no order or receipt
    // can lose its wig. Otherwise the seller must hide it instead.
    @Transactional
    public void deletePermanently(Long id) throws IOException {
        Wig wig = getWig(id);
        if (orderItemRepository.existsByWigId(id)) {
            throw new IllegalStateException(
                    "This wig has been ordered before, so it cannot be deleted. Hide it instead.");
        }
        cartItemRepository.deleteByWigId(id);
        wishlistItemRepository.deleteByWigId(id);
        List<String> files = imageService.deleteRowsForWig(id);
        wigRepository.delete(wig);
        wigRepository.flush();              // if the database refuses, we stop here and keep the photos
        imageService.deleteFiles(files);    // only now remove the photo files from the uploads folder
    }

    // brings a hidden wig back into the shop
    @Transactional
    public void activateWig(Long id) {
        Wig wig = getWig(id);
        wig.setActive(true);
        wigRepository.save(wig);
    }

    private void validate(Wig wig) {
        if (wig.getPriceUsd() == null || wig.getPriceUsd().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be greater than zero");
        }
        if (wig.getPriceUsd().compareTo(new BigDecimal("100000")) > 0
                || wig.getPriceUsd().scale() > 2) {
            throw new IllegalArgumentException("Price must be under 100,000 with at most 2 decimals");
        }
        if (wig.getName() == null || wig.getName().isBlank() || wig.getName().length() > 120) {
            throw new IllegalArgumentException("Name is required (max 120 characters)");
        }
        if (wig.getDescription() != null && wig.getDescription().length() > 2000) {
            throw new IllegalArgumentException("Description is too long (max 2000 characters)");
        }
        if (wig.getLengthInches() < 1 || wig.getLengthInches() > 60
                || wig.getDensityPercent() < 1 || wig.getDensityPercent() > 400) {
            throw new IllegalArgumentException("Length or density is out of range");
        }
        if (wig.getStockQuantity() > 100000) {
            throw new IllegalArgumentException("Stock is too large");
        }
        if (wig.getStockQuantity() < 0) {
            throw new IllegalArgumentException("Stock cannot be negative");
        }
        if (wig.getHairType() == null) {
            throw new IllegalArgumentException("Choose natural or synthetic");
        }
    }
}