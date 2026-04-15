// ============================================
// HEADLIGHT RESCUE — Admin Panel Logic
// ============================================

(function () {
  const ADMIN_PASSWORD = 'rescue2026';

  // --- Auth ---
  document.addEventListener('DOMContentLoaded', () => {
    const isAuthed = sessionStorage.getItem('hr_admin_auth') === 'true';
    if (isAuthed) {
      showDashboard();
    }

    document.getElementById('admin-login-btn').addEventListener('click', attemptLogin);
    document.getElementById('admin-password').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') attemptLogin();
    });

    document.getElementById('admin-logout').addEventListener('click', () => {
      sessionStorage.removeItem('hr_admin_auth');
      location.reload();
    });

    // Tab navigation
    document.querySelectorAll('.admin-nav-item[data-tab]').forEach(item => {
      item.addEventListener('click', () => {
        const tab = item.dataset.tab;
        switchTab(tab);
      });
    });

    // Add Slot button
    document.getElementById('add-slot-btn').addEventListener('click', addSingleSlot);
    document.getElementById('bulk-add-btn').addEventListener('click', bulkAddSlots);

    // Filter slots
    document.getElementById('filter-slot-date').addEventListener('change', renderExistingSlots);

    // Dashboard quick link
    document.getElementById('dash-add-slots-btn').addEventListener('click', () => switchTab('slots'));

    // Set default dates
    const today = todayStr();
    document.getElementById('slot-date').value = today;
    document.getElementById('bulk-start').value = today;
    const twoWeeks = new Date();
    twoWeeks.setDate(twoWeeks.getDate() + 14);
    document.getElementById('bulk-end').value = twoWeeks.toISOString().split('T')[0];
    document.getElementById('filter-slot-date').value = today;
  });

  function attemptLogin() {
    const pw = document.getElementById('admin-password').value;
    if (pw === ADMIN_PASSWORD) {
      sessionStorage.setItem('hr_admin_auth', 'true');
      showDashboard();
    } else {
      document.getElementById('auth-error').style.display = 'block';
      document.getElementById('admin-password').value = '';
      document.getElementById('admin-password').focus();
    }
  }

  function showDashboard() {
    document.getElementById('auth-gate').style.display = 'none';
    document.getElementById('admin-layout').style.display = 'grid';
    renderDashboard();
    renderExistingSlots();
    renderBookingsTable();
  }

  // --- Tab Switcher ---
  function switchTab(tab) {
    document.querySelectorAll('.admin-tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');

    document.querySelectorAll('.admin-nav-item[data-tab]').forEach(n => n.classList.remove('active'));
    document.querySelector(`.admin-nav-item[data-tab="${tab}"]`).classList.add('active');

    if (tab === 'dashboard') renderDashboard();
    if (tab === 'slots') renderExistingSlots();
    if (tab === 'bookings') renderBookingsTable();
  }

  // --- Dashboard ---
  function renderDashboard() {
    const slots = getSlots();
    const bookings = getBookings();
    const today = todayStr();

    const totalSlots = slots.length;
    const availableSlots = slots.filter(s => !s.booked && s.date >= today).length;
    const totalBookings = bookings.length;
    const upcomingBookings = bookings.filter(b => b.date >= today);
    const revenue = bookings.reduce((sum, b) => sum + (b.servicePrice || 0), 0);

    document.getElementById('stat-cards').innerHTML = `
      <div class="card stat-card">
        <div class="stat-value">${totalBookings}</div>
        <div class="stat-label">Total Bookings</div>
      </div>
      <div class="card stat-card">
        <div class="stat-value">${upcomingBookings.length}</div>
        <div class="stat-label">Upcoming</div>
      </div>
      <div class="card stat-card">
        <div class="stat-value">${availableSlots}</div>
        <div class="stat-label">Open Slots</div>
      </div>
      <div class="card stat-card">
        <div class="stat-value">$${revenue}</div>
        <div class="stat-label">Est. Revenue</div>
      </div>
    `;

    // Upcoming bookings list
    const container = document.getElementById('upcoming-bookings');
    if (upcomingBookings.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">📅</div>
          <p>No upcoming appointments.</p>
        </div>
      `;
      return;
    }

    // Sort by date then time
    upcomingBookings.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    container.innerHTML = `
      <div style="overflow-x:auto;">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ref</th>
              <th>Customer</th>
              <th>Service</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            ${upcomingBookings.slice(0, 5).map(b => `
              <tr>
                <td><span class="badge badge-success">${b.ref}</span></td>
                <td>${b.name}</td>
                <td>${b.serviceName || b.service}</td>
                <td>${formatDate(b.date)} at ${formatTime(b.time)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${upcomingBookings.length > 5 ? `<p style="text-align:center; margin-top:1rem; font-size:0.9rem; color:var(--color-text-muted);">+ ${upcomingBookings.length - 5} more</p>` : ''}
    `;
  }

  // --- Add Single Slot ---
  function addSingleSlot() {
    const date = document.getElementById('slot-date').value;
    const time = document.getElementById('slot-time').value;
    const duration = parseInt(document.getElementById('slot-duration').value);

    if (!date || !time) {
      showToast('Please select both date and time.', 'error');
      return;
    }

    if (date < todayStr()) {
      showToast('Cannot add slots in the past.', 'error');
      return;
    }

    // Check for duplicate
    const existing = getSlots();
    const dupe = existing.find(s => s.date === date && s.time === time);
    if (dupe) {
      showToast('A slot already exists at this date and time.', 'warning');
      return;
    }

    addSlot({ date, time, duration });
    showToast('Slot added successfully!', 'success');
    renderExistingSlots();
    renderDashboard();
  }

  // --- Bulk Add Slots ---
  function bulkAddSlots() {
    const startDate = document.getElementById('bulk-start').value;
    const endDate = document.getElementById('bulk-end').value;
    const startTime = document.getElementById('bulk-start-time').value;
    const endTime = document.getElementById('bulk-end-time').value;
    const interval = parseInt(document.getElementById('bulk-interval').value);

    if (!startDate || !endDate || !startTime || !endTime) {
      showToast('Please fill in all fields.', 'error');
      return;
    }

    if (startDate > endDate) {
      showToast('End date must be after start date.', 'error');
      return;
    }

    // Get selected days
    const dayCheckboxes = document.querySelectorAll('#bulk-days input[type="checkbox"]:checked');
    const selectedDays = Array.from(dayCheckboxes).map(cb => parseInt(cb.value));

    if (selectedDays.length === 0) {
      showToast('Please select at least one day.', 'error');
      return;
    }

    const existing = getSlots();
    const existingSet = new Set(existing.map(s => s.date + '_' + s.time));
    let count = 0;

    const current = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T00:00:00');

    while (current <= end) {
      const dow = current.getDay();
      if (selectedDays.includes(dow)) {
        const dateStr = current.getFullYear() + '-' +
          String(current.getMonth() + 1).padStart(2, '0') + '-' +
          String(current.getDate()).padStart(2, '0');

        if (dateStr >= todayStr()) {
          // Generate time slots
          const [startH, startM] = startTime.split(':').map(Number);
          const [endH, endM] = endTime.split(':').map(Number);
          let minutes = startH * 60 + startM;
          const endMinutes = endH * 60 + endM;

          while (minutes <= endMinutes) {
            const h = String(Math.floor(minutes / 60)).padStart(2, '0');
            const m = String(minutes % 60).padStart(2, '0');
            const timeStr = h + ':' + m;
            const key = dateStr + '_' + timeStr;

            if (!existingSet.has(key)) {
              addSlot({ date: dateStr, time: timeStr, duration: interval });
              existingSet.add(key);
              count++;
            }

            minutes += interval;
          }
        }
      }
      current.setDate(current.getDate() + 1);
    }

    showToast(`Generated ${count} new slots!`, 'success');
    renderExistingSlots();
    renderDashboard();
  }

  // --- Existing Slots ---
  function renderExistingSlots() {
    const container = document.getElementById('existing-slots');
    const filterDate = document.getElementById('filter-slot-date').value;
    const allSlots = getSlots();

    let filtered = allSlots;
    if (filterDate) {
      filtered = allSlots.filter(s => s.date === filterDate);
    } else {
      // Show future slots grouped
      filtered = allSlots.filter(s => s.date >= todayStr());
    }

    // Sort
    filtered.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">📅</div>
          <p>No slots found${filterDate ? ' for this date' : ''}. Add some above!</p>
        </div>
      `;
      return;
    }

    // Group by date
    const grouped = {};
    filtered.forEach(s => {
      if (!grouped[s.date]) grouped[s.date] = [];
      grouped[s.date].push(s);
    });

    container.innerHTML = Object.entries(grouped).map(([date, slots]) => `
      <div style="margin-bottom:1.5rem;">
        <h4 style="margin-bottom:0.75rem; font-size:0.95rem;">${formatDate(date)}</h4>
        <div class="slot-tags">
          ${slots.map(s => `
            <div class="slot-tag ${s.booked ? 'booked-tag' : ''}">
              ${formatTime(s.time)}
              ${s.booked ? '<span class="badge badge-warning" style="margin-left:4px;">Booked</span>' : ''}
              ${!s.booked ? `<button onclick="deleteSlot('${s.id}')" title="Remove slot">✕</button>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  // Global delete function (called from inline handler)
  window.deleteSlot = function (slotId) {
    if (confirm('Remove this slot? This cannot be undone.')) {
      removeSlot(slotId);
      showToast('Slot removed.', 'success');
      renderExistingSlots();
      renderDashboard();
    }
  };

  // --- Bookings Table ---
  function renderBookingsTable() {
    const bookings = getBookings();
    const tbody = document.getElementById('bookings-tbody');
    const noBookings = document.getElementById('no-bookings');

    if (bookings.length === 0) {
      tbody.innerHTML = '';
      noBookings.style.display = 'block';
      document.getElementById('bookings-table').style.display = 'none';
      return;
    }

    noBookings.style.display = 'none';
    document.getElementById('bookings-table').style.display = '';

    // Sort newest first
    const sorted = [...bookings].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    tbody.innerHTML = sorted.map(b => `
      <tr>
        <td><span class="badge badge-success">${b.ref}</span></td>
        <td><strong>${b.name}</strong></td>
        <td>${b.serviceName || b.service}</td>
        <td>
          <div>${formatDate(b.date)}</div>
          <div style="font-size:0.8rem; color:var(--color-text-muted);">${formatTime(b.time)}</div>
        </td>
        <td>${b.vehicle || '—'}</td>
        <td>
          <div style="font-size:0.85rem;">${b.phone}</div>
          <div style="font-size:0.8rem; color:var(--color-text-muted);">${b.email}</div>
        </td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="cancelBookingAction('${b.id}')">Cancel</button>
        </td>
      </tr>
    `).join('');
  }

  window.cancelBookingAction = function (bookingId) {
    if (confirm('Cancel this booking? The time slot will be freed up.')) {
      cancelBooking(bookingId);
      showToast('Booking cancelled.', 'success');
      renderBookingsTable();
      renderExistingSlots();
      renderDashboard();
    }
  };

})();
