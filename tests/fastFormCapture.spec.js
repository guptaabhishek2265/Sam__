const { test } = require('@playwright/test');
const fs = require('fs');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const CONFIG = {
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 30000, // Reduced to 30 seconds
    viewport: { width: 1920, height: 1080 }
};

// Focus on core pages that are most likely to exist
const CORE_PAGES = [
    { name: 'homepage', path: '/', description: 'Homepage' },
    { name: 'login', path: '/login', description: 'Login Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },
    { name: 'about', path: '/about', description: 'About Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' },
    { name: 'features', path: '/features', description: 'Features Page' }
];

async function quickCapture(page, pageInfo) {
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`📸 ${pageInfo.description}`);

    try {
        // Quick navigation with shorter timeout
        await page.goto(`${CONFIG.baseUrl}${pageInfo.path}`, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        // Minimal wait time
        await page.waitForTimeout(1000);

        // Quick screenshot
        await page.screenshot({
            path: screenshotPath,
            fullPage: false, // Only visible area for speed
            clip: { x: 0, y: 0, width: 1920, height: 1080 }
        });

        console.log(`   ✅ Saved: ${screenshotPath}`);
        return { success: true, path: screenshotPath };

    } catch (error) {
        console.log(`   ❌ Failed: ${error.message}`);
        return { success: false, error: error.message };
    }
}

// Shorter timeout for the entire test
test.setTimeout(120000); // 2 minutes total

test('Fast Form Generator Capture', async ({ page }) => {
    console.log('\n⚡ FAST FORM GENERATOR CAPTURE');
    console.log('═'.repeat(40));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`📄 Pages: ${CORE_PAGES.length}`);
    console.log(`⏱️ Quick mode: 30s timeout per page`);

    await page.setViewportSize(CONFIG.viewport);

    const results = [];
    const startTime = Date.now();

    // Capture all pages quickly
    for (let i = 0; i < CORE_PAGES.length; i++) {
        const pageInfo = CORE_PAGES[i];
        console.log(`\n[${i + 1}/${CORE_PAGES.length}] ${pageInfo.name.toUpperCase()}`);

        const result = await quickCapture(page, pageInfo);
        results.push({ ...result, pageInfo });

        // Very short delay
        await page.waitForTimeout(500);
    }

    const endTime = Date.now();
    const totalTime = ((endTime - startTime) / 1000).toFixed(1);

    // Quick summary
    console.log('\n📊 QUICK SUMMARY');
    console.log('═'.repeat(20));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`⚡ Total time: ${totalTime} seconds`);
    console.log(`✅ Successful: ${successful.length}/${CORE_PAGES.length}`);
    console.log(`❌ Failed: ${failed.length}`);

    if (successful.length > 0) {
        console.log('\n✅ CAPTURED:');
        successful.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
        });
    }

    if (failed.length > 0) {
        console.log('\n❌ FAILED:');
        failed.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}: ${result.error}`);
        });
    }

    console.log('\n🎉 FAST CAPTURE COMPLETED!');
    console.log('📂 Screenshots in: baselines/');
});