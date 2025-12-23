const { test } = require('@playwright/test');
const fs = require('fs');

// Ensure directories exist
if (!fs.existsSync('baselines')) {
    fs.mkdirSync('baselines', { recursive: true });
}

const WEBSITE = 'https://form-generator-ashy.vercel.app';

// Simple page list
const PAGES = [
    { name: 'homepage', path: '/' },
    { name: 'login', path: '/login' },
    { name: 'signup', path: '/signup' }
];

test.setTimeout(60000); // 1 minute total

test('Simple Form Generator Capture', async ({ page }) => {
    console.log('\n🚀 SIMPLE CAPTURE STARTING...');
    console.log(`🌐 Website: ${WEBSITE}`);

    await page.setViewportSize({ width: 1920, height: 1080 });

    let success = 0;

    for (const pageInfo of PAGES) {
        console.log(`\n📸 Capturing: ${pageInfo.name}`);

        try {
            await page.goto(`${WEBSITE}${pageInfo.path}`, { timeout: 20000 });
            await page.waitForTimeout(1000);

            await page.screenshot({
                path: `baselines/${pageInfo.name}.png`,
                fullPage: false
            });

            console.log(`✅ Success: ${pageInfo.name}.png`);
            success++;

        } catch (error) {
            console.log(`❌ Failed: ${pageInfo.name} - ${error.message}`);
        }

        await page.waitForTimeout(500);
    }

    console.log(`\n📊 Results: ${success}/${PAGES.length} pages captured`);
    console.log('🎉 Simple capture completed!');
});