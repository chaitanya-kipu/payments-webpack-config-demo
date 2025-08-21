import express from 'express';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5173;

// Enable CORS for all origins
app.use(cors());

// Serve static files from dist-webpack directory
app.use(express.static(path.join(__dirname, 'dist-webpack')));

// Handle all routes by serving index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist-webpack', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Webpack build server running at http://localhost:${PORT}`);
  console.log(`📦 Remote entry available at http://localhost:${PORT}/remoteEntry.js`);
  console.log('✅ Ready for module federation testing!');
});
