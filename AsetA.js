/**
 * =========================================================
 * RADAMERTA.ID - CUSTOM OVERRIDE JS (KHUSUS #rdmAiBox)
 * Target Langsung: #rdmAiBox, #rdmAiHeader, #rdmAiMessages,
 * #rdmCloseBtn, #rdmProfileTrigger, #rdmResizeHandle
 * =========================================================
 */
(function () {
  "use strict";

  /* -------------------------------------------------------
   * 1. FUNGSI DARK / LIGHT MODE (localStorage 'themez')
   * ------------------------------------------------------- */
  const THEME_KEY = "themez";

  function applyTheme(theme) {
    const validTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-bs-theme", validTheme);
    try {
      localStorage.setItem(THEME_KEY, validTheme);
    } catch (e) {}
  }

  function initDarkLightToggle() {
    const saved = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(saved);

    document.addEventListener("click", function (e) {
      const btn = e.target.closest(
        '[data-theme-toggle], #darkModeToggle, .dark-mode-toggle, .theme-toggle, .btn-theme'
      );
      if (!btn) return;
      e.preventDefault();
      const current = document.documentElement.getAttribute("data-bs-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* -------------------------------------------------------
   * 2. PERAPIAN TEKS CHAT (Spasi setelah tanda baca)
   * ------------------------------------------------------- */
  function formatPunctuationSpacing(text) {
    if (!text) return text;
    return text
      .replace(/([.,;:!?])([A-Za-zÀ-ÿ])/g, "$1 $2")
      .replace(/\s+([.,;:!?])/g, "$1")
      .replace(/ {2,}/g, " ");
  }

  function observeAndCleanChatText() {
    const box = document.getElementById("rdmAiMessages");
    if (!box) return;

    const cleanNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim()) {
        const cleaned = formatPunctuationSpacing(node.nodeValue);
        if (cleaned !== node.nodeValue) node.nodeValue = cleaned;
      } else if (
        node.nodeType === Node.ELEMENT_NODE &&
        !["SCRIPT", "STYLE", "CODE", "PRE"].includes(node.tagName)
      ) {
        node.childNodes.forEach(cleanNode);
      }
    };

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((n) => cleanNode(n));
      });
    });

    observer.observe(box, { childList: true, subtree: true });
    cleanNode(box);
  }

  /* -------------------------------------------------------
   * 3. MODAL KONFIRMASI AKHIR CHAT (#rdmCloseBtn)
   * ------------------------------------------------------- */
  function showEndChatDialog() {
    const chatWindow = document.getElementById("rdmAiBox");
    if (!chatWindow || chatWindow.querySelector(".rm-endchat-overlay")) return;

    const overlay = document.createElement("div");
    overlay.className = "rm-endchat-overlay";
    overlay.innerHTML = `
      <div class="rm-endchat-box">
        <p>Apakah Anda ingin mengakhiri chat dan menyimpan riwayat percakapan ini?</p>
        <div class="rm-endchat-actions">
          <button type="button" class="rm-btn rm-btn-yes" data-action="yes">Ya</button>
          <button type="button" class="rm-btn rm-btn-no" data-action="no">Tidak</button>
          <button type="button" class="rm-btn rm-btn-rating" data-action="rating">&#9733; Rating</button>
        </div>
      </div>
    `;

    overlay.addEventListener("click", function (e) {
      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) return;

      const action = actionBtn.getAttribute("data-action");
      if (action === "yes") {
        // Chat tersimpan lokal & jendela ditutup
        try {
          const messages = document.getElementById("rdmAiMessages");
          if (messages) {
            localStorage.setItem("radamerta_chat_history", messages.innerHTML);
          }
        } catch (err) {}
        chatWindow.style.display = "none";
        overlay.remove();
      } else if (action === "no") {
        // Chat terhapus & halaman di-refresh
        try {
          localStorage.removeItem("radamerta_chat_history");
        } catch (err) {}
        window.location.reload();
      } else if (action === "rating") {
        // Buka tampilan Profil & Rating bawaan Radamerta (#rdmProfileTrigger)
        const profileTrigger = document.getElementById("rdmProfileTrigger");
        if (profileTrigger) {
          profileTrigger.click();
        }
        overlay.remove();
      }
    });

    chatWindow.appendChild(overlay);
  }

  function bindCloseButton() {
    const closeBtn = document.getElementById("rdmCloseBtn");
    if (!closeBtn) return;
    // Gunakan capture: true agar mencegat event bawaan AsetA.js
    closeBtn.addEventListener(
      "click",
      function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showEndChatDialog();
      },
      true
    );
  }

  /* -------------------------------------------------------
   * 4. FITUR DRAG (#rdmAiHeader) & RESIZE (#rdmResizeHandle)
   * ------------------------------------------------------- */
  function initDragAndResize() {
    const win = document.getElementById("rdmAiBox");
    const header = document.getElementById("rdmAiHeader");
    const resizer = document.getElementById("rdmResizeHandle");
    if (!win || !header) return;

    // --- Drag ---
    let isDragging = false,
      startX = 0,
      startY = 0,
      initLeft = 0,
      initTop = 0;

    header.addEventListener("mousedown", function (e) {
      if (e.target.closest("button, a, input, #rdmProfileTrigger")) return;
      isDragging = true;
      const rect = win.getBoundingClientRect();
      win.style.left = rect.left + "px";
      win.style.top = rect.top + "px";
      win.style.right = "auto";
      win.style.bottom = "auto";
      win.style.position = "fixed";
      startX = e.clientX;
      startY = e.clientY;
      initLeft = rect.left;
      initTop = rect.top;
      e.preventDefault();
    });

    document.addEventListener("mousemove", function (e) {
      if (!isDragging) return;
      const newLeft = Math.max(0, Math.min(window.innerWidth - 100, initLeft + (e.clientX - startX)));
      const newTop = Math.max(0, Math.min(window.innerHeight - 60, initTop + (e.clientY - startY)));
      win.style.left = newLeft + "px";
      win.style.top = newTop + "px";
    });

    document.addEventListener("mouseup", function () {
      isDragging = false;
    });

    // --- Resize ---
    if (resizer) {
      let isResizing = false,
        rStartX = 0,
        rStartY = 0,
        startW = 0,
        startH = 0;

      resizer.addEventListener("mousedown", function (e) {
        isResizing = true;
        const rect = win.getBoundingClientRect();
        rStartX = e.clientX;
        rStartY = e.clientY;
        startW = rect.width;
        startH = rect.height;
        e.preventDefault();
        e.stopPropagation();
      });

      document.addEventListener("mousemove", function (e) {
        if (!isResizing) return;
        const newW = Math.max(280, Math.min(window.innerWidth - 20, startW + (e.clientX - rStartX)));
        const newH = Math.max(360, Math.min(window.innerHeight - 20, startH + (e.clientY - rStartY)));
        win.style.width = newW + "px";
        win.style.height = newH + "px";
      });

      document.addEventListener("mouseup", function () {
        isResizing = false;
      });
    }
  }

  /* -------------------------------------------------------
   * INISIALISASI
   * ------------------------------------------------------- */
  function start() {
    initDarkLightToggle();
    observeAndCleanChatText();
    bindCloseButton();
    initDragAndResize();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
