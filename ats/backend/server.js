codeshare.comconst express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AWS = require('aws-sdk');
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: ['https://your-frontend-domain.com', 'https://your-cloudfront-url.cloudfront.net'],
    credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// AWS S3 config
const s3 = new AWS.S3({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION
});
const S3_BUCKET = process.env.AWS_BUCKET;

const upload = multer({ storage: multer.memoryStorage() });
const csvFilePath = path.join(__dirname, 'data.csv');

if (!fs.existsSync(csvFilePath)) {
    fs.writeFileSync(csvFilePath, 'candidate_name,email,phone,location,position,skills,resume_url,client_name,client_email,client_location,status,date,candidate_notes,tracking_notes\n');
}

app.post('/save', upload.single('resume'), async (req, res) => {
    try {
        const {
            candidate_name,
            email,
            phone,
            location,
            position,
            skills,
            client_name,
            client_email,
            client_location,
            status,
            date,
            candidate_notes,
            tracking_notes
        } = req.body;

        let resume_url = '';
        if (req.file) {
            const s3Params = {
                Bucket: S3_BUCKET,
                Key: `resumes/${Date.now()}_${req.file.originalname}`,
                Body: req.file.buffer,
                ContentType: req.file.mimetype,
                ACL: 'public-read'
            };
            const uploadResult = await s3.upload(s3Params).promise();
            resume_url = uploadResult.Location;
        }

        function esc(val) {
            return (val || '').toString().replace(/,/g, ' ');
        }

        const row = [
            esc(candidate_name),
            esc(email),
            esc(phone),
            esc(location),
            esc(position),
            esc(skills),
            esc(resume_url),
            esc(client_name),
            esc(client_email),
            esc(client_location),
            esc(status),
            esc(date),
            esc(candidate_notes),
            esc(tracking_notes)
        ].join(',') + '\n';

        fs.appendFile(csvFilePath, row, err => {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }
            res.json({ success: true, resume_url });
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});