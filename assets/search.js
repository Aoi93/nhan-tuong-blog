// Tìm kiếm phía trình duyệt, không cần máy chủ.
// Thêm bài mới: bổ sung một dòng vào POSTS bên dưới.
const POSTS = [
  { url: "bai-viet/tong-quan-tinh-than-khi.html", title: "Tổng quan về Tinh – Thần – Khí: ba báu vật của con người", tag: "Nền tảng", desc: "Khái niệm tam bảo trong y học và triết học cổ Trung Hoa." },
  { url: "bai-viet/tinh.html", title: "Tinh: gốc rễ của sinh mệnh và cách nó hiện lên ở tướng mạo", tag: "Tinh", desc: "Tinh qua da, tóc, răng, xương và sức bền." },
  { url: "bai-viet/than.html", title: "Thần: đôi mắt, thần sắc và tinh thần nội thủ", tag: "Thần", desc: "Đọc thần qua ánh mắt, giọng nói và dáng điệu." },
  { url: "bai-viet/khi.html", title: "Khí: tụ thì sống, tán thì chết và khí sắc trên gương mặt", tag: "Khí", desc: "Khí theo Trang Tử, Đạo Đức Kinh và Nội Kinh." },
  { url: "bai-viet/duong-sinh-tinh-than-khi.html", title: "Dưỡng Tinh – Thần – Khí: góc nhìn từ Đạo gia", tag: "Dưỡng sinh", desc: "Vô vi, thanh tĩnh, điều tức trong đời sống hằng ngày." },
  { url: "bai-viet/sinh-hoat-duong-sinh.html", title: "Sinh hoạt hằng ngày để dưỡng Tinh – Thần – Khí", tag: "Dưỡng sinh", desc: "Giờ giấc, bốn mùa và cảm xúc theo Hoàng Đế Nội Kinh." },
  { url: "bai-viet/tap-luyen-duong-sinh.html", title: "Tập luyện dưỡng sinh: điều tức, đạo dẫn và vận động nhẹ", tag: "Dưỡng sinh", desc: "Thở bụng, Bát đoạn cẩm, Ngũ cầm hí, thái cực quyền." },
  { url: "bai-viet/thuc-pham-duong-sinh.html", title: "Thực phẩm dưỡng Tinh – Thần – Khí theo y học cổ truyền", tag: "Dưỡng sinh", desc: "Thực phẩm bổ tinh, ích khí, an thần và lưu ý khi dùng." }
];

// Bỏ dấu tiếng Việt và chuyển về chữ thường để "khi" khớp "khí".
function norm(s) {
  return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
}

function esc(s) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Nạp nội dung đầy đủ của từng bài. Khi mở bằng file:// fetch bị chặn,
// khi đó chỉ tìm theo tiêu đề và mô tả.
async function loadBodies() {
  await Promise.all(POSTS.map(async p => {
    p.body = "";
    try {
      const r = await fetch(p.url);
      if (!r.ok) return;
      const doc = new DOMParser().parseFromString(await r.text(), "text/html");
      const a = doc.querySelector(".article");
      p.body = a ? a.textContent.replace(/\s+/g, " ").trim() : "";
    } catch (e) { /* bỏ qua */ }
  }));
}

function snippet(body, terms) {
  const nb = norm(body);
  let idx = -1;
  for (const t of terms) { idx = nb.indexOf(t); if (idx >= 0) break; }
  if (idx < 0) return "";
  // norm() giữ nguyên độ dài ký tự với tiếng Việt dựng sẵn, nên chỉ số dùng chung được.
  const start = Math.max(0, idx - 60);
  return (start > 0 ? "…" : "") + body.slice(start, idx + 140) + "…";
}

function search(q) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return POSTS.map(p => {
    const head = norm(p.title + " " + p.tag + " " + p.desc);
    const body = norm(p.body);
    let score = 0;
    for (const t of terms) {
      if (!head.includes(t) && !body.includes(t)) return null; // phải khớp mọi từ
      if (norm(p.title).includes(t)) score += 5;
      if (head.includes(t)) score += 2;
      if (body.includes(t)) score += 1;
    }
    return { p, score, snip: snippet(p.body || "", terms) };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
}

document.addEventListener("DOMContentLoaded", async () => {
  const input = document.getElementById("q");
  const out = document.getElementById("results");
  if (!input || !out) return;

  await loadBodies();

  function render() {
    const q = input.value.trim();
    const url = new URL(location.href);
    q ? url.searchParams.set("q", q) : url.searchParams.delete("q");
    history.replaceState(null, "", url);
    if (!q) { out.innerHTML = '<p class="meta">Nhập từ khóa, ví dụ: khí sắc, mắt, Trang Tử.</p>'; return; }
    const res = search(q);
    if (!res.length) { out.innerHTML = "<p>Không tìm thấy bài viết phù hợp.</p>"; return; }
    out.innerHTML = '<p class="meta">' + res.length + " kết quả</p>" + res.map(r =>
      '<article class="card"><span class="tag">' + esc(r.p.tag) + "</span>" +
      '<h3><a href="' + r.p.url + '">' + esc(r.p.title) + "</a></h3>" +
      "<p>" + esc(r.snip || r.p.desc) + "</p></article>").join("");
  }

  input.addEventListener("input", render);
  input.value = new URLSearchParams(location.search).get("q") || "";
  render();
});
