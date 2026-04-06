import express from 'express';
import { chromium } from 'playwright-core';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

app.post('/get-vdocipher-download-url', async (req, res) => {
  const { vdoId } = req.body;

  let browser;

  try {
    browser = await chromium.connectOverCDP(
      `wss://chrome.browserless.io?token=${process.env.BROWSERLESS_TOKEN}`
    );

    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://www.vdocipher.com/dashboard/login');

    await page.fill('input[type="email"]', process.env.VDOCIPHER_EMAIL);
    await page.fill('input[type="password"]', process.env.VDOCIPHER_PASSWORD);

    await Promise.all([
      page.waitForNavigation(),
      page.click('button[type="submit"]')
    ]);

    await page.goto(`https://www.vdocipher.com/dashboard/video/${vdoId}/tab/files`);

    const row = page.locator('text=Original video').locator('xpath=ancestor::*[1]');
    await row.waitFor();

    const [response] = await Promise.all([
      page.waitForResponse(res =>
        res.url().includes(`/api/videos/${vdoId}/files/`)
      ),
      row.locator('button').click()
    ]);

    const json = await response.json();

    await browser.close();

    res.json({
      success: true,
      videoUrl: json.redirect
    });

  } catch (err) {
    if (browser) await browser.close();
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});