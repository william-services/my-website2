// ============================================
// HEADLIGHT RESCUE — Booking Page Logic (Free Quote)
// ============================================

(function () {
  let currentStep = 1;
  let selectedDate = null;
  let selectedTime = null;
  let selectedSlotId = null;

  let calendarYear, calendarMonth;

  // --- Init ---
  document.addEventListener('DOMContentLoaded', () => {
    initCalendar();
    bindNavButtons();
  });

  // --- Step Navigation (3 steps now) ---
  function goToStep(step) {
    currentStep = step;
    document.querySelectorAll('.booking-step-content').forEach(el => el.classList.remove('active'));
    document.getElementById('step-' + step).classList.add('active');

    document.querySelectorAll('.step-indicator').forEach(el => {
      const s = parseInt(el.dataset.step);
      el.classList.remove('active', 'completed');
      if (s === step) el.classList.add('active');
      else if (s < step) el.classList.add('completed');
    });

    // Update connectors
    for (let i = 1; i <= 2; i++) {
      const conn = document.getElementById('conn-' + i + '-' + (i + 1));
      if (conn) {
        conn.classList.toggle('completed', i < step);
      }
    }

    if (step === 3) renderSummary();
  }

  function bindNavButtons() {
    // Step 1 (Date & Time) -> Step 2
    document.getElementById('step1-next').addEventListener('click', () => {
      if (selectedDate && selectedTime) goToStep(2);
    });

    // Step 2 (Your Info) -> back/forward
    document.getElementById('step2-back').addEventListener('click', () => goToStep(1));
    document.getElementById('step2-next').addEventListener('click', () => {
      if (validateStep2()) goToStep(3);
    });

    // Step 3 (Confirm) -> back/submit
    document.getElementById('step3-back').addEventListener('click', () => goToStep(2));
    document.getElementById('confirm-booking').addEventListener('click', submitBooking);
  }

  // --- Step 1: Calendar ---
  function initCalendar() {
    const now = new Date();
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth();

    document.getElementById('cal-prev').addEventListener('click', () => {
      calendarMonth--;
      if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
      renderCalendar();
    });

    document.getElementById('cal-next').addEventListener('click', () => {
      calendarMonth++;
      if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
      renderCalendar();
    });

    renderCalendar();
  }

  function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('cal-month-label');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    label.textContent = `${monthNames[calendarMonth]} ${calendarYear}`;

    grid.innerHTML = '';

    // Day labels
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayLabels.forEach(d => {
      const el = document.createElement('div');
      el.className = 'calendar-day-label';
      el.textContent = d;
      grid.appendChild(el);
    });

    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const today = todayStr();
    const availableDates = getDatesWithAvailableSlots();

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
      const el = document.createElement('div');
      el.className = 'calendar-day';
      grid.appendChild(el);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const el = document.createElement('div');
      el.className = 'calendar-day';
      el.textContent = d;

      const isPast = dateStr < today;
      const isAvailable = availableDates.has(dateStr);
      const isToday = dateStr === today;

      if (isToday) el.classList.add('today');

      if (isAvailable && !isPast) {
        el.classList.add('available');
        el.addEventListener('click', () => selectDate(dateStr, el));
      }

      if (selectedDate === dateStr) {
        el.classList.add('selected');
      }

      grid.appendChild(el);
    }
  }

  function selectDate(dateStr, el) {
    selectedDate = dateStr;
    selectedTime = null;
    selectedSlotId = null;
    document.getElementById('step1-next').disabled = true;

    // Update calendar selection
    document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
    el.classList.add('selected');

    // Show time slots
    document.getElementById('selected-date-label').textContent = formatDate(dateStr);
    document.getElementById('time-slot-section').style.display = 'block';
    renderTimeSlots(dateStr);
  }

  function renderTimeSlots(dateStr) {
    const container = document.getElementById('time-slots');
    const available = getAvailableSlotsForDate(dateStr);
    container.innerHTML = '';

    if (available.length === 0) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1;padding:2rem;"><p>No available slots for this date.</p></div>';
      return;
    }

    // Sort by time
    available.sort((a, b) => a.time.localeCompare(b.time));

    available.forEach(slot => {
      const el = document.createElement('div');
      el.className = 'time-slot';
      el.textContent = formatTime(slot.time);
      el.addEventListener('click', () => selectTimeSlot(slot, el));
      container.appendChild(el);
    });
  }

  function selectTimeSlot(slot, el) {
    selectedTime = slot.time;
    selectedSlotId = slot.id;

    document.querySelectorAll('.time-slot').forEach(t => t.classList.remove('selected'));
    el.classList.add('selected');
    document.getElementById('step1-next').disabled = false;
  }

  // --- Step 2: Validation ---
  function validateStep2() {
    const name = document.getElementById('cust-name').value.trim();
    const phone = document.getElementById('cust-phone').value.trim();
    const email = document.getElementById('cust-email').value.trim();
    const vehicle = document.getElementById('cust-vehicle').value.trim();

    if (!name) { showToast('Please enter your name.', 'error'); return false; }
    if (!phone) { showToast('Please enter your phone number.', 'error'); return false; }
    if (!email || !email.includes('@')) { showToast('Please enter a valid email.', 'error'); return false; }
    if (!vehicle) { showToast('Please enter your vehicle info.', 'error'); return false; }

    return true;
  }

  // --- Step 3: Summary ---
  function renderSummary() {
    const container = document.getElementById('booking-summary');

    container.innerHTML = `
      <div class="summary-row">
        <span class="label">Service</span>
        <span class="value"><span class="badge badge-success">Free Quote</span></span>
      </div>
      <div class="summary-row">
        <span class="label">Date</span>
        <span class="value">${formatDate(selectedDate)}</span>
      </div>
      <div class="summary-row">
        <span class="label">Time</span>
        <span class="value">${formatTime(selectedTime)}</span>
      </div>
      <div class="summary-row">
        <span class="label">Name</span>
        <span class="value">${document.getElementById('cust-name').value.trim()}</span>
      </div>
      <div class="summary-row">
        <span class="label">Phone</span>
        <span class="value">${document.getElementById('cust-phone').value.trim()}</span>
      </div>
      <div class="summary-row">
        <span class="label">Email</span>
        <span class="value">${document.getElementById('cust-email').value.trim()}</span>
      </div>
      <div class="summary-row">
        <span class="label">Vehicle</span>
        <span class="value">${document.getElementById('cust-vehicle').value.trim()}</span>
      </div>
      ${document.getElementById('cust-notes').value.trim() ? `
      <div class="summary-row">
        <span class="label">Notes</span>
        <span class="value">${document.getElementById('cust-notes').value.trim()}</span>
      </div>` : ''}
    `;
  }

  // --- Submit ---
  function submitBooking() {
    const booking = addBooking({
      slotId: selectedSlotId,
      service: 'free-quote',
      serviceName: 'Free Quote',
      servicePrice: 0,
      date: selectedDate,
      time: selectedTime,
      name: document.getElementById('cust-name').value.trim(),
      phone: document.getElementById('cust-phone').value.trim(),
      email: document.getElementById('cust-email').value.trim(),
      vehicle: document.getElementById('cust-vehicle').value.trim(),
      notes: document.getElementById('cust-notes').value.trim(),
    });

    // Show success modal
    document.getElementById('booking-ref').textContent = booking.ref;
    document.getElementById('modal-summary').innerHTML = `
      <div class="booking-summary">
        <div class="summary-row"><span class="label">Service</span><span class="value">Free Quote</span></div>
        <div class="summary-row"><span class="label">Date</span><span class="value">${formatDate(selectedDate)}</span></div>
        <div class="summary-row"><span class="label">Time</span><span class="value">${formatTime(selectedTime)}</span></div>
      </div>
    `;
    document.getElementById('success-modal').classList.add('active');
  }
})();
