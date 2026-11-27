/* ==========================================================================
   Seiyun Grand Hotel — Guest View, Interactive Stage, Receipt & WhatsApp
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  let state = window.loadHotelState();
  let bookingCart = [];
  let currentFilter = "all";
  let searchQuery = "";
  let activeStageRoom = null;
  let stageNights = 1;
  let stageSelectedAddons = new Set();

  function renderRooms() {
    const grid = document.getElementById("roomsGrid");
    const filtered = state.rooms.filter(r => {
      const matchFilter = currentFilter === "all"
        || (currentFilter === "available" && !r.isBooked)
        || r.type === currentFilter;
      const matchSearch = String(r.roomNumber).includes(searchQuery) || r.type.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });

    document.getElementById("heroTotalRooms").textContent = state.rooms.length;
    document.getElementById("heroAvailableRooms").textContent = state.rooms.filter(r => !r.isBooked).length;
    document.getElementById("roomsCountBadge").textContent = `${filtered.length} غرف`;

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:40px; color:var(--muted);">لا توجد غرف مطابقة للبحث حالياً.</div>`;
      return;
    }

    grid.innerHTML = filtered.map(r => {
      const isSuite = r.type === "Suite";
      const desc = isSuite
        ? `جناح ملكي فاخر • ${r.hasJacuzzi ? "جاكوزي خاص" : "إطلالة بانورامية"} • رسوم خدمة $${r.serviceFee || 50}`
        : `غرفة قياسية مريحة • ${r.bedCount} أسرّة فندقية فاخرة`;
      return `
        <article class="room-card" data-room-num="${r.roomNumber}">
          <div class="room-img-wrap">
            <img src="${r.image || (isSuite ? "images/royal-suite.jpg" : "images/standard-room.jpg")}" alt="Room ${r.roomNumber}">
            <span class="room-badge">${isSuite ? "👑 Royal Suite" : "🛏️ Standard Room"}</span>
            <span class="status-pill ${r.isBooked ? "status-booked" : "status-available"}">${r.isBooked ? "محجوزة" : "متاحة"}</span>
          </div>
          <div class="room-body">
            <div>
              <h3>غرفة #${r.roomNumber}</h3>
              <p class="room-meta">${desc}</p>
            </div>
            <div class="room-footer">
              <div class="room-price">$${r.pricePerNight} <small>/ ليلة</small></div>
              <span class="card-cta">${r.isBooked ? "عرض التفاصيل" : "احجز الآن ↗"}</span>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderFacilities() {
    const grid = document.getElementById("facilitiesGrid");
    grid.innerHTML = state.facilities.map(f => `
      <article class="facility-card">
        <img src="${f.image || "images/olympic-pool.jpg"}" alt="${f.name}">
        <div class="facility-card-body">
          <h4>${f.name}</h4>
          <p>${f.desc}</p>
          <span class="facility-price-tag">${f.price > 0 ? `+$${f.price} عند الإضافة للحجز` : "مشمول مجاناً"}</span>
        </div>
      </article>
    `).join("");
  }

  function openStage(roomNumber) {
    const room = state.rooms.find(r => r.roomNumber === roomNumber);
    if (!room) return;
    activeStageRoom = room;
    stageNights = 1;
    stageSelectedAddons = new Set();

    const isSuite = room.type === "Suite";
    document.getElementById("stageImg").src = room.image || (isSuite ? "images/royal-suite.jpg" : "images/standard-room.jpg");
    document.getElementById("stageTag").textContent = isSuite ? "👑 Royal Suite" : "🛏️ Standard Room";
    document.getElementById("stageTitle").textContent = `غرفة #${room.roomNumber}`;
    document.getElementById("stageDesc").textContent = isSuite
      ? `جناح ملكي بسعر $${room.pricePerNight}/ليلة + $${room.serviceFee || 50} رسوم خدمة فاخرة (${room.hasJacuzzi ? "يشمل جاكوزي" : "بدون جاكوزي"}).`
      : `غرفة قياسية بسعر $${room.pricePerNight}/ليلة وتضم ${room.bedCount} أسرّة.`;

    document.querySelectorAll(".night-pill").forEach((b, idx) => b.classList.toggle("active", idx === 0));
    document.getElementById("stageVipCheck").checked = (document.getElementById("guestVipSelect").value === "true");

    document.getElementById("stageAddonsPills").innerHTML = state.facilities.map(f => `
      <button type="button" class="addon-pill" data-addon-id="${f.id}">${f.name} (+$${f.price})</button>
    `).join("");

    const addBtn = document.getElementById("confirmAddBookingBtn");
    addBtn.disabled = room.isBooked;
    addBtn.textContent = room.isBooked ? "هذه الغرفة محجوزة حالياً" : "+ أضف إلى فاتورة الحجز";
    addBtn.style.opacity = room.isBooked ? "0.5" : "1";

    updateStagePrice();
    document.getElementById("roomStage").classList.add("open");
  }

  function updateStagePrice() {
    if (!activeStageRoom) return;
    const isVip = document.getElementById("stageVipCheck").checked;
    const { total } = window.calcItemTotal(activeStageRoom, stageNights, [...stageSelectedAddons], isVip, state.facilities);
    document.getElementById("stageTotalPrice").textContent = `$${total.toFixed(2)}`;
  }

  function renderCartDrawer() {
    const openBtn = document.getElementById("openCartBtn");
    const isVip = document.getElementById("guestVipSelect").value === "true";

    if (bookingCart.length === 0) {
      openBtn.style.display = "none";
      document.getElementById("receiptItemsList").innerHTML = `<p style="text-align:center; color:#6b7280; font-size:13px;">لم تُضف غرفاً إلى الفاتورة بعد.</p>`;
      document.getElementById("rcpRoomsCount").textContent = "0";
      document.getElementById("rcpDiscount").textContent = "-$0.00";
      document.getElementById("rcpGrandTotal").textContent = "$0.00";
      return;
    }

    let subtotal = 0;
    let totalDiscount = 0;
    const listHtml = bookingCart.map((item, idx) => {
      const c = window.calcItemTotal(item.room, item.nights, item.addons, isVip, state.facilities);
      subtotal += c.base;
      totalDiscount += c.discount;
      const addonNames = item.addons.map(id => {
        const f = state.facilities.find(x => x.id === id);
        return f ? f.name : "";
      }).filter(Boolean).join("، ");
      return `
        <div class="receipt-item-row">
          <div>
            <strong>غرفة #${item.room.roomNumber} (${item.room.type})</strong>
            <small>${item.nights} ليلة × $${item.room.pricePerNight}${item.room.type === "Suite" ? " + $50 خدمة" : ""}</small>
            ${addonNames ? `<small style="color:#92400e;">+ إضافات: ${addonNames}</small>` : ""}
          </div>
          <div style="text-align:left;">
            <strong>$${c.base.toFixed(2)}</strong>
            <button type="button" class="remove-rcp-item" data-remove-idx="${idx}">حذف</button>
          </div>
        </div>
      `;
    }).join("");

    const grandTotal = subtotal - totalDiscount;
    document.getElementById("receiptItemsList").innerHTML = listHtml;
    document.getElementById("rcpRoomsCount").textContent = bookingCart.length;
    document.getElementById("rcpDiscount").textContent = `-$${totalDiscount.toFixed(2)}`;
    document.getElementById("rcpGrandTotal").textContent = `$${grandTotal.toFixed(2)}`;

    openBtn.style.display = "flex";
    document.getElementById("cartQtyBadge").textContent = bookingCart.length;
    document.getElementById("cartAmountBadge").textContent = `$${grandTotal.toFixed(2)}`;
  }

  window.addEventListener("scroll", () => {
    const bar = document.getElementById("scrollProgress");
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = h > 0 ? `${(window.scrollY / h) * 100}%` : "0%";
  }, { passive: true });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    renderRooms();
  });

  document.getElementById("categoryButtons").addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-btn");
    if (!btn) return;
    document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderRooms();
  });

  document.getElementById("roomsGrid").addEventListener("click", (e) => {
    const card = e.target.closest(".room-card");
    if (card) openStage(parseInt(card.dataset.roomNum, 10));
  });

  document.getElementById("closeStageBtn").addEventListener("click", () => {
    document.getElementById("roomStage").classList.remove("open");
  });

  document.getElementById("nightsPills").addEventListener("click", (e) => {
    const pill = e.target.closest(".night-pill");
    if (!pill) return;
    document.querySelectorAll(".night-pill").forEach(p => p.classList.remove("active"));
    pill.classList.add("active");
    stageNights = parseInt(pill.dataset.nights, 10);
    updateStagePrice();
  });

  document.getElementById("stageAddonsPills").addEventListener("click", (e) => {
    const pill = e.target.closest(".addon-pill");
    if (!pill) return;
    const id = pill.dataset.addonId;
    if (stageSelectedAddons.has(id)) {
      stageSelectedAddons.delete(id);
      pill.classList.remove("active");
    } else {
      stageSelectedAddons.add(id);
      pill.classList.add("active");
    }
    updateStagePrice();
  });

  document.getElementById("stageVipCheck").addEventListener("change", (e) => {
    document.getElementById("guestVipSelect").value = e.target.checked ? "true" : "false";
    updateStagePrice();
    renderCartDrawer();
  });

  document.getElementById("confirmAddBookingBtn").addEventListener("click", () => {
    if (!activeStageRoom || activeStageRoom.isBooked) return;
    const addons = [...stageSelectedAddons];
    const existing = bookingCart.find(i => i.room.roomNumber === activeStageRoom.roomNumber);
    if (existing) {
      existing.nights = stageNights;
      existing.addons = addons;
    } else {
      bookingCart.push({ room: activeStageRoom, nights: stageNights, addons });
    }
    document.getElementById("roomStage").classList.remove("open");
    renderCartDrawer();
    window.showHotelToast(`✓ تمت إضافة غرفة #${activeStageRoom.roomNumber} إلى فاتورة الحجز`);
  });

  document.getElementById("openCartBtn").addEventListener("click", () => {
    document.getElementById("receiptOrderNum").textContent = `#SGH-${state.nextBookingId}`;
    document.getElementById("receiptDateTime").textContent = new Date().toLocaleString("ar-YE", { dateStyle: "medium", timeStyle: "short" });
    renderCartDrawer();
    document.getElementById("cartOverlay").classList.add("open");
  });

  document.getElementById("closeCartBtn").addEventListener("click", () => {
    document.getElementById("cartOverlay").classList.remove("open");
  });

  document.getElementById("guestVipSelect").addEventListener("change", renderCartDrawer);

  document.getElementById("receiptItemsList").addEventListener("click", (e) => {
    const btn = e.target.closest(".remove-rcp-item");
    if (!btn) return;
    bookingCart.splice(parseInt(btn.dataset.removeIdx, 10), 1);
    renderCartDrawer();
  });

  document.getElementById("confirmWhatsappBookingBtn").addEventListener("click", () => {
    if (bookingCart.length === 0) return window.showHotelToast("الفاتورة فارغة! اختر غرفة أولاً.");
    const name = document.getElementById("guestNameInput").value.trim();
    if (!name) return window.showHotelToast("يرجى إدخال اسم النزيل لاعتماد الحجز.");

    const rawPhone = document.getElementById("guestPhoneInput").value.trim();
    const phone = rawPhone.length >= 7 ? rawPhone : "0000000";
    const nat = document.getElementById("guestNatInput").value.trim() || "Yemeni";
    const isVip = document.getElementById("guestVipSelect").value === "true";
    const notes = document.getElementById("bookingNotesInput").value.trim();
    const orderNum = `#SGH-${state.nextBookingId++}`;

    let subtotal = 0;
    let discount = 0;
    let msg = `*🧾 فاتورة حجز فندقي (${orderNum}) — Seiyun Grand Hotel*\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━\n`;
    msg += `*👤 النزيل:* ${name} ${isVip ? "(VIP ✨)" : ""}\n`;
    msg += `*📞 الهاتف:* ${phone} | *🌍 الجنسية:* ${nat}\n`;
    if (notes) msg += `*📝 ملاحظات:* ${notes}\n`;
    msg += `━━━━━━━━━━━━━━━━━━━━\n*🛏️ الغرف والإضافات:*\n`;

    bookingCart.forEach((item, i) => {
      const target = state.rooms.find(r => r.roomNumber === item.room.roomNumber);
      if (target) target.isBooked = true;
      const c = window.calcItemTotal(item.room, item.nights, item.addons, isVip, state.facilities);
      subtotal += c.base;
      discount += c.discount;
      const addonText = item.addons.map(id => {
        const f = state.facilities.find(x => x.id === id);
        return f ? f.name : "";
      }).filter(Boolean).join("، ");
      msg += `${i + 1}. *غرفة #${item.room.roomNumber}* (${item.room.type}) — ${item.nights} ليلة: *$${c.base.toFixed(2)}*\n`;
      if (addonText) msg += `   └ إضافات: ${addonText}\n`;
    });

    const grand = subtotal - discount;
    msg += `━━━━━━━━━━━━━━━━━━━━\n`;
    if (isVip) msg += `*💎 خصم VIP (15%):* -$${discount.toFixed(2)}\n`;
    msg += `*💰 الإجمالي المستحق:* $${grand.toFixed(2)}\n`;
    msg += `_موظف الاستقبال: Ammar | Check-in 2:00 PM_`;

    bookingCart = [];
    window.saveHotelState(state);
    renderRooms();
    renderCartDrawer();
    document.getElementById("cartOverlay").classList.remove("open");
    window.showHotelToast(`✓ تم اعتماد الحجز ${orderNum} بنجاح!`);
    window.open(`https://wa.me/${window.HOTEL_WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank");
  });

  renderRooms();
  renderFacilities();
  renderCartDrawer();

  // Optional: auto-open room if redirected from staff.html?book=101
  const params = new URLSearchParams(window.location.search);
  const bookRoom = parseInt(params.get("book") || "0", 10);
  if (bookRoom > 0) openStage(bookRoom);
});
