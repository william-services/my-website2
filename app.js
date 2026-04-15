// ============================================
// HEADLIGHT RESCUE — Shared Application Logic
// ============================================

const APP = {
  STORAGE_KEYS: {
    SLOTS: 'hr_slots',
    BOOKINGS: 'hr_bookings',
  },
  SERVICES: [
    {
      id: 'tier1',
      name: 'Tier 1 — Standard Restoration',
      price: 100,
      features: [
        'Surface cleaning & decontamination',
        'UV-damaged clear coat removal',
        'Professional lens polishing',
        'Sealant application',
      ],
    },
    {
      id: 'tier2',
      name: 'Tier 2 — Premium Restoration',
      price: 120,
      features: [
        'Everything in Tier 1',
        'Deep oxidation removal',
        'Multi-stage wet sanding',
        'Ceramic coating protection',
        'Extended UV protection',
      ],
    },
  ],
  BUSINESS: {
    name: 'Headlight Rescue',
    phone: '(646) 844-5066',
    phoneRaw: '6468445066',
    email: 'headlightrescues@gmail.com',
  },
};

// --- LocalStorage Data Layer ---

function getSlots() {
  try {
    return JSON.parse(localStorage.getItem(APP.STORAGE_KEYS.SLOTS)) || [];
  } catch {
    return [];
  }
}

function saveSlots(slots) {
  localStorage.setItem(APP.STORAGE_KEYS.SLOTS, JSON.stringify(slots));
}

function getBookings() {
  try {
    return JSON.parse(localStorage.getItem(APP.STORAGE_KEYS.BOOKINGS)) || [];
  } catch {
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(APP.STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
}

function addSlot(slot) {
  const slots = getSlots();
  slot.id = 's_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  slot.booked = false;
  slots.push(slot);
  saveSlots(slots);
  return slot;
}

function removeSlot(slotId) {
  let slots = getSlots();
  slots = slots.filter(s => s.id !== slotId);
  saveSlots(slots);
  // Also remove any booking for that slot
  let bookings = getBookings();
  bookings = bookings.filter(b => b.slotId !== slotId);
  saveBookings(bookings);
}

function addBooking(booking) {
  const bookings = getBookings();
  booking.id = 'b_' + Date.now();
  booking.ref = generateRef();
  booking.createdAt = new Date().toISOString();
  bookings.push(booking);
  saveBookings(bookings);

  // Mark slot as booked
  const slots = getSlots();
  const slot = slots.find(s => s.id === booking.slotId);
  if (slot) {
    slot.booked = true;
    saveSlots(slots);
  }

  return booking;
}

function cancelBooking(bookingId) {
  let bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (booking) {
    // Free the slot
    const slots = getSlots();
    const slot = slots.find(s => s.id === booking.slotId);
    if (slot) {
      slot.booked = false;
      saveSlots(slots);
    }
    bookings = bookings.filter(b => b.id !== bookingId);
    saveBookings(bookings);
  }
}

function getAvailableSlotsForDate(dateStr) {
  const slots = getSlots();
  return slots.filter(s => s.date === dateStr && !s.booked);
}

function getDatesWithAvailableSlots() {
  const slots = getSlots();
  const dates = new Set();
  slots.forEach(s => {
    if (!s.booked) dates.add(s.date);
  });
  return dates;
}

// --- Utility Functions ---

function generateRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let ref = 'HR-';
  for (let i = 0; i < 4; i++) {
    ref += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return ref;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function formatPrice(amount) {
  return '$' + amount.toFixed(0);
}

function getServiceById(id) {
  return APP.SERVICES.find(s => s.id === id);
}

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// --- Toast Notifications ---

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✓', error: '✕', warning: '⚠' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '•'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// --- Navbar scroll effect ---

function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Mobile toggle
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
    });
    // Close on link click
    links.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => links.classList.remove('open'));
    });
  }
}

// --- Seed demo data if empty ---

function seedDemoSlots() {
  const slots = getSlots();
  if (slots.length > 0) return;

  const today = new Date();
  const demoSlots = [];

  // Create slots for the next 14 days, Mon-Sat
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dow = d.getDay();
    if (dow === 0) continue; // skip Sunday

    const dateStr =
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0');

    const hours = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
    hours.forEach(time => {
      demoSlots.push({
        id: 's_demo_' + dateStr + '_' + time,
        date: dateStr,
        time: time,
        duration: 60,
        booked: false,
      });
    });
  }

  saveSlots(demoSlots);
}

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  seedDemoSlots();
});
