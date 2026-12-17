package com.courtmanager.backend.service;

import com.courtmanager.backend.domain.*;
import com.courtmanager.backend.dto.CheckoutRequest;
import com.courtmanager.backend.dto.SlotRequest;
import com.courtmanager.backend.repository.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Testcontainers
@ActiveProfiles("test")
class BookingConcurrencyIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    @Autowired
    private BookingService bookingService;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private CourtRepository courtRepository;

    @Autowired
    private FacilityRepository facilityRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private Clock clock;

    @MockitoBean
    private EmailService emailService;

    private Court court1;
    private Court court2;
    private User customer;

    @BeforeEach
    void setUp() {
        User owner = userRepository.save(User.builder()
                .firstName("Owner")
                .lastName("Test")
                .email("owner-it@test.de")
                .passwordHash("encoded")
                .role(Role.OWNER)
                .build());

        customer = userRepository.save(User.builder()
                .firstName("Max")
                .lastName("Mustermann")
                .email("customer-it@test.de")
                .passwordHash("encoded")
                .role(Role.CUSTOMER)
                .build());

        Facility facility = facilityRepository.save(Facility.builder()
                .name("Test Arena")
                .owner(owner)
                .openingTime(LocalTime.of(8, 0))
                .closingTime(LocalTime.of(22, 0))
                .hasShower(true)
                .hasToilet(true)
                .hasChangingRoom(true)
                .hasSnackBar(false)
                .build());

        court1 = courtRepository.save(Court.builder()
                .name("Court 1")
                .isIndoor(false)
                .hourlyRate(new BigDecimal("25.00"))
                .facility(facility)
                .build());

        court2 = courtRepository.save(Court.builder()
                .name("Court 2")
                .isIndoor(true)
                .hourlyRate(new BigDecimal("30.00"))
                .facility(facility)
                .build());
    }

    @AfterEach
    void tearDown() {
        bookingRepository.deleteAll();
        courtRepository.deleteAll();
        facilityRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void createBooking_ConcurrentRequestsForSameSlot_ShouldAllowOnlyOneBooking() throws InterruptedException {
        int threadCount = 5;
        LocalDateTime start = LocalDate.now(clock).plusDays(2).atTime(14, 0);
        LocalDateTime end = start.plusHours(1);

        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);

        AtomicInteger successCount = new AtomicInteger();
        AtomicInteger conflictCount = new AtomicInteger();
        List<Throwable> unexpectedErrors = new CopyOnWriteArrayList<>();

        for (int i = 0; i < threadCount; i++) {
            executor.submit(() -> {
                readyLatch.countDown();
                try {
                    startLatch.await();
                    bookingService.createBooking(court1.getId(), customer.getId(), start, end);
                    successCount.incrementAndGet();
                } catch (IllegalStateException e) {
                    conflictCount.incrementAndGet();
                } catch (Throwable t) {
                    unexpectedErrors.add(t);
                } finally {
                    doneLatch.countDown();
                }
            });
        }

        assertTrue(readyLatch.await(10, TimeUnit.SECONDS));
        startLatch.countDown();
        assertTrue(doneLatch.await(15, TimeUnit.SECONDS));
        executor.shutdown();

        assertTrue(unexpectedErrors.isEmpty(), "Unerwartete Fehler: " + unexpectedErrors);
        assertEquals(1, successCount.get());
        assertEquals(threadCount - 1, conflictCount.get());
        assertEquals(1, bookingRepository.count());
    }

    @Test
    void processAuthenticatedCheckout_OppositeCourtOrdersConcurrently_ShouldNotDeadlock() throws InterruptedException {
        LocalDateTime slotA = LocalDate.now(clock).plusDays(2).atTime(14, 0);
        LocalDateTime slotB = LocalDate.now(clock).plusDays(2).atTime(15, 0);

        CheckoutRequest requestA = new CheckoutRequest(
                "login", "paypal",
                List.of(new SlotRequest(court1.getId(), slotA), new SlotRequest(court2.getId(), slotA)),
                null
        );
        CheckoutRequest requestB = new CheckoutRequest(
                "login", "paypal",
                List.of(new SlotRequest(court2.getId(), slotB), new SlotRequest(court1.getId(), slotB)),
                null
        );

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch readyLatch = new CountDownLatch(2);
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(2);
        List<Throwable> errors = new CopyOnWriteArrayList<>();

        Runnable taskA = () -> {
            readyLatch.countDown();
            try {
                startLatch.await();
                bookingService.processAuthenticatedCheckout(requestA, customer);
            } catch (Throwable t) {
                errors.add(t);
            } finally {
                doneLatch.countDown();
            }
        };

        Runnable taskB = () -> {
            readyLatch.countDown();
            try {
                startLatch.await();
                bookingService.processAuthenticatedCheckout(requestB, customer);
            } catch (Throwable t) {
                errors.add(t);
            } finally {
                doneLatch.countDown();
            }
        };

        executor.submit(taskA);
        executor.submit(taskB);

        assertTrue(readyLatch.await(10, TimeUnit.SECONDS));
        startLatch.countDown();
        assertTrue(doneLatch.await(15, TimeUnit.SECONDS));
        executor.shutdown();

        assertTrue(errors.isEmpty(), "Deadlock oder Fehler aufgetreten: " + errors);
        assertEquals(4, bookingRepository.count());
    }
}
