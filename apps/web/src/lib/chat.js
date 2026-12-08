/** Penghubung ke widget chat (dimuat dari API lewat index.html). */
export function chatSiap() {
  return typeof window !== "undefined" && !!window.HerryCoolChat;
}

export function bukaChat(idProduk) {
  const c = typeof window !== "undefined" ? window.HerryCoolChat : null;
  if (!c) return false;
  c.setProductId(idProduk || null);
  c.open();
  return true;
}

/** Di ponsel tombol bulat bawaan widget disembunyikan (diganti tombol "Tanya" di menu bawah). */
export function sesuaikanWidgetPonsel() {
  let n = 0;
  const t = setInterval(() => {
    const host = document.getElementById("herrycool-chat");
    if (host && host.shadowRoot) {
      clearInterval(t);
      if (!host.shadowRoot.getElementById("sesuai-web")) {
        const s = document.createElement("style");
        s.id = "sesuai-web";
        s.textContent = "@media(max-width:639px){.fab{display:none!important}.panel{bottom:calc(76px + env(safe-area-inset-bottom,0px))!important}}";
        host.shadowRoot.appendChild(s);
      }
    } else if (++n > 40) clearInterval(t);
  }, 250);
  return () => clearInterval(t);
}
