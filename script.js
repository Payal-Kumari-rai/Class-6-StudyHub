// 1. Paste your YouTube Data API v3 key here
const YOUTUBE_API_KEY = "AIzaSyD5slpIEvhUKSty5w0NAQ7Qb-7oaDt9SP8";

// 2. Your Class 6 playlists (kept from your code)
const playlists = [
  { title: "Mathematics", subject: "Class 6", id: "PLVLoWQFkZbhXtzCDZyMgSOfiF7UfFbDbI" },
  { title: "Mathematics1", subject: "Class 6", id: "PLF_WTILuzYGhddHOUJpBuc1IRVvd_BF9s" },
  { title: "Science", subject: "Class 6", id: "PLVLoWQFkZbhXFmTrJRKLcdrobTSMLbBBK" },
  { title: "Social Science", subject: "Class 6", id: "PLVLoWQFkZbhU8FWRsO2E7nVUKXzWx6nJA" },
  { title: "English1", subject: "Class 6", id: "PLOVRzRtIlzaV3nAYaNH8Bf8IXqDAX_eco" },
  { title: "Hindi", subject: "Class 6", id: "PLVLoWQFkZbhXfhBhPbeSQearcURYl46Oh" },
  { title: "Coding", subject: "Class 6", id: "PLVLoWQFkZbhVRA4Ph9hVnyIbkYlfJ9pIY" }
];

const player = document.getElementById("yt-player");
const currentTitle = document.getElementById("current-title");
const playlistList = document.getElementById("playlist-list");
const videoList = document.getElementById("video-list");
const videoCount = document.getElementById("video-count");

function getWatchedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem("watchedVideos") || "[]"));
  } catch {
    return new Set();
  }
}

function saveWatchedSet(set) {
  localStorage.setItem("watchedVideos", JSON.stringify([...set]));
}

function playVideo(videoId, label, itemEl) {
  player.src = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&iv_load_policy=3`;
  currentTitle.textContent = label;

  document.querySelectorAll(".video-item").forEach((el) => el.classList.remove("active"));
  if (itemEl) itemEl.classList.add("active");
}

async function fetchAllPlaylistVideos(playlistId) {
  const videos = [];
  let pageToken = "";

  do {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("key", YOUTUBE_API_KEY);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();

    for (const item of data.items || []) {
      const vid = item.snippet?.resourceId?.videoId;
      const title = item.snippet?.title;
      if (!vid || title === "Private video" || title === "Deleted video") continue;
      const thumb =
        item.snippet?.thumbnails?.medium?.url ||
        item.snippet?.thumbnails?.default?.url ||
        `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
      videos.push({ id: vid, title, thumb });
    }
    pageToken = data.nextPageToken || "";
  } while (pageToken);

  return videos;
}

function renderVideoQueue(playlist, videos) {
  if (!videoList) return;
  const watched = getWatchedSet();
  videoList.innerHTML = "";
  if (videoCount) videoCount.textContent = `${videos.length} videos`;

  videos.forEach((vid, idx) => {
    const row = document.createElement("div");
    row.className = "video-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "video-done";
    checkbox.checked = watched.has(vid.id);
    checkbox.title = "Mark as watched";
    checkbox.addEventListener("click", (e) => e.stopPropagation());
    checkbox.addEventListener("change", () => {
      const updated = getWatchedSet();
      if (checkbox.checked) updated.add(vid.id);
      else updated.delete(vid.id);
      saveWatchedSet(updated);
    });

    row.innerHTML = `
      <img src="${vid.thumb}" alt="${vid.title}" loading="lazy" />
      <div class="video-info">
        <span class="video-index">Lesson ${idx + 1}</span>
        <div class="video-title">${vid.title}</div>
      </div>
    `;
    row.appendChild(checkbox);

    row.addEventListener("click", () => {
      playVideo(vid.id, `${playlist.subject} — ${vid.title}`, row);
    });

    videoList.appendChild(row);
  });

  if (videos.length > 0) {
    const firstRow = videoList.querySelector(".video-item");
    playVideo(videos[0].id, `${playlist.subject} — ${videos[0].title}`, firstRow);
  }
}

async function loadPlaylist(playlist, cardEl) {
  document.querySelectorAll(".playlist-card").forEach((btn) => btn.classList.remove("active"));
  cardEl.classList.add("active");
  localStorage.setItem("lastPlaylistId", playlist.id);

  if (videoList) videoList.innerHTML = `<div class="queue-empty">Loading chapters...</div>`;
  if (videoCount) videoCount.textContent = "";

  if (YOUTUBE_API_KEY && YOUTUBE_API_KEY !== "PASTE_YOUR_API_KEY_HERE") {
    try {
      const videos = await fetchAllPlaylistVideos(playlist.id);
      if (videos.length > 0) {
        renderVideoQueue(playlist, videos);
        return;
      }
    } catch {
      // Fall back to playlist embed below
    }
  }

  player.src = `https://www.youtube-nocookie.com/embed/videoseries?list=${playlist.id}&rel=0&iv_load_policy=3`;
  currentTitle.textContent = `${playlist.subject} — ${playlist.title}`;
  if (videoList) {
    videoList.innerHTML = `<div class="queue-empty">Add a valid YouTube API key at the top of script.js to list all chapters.</div>`;
  }
}

// Render buttons
playlists.forEach((playlist, index) => {
  const card = document.createElement("button");
  card.className = "playlist-card";
  card.innerHTML = `
    <span class="subject">${playlist.subject}</span>
    <span class="title">${playlist.title}</span>
  `;
  card.addEventListener("click", () => loadPlaylist(playlist, card));
  playlistList.appendChild(card);

  const savedId = localStorage.getItem("lastPlaylistId");
  if ((savedId && savedId === playlist.id) || (!savedId && index === 0)) {
    loadPlaylist(playlist, card);
  }
});