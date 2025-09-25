const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // React frontend origin
    methods: ["GET", "POST"]
  }
});

// Poll state (in-memory)
let currentQuestion = null;
let responses = {};
let pollActive = false;
let timer = null;

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Teacher starts new poll
  socket.on("startPoll", ({ question, options, duration }) => {
    currentQuestion = { question, options, duration };
    responses = {};
    pollActive = true;

    io.emit("pollStarted", currentQuestion);

    // Auto-end after duration
    clearTimeout(timer);
    timer = setTimeout(() => {
      pollActive = false;
      io.emit("pollEnded", responses);
    }, duration * 1000);
  });

  // Student submits answer
 socket.on("submitAnswer", ({ name, answer }) => {
  if (pollActive && currentQuestion) {
    if (!responses[answer]) responses[answer] = 0; // initialize count
    responses[answer] += 1;

    io.emit("responseUpdate", responses);
  }
});

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

app.get("/", (req, res) => {
  res.send("Polling backend running");
});

server.listen(4000, () => console.log("✅ Backend running on http://localhost:4000"))
