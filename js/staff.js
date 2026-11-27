/* ==========================================================================
   Seiyun Grand Hotel — Staff & Admin Portal Logic (RBAC + Image Upload)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  let state = window.loadHotelState();
  let currentRole = null;
  try {
    currentRole = sessionStorage.getItem(window.SGH_ROLE_KEY);
  } catch (e) {}

  function readImageFileAsDataUrl(fileInput, callback) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return callback(null);
    const reader = new FileReader();
    reader.onload = (e) => callback(e.target.result);
    reader.readAsDataURL(file);
  }

  function showPortalForRole() {
    if (!currentRole) {
      document.getElementById("loginSection").style.display = "flex";
      document.getElementById("staffPortalSection").style.display = "none";
      return;
    }

    document.getElementById("loginSection").style.display = "none";
    document.getElementById("staffPortalSection").style.display = "block";

    const isAdmin = currentRole === "admin";
    document.querySelectorAll(".admin-only-block").forEach(el => {
      el.style.display = isAdmin ? "" : "none";
    });
    document.getElementById("staffRoleTitle").textContent = isAdmin
      ? "👑 مرحباً بك في لوحة الإدارة الكاملة (Admin)"
      : "🛎️ مرحباً عمار — بوابة المناوب (Receptionist)";
    document.getElementById("staffRoleDesc").textContent = isAdmin
      ? "تملك جميع صلاحيات المناوب + إضافة وحذف الغرف والمرافق وتعديل الأسعار."
      : "صلاحياتك: الحجز، الترحيب بالزبائن، وإلغاء الحجز / تحرير الغرف المحجوزة.";

    renderAdminTable();
  }

  function renderAdminTable() {
    const isAdmin = currentRole === "admin";
    const tbody = document.getElementById("adminRoomsTable");
    tbody.innerHTML = state.rooms.map(r => `
      <tr>
        <td><strong>#${r.roomNumber}</strong></td>
        <td>${r.type === "Suite" ? "Royal Suite" : `Standard (${r.bedCount} سرير)`}</td>
        <td>$${r.pricePerNight}</td>
        <td style="color:${r.isBooked ? "var(--danger)" : "var(--green)"}; font-weight:700;">${r.isBooked ? "محجوزة" : "متاحة"}</td>
        <td>
          ${r.isBooked
            ? `<button type="button" class="mini-btn" data-admin="release" data-num="${r.roomNumber}">إلغاء الحجز / تحرير</button>`
            : `<a class="mini-btn" href="index.html?book=${r.roomNumber}">حجز للزبون</a>`}
          ${isAdmin
            ? `<button type="button" class="mini-btn" data-admin="raise" data-num="${r.roomNumber}">+$10</button><button type="button" class="mini-btn danger" data-admin="delete" data-num="${r.roomNumber}">حذف</button>`
            : ""}
        </td>
      </tr>
    `).join("");
  }

  document.getElementById("staffLoginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const user = document.getElementById("loginUserInput").value.trim().toLowerCase();
    const pass = document.getElementById("loginPassInput").value.trim();

    if (user === "ammar" && pass === "1111") currentRole = "receptionist";
    else if (user === "admin" && pass === "2222") currentRole = "admin";
    else return window.showHotelToast("بيانات الدخول غير صحيحة!");

    try { sessionStorage.setItem(window.SGH_ROLE_KEY, currentRole); } catch (err) {}
    e.target.reset();
    showPortalForRole();
    window.showHotelToast(currentRole === "admin" ? "تم الدخول بصلاحية الإدارة الكاملة" : "أهلاً عمار — تم الدخول بصلاحية المناوب");
  });

  document.getElementById("logoutStaffBtn").addEventListener("click", () => {
    currentRole = null;
    try { sessionStorage.removeItem(window.SGH_ROLE_KEY); } catch (err) {}
    showPortalForRole();
    window.showHotelToast("تم تسجيل الخروج بنجاح.");
  });

  document.getElementById("welcomeGuestForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("welcomeGuestName").value.trim();
    if (!name) return;
    document.getElementById("welcomeOutputBox").textContent = `[Receptionist Ammar - Morning Shift] أهلاً وسهلاً بك في فندق سيئون جراند يا ${name}!`;
    e.target.reset();
  });

  document.getElementById("adminRoomType").addEventListener("change", (e) => {
    const isSuite = e.target.value === "Suite";
    document.getElementById("adminStandardWrap").style.display = isSuite ? "none" : "block";
    document.getElementById("adminSuiteWrap").style.display = isSuite ? "block" : "none";
  });

  document.getElementById("adminAddRoomForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (currentRole !== "admin") return window.showHotelToast("هذه الصلاحية للإدارة فقط!");
    const type = document.getElementById("adminRoomType").value;
    const num = parseInt(document.getElementById("adminRoomNum").value, 10);
    const price = parseFloat(document.getElementById("adminRoomPrice").value);
    if (state.rooms.some(r => r.roomNumber === num)) return window.showHotelToast(`الغرفة #${num} موجودة مسبقاً!`);

    const pathVal = document.getElementById("adminRoomImgPath").value.trim();
    const fileEl = document.getElementById("adminRoomImgFile");
    readImageFileAsDataUrl(fileEl, (uploadedUrl) => {
      const finalImg = uploadedUrl || pathVal || (type === "Suite" ? "images/royal-suite.jpg" : "images/standard-room.jpg");
      if (type === "Standard") {
        const beds = Math.max(1, parseInt(document.getElementById("adminBedCount").value || "2", 10));
        state.rooms.push({ roomNumber: num, type, pricePerNight: price, bedCount: beds, isBooked: false, image: finalImg });
      } else {
        const hasJacuzzi = document.getElementById("adminHasJacuzzi").checked;
        state.rooms.push({ roomNumber: num, type, pricePerNight: price, hasJacuzzi, serviceFee: 50, isBooked: false, image: finalImg });
      }
      window.saveHotelState(state);
      renderAdminTable();
      e.target.reset();
      window.showHotelToast(`✓ تمت إضافة الغرفة #${num}`);
    });
  });

  document.getElementById("adminAddFacilityForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (currentRole !== "admin") return window.showHotelToast("هذه الصلاحية للإدارة فقط!");
    const name = document.getElementById("facNameInput").value.trim();
    const price = parseFloat(document.getElementById("facPriceInput").value || "0");
    const desc = document.getElementById("facDescInput").value.trim();
    const pathVal = document.getElementById("facImgPathInput").value.trim();
    const fileEl = document.getElementById("facImgFileInput");

    readImageFileAsDataUrl(fileEl, (uploadedUrl) => {
      state.facilities.push({
        id: "fac_" + Date.now(),
        name,
        price,
        desc,
        image: uploadedUrl || pathVal || "images/olympic-pool.jpg"
      });
      window.saveHotelState(state);
      e.target.reset();
      window.showHotelToast(`✓ تمت إضافة المرفق: ${name}`);
    });
  });

  document.getElementById("adminRoomsTable").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-admin]");
    if (!btn) return;
    const act = btn.dataset.admin;
    const num = parseInt(btn.dataset.num, 10);
    const room = state.rooms.find(r => r.roomNumber === num);

    if (act === "release" && room) {
      room.isBooked = false;
      window.showHotelToast(`تم إلغاء الحجز وتحرير الغرفة #${num}`);
    } else if (currentRole === "admin") {
      if (act === "raise" && room) {
        room.pricePerNight += 10;
        window.showHotelToast(`تم رفع سعر غرفة #${num} إلى $${room.pricePerNight}`);
      } else if (act === "delete") {
        state.rooms = state.rooms.filter(r => r.roomNumber !== num);
        window.showHotelToast(`تم حذف الغرفة #${num}`);
      }
    }
    window.saveHotelState(state);
    renderAdminTable();
  });

  document.getElementById("resetDataBtn").addEventListener("click", () => {
    if (currentRole !== "admin") return;
    state = {
      rooms: JSON.parse(JSON.stringify(window.DEFAULT_ROOMS)),
      facilities: JSON.parse(JSON.stringify(window.DEFAULT_FACILITIES)),
      nextBookingId: 1001
    };
    window.saveHotelState(state);
    renderAdminTable();
    window.showHotelToast("تمت استعادة البيانات الافتراضية");
  });

  showPortalForRole();
});
