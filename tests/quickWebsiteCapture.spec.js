const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Your food delivery website - focused on pages that likely exist
const WEBSITE_CONFIG = {
    baseUrl: 'https://food-delievery23.onrender.com',
    timeout: 45000, // 45 seconds timeout
    viewport: { width: 1920, height: 1080 }
};

// Core pages that are most likely to exist on your food delivery site
const CORE_PAGES = [
    { name: 'signin', path: '/signin', description: 'Sign In Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },
    { name: 'homepage', path: '/', description: 'Homepage/Landing Page' },
    { name: 'menu', path: '/menu', description: 'Food Menu Page' },
    { name: 'restaurants', path: '/restaurants', description: 'Restaurants List' },
    { name: 'cart', path: '/cart', description: 'Shopping Cart' },
    { name: 'about', path: '/about', description: 'About Us Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' }
];

async function capturePageQuickly(page, pageInfo, config) {
    const url = `${config.baseUrl}${pageInfo.path}`;
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`📸 ${pageInfo.description}`);
    console.log(`   URL: ${url}`);

    try {
        // Navigate with timeout
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout
        });

        // Quick stabilization
        await page.waitForTimeout(1500);

        // Hide dynamic elements quickly
        await page.addStyleTag({
            content: `
        [class*="time"], [class*="notification"], [class*="popup"], 
        [class*="modal"], [class*="toast"], .live-chat, .chatbot {
          display: none !important;
        }
        *, *::before, *::after {
          animation-duration: 0s !important;
          transition-duration: 0s !important;
        }
      `
        });

        // Take screenshot
        await page.screenshot({
            path: screenshotPath,
            fullPage: true
        });

        console.log(`   ✅ Saved: ${screenshotPath}`);
        return { success: true, path: screenshotPath, url, pageInfo };

    } catch (error) {
        console.log(`   ❌ Failed: ${error.message}`);
        return { success: false, error: error.message, url, pageInfo };
    }
}

// Set a longer timeout for the entire test
test.setTimeout(180000); // 3 minutes

test('Quick capture of core Food Delivery pages', async ({ page }) => {
    console.log('\n🍕 QUICK FOOD DELIVERY WEBSITE CAPTURE');
    console.log('═'.repeat(50));
    console.log(`🌐 Website: ${WEBSITE_CONFIG.baseUrl}`);
    console.log(`📄 Core pages: ${CORE_PAGES.length}`);

    // Set viewport
    await page.setViewportSize(WEBSITE_CONFIG.viewport);

    const results = [];
    let successCount = 0;

    // Capture core pages
    for (let i = 0; i < CORE_PAGES.length; i++) {
        const pageInfo = CORE_PAGES[i];
        console.log(`\n[${i + 1}/${CORE_PAGES.length}] ${pageInfo.name.toUpperCase()}`);

        const result = await capturePageQuickly(page, pageInfo, WEBSITE_CONFIG);
        results.push(result);

        if (result.success) {
            successCount++;
        }

        // Short delay between pages
        await page.waitForTimeout(500);
    }

    // Summary
    console.log('\n📊 CAPTURE SUMMARY');
    console.log('═'.repeat(30));
    console.log(`✅ Successfully captured: ${successCount}/${CORE_PAGES.length}`);
    console.log(`📂 Screenshots saved in: baselines/`);

    if (successCount > 0) {
        console.log('\n🎯 CAPTURED PAGES:');
        results.filter(r => r.success).forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
        });
    }

    const failedPages = results.filter(r => !r.success);
    if (failedPages.length > 0) {
        console.log('\n⚠️ FAILED PAGES:');
        failedPages.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description} - ${result.error}`);
        });
    }

    console.log('\n🎉 QUICK CAPTURE COMPLETED!');
    console.log('🔄 Next: Run monitoring test to detect changes');
    console.log('   Command: npx playwright test tests/foodDeliveryMonitor.spec.js');
});