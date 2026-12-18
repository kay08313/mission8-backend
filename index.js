const express = require("express");
const path = require("path");
const app = express();
app.use(express.json());

const port = 3000

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(port, () => {
  console.log(`App is listening on port ${port}`);
});
