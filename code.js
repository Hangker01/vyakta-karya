const API_URL = "https://script.google.com/macros/s/AKfycbzsnyh--oQBiCQG0NSWyaFIhR6K52zF14_xrsKPeGMr60pkIRd2cs-LWLlCeGEUBqZNTw/exec";
const DIVISIONS = ["BPH", "KAPM", "KPSDM", "Medinfo"];

const state = {
  user: null,
  currentPage: "dashboard",
  activeDivisionFilter: "Semua",
  ludoMode: "Pass & Play",
  ludoRoomCode: "VK-ROOM-01",
  ludoDice: 1,
  ludoTurnIndex: 0,
  ludoPositions: {
    BPH: 0,
    KAPM: 0,
    KPSDM: 0,
    Medinfo: 0
  },
  dashboardData: {
    agenda: [],
    pengumuman: []
  },
  portalData: {
    presensi: [],
    arsip: [],
    tugas: [],
    ludo: []
  }
};

const loginView = document.getElementById("login-view");
const portalShell = document.getElementById("portal-shell");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const logoutBtn = document.getElementById("logout-btn");
const pageContainer = document.getElementById("page-container");
const navButtons = document.querySelectorAll(".nav-link");
const mainNav = document.getElementById("main-nav");
const menuToggle = document.getElementById("menu-toggle");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const nim = document.getElementById("login-nim").value.trim();
  const password = document.getElementById("login-password").value;

  loginStatus.textContent = "Memverifikasi akun pengurus...";

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "login", nim, password })
    });
    const result = await res.json();

    if (!result.ok) {
      loginStatus.textContent = result.error || "NIM atau kata sandi tidak valid.";
      return;
    }

    state.user = result.user;
    loginStatus.textContent = "";
    document.getElementById("user-name").textContent = state.user.nama;
    document.getElementById("user-meta").textContent = `${state.user.nim} • ${state.user.divisi}`;

    loginView.classList.add("hidden");
    portalShell.classList.remove("hidden");

    await loadPortalData();
    setActiveNav("dashboard");
    renderPage("dashboard");
  } catch (err) {
    loginStatus.textContent = "Kendala koneksi ke server: " + err.message;
  }
});

logoutBtn.addEventListener("click", () => {
  state.user = null;
  portalShell.classList.add("hidden");
  loginView.classList.remove("hidden");
  loginForm.reset();
});

menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveNav(btn.dataset.page);
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    renderPage(btn.dataset.page);
  });
});

function setActiveNav(page) {
  navButtons.forEach((item) => {
    item.classList.toggle("active", item.dataset.page === page);
  });
}

async function postToApi(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

async function loadPortalData() {
  try {
    const res = await fetch(`${API_URL}?action=portal_data`);
    const result = await res.json();
    if (result.ok) {
      state.dashboardData.agenda = result.agenda || [];
      state.dashboardData.pengumuman = result.pengumuman || [];
      state.portalData.presensi = result.presensi || [];
      state.portalData.arsip = result.arsip || [];
      state.portalData.tugas = result.tugas || [];
      state.portalData.ludo = result.ludo || [];
    }
  } catch (err) {
    console.error("Gagal memuat data portal:", err);
  }
}

function renderDivisionFilterOptions(selectedValue = "Semua") {
  const options = ['<option value="Semua">Semua Bidang</option>'].concat(
    DIVISIONS.map(
      (div) => `<option value="${div}" ${selectedValue === div ? "selected" : ""}>${div}</option>`
    )
  );
  return options.join("");
}

function renderPage(page) {
  state.currentPage = page;

  if (page === "dashboard") {
    renderDashboardPage();
    return;
  }
  if (page === "presensi") {
    renderPresensiPage();
    return;
  }
  if (page === "arsip") {
    renderArsipPage();
    return;
  }
  if (page === "tugas") {
    renderTugasPage();
    return;
  }
  if (page === "ludo") {
    renderLudoPage();
    return;
  }
  if (page === "admin") {
    renderAdminPage();
    return;
  }
}

function renderDashboardPage() {
  const agendaHtml = state.dashboardData.agenda.length
    ? state.dashboardData.agenda
        .map(
          (item) => `
            <li>
              <strong>${item.judul || "-"}</strong> <span class="badge-tag">${item.divisi || "Semua"}</span><br />
              <span>${item.tanggal_waktu || "-"} • Lokasi: <strong>${item.lokasi || "-"}</strong></span>
            </li>
          `
        )
        .join("")
    : "<li>Belum ada agenda kegiatan terdaftar.</li>";

  const infoHtml = state.dashboardData.pengumuman.length
    ? state.dashboardData.pengumuman
        .map(
          (info) => `
            <li>
              <strong>${info.judul || "-"}</strong> (${info.tanggal || "-"})<br />
              <span>${info.isi || ""}</span>
            </li>
          `
        )
        .join("")
    : "<li>Belum ada pengumuman resmi kabinet.</li>";

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Dashboard • Kabinet Vyakta Karya</h2>
      <p>
        Selamat datang, <strong>${state.user.nama}</strong> •
        NIM: <strong>${state.user.nim}</strong> •
        Jabatan: <strong>${state.user.jabatan}</strong> •
        Bidang: <strong>${state.user.divisi}</strong>
      </p>
    </div>

    <div class="card">
      <h3>Jadwal &amp; Lokasi Kegiatan</h3>
      <ul class="clean-list">${agendaHtml}</ul>
    </div>

    <div class="card">
      <h3>Pengumuman Kabinet</h3>
      <ul class="clean-list">${infoHtml}</ul>
    </div>
  `;
}

function renderPresensiPage() {
  const riwayatRows = state.portalData.presensi.length
    ? state.portalData.presensi
        .map(
          (row) => `
            <tr>
              <td>${row.id_agenda || "-"}</td>
              <td>${row.nim || "-"}</td>
              <td>${row.nama || "-"}</td>
              <td>${row.divisi || "-"}</td>
              <td>${row.waktu_scan || "-"}</td>
              <td>${row.metode || "QR"}</td>
            </tr>
          `
        )
        .join("")
    : '<tr><td colspan="6">Belum ada catatan presensi QR.</td></tr>';

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Presensi &amp; Rapat (Berbasis QR)</h2>
      <p>Masukkan atau pindai Kode/ID Agenda QR rapat untuk mencatat kehadiran Anda.</p>

      <form id="qr-presensi-form">
        <label for="qr-agenda-id">Kode / ID Agenda QR</label>
        <input id="qr-agenda-id" type="text" placeholder="Contoh: AG-RAPAT-01" required />
        <button type="submit" class="btn-navy">Kirim Data Scan QR</button>
      </form>
      <p id="presensi-feedback" class="helper-text"></p>
    </div>

    <div class="card">
      <h3>Riwayat Catatan Presensi</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID Agenda</th>
              <th>NIM</th>
              <th>Nama</th>
              <th>Bidang</th>
              <th>Waktu Scan</th>
              <th>Metode</th>
            </tr>
          </thead>
          <tbody>${riwayatRows}</tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("qr-presensi-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const idAgenda = document.getElementById("qr-agenda-id").value.trim();
    const feedback = document.getElementById("presensi-feedback");
    const row = [
      "PR-" + Date.now(),
      idAgenda,
      state.user.nim,
      state.user.nama,
      state.user.divisi,
      new Date().toLocaleString("id-ID", { hour12: false }),
      "QR"
    ];

    const res = await postToApi({
      sheet: "Presensi",
      mode: "append",
      row
    });

    if (res.ok) {
      feedback.textContent = "Kehadiran via QR berhasil dicatat ke Google Sheets.";
      document.getElementById("qr-agenda-id").value = "";
      await loadPortalData();
      renderPresensiPage();
    } else {
      feedback.textContent = res.error || "Gagal mencatat presensi QR.";
    }
  });
}

function renderArsipPage() {
  const filter = state.activeDivisionFilter;
  const filteredDocs =
    filter === "Semua"
      ? state.portalData.arsip
      : state.portalData.arsip.filter((d) => String(d.divisi).trim() === filter);

  const rowsHtml = filteredDocs.length
    ? filteredDocs
        .map(
          (doc) => `
            <tr>
              <td>${doc.judul || "-"}</td>
              <td>${doc.jenis || "-"}</td>
              <td>${doc.divisi || "-"}</td>
              <td>${doc.tanggal_unggah || "-"}</td>
              <td>${
                doc.link_drive
                  ? `<a class="doc-link" href="${doc.link_drive}" target="_blank" rel="noopener noreferrer">Buka di Drive</a>`
                  : "-"
              }</td>
            </tr>
          `
        )
        .join("")
    : '<tr><td colspan="5">Belum ada arsip/LPJ untuk filter ini.</td></tr>';

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Arsip &amp; LPJ (Google Drive)</h2>
      <label for="arsip-divisi-filter">Filter Bidang</label>
      <select id="arsip-divisi-filter">${renderDivisionFilterOptions(filter)}</select>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Judul Dokumen</th>
              <th>Jenis</th>
              <th>Bidang</th>
              <th>Tanggal Unggah</th>
              <th>Tautan Google Drive</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("arsip-divisi-filter").addEventListener("change", (e) => {
    state.activeDivisionFilter = e.target.value;
    renderArsipPage();
  });
}

function renderTugasPage() {
  const filter = state.activeDivisionFilter;
  const filteredTasks =
    filter === "Semua"
      ? state.portalData.tugas
      : state.portalData.tugas.filter((t) => String(t.divisi).trim() === filter);

  const divisionSelectHtml = DIVISIONS.map((d) => `<option value="${d}">${d}</option>`).join("");

  const taskRows = filteredTasks.length
    ? filteredTasks
        .map(
          (t) => `
            <tr>
              <td>${t.judul || "-"}</td>
              <td>${t.divisi || "-"}</td>
              <td>${t.penanggung_jawab || "-"}</td>
              <td>${t.tenggat || "-"}</td>
              <td>${t.lokasi || "-"}</td>
              <td>${t.prioritas || "-"}</td>
              <td>${t.status || "-"}</td>
            </tr>
          `
        )
        .join("")
    : '<tr><td colspan="7">Belum ada tugas untuk bidang ini.</td></tr>';

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Tugas Divisi</h2>
      <label for="tugas-divisi-filter">Filter Bidang</label>
      <select id="tugas-divisi-filter">${renderDivisionFilterOptions(filter)}</select>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tugas</th>
              <th>Bidang</th>
              <th>Penanggung Jawab</th>
              <th>Tenggat</th>
              <th>Lokasi</th>
              <th>Prioritas</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${taskRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3>Tambah Tugas Baru</h3>
      <form id="tambah-tugas-form">
        <label for="tg-judul">Judul Tugas</label>
        <input id="tg-judul" type="text" placeholder="Contoh: Desain publikasi kegiatan" required />

        <label for="tg-divisi">Bidang</label>
        <select id="tg-divisi">${divisionSelectHtml}</select>

        <label for="tg-pj">Penanggung Jawab</label>
        <input id="tg-pj" type="text" value="${state.user.nama}" required />

        <label for="tg-tenggat">Tenggat</label>
        <input id="tg-tenggat" type="date" required />

        <label for="tg-lokasi">Lokasi Terkait</label>
        <input id="tg-lokasi" type="text" placeholder="Contoh: Sekretariat / Daring" />

        <label for="tg-prioritas">Prioritas</label>
        <select id="tg-prioritas">
          <option value="Normal">Normal</option>
          <option value="Tinggi">Tinggi</option>
        </select>

        <button type="submit" class="btn-navy">Simpan Tugas</button>
      </form>
      <p id="tugas-feedback" class="helper-text"></p>
    </div>
  `;

  document.getElementById("tugas-divisi-filter").addEventListener("change", (e) => {
    state.activeDivisionFilter = e.target.value;
    renderTugasPage();
  });

  document.getElementById("tambah-tugas-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("tugas-feedback");
    const row = [
      "TG-" + Date.now(),
      document.getElementById("tg-judul").value.trim(),
      document.getElementById("tg-divisi").value,
      document.getElementById("tg-pj").value.trim(),
      document.getElementById("tg-tenggat").value,
      document.getElementById("tg-lokasi").value.trim(),
      document.getElementById("tg-prioritas").value,
      "Berjalan"
    ];

    const res = await postToApi({
      sheet: "Tugas",
      mode: "append",
      row
    });

    if (res.ok) {
      feedback.textContent = "Tugas baru berhasil disimpan ke Google Sheets.";
      document.getElementById("tambah-tugas-form").reset();
      await loadPortalData();
      renderTugasPage();
    } else {
      feedback.textContent = res.error || "Gagal menyimpan tugas.";
    }
  });
}

function renderLudoPage() {
  const activeTurnDiv = DIVISIONS[state.ludoTurnIndex % DIVISIONS.length];
  const totalTiles = 28;

  const trackCoords = [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7],
    [2, 7], [3, 7], [4, 7], [5, 7], [6, 7], [7, 7],
    [7, 6], [7, 5], [7, 4], [7, 3], [7, 2], [7, 1],
    [6, 1], [5, 1], [4, 1], [3, 1], [2, 1],
    [2, 2], [2, 6], [6, 6], [6, 2]
  ];

  const tilesHtml = trackCoords
    .map(([r, c], idx) => {
      const tokensHere = DIVISIONS.filter((div) => state.ludoPositions[div] === idx);
      const tokenLabels = tokensHere
        .map((div) => (div === "Medinfo" ? "MD" : div))
        .join(",");
      return `
        <div
          class="ludo-tile ${tokensHere.length ? "has-token" : ""}"
          style="grid-row: ${r}; grid-column: ${c};"
          title="Petak ${idx}"
        >
          <span>${idx}</span>
          <span>${tokenLabels || ""}</span>
        </div>
      `;
    })
    .join("");

  const baseClassMap = {
    BPH: "ludo-base-bph",
    KAPM: "ludo-base-kapm",
    KPSDM: "ludo-base-kpsdm",
    Medinfo: "ludo-base-medinfo"
  };

  const baseCardsHtml = DIVISIONS.map((div) => {
    const pos = state.ludoPositions[div] ?? 0;
    const isTurn = div === activeTurnDiv;
    return `
      <div
        class="ludo-base-card ${baseClassMap[div]}"
        style="border-width: ${isTurn ? "2px" : "1px"}; border-color: ${isTurn ? "var(--navy-deep)" : "var(--border-warm)"};"
      >
        <div>${div} ${isTurn ? "• Giliran" : ""}</div>
        <div>Posisi: Petak ${pos}</div>
      </div>
    `;
  }).join("");

  const klasemenRows = DIVISIONS.map((div) => {
    const found = (state.portalData.ludo || []).find(
      (k) => String(k.divisi || "").trim().toLowerCase() === div.toLowerCase()
    );
    return `
      <tr>
        <td>${div}</td>
        <td>${found && found.menang !== "" ? (found.menang ?? 0) : 0}</td>
        <td>${found && found.main !== "" ? (found.main ?? 0) : 0}</td>
        <td>${found && found.poin !== "" ? (found.poin ?? 0) : 0}</td>
      </tr>
    `;
  }).join("");

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Game Ludo • Kabinet Vyakta Karya</h2>
      <p>
        Mode aktif: <strong>${state.ludoMode}</strong> •
        Kode Room: <strong>${state.ludoRoomCode}</strong> •
        Giliran: <strong>${activeTurnDiv}</strong> •
        Dadu terakhir: <strong>${state.ludoDice}</strong>
      </p>

      <div class="ludo-layout">
        <div class="ludo-track-grid" aria-label="Papan Ludo Persegi 1:1">
          ${tilesHtml}
          <div class="ludo-center-hub">
            ${baseCardsHtml}
          </div>
        </div>

        <div>
          <label for="ludo-mode-select">Mode Permainan</label>
          <select id="ludo-mode-select">
            <option value="Pass & Play" ${state.ludoMode === "Pass & Play" ? "selected" : ""}>Satu Layar (Pass &amp; Play)</option>
            <option value="Multi-Perangkat" ${state.ludoMode === "Multi-Perangkat" ? "selected" : ""}>Multi-Perangkat (Room Online)</option>
          </select>

          <label for="ludo-room-input">Kode Room Multi-Perangkat</label>
          <input id="ludo-room-input" type="text" value="${state.ludoRoomCode}" />

          <button id="roll-dice-btn" type="button" class="btn-navy">Lempar Dadu (${activeTurnDiv})</button>
          <button id="reset-ludo-btn" type="button" class="btn-warm">Reset Posisi Papan</button>

          <h3 style="margin-top: 20px;">Klasemen Ludo Antar-Bidang</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bidang</th>
                  <th>Menang</th>
                  <th>Main</th>
                  <th>Poin</th>
                </tr>
              </thead>
              <tbody>${klasemenRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("ludo-mode-select").addEventListener("change", (e) => {
    state.ludoMode = e.target.value;
    renderLudoPage();
  });

  document.getElementById("ludo-room-input").addEventListener("change", (e) => {
    state.ludoRoomCode = e.target.value.trim() || "VK-ROOM-01";
  });

  document.getElementById("roll-dice-btn").addEventListener("click", () => {
    const rolled = Math.floor(Math.random() * 6) + 1;
    state.ludoDice = rolled;
    state.ludoPositions[activeTurnDiv] = (state.ludoPositions[activeTurnDiv] + rolled) % totalTiles;
    state.ludoTurnIndex += 1;
    renderLudoPage();
  });

  document.getElementById("reset-ludo-btn").addEventListener("click", () => {
    state.ludoDice = 1;
    state.ludoTurnIndex = 0;
    state.ludoPositions = { BPH: 0, KAPM: 0, KPSDM: 0, Medinfo: 0 };
    renderLudoPage();
  });
}

function renderAdminPage() {
  const divisionOptions = DIVISIONS.map((d) => `<option value="${d}">${d}</option>`).join("");
  const todayStr = new Date().toISOString().slice(0, 10);

  pageContainer.innerHTML = `
    <div class="card">
      <h2>Panel Admin • Kabinet Vyakta Karya</h2>
      <p>Kelola agenda &amp; lokasi, pengumuman, data anggota (NIM &amp; bidang), serta klasemen Ludo.</p>
    </div>

    <div class="card">
      <h3>1. Tambah Agenda &amp; Lokasi</h3>
      <form id="admin-agenda-form">
        <label for="ag-judul">Judul Agenda</label>
        <input id="ag-judul" type="text" placeholder="Contoh: Rapat Evaluasi Bulanan" required />

        <label for="ag-divisi">Bidang</label>
        <select id="ag-divisi">
          <option value="Semua">Semua Bidang</option>
          ${divisionOptions}
        </select>

        <label for="ag-tanggal">Tanggal &amp; Waktu</label>
        <input id="ag-tanggal" type="text" placeholder="Contoh: Sabtu, 19 Des 2026 • 14:00" required />

        <label for="ag-lokasi">Lokasi Acara</label>
        <input id="ag-lokasi" type="text" placeholder="Contoh: Sekretariat HIMA" required />

        <label for="ag-deskripsi">Deskripsi</label>
        <input id="ag-deskripsi" type="text" placeholder="Catatan singkat agenda" />

        <label for="ag-target">Target Peserta</label>
        <input id="ag-target" type="text" placeholder="Contoh: BPH, KAPM, KPSDM, Medinfo" />

        <button type="submit" class="btn-navy">Simpan Agenda</button>
      </form>
      <p id="admin-agenda-feedback" class="helper-text"></p>
    </div>

    <div class="card">
      <h3>2. Tambah Pengumuman Kabinet</h3>
      <form id="admin-info-form">
        <label for="info-judul">Judul Pengumuman</label>
        <input id="info-judul" type="text" placeholder="Judul pengumuman" required />

        <label for="info-isi">Isi Pengumuman</label>
        <input id="info-isi" type="text" placeholder="Isi informasi untuk pengurus" required />

        <label for="info-tanggal">Tanggal</label>
        <input id="info-tanggal" type="date" value="${todayStr}" required />

        <button type="submit" class="btn-navy">Publikasikan Pengumuman</button>
      </form>
      <p id="admin-info-feedback" class="helper-text"></p>
    </div>

    <div class="card">
      <h3>3. Tambah Data Anggota</h3>
      <form id="admin-anggota-form">
        <label for="ang-nim">NIM</label>
        <input id="ang-nim" type="text" placeholder="Masukkan NIM" required />

        <label for="ang-nama">Nama Lengkap</label>
        <input id="ang-nama" type="text" placeholder="Nama pengurus" required />

        <label for="ang-jabatan">Jabatan</label>
        <input id="ang-jabatan" type="text" placeholder="Contoh: Anggota / Koordinator" required />

        <label for="ang-divisi">Bidang</label>
        <select id="ang-divisi">${divisionOptions}</select>

        <label for="ang-pass">Kata Sandi / Hash</label>
        <input id="ang-pass" type="text" placeholder="Kata sandi awal" required />

        <label for="ang-status">Status</label>
        <select id="ang-status">
          <option value="Aktif">Aktif</option>
          <option value="Nonaktif">Nonaktif</option>
        </select>

        <button type="submit" class="btn-navy">Simpan Anggota</button>
      </form>
      <p id="admin-anggota-feedback" class="helper-text"></p>
    </div>

    <div class="card">
      <h3>4. Update Klasemen Ludo</h3>
      <form id="admin-ludo-form">
        <label for="ludo-divisi">Bidang</label>
        <select id="ludo-divisi">${divisionOptions}</select>

        <label for="ludo-menang">Jumlah Menang</label>
        <input id="ludo-menang" type="number" min="0" value="0" required />

        <label for="ludo-main">Jumlah Main</label>
        <input id="ludo-main" type="number" min="0" value="0" required />

        <label for="ludo-poin">Poin</label>
        <input id="ludo-poin" type="number" min="0" value="0" required />

        <button type="submit" class="btn-navy">Update Klasemen</button>
      </form>
      <p id="admin-ludo-feedback" class="helper-text"></p>
    </div>
  `;

  document.getElementById("admin-agenda-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("admin-agenda-feedback");
    const row = [
      "AG-" + Date.now(),
      document.getElementById("ag-judul").value.trim(),
      document.getElementById("ag-divisi").value,
      document.getElementById("ag-tanggal").value.trim(),
      document.getElementById("ag-lokasi").value.trim(),
      document.getElementById("ag-deskripsi").value.trim(),
      document.getElementById("ag-target").value.trim(),
      "Terjadwal"
    ];
    const res = await postToApi({ action: "save_agenda", row });
    feedback.textContent = res.ok ? "Agenda tersimpan ke Google Sheets." : (res.error || "Gagal menyimpan agenda.");
    if (res.ok) {
      document.getElementById("admin-agenda-form").reset();
      await loadPortalData();
    }
  });

  document.getElementById("admin-info-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("admin-info-feedback");
    const row = [
      "INF-" + Date.now(),
      document.getElementById("info-judul").value.trim(),
      document.getElementById("info-isi").value.trim(),
      state.user ? state.user.nama : "Admin",
      document.getElementById("info-tanggal").value,
      "Aktif"
    ];
    const res = await postToApi({ action: "save_pengumuman", row });
    feedback.textContent = res.ok ? "Pengumuman tersimpan ke Google Sheets." : (res.error || "Gagal menyimpan pengumuman.");
    if (res.ok) {
      document.getElementById("admin-info-form").reset();
      await loadPortalData();
    }
  });

  document.getElementById("admin-anggota-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("admin-anggota-feedback");
    const row = [
      document.getElementById("ang-nim").value.trim(),
      document.getElementById("ang-nama").value.trim(),
      document.getElementById("ang-jabatan").value.trim(),
      document.getElementById("ang-divisi").value,
      document.getElementById("ang-pass").value,
      document.getElementById("ang-status").value
    ];
    const res = await postToApi({ action: "save_anggota", row });
    feedback.textContent = res.ok ? "Data anggota tersimpan ke Google Sheets." : (res.error || "Gagal menyimpan anggota.");
    if (res.ok) document.getElementById("admin-anggota-form").reset();
  });

  document.getElementById("admin-ludo-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = document.getElementById("admin-ludo-feedback");
    const payload = {
      action: "update_ludo",
      divisi: document.getElementById("ludo-divisi").value,
      menang: Number(document.getElementById("ludo-menang").value || 0),
      main: Number(document.getElementById("ludo-main").value || 0),
      poin: Number(document.getElementById("ludo-poin").value || 0)
    };
    const res = await postToApi(payload);
    feedback.textContent = res.ok ? "Klasemen Ludo berhasil diperbarui." : (res.error || "Gagal memperbarui klasemen.");
    if (res.ok) await loadPortalData();
  });
}
