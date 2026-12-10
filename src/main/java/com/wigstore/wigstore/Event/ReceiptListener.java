package com.wigstore.wigstore.event;

import com.wigstore.wigstore.service.ReceiptService;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

// listens for "a payment completed" and issues the receipt
@Component
public class ReceiptListener {

    private final ReceiptService receiptService;

    public ReceiptListener(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    @Order(1)   // runs before NotificationListener, so the email can quote the receipt number
    @EventListener
    public void onPaymentCompleted(PaymentCompletedEvent event) {
        receiptService.issueFor(event.payment());
    }
}
