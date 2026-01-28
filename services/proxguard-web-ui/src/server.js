const http = require("http");
const fs = require("fs");

const port = process.env.PORT || 8088;

http.createServer((req, res) => {
    if (req.url === "/") {
        const html = fs.readFileSync(__dirname + "/index.html", "utf8");
        res.writeHead(200, { "Content-Type": "text/html" });
        return res.end(html);
    }
    res.writeHead(404);
    res.end("not found");
}).listen(port, "0.0.0.0", () => console.log("web-ui on", port));
