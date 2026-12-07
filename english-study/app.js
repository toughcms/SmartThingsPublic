(function () {
  var list = window.SENTENCES || [];
  var DAY = 86400000;
  var offset = 0; // 오늘 기준 며칠 이동했는지

  function dayNumber(d) {
    // 현지 시각 기준 날짜 번호 (자정에 바뀜)
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY);
  }

  function $(id) { return document.getElementById(id); }

  function render() {
    var date = new Date(Date.now() + offset * DAY);
    var n = list.length;
    var item = list[((dayNumber(date) % n) + n) % n];

    $("date").textContent = date.toLocaleDateString("ko-KR", {
      year: "numeric", month: "long", day: "numeric", weekday: "short"
    });
    $("en").textContent = item.en;
    $("ko").textContent = item.ko;
    $("note").textContent = item.note || "";
    $("exen").textContent = item.example ? item.example.en : "";
    $("exko").textContent = item.example ? item.example.ko : "";

    $("answer").classList.add("hidden");
    $("toggle").textContent = "뜻 보기";
    $("today").style.visibility = offset === 0 ? "hidden" : "visible";
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) { alert("이 브라우저는 음성 듣기를 지원하지 않아요."); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  $("toggle").onclick = function () {
    var hidden = $("answer").classList.toggle("hidden");
    this.textContent = hidden ? "뜻 보기" : "뜻 숨기기";
  };
  $("speak").onclick = function () { speak($("en").textContent); };
  $("prev").onclick = function () { offset--; render(); };
  $("next").onclick = function () { offset++; render(); };
  $("today").onclick = function () { offset = 0; render(); };

  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    if (e.key === "ArrowLeft") $("prev").click();
    else if (e.key === "ArrowRight") $("next").click();
    else if (e.key === " ") { e.preventDefault(); $("toggle").click(); }
  });

  if (list.length) render();
  else $("en").textContent = "sentences.js에 문장이 없습니다.";
})();
