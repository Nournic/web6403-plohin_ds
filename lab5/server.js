"use strict";

const http = require("node:http");
const path = require("node:path");
const express = require("express");
const mockJsonServer = require("mock-json-server");

const host = "127.0.0.1";
const sitePort = Number(process.env.PORT) || 3000;
const mockPort = Number(process.env.MOCK_PORT) || 8000;
const site = express();

function forwardToMock(req, res) {
  const upstream = http.request({
    hostname: host,
    port: mockPort,
    method: req.method,
    path: req.path,
    headers: { "Content-Type": req.get("Content-Type") || "application/json" }
  }, (reply) => {
    res.status(reply.statusCode);
    res.set("Content-Type", reply.headers["content-type"] || "application/json");
    res.set("Cache-Control", "no-store");
    reply.on("error", () => res.destroy());
    reply.pipe(res);
  });

  upstream.setTimeout(5000, () => upstream.destroy(new Error("Время ожидания API истекло")));
  upstream.on("error", () => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.status(502).json({ error: "API недоступен" });
  });
  res.on("close", () => {
    if (!res.writableFinished) upstream.destroy();
  });
  req.pipe(upstream);
}

site.get("/api/skills", forwardToMock);
site.post("/api/contact", forwardToMock);

site.use("/img", express.static(path.join(__dirname, "img")));
site.get([
  "/", "/index.html", "/projects.html", "/skills.html", "/about.html", "/contact.html",
  "/style.css", "/scene.css", "/contact.js", "/skills.js"
], (req, res) => {
  const filename = req.path === "/" ? "index.html" : req.path.slice(1);
  res.sendFile(filename, { root: __dirname });
});

const mock = mockJsonServer(path.join(__dirname, "data.json"), mockPort, host);
mock.start().then(() => {
  site.listen(sitePort, host, () => {
    console.log(`Лабораторная №5 доступна по адресу http://${host}:${sitePort}`);
  });
});
