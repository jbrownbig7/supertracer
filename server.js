
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/health", (req, res) => {
  res.json({ status: "SuperTracer is running!" });
});

io.on("connection", (socket) => {
  console.log("A device connected:", socket.id);

  socket.on("join-share", (shareCode) => {
    if (
      typeof shareCode !== "string" ||
      !/^[a-zA-Z0-9-]{8,80}$/.test(shareCode)
    ) return;

    socket.join(shareCode);
  });

  socket.on("location-update", (data) => {
    if (
      !data ||
      typeof data.shareCode !== "string" ||
      !/^[a-zA-Z0-9-]{8,80}$/.test(data.shareCode) ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) return;

    io.to(data.shareCode).emit("location-update", {
      latitude: data.latitude,
      longitude: data.longitude
    });
  });

  socket.on("stop-sharing", (shareCode) => {
    if (typeof shareCode !== "string") return;
    socket.to(shareCode).emit("sharing-stopped");
  });

  socket.on("disconnect", () => {
    console.log("Device disconnected:", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`SuperTracer running on port ${PORT}`);
});

