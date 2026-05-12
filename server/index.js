const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, "../client")));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const { handleSocket } = require("./socketHandler");

io.on("connection", (socket) => {
  console.log(`✅ Client connected: ${socket.id}`);
  handleSocket(io, socket);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../client/index.html"));
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🐉 Dragonwood Online đang chạy tại: http://localhost:${PORT}`);
});