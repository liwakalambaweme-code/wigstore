package com.wigstore.wigstore.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

// one row on a receipt: what was bought, how many, and the price at that moment
@Entity
@Table(name = "receipt_lines")
public class ReceiptLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String wigName;                     // copied, so renaming the wig later changes nothing

    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPriceUsd;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_id", nullable = false)
    private Receipt receipt;

    public Long getId() { return id; }

    public String getWigName() { return wigName; }
    public void setWigName(String wigName) { this.wigName = wigName; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public BigDecimal getUnitPriceUsd() { return unitPriceUsd; }
    public void setUnitPriceUsd(BigDecimal unitPriceUsd) { this.unitPriceUsd = unitPriceUsd; }

    public Receipt getReceipt() { return receipt; }
    public void setReceipt(Receipt receipt) { this.receipt = receipt; }

    // quantity x unit price, worked out here so every caller gets the same answer
    public BigDecimal getLineTotalUsd() { return unitPriceUsd.multiply(BigDecimal.valueOf(quantity)); }
}
