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

// Your food delivery website configuration
const WEBSITE_CONFIG = {
    baseUrl: 'https://food-delievery23.onrender.com',
    timeout: 60000, // 60 seconds timeout
    viewport: { width: 1920, height: 1080 }
};

// Comprehensive list of pages to test
const ALL_PAGES = [
    // Authentication pages
    { name: 'signin', path: '/signin', description: 'Sign In Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },

    // Main pages
    { name: 'homepage', path: '/', description: 'Homepage/Landing Page' },
    { name: 'menu', path: '/menu', description: 'Food Menu Page' },
    { name: 'restaurants', path: '/restaurants', description: 'Restaurants List' },

    // User account pages
    { name: 'profile', path: '/profile', description: 'User Profile' },
    { name: 'orders', path: '/orders', description: 'Order History' },
    { name: 'cart', path: '/cart', description: 'Shopping Cart' },
    { name: 'checkout', path: '/checkout', description: 'Checkout Page' },

    // Information pages
    { name: 'about', path: '/about', description: 'About Us Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' },
    { name: 'help', path: '/help', description: 'Help/Support Page' },
    { name: 'faq', path: '/faq', description: 'FAQ Page' },
    { name: 'terms', path: '/terms', description: 'Terms of Service' },
    { name: 'privacy', path: '/privacy', description: 'Privacy Policy' },

    // Food delivery specific pages
    { name: 'delivery', path: '/delivery', description: 'Delivery Information' },
    { name: 'locations', path: '/locations', description: 'Service Locations' },
    { name: 'offers', path: '/offers', description: 'Offers & Deals' },
    { name: 'coupons', path: '/coupons', description: 'Coupons Page' },

    // Dashboard/Admin (if accessible)
    { name: 'dashboard', path: '/dashboard', description: 'User Dashboard' },
    { name: 'settings', path: '/settings', description: 'Account Settings' },

    // Additional common pages
    { name: 'search', path: '/search', description: 'Search Results' },
    { name: 'categories', path: '/categories', description: 'Food Categories' },
    { name: 'favorites', path: '/favorites', description: 'Favorite Items' },
    { name: 'reviews', path: '/reviews', description: 'Reviews Page' }
];

async function capturePageScreenshot(page, pageInfo, config) {
    const url = `${config.baseUrl}${pageInfo.path}`;
    const screenshotPath = `baselines/${pageInfo.name}.png`;

    console.log(`\n📸 CAPTURING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        // Navigate with extended timeout
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: config.timeout
        });

        // Wait for page to stabilize (reduced timeout)
        await page.waitForTimeout(2000);

        // Hide dynamic elements that change frequently
        await page.addStyleTag({
            content: `
        /* Hide dynamic content */
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="notification"], [class*="alert"], [class*="popup"],
        [class*="modal"], [class*="toast"], [class*="banner"],
        .live-chat, .chatbot, .delivery-tracker, .live-updates,
        .dynamic-pricing, .availability-status, .order-timer {
          display: none !important;
        }
        
        /* Disable animations */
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

        console.log(`✅ SUCCESS: Screenshot saved to ${screenshotPath}`);
        return {
            success: true,
            path: screenshotPath,
            url: url,
            pageInfo: pageInfo
        };

    } catch (error) {
        console.log(`❌ FAILED: ${error.message}`);
        return {
            success: false,
            error: error.message,
            url: url,
            pageInfo: pageInfo
        };
    }
}

test.setTimeout(300000); // 5 minutes timeout for the entire test

test('Capture ALL pages of Food Delivery Website', async ({ page }) => {
    console.log('\n🍕 COMPREHENSIVE FOOD DELIVERY WEBSITE CAPTURE');
    console.log('═'.repeat(70));
    console.log(`🌐 Website: ${WEBSITE_CONFIG.baseUrl}`);
    console.log(`📄 Total pages to capture: ${ALL_PAGES.length}`);
    console.log(`⏱️ Timeout per page: ${WEBSITE_CONFIG.timeout / 1000} seconds`);
    console.log(`📐 Viewport: ${WEBSITE_CONFIG.viewport.width}x${WEBSITE_CONFIG.viewport.height}`);

    // Set consistent viewport
    await page.setViewportSize(WEBSITE_CONFIG.viewport);

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    // Capture each page
    for (let i = 0; i < ALL_PAGES.length; i++) {
        const pageInfo = ALL_PAGES[i];
        console.log(`\n[${i + 1}/${ALL_PAGES.length}] Processing: ${pageInfo.name}`);

        const result = await capturePageScreenshot(page, pageInfo, WEBSITE_CONFIG);
        results.push(result);

        if (result.success) {
            successCount++;
        } else {
            failureCount++;
        }

        // Small delay between pages to be respectful (reduced delay)
        if (i < ALL_PAGES.length - 1) { // Don't wait after the last page
            await page.waitForTimeout(500);
        }
    }

    // Generate comprehensive report
    console.log('\n📊 WEBSITE CAPTURE SUMMARY');
    console.log('═'.repeat(70));
    console.log(`📈 STATISTICS:`);
    console.log(`   • Total pages processed: ${ALL_PAGES.length}`);
    console.log(`   • Successfully captured: ${successCount}`);
    console.log(`   • Failed to capture: ${failureCount}`);
    console.log(`   • Success rate: ${((successCount / ALL_PAGES.length) * 100).toFixed(1)}%`);

    if (successCount > 0) {
        console.log('\n✅ SUCCESSFULLY CAPTURED PAGES:');
        console.log('─'.repeat(50));
        results.filter(r => r.success).forEach((result, index) => {
            console.log(`${index + 1}. ${result.pageInfo.description}`);
            console.log(`   📂 File: ${result.path}`);
            console.log(`   🔗 URL: ${result.url}`);
        });
    }

    if (failureCount > 0) {
        console.log('\n❌ FAILED TO CAPTURE:');
        console.log('─'.repeat(30));
        results.filter(r => !r.success).forEach((result, index) => {
            console.log(`${index + 1}. ${result.pageInfo.description}`);
            console.log(`   🔗 URL: ${result.url}`);
            console.log(`   ❌ Error: ${result.error}`);
        });
    }

    // Create a summary file
    const summaryData = {
        website: WEBSITE_CONFIG.baseUrl,
        captureDate: new Date().toISOString(),
        totalPages: ALL_PAGES.length,
        successfulCaptures: successCount,
        failedCaptures: failureCount,
        successRate: ((successCount / ALL_PAGES.length) * 100).toFixed(1) + '%',
        results: results
    };

    fs.writeFileSync('reports/capture-summary.json', JSON.stringify(summaryData, null, 2));
    console.log('\n📄 Detailed report saved: reports/capture-summary.json');

    console.log('\n🎉 WEBSITE CAPTURE COMPLETED!');
    console.log('═'.repeat(40));
    console.log('🔄 Next steps:');
    console.log('1. Check the baselines/ folder for all captured screenshots');
    console.log('2. Make changes to your website');
    console.log('3. Run the monitoring test to detect changes');
    console.log('4. Use: npx playwright test tests/foodDeliveryMonitor.spec.js');
});