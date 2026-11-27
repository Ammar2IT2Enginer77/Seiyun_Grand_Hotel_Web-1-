/* ==========================================================================
   Seiyun Grand Hotel — Shared Data, Pricing & LocalStorage Persistence
   ========================================================================== */

window.HOTEL_WHATSAPP = "967772457941";
window.SGH_STORAGE_KEY = "sgh_luxury_web_v3";
window.SGH_ROLE_KEY = "sgh_staff_role_v1";

window.DEFAULT_ROOMS = [
  { roomNumber: 101, type: "Standard", pricePerNight: 50, bedCount: 2, isBooked: false, image: "images/standard-room.jpg" },
  { roomNumber: 102, type: "Standard", pricePerNight: 65, bedCount: 3, isBooked: false, image: "images/standard-room.jpg" },
  { roomNumber: 201, type: "Suite", pricePerNight: 150, hasJacuzzi: true, serviceFee: 50, isBooked: false, image: "images/royal-suite.jpg" }
];

window.DEFAULT_FACILITIES = [
  { id: "pool", name: "دخول المسبح الأولمبي (Olympic Pool)", price: 15, desc: "استخدام المسبح الأولمبي والمناشف طوال الإقامة.", image: "images/olympic-pool.jpg" },
  { id: "spa", name: "جلسة سبا وساونا فاخرة", price: 30, desc: "جلسة استرخاء متكاملة بالبخار والزيوت العطرية.", image: "images/spa-sauna.jpg" },
  { id: "breakfast", name: "إفطار فندقي فاخر", price: 20, desc: "بوفيه إفطار صباحي لشخصين في المطعم الرئيسي.", image: "images/breakfast.jpg" },
  { id: "airport", name: "استقبال وتوصيل المطار", price: 25, desc: "سيارة خاصة من وإلى مطار سيئون الدولي.", image: "images/airport-car.jpg" }
];

window.loadHotelState = function () {
  try {
    const raw = localStorage.getItem(window.SGH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.facilities)) {
        return parsed;
      }
    }
  } catch (e) {}
  return {
    rooms: JSON.parse(JSON.stringify(window.DEFAULT_ROOMS)),
    facilities: JSON.parse(JSON.stringify(window.DEFAULT_FACILITIES)),
    nextBookingId: 1001
  };
};

window.saveHotelState = function (state) {
  try {
    localStorage.setItem(window.SGH_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
};

window.calcItemTotal = function (room, nights, addonIds, isVip, facilities) {
  const suiteFee = room.type === "Suite" ? (room.serviceFee || 50) : 0;
  const addonsCost = addonIds.reduce((sum, id) => {
    const fac = facilities.find(f => f.id === id);
    return sum + (fac ? fac.price : 0);
  }, 0);
  const base = room.pricePerNight * nights + suiteFee + addonsCost;
  const discount = isVip ? base * 0.15 : 0;
  return { base, addonsCost, discount, total: base - discount };
};

window.showHotelToast = function (msg) {
  const t = document.getElementById("toastNotify");
  if (!t) return;
  t.textContent = msg;
  t.style.display = "block";
  setTimeout(() => { t.style.display = "none"; }, 2800);
};
