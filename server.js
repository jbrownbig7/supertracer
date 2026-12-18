

const express = require("express");
const http = require("http");
const crypto = require("crypto");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const sessions = new Map();

app.use(express.json());
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/health", (req, res) => {
  res.json({ status: "SuperTracer is running!" });
});

app.post("/api/sessions", (req, res) => {
  const shareCode = crypto.randomBytes(24).toString("hex");
  const ownerToken = crypto.randomBytes(32).toString("hex");

  sessions.set(shareCode, {
    ownerToken,
    active: false
  });

  res.json({ shareCode, ownerToken });
});

io.on("connection", (socket) => {

  socket.on("viewer-join", (shareCode) => {
    const session = sessions.get(shareCode);

    if (!session || !session.active) {
      socket.emit("sharing-stopped");
      return;
    }

    socket.join(shareCode);
  });

  socket.on("owner-start", (data) => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = true;
  });

  socket.on("location-update", (data) => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (
      !session ||
      !session.active ||
      session.ownerToken !== data.ownerToken ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) return;

    socket.to(data.shareCode).emit("location-update", {
      latitude: data.latitude,
      longitude: data.longitude
    });
  });

  socket.on("stop-sharing", (data) => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = false;
    io.to(data.shareCode).emit("sharing-stopped");
  });

});

server.listen(PORT, () => {
  console.log(`SuperTracer running on port ${PORT}`);
});
