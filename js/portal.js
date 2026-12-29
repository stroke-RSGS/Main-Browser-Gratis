(function () {
  const games = window.MBG_GAMES || [];
  const grid = document.getElementById("games-grid");
  const searchEl = document.getElementById("search-input");
  const tabs = document.querySelectorAll("[data-filter]");
  const randomBtn = document.getElementById("btn-random");
  const resumeBtn = document.getElementById("btn-resume");
  const statPlays = document.getElementById("stat-plays");

  let activeFilter = "all";
  let query = "";

  function calcTotalPlays() {
    return games.reduce((sum, g) => sum + (window.MBG ? MBG.getPlays(g.slug) : 0), 0);
  }

  function render() {
    if (statPlays) statPlays.textContent = String(calcTotalPlays());
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      const matchCat = activeFilter === "all" || g.category === activeFilter;
      const matchQ = !q ||
        g.title.toLowerCase().includes(q) ||
        g.shortDesc.toLowerCase().includes(q) ||
        g.region.toLowerCase().includes(q) ||
        g.tech.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state">Tidak ada game yang cocok dengan pencarian "<strong>${q}</strong>".</div>`;
      return;
    }

    grid.innerHTML = list.map((g) => {
      const best = window.MBG ? MBG.getHighScore(g.slug) : 0;
      const bestText = g.slug === "wild-west-draw" && best > 0 ? `${best} ms` : (best > 0 ? best.toLocaleString("id-ID") : "—");
      return `
        <a class="game-card" href="${g.path}">
          <div class="thumb" style="background: linear-gradient(135deg, ${g.bg1}, ${g.bg2});">
            <span class="badge ${g.badgeType}">${g.badge}</span>
            <span class="tech-pill">${g.tech} • ${g.region}</span>
            <span aria-hidden="true">${g.emoji}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${g.title}</h3>
            <p class="card-desc">${g.shortDesc}</p>
            <div class="card-meta">
              <span>Best: ${bestText}</span>
              <span class="play-cta">Main →</span>
            </div>
          </div>
        </a>
      `;
    }).join("");
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.getAttribute("data-filter");
      if (window.MBG) MBG.audio.click();
      render();
    });
  });

  if (searchEl) {
    searchEl.addEventListener("input", (e) => {
      query = e.target.value;
      render();
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      if (!games.length) return;
      const pick = games[Math.floor(Math.random() * games.length)];
      window.location.href = pick.path;
    });
  }

  if (resumeBtn && window.MBG) {
    const lastSlug = MBG.getLastPlayed();
    const lastGame = games.find((g) => g.slug === lastSlug);
    if (lastGame) {
      resumeBtn.href = lastGame.path;
      resumeBtn.textContent = "↻ Lanjut: " + lastGame.title;
      resumeBtn.style.display = "inline-flex";
    }
  }

  render();
})();
