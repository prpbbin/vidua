(function () {
  var ru = document.documentElement.lang === "ru", up = ru ? "../" : "";
  var form = document.querySelector("form"), field = document.querySelector("input"), says = document.querySelector("output"), leaf = document.getElementById("d");
  new Image().src = up + "style/door-open.png";
  var text = new TextEncoder(), S = crypto.subtle;
  function derive(secret, salt, rounds, bytes) {
    return S.importKey("raw", secret, "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return S.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: rounds }, k, bytes * 8);
    }).then(function (b) { return new Uint8Array(b); });
  }
  async function open(n, word) {
    var r = await fetch(up + "sealed/" + n, { headers: { Range: "bytes=0-47" } });
    if (!r.ok) return null;
    var short = r.status === 206, d = new Uint8Array(await r.arrayBuffer());
    var key = await derive(text.encode(word), d.subarray(0, 16), 300000, 32);
    var probe = new Uint8Array(36); probe.set(key); probe.set(text.encode("mark"), 32);
    var mark = new Uint8Array(await S.digest("SHA-256", probe));
    for (var i = 0; i < 32; i++) if (mark[i] !== d[16 + i]) return null;
    if (short) d = new Uint8Array(await (await fetch(up + "sealed/" + n, { cache: "no-store" })).arrayBuffer());
    var body = d.subarray(48);
    for (var p = 0, c = 0; p < body.length; p += 1048576, c++) {
      var part = body.subarray(p, p + 1048576), pad = await derive(key, text.encode(String(c)), 1, part.length);
      for (var j = 0; j < part.length; j++) part[j] ^= pad[j];
    }
    return body;
  }
  async function known(word) {
    var marks = (await (await fetch(up + "steps.txt")).text()).trim().split(/\s+/), salt = marks.shift();
    var key = await derive(text.encode(word), new Uint8Array(salt.match(/../g).map(function (h) { return parseInt(h, 16); })), 300000, 16);
    return marks.indexOf(Array.from(key, function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("")) >= 0;
  }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var word = field.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    says.textContent = "..."; leaf.src = up + "style/door-closed.png";
    try {
      var doors = ["2", "3", "4", "5", "6", "7"];
      for (var c = 1; c < 13; c++) doors.push("c" + (c < 10 ? "0" : "") + c);
      for (var i = 0; word && i < doors.length; i++) {
        var n = doors[i], z = await open(n, word);
        if (z) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([z], { type: "application/zip" }));
          a.download = n + ".zip"; a.textContent = ru ? "Дверь открывается. Возьми это. Распакуй в rooms/" + n + "/ и открой там ru/index.html" : "The door opens. Take this. Unpack it in rooms/" + n + "/";
          leaf.src = up + "style/door-open.png"; says.textContent = ""; says.appendChild(a); return;
        }
      }
      if (word && await known(word)) { says.textContent = ru ? "Верно. Но это не слово для двери." : "True. But this is not the word for a door."; return; }
    } catch (x) { says.textContent = ru ? "Эту дверь заело. Возьми другую: python3 ru/door.py" : "This door is stuck. Use the other one: python3 door.py"; return; }
    says.textContent = ru ? "Ничего не движется." : "Nothing moves.";
  });
})();
