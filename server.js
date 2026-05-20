const express = require('express');
const sgMail = require('@sendgrid/mail');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/submit', async (req, res) => {
  const { pitcherName, coachName, rating, feedback } = req.body;

  if (!pitcherName || !coachName || !rating || !feedback) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const ratingNum = parseInt(rating, 10);
  if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 10) {
    return res.status(400).json({ error: 'Rating must be a number between 1 and 10.' });
  }

  const msg = {
    to: process.env.RECIPIENT_EMAIL,
    from: process.env.SENDER_EMAIL,
    subject: `New Pitching Feedback: ${pitcherName} (${new Date().toLocaleDateString()})`,
    text: [
      `New pitching coach feedback submitted`,
      ``,
      `Pitcher:  ${pitcherName}`,
      `Coach:    ${coachName}`,
      `Rating:   ${ratingNum}/10`,
      ``,
      `Feedback:`,
      feedback,
    ].join('\n'),
    html: `
      <h2>New Pitching Coach Feedback</h2>
      <table style="border-collapse:collapse;font-family:sans-serif;">
        <tr><td style="padding:6px 12px;font-weight:bold;">Pitcher</td><td style="padding:6px 12px;">${escapeHtml(pitcherName)}</td></tr>
        <tr><td style="padding:6px 12px;font-weight:bold;">Coach</td><td style="padding:6px 12px;">${escapeHtml(coachName)}</td></tr>
        <tr><td style="padding:6px 12px;font-weight:bold;">Rating</td><td style="padding:6px 12px;">${ratingNum}/10</td></tr>
      </table>
      <h3 style="font-family:sans-serif;margin-top:20px;">Feedback</h3>
      <p style="font-family:sans-serif;white-space:pre-wrap;">${escapeHtml(feedback)}</p>
    `,
  };

  try {
    await sgMail.send(msg);
    res.json({ success: true });
  } catch (err) {
    console.error('SendGrid error:', err.response?.body || err.message);
    res.status(500).json({ error: 'Failed to send email. Please try again.' });
  }
});

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
