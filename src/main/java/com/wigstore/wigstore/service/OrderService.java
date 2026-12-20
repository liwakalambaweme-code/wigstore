package com.wigstore.wigstore.service;

import com.wigstore.wigstore.event.OrderPlacedEvent;
import com.wigstore.wigstore.model.*;
import com.wigstore.wigstore.repository.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wigstore.wigstore.dto.ApiDtos.OrderLineRequest;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.TreeMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final WigRepository wigRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orderRepository,
                        CartItemRepository cartItemRepository,
                        WigRepository wigRepository,
                        UserRepository userRepository,
                        PaymentRepository paymentRepository,
                        ApplicationEventPublisher events) {
        this.orderRepository = orderRepository;
        this.cartItemRepository = cartItemRepository;
        this.wigRepository = wigRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.events = events;
    }

    // checkout: cart -> order
    @Transactional
    public Order placeOrder(Long userId, String deliveryAddress, String city, String deliveryNotes) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        List<CartItem> cart = cartItemRepository.findByUserId(userId);
        if (cart.isEmpty()) {
            throw new IllegalArgumentException("Your cart is empty");
        }

        Order order = new Order();
        order.setCustomer(user);
        order.setDeliveryAddress(deliveryAddress);
        order.setCity(city);
        order.setDeliveryNotes(deliveryNotes);

        // always take stock in wig-id order, so two checkouts can never wait on each other forever
        cart = new ArrayList<>(cart);
        cart.sort(Comparator.comparing(c -> c.getWig().getId()));

        BigDecimal total = BigDecimal.ZERO;
        for (CartItem cartItem : cart) {
            Wig wig = cartItem.getWig();

            // availability can change while a wig sits in a cart, so check again now
            if (!wig.isActive()) {
                throw new IllegalArgumentException(wig.getName() + " is no longer available");
            }
            // take the stock in one atomic step: if someone else got there first this returns 0
            if (wigRepository.takeStock(wig.getId(), cartItem.getQuantity()) == 0) {
                throw notEnoughStock(wig, cartItem.getQuantity());
            }

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setWig(wig);
            item.setQuantity(cartItem.getQuantity());
            item.setUnitPriceUsd(wig.getPriceUsd());   // price snapshot (the receipt rule)
            order.getItems().add(item);


            total = total.add(wig.getPriceUsd().multiply(BigDecimal.valueOf(cartItem.getQuantity())));
        }
        order.setTotalUsd(total);

        Order saved = orderRepository.save(order);
        cartItemRepository.deleteAll(cart);
        events.publishEvent(new OrderPlacedEvent(saved));
        return saved;
    }

    // checkout with the cart held in the browser: a logged-in customer sends the lines directly
    @Transactional
    public Order placeOrderForUser(Long userId, List<OrderLineRequest> lines,
                                   String deliveryAddress, String city, String deliveryNotes) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Order order = new Order();
        order.setCustomer(user);
        return fillAndSave(order, lines, deliveryAddress, city, deliveryNotes);
    }

    // guest checkout: no account, just contact details (the receipt goes to this email)
    @Transactional
    public Order placeGuestOrder(String name, String email, String phone,
                                 List<OrderLineRequest> lines,
                                 String deliveryAddress, String city, String deliveryNotes) {
        name = InputRules.name(name);
        email = InputRules.email(email);
        phone = InputRules.phone(phone);

        Order order = new Order();
        order.setGuestName(name.trim());
        order.setGuestEmail(email.trim());
        order.setGuestPhone(phone.trim());
        order.setGuestToken(UUID.randomUUID().toString());
        return fillAndSave(order, lines, deliveryAddress, city, deliveryNotes);
    }

    public Order getGuestOrder(Long orderId, String token) {
        Order order = getOrder(orderId);
        if (order.getGuestToken() == null || !order.getGuestToken().equals(token)) {
            throw new IllegalArgumentException("Order not found");   // don't reveal it exists
        }
        return order;
    }

    private static final int MAX_PER_LINE = 1000;

    private static String limit(String value, int max, String what) {
        if (value != null && value.length() > max) {
            throw new IllegalArgumentException(what + " is too long (max " + max + " characters).");
        }
        return value;
    }

    private Order fillAndSave(Order order, List<OrderLineRequest> lines,
                              String deliveryAddress, String city, String deliveryNotes) {
        if (lines == null || lines.isEmpty()) {
            throw new IllegalArgumentException("Choose at least one wig");
        }
        // the same wig listed twice becomes one line
        Map<Long, Integer> quantities = new TreeMap<>();
        for (OrderLineRequest line : lines) {
            if (line == null || line.wigId() == null || line.quantity() < 1 || line.quantity() > MAX_PER_LINE) {
                throw new IllegalArgumentException("Invalid item in your order");
            }
            // the sum is capped too, so two huge lines can never wrap around into a negative number
            int sum = quantities.merge(line.wigId(), line.quantity(), Integer::sum);
            if (sum > MAX_PER_LINE || sum < 1) {
                throw new IllegalArgumentException("Invalid item in your order");
            }
        }

        order.setDeliveryAddress(limit(deliveryAddress, 300, "The address"));
        order.setCity(limit(city, 100, "The city"));
        order.setDeliveryNotes(limit(deliveryNotes, 500, "The delivery notes"));

        BigDecimal total = BigDecimal.ZERO;
        for (Map.Entry<Long, Integer> entry : quantities.entrySet()) {
            Wig wig = wigRepository.findById(entry.getKey())
                    .orElseThrow(() -> new IllegalArgumentException("A wig in your order no longer exists"));
            int qty = entry.getValue();
            if (!wig.isActive()) {
                throw new IllegalArgumentException(wig.getName() + " is no longer available");
            }
            // take the stock in one atomic step: if someone else got there first this returns 0
            if (wigRepository.takeStock(wig.getId(), qty) == 0) {
                throw notEnoughStock(wig, qty);
            }

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setWig(wig);
            item.setQuantity(qty);
            item.setUnitPriceUsd(wig.getPriceUsd());   // price snapshot
            order.getItems().add(item);

            total = total.add(wig.getPriceUsd().multiply(BigDecimal.valueOf(qty)));
        }
        order.setTotalUsd(total);

        Order saved = orderRepository.save(order);
        events.publishEvent(new OrderPlacedEvent(saved));
        return saved;
    }

    public List<Order> getOrdersForCustomer(Long userId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(userId);
    }

    public Order getOrderForCustomer(Long orderId, Long userId) {
        Order order = getOrder(orderId);
        if (order.getCustomer() == null || !order.getCustomer().getId().equals(userId)) {
            throw new IllegalArgumentException("Order not found");   // don't reveal it exists
        }
        return order;
    }

    // seller/admin views
    public Order getOrder(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
    }

    public List<Order> getOrdersByStatus(OrderStatus status) {
        return orderRepository.findByStatus(status);
    }

    @Transactional
    public Order updateStatus(Long orderId, OrderStatus newStatus) {
        Order order = getOrder(orderId);
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("A cancelled order cannot be changed");
        }
        if (newStatus == OrderStatus.CANCELLED) {
            restock(order);
        }
        order.setStatus(newStatus);
        return orderRepository.save(order);
    }

    // a customer may only cancel their own order, and only before it is paid
    @Transactional
    public Order cancelOwnOrder(Long orderId, Long userId) {
        Order order = getOrderForCustomer(orderId, userId);
        requireCancellable(order);
        return updateStatus(orderId, OrderStatus.CANCELLED);
    }

    // a guest cancels with the secret token they were given at checkout
    @Transactional
    public Order cancelGuestOrder(Long orderId, String token) {
        Order order = getGuestOrder(orderId, token);
        requireCancellable(order);
        return updateStatus(orderId, OrderStatus.CANCELLED);
    }

    // The customer may only cancel an order that is still unpaid AND has no payment waiting for the
    // seller. If money may already be on its way, only the shop can cancel (and refund).
    private void requireCancellable(Order order) {
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new IllegalArgumentException("Only unpaid orders can be cancelled");
        }
        for (Payment payment : paymentRepository.findByOrderId(order.getId())) {
            if (payment.getStatus() == PaymentStatus.PENDING) {
                throw new IllegalArgumentException(
                        "Your payment is already with the shop. Please contact the shop if you want to cancel this order.");
            }
        }
    }

    // a friendly message that says how many are really left
    private IllegalArgumentException notEnoughStock(Wig wig, int wanted) {
        Integer left = wigRepository.findStockById(wig.getId());
        if (left == null || left <= 0) {
            return new IllegalArgumentException(wig.getName() + " has just sold out");
        }
        return new IllegalArgumentException("Not enough stock for " + wig.getName()
                + ": only " + left + " left, and you asked for " + wanted
                + ". Please lower the quantity and try again.");
    }

    private void restock(Order order) {
        for (OrderItem item : order.getItems()) {
            wigRepository.returnStock(item.getWig().getId(), item.getQuantity());
        }
    }
}