const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const upload = multer({ dest: 'uploads/' }); // Temp folder for incoming PDFs

app.post('/compress', upload.single('pdf'), (req, res) => {
    if (!req.file) return res.status(400).send('No PDF uploaded.');

    const inputPath = req.file.path;
    const outputPath = `uploads/compressed_${Date.now()}.pdf`;

    // UI se aayi quality ratio (0.1 se 1.0)
    const qualityRatio = parseFloat(req.body.quality) || 0.5;

    // Ghostscript presets
    let pdfSettings = '/printer'; // High quality (less compression)
    if (qualityRatio <= 0.3) pdfSettings = '/screen'; // Extreme compression (Low quality)
    else if (qualityRatio <= 0.6) pdfSettings = '/ebook'; // Medium compression

    // Ghostscript Command (The real magic)
    const gsCommand = `gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=${pdfSettings} -dNOPAUSE -dQUIET -dBATCH -sOutputFile=${outputPath} ${inputPath}`;

    exec(gsCommand, (error) => {
        // Delete original input file to save server space
        fs.unlinkSync(inputPath);

        if (error) {
            console.error(error);
            return res.status(500).send('Compression failed.');
        }

        // Send compressed file back to the App
        res.download(outputPath, 'compressed.pdf', (err) => {
            // Delete compressed file after sending
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 API running on port ${PORT}`));