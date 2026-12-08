package com.courtmanager.backend.service;

import com.courtmanager.backend.domain.*;
import com.courtmanager.backend.repository.BookingRepository;
import com.courtmanager.backend.repository.CourtRepository;
import com.courtmanager.backend.repository.FacilityRepository;
import com.courtmanager.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private CourtRepository courtRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private FacilityRepository facilityRepository;

    @InjectMocks
    private BookingService bookingService;

    private Court testCourt;
    private User testCustomer;
    private User testOwner;
    private Facility testFacility;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(bookingService, "slotDurationMinutes", 60);

        testOwner = User.builder()
                .id(2L)
                .firstName("Chef")
                .lastName("Betreiber")
                .email("owner@example.com")
                .role(Role.OWNER)
                .build();

        testFacility = Facility.builder()
                .id(1L)
                .name("Golden Beach")
                .openingTime(LocalTime.of(8, 0))
                .closingTime(LocalTime.of(22, 0))
                .owner(testOwner)
                .build();

        testCourt = Court.builder()
                .id(1L)
                .name("Center Court")
                .hourlyRate(new BigDecimal("25.00"))
                .facility(testFacility)
                .build();

        testCustomer = User.builder()
                .id(1L)
                .firstName("Max")
                .lastName("Mustermann")
                .email("max@example.com")
                .role(Role.CUSTOMER)
                .build();
    }

    @Test
    void createBooking_Success_ShouldCalculateCorrectPriceAndSave() {
        LocalDateTime start = LocalDate.now().plusDays(1).atTime(14, 0);
        LocalDateTime end = LocalDate.now().plusDays(1).atTime(16, 0);

        when(courtRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testCourt));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testCustomer));
        when(bookingRepository.existsOverlappingBooking(eq(1L), any(), any(), eq(BookingStatus.CANCELLED)))
                .thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Booking result = bookingService.createBooking(1L, 1L, start, end);

        assertNotNull(result);
        assertEquals(0, new BigDecimal("50.00").compareTo(result.getTotalPrice()));
        verify(bookingRepository, times(1)).save(any());
        verify(emailService, times(1)).sendBookingConfirmation(
                eq("max@example.com"), eq("Max"), eq("Center Court"), eq(start), eq(end)
        );
    }

    @Test
    void createBooking_Overlap_ShouldThrowException() {
        LocalDateTime start = LocalDate.now().plusDays(1).atTime(14, 0);
        LocalDateTime end = LocalDate.now().plusDays(1).atTime(16, 0);

        when(courtRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testCourt));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testCustomer));
        when(bookingRepository.existsOverlappingBooking(eq(1L), any(), any(), eq(BookingStatus.CANCELLED)))
                .thenReturn(true);

        assertThrows(IllegalStateException.class, () ->
                bookingService.createBooking(1L, 1L, start, end)
        );

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void createBooking_NotBookedAtStartOfHour_ShouldThrowException() {
        LocalDateTime start = LocalDate.now().plusDays(1).atTime(14, 30);
        LocalDateTime end = LocalDate.now().plusDays(1).atTime(16, 30);

        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () ->
                bookingService.createBooking(1L, 1L, start, end)
        );

        assertEquals("Die Buchung muss zur vollen Stunde starten.", exception.getMessage());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    void createBooking_NotBookedDuringOpeningTimes_ShouldThrowException() {
        LocalDateTime start = LocalDate.now().plusDays(1).atTime(6, 0);
        LocalDateTime end = LocalDate.now().plusDays(1).atTime(8, 0);

        when(courtRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(testCourt));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testCustomer));

        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () ->
                bookingService.createBooking(1L, 1L, start, end)
        );

        assertEquals("Buchung muss innerhalb der Öffnungszeiten liegen", exception.getMessage());
        verify(bookingRepository, never()).save(any());
    }

    @Test
    void cancelBooking_Success_ShouldSetStatusToCancelled() {
        Booking testBooking = Booking.builder()
                .id(1L)
                .court(testCourt)
                .customer(testCustomer)
                .startTime(LocalDateTime.now().plusDays(2))
                .endTime(LocalDateTime.now().plusDays(2).plusHours(2))
                .totalPrice(new BigDecimal("50.00"))
                .status(BookingStatus.CONFIRMED)
                .isPaid(false)
                .build();

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(testBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Booking cancelledBooking = bookingService.cancelBooking(1L, testCustomer);

        assertEquals(BookingStatus.CANCELLED, cancelledBooking.getStatus());
        verify(bookingRepository, times(1)).save(testBooking);
    }

    @Test
    void cancelBooking_TooLateAsCustomer_ShouldThrowException() {
        Booking testBooking = Booking.builder()
                .id(1L)
                .court(testCourt)
                .customer(testCustomer)
                .startTime(LocalDateTime.now().plusHours(2))
                .endTime(LocalDateTime.now().plusHours(4))
                .totalPrice(new BigDecimal("50.00"))
                .status(BookingStatus.CONFIRMED)
                .isPaid(false)
                .build();

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(testBooking));

        assertThrows(IllegalStateException.class, () ->
                bookingService.cancelBooking(1L, testCustomer)
        );
        verify(bookingRepository, never()).save(testBooking);
    }

    @Test
    void cancelBooking_Within12HoursAsFacilityOwner_ShouldSucceed() {
        Booking testBooking = Booking.builder()
                .id(1L)
                .court(testCourt)
                .customer(testCustomer)
                .startTime(LocalDateTime.now().plusHours(2))
                .endTime(LocalDateTime.now().plusHours(4))
                .totalPrice(new BigDecimal("50.00"))
                .status(BookingStatus.CONFIRMED)
                .isPaid(false)
                .build();

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(testBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Booking cancelled = bookingService.cancelBooking(1L, testOwner);

        assertEquals(BookingStatus.CANCELLED, cancelled.getStatus());
        verify(bookingRepository, times(1)).save(testBooking);
    }

    @Test
    void cancelBooking_ByForeignCustomer_ShouldThrowAccessDenied() {
        User foreignCustomer = User.builder()
                .id(99L)
                .email("other@example.com")
                .role(Role.CUSTOMER)
                .build();

        Booking testBooking = Booking.builder()
                .id(1L)
                .court(testCourt)
                .customer(testCustomer)
                .startTime(LocalDateTime.now().plusDays(2))
                .endTime(LocalDateTime.now().plusDays(2).plusHours(2))
                .status(BookingStatus.CONFIRMED)
                .isPaid(false)
                .build();

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(testBooking));

        assertThrows(AccessDeniedException.class, () ->
                bookingService.cancelBooking(1L, foreignCustomer)
        );
        verify(bookingRepository, never()).save(any());
    }
}