const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Serve static frontend assets (HTML, CSS, JS)
app.use(express.static(PUBLIC_DIR));

// Fallback route to serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Tic-Tac-Toe server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
