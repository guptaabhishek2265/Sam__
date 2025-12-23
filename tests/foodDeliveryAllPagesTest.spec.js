const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

const CONFIG = {
    baseUrl: 'https://food-delievery23.onrender.com',
    timeout: 45000, // 45 seconds for food delivery site
    viewport: { width: 1920, height: 1080 },
    threshold: 0.15 // 15% threshold for dynamic food content
};

// ALL FOOD DELIVERY PAGES TO TEST
const FOOD_DELIVERY_PAGES = [
    // Authentication Pages
    { name: 'signin', path: '/signin', description: 'Sign In Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },

    // Main Pages
    { name: 'homepage', path: '/', description: 'Homepage/Landing Page' },
    { name: 'menu', path: '/menu', description: 'Food Menu Page' },
    { name: 'restaurants', path: '/restaurants', description: 'Restaurants List' },

    // User Account Pages (Public View)
    { name: 'profile', path: '/profile', description: 'User Profile Page' },
    { name: 'orders', path: '/orders', description: 'Order History Page' },
    { name: 'cart', path: '/cart', description: 'Shopping Cart Page' },

    // Information Pages
    { name: 'about', path: '/about', description: 'About Us Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' },
    { name: 'help', path: '/help', description: 'Help & Support Page' },
    { name: 'faq', path: '/faq', description: 'FAQ Page' },
    { name: 'terms', path: '/terms', description: 'Terms of Service' },
    { name: 'privacy', path: '/privacy', description: 'Privacy Policy' },

    // Food Delivery Specific Pages
    { name: 'delivery', path: '/delivery', description: 'Delivery Information' },
    { name: 'locations', path: '/locations', description: 'Service Locations' },
    { name: 'offers', path: '/offers', description: 'Offers & Deals' },
    { name: 'coupons', path: '/coupons', description: 'Coupons Page' },
    { name: 'categories', path: '/categories', description: 'Food Categories' },
    { name: 'search', path: '/search', description: 'Search Results' },

    // Additional Pages
    { name: 'checkout', path: '/checkout', description: 'Checkout Page' },
    { name: 'payment', path: '/payment', description: 'Payment Page' },
    { name: 'track', path: '/track', description: 'Order Tracking' },
    { name: 'reviews', path: '/reviews', description: 'Reviews Page' },
    { name: 'favorites', path: '/favorites', description: 'Favorite Items' }
];

async function captureFoodDeliveryPage(page, pageInfo) {
    const url = `${CONFIG.baseUrl}${pageInfo.path}`;
    const currentPath = `current/${pageInfo.name}.png`;

    console.log(`🍕 CAPTURING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        // Wait longer for food delivery sites (they can be slower)
        await page.waitForTimeout(3000);

        // Hide dynamic food delivery elements
        await page.addStyleTag({
            content: `
        /* Hide dynamic food delivery content */
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="delivery-time"], [class*="eta"], [class*="live"],
        [class*="real-time"], [class*="notification"], [class*="alert"],
        [class*="popup"], [class*="modal"], [class*="toast"],
        [class*="price-flash"], [class*="discount-timer"],
        [class*="availability"], [class*="stock"], [class*="limited"],
        .delivery-tracker, .live-updates, .dynamic-pricing,
        .order-timer, .flash-sale, .trending-now,
        .live-chat, .chatbot, .user-activity {
          display: none !important;
        }
        
        /* Disable animations for consistent screenshots */
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
        }
        
        /* Stabilize hover effects */
        *:hover {
          animation: none !important;
          transition: none !important;
        }
      `
        });

        await page.screenshot({
            path: currentPath,
            fullPage: true
        });

        console.log(`✅ Screenshot saved: ${currentPath}`);
        return { success: true, currentPath, url, pageInfo };

    } catch (error) {
        console.log(`❌ Failed to capture: ${error.message}`);
        return { success: false, error: error.message, url, pageInfo };
    }
}

async function compareWithBaseline(currentPath, pageInfo) {
    const baselinePath = `baselines/${pageInfo.name}.png`;
    const diffPath = `diffs/${pageInfo.name}-diff.png`;

    console.log(`🔍 COMPARING: ${pageInfo.name}`);
    console.log(`   Current: ${currentPath}`);
    console.log(`   Baseline: ${baselinePath}`);

    // Check if baseline exists
    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        console.log(`📸 NEW BASELINE created: ${baselinePath}`);
        return {
            status: 'NEW_BASELINE',
            message: 'Baseline created - first time testing this food delivery page',
            diffPixels: 0
        };
    }

    try {
        // Load and compare images
        const baseline = PNG.sync.read(fs.readFileSync(baselinePath));
        const current = PNG.sync.read(fs.readFileSync(currentPath));

        const { width, height } = baseline;
        const diff = new PNG({ width, height });

        const numDiffPixels = pixelmatch(
            baseline.data,
            current.data,
            diff.data,
            width,
            height,
            { threshold: CONFIG.threshold }
        );

        const totalPixels = width * height;
        const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

        if (numDiffPixels === 0) {
            console.log(`✅ NO CHANGES detected`);
            return {
                status: 'NO_CHANGES',
                message: 'Food delivery page looks identical to baseline',
                diffPixels: 0,
                changePercentage: 0
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));

            // Determine severity for food delivery changes
            let severity = 'LOW';
            let impact = 'Minor visual changes';

            if (changePercentage > 10) {
                severity = 'HIGH';
                impact = 'Major changes - could affect user ordering experience';
            } else if (changePercentage > 3) {
                severity = 'MEDIUM';
                impact = 'Moderate changes - may impact food browsing/ordering';
            }

            console.log(`❌ CHANGES DETECTED: ${numDiffPixels.toLocaleString()} pixels (${changePercentage}%)`);
            console.log(`🚨 Severity: ${severity} - ${impact}`);
            console.log(`🖼️ Diff saved: ${diffPath}`);

            return {
                status: 'CHANGES_DETECTED',
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}%)`,
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
                severity,
                impact,
                diffPath
            };
        }

    } catch (error) {
        console.log(`❌ Comparison failed: ${error.message}`);
        return {
            status: 'ERROR',
            message: `Comparison failed: ${error.message}`,
            diffPixels: 0
        };
    }
}

test.setTimeout(900000); // 15 minutes for all food delivery pages

test('Food Delivery Website - ALL PAGES Visual Regression Test', async ({ page }) => {
    console.log('\n🍕 FOOD DELIVERY WEBSITE - COMPREHENSIVE VISUAL REGRESSION TEST');
    console.log('═'.repeat(70));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`📄 Total pages to test: ${FOOD_DELIVERY_PAGES.length}`);
    console.log(`🎯 Threshold: ${CONFIG.threshold * 100}% (optimized for food delivery)`);
    console.log(`⏱️ Timeout per page: ${CONFIG.timeout / 1000} seconds`);
    console.log(`📐 Viewport: ${CONFIG.viewport.width}x${CONFIG.viewport.height}`);

    await page.setViewportSize(CONFIG.viewport);

    const results = [];
    let successCount = 0;
    let failureCount = 0;

    // Test each food delivery page
    for (let i = 0; i < FOOD_DELIVERY_PAGES.length; i++) {
        const pageInfo = FOOD_DELIVERY_PAGES[i];
        console.log(`\n[${i + 1}/${FOOD_DELIVERY_PAGES.length}] TESTING: ${pageInfo.name.toUpperCase()}`);
        console.log('─'.repeat(60));

        // Step 1: Capture screenshot
        const captureResult = await captureFoodDeliveryPage(page, pageInfo);

        if (!captureResult.success) {
            results.push({
                pageInfo,
                url: captureResult.url,
                status: 'CAPTURE_FAILED',
                message: captureResult.error
            });
            failureCount++;
            continue;
        }

        // Step 2: Compare with baseline
        const comparisonResult = await compareWithBaseline(captureResult.currentPath, pageInfo);

        results.push({
            pageInfo,
            url: captureResult.url,
            ...comparisonResult
        });

        successCount++;

        // Delay between pages to be respectful to the food delivery server
        await page.waitForTimeout(2000);
    }

    // Generate comprehensive food delivery report
    console.log('\n📊 FOOD DELIVERY WEBSITE - VISUAL REGRESSION REPORT');
    console.log('═'.repeat(70));

    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const noChanges = results.filter(r => r.status === 'NO_CHANGES');
    const changesDetected = results.filter(r => r.status === 'CHANGES_DETECTED');
    const errors = results.filter(r => r.status === 'ERROR');
    const captureFailed = results.filter(r => r.status === 'CAPTURE_FAILED');

    console.log(`📈 FOOD DELIVERY TESTING STATISTICS:`);
    console.log(`   • Total pages tested: ${FOOD_DELIVERY_PAGES.length}`);
    console.log(`   • Successfully processed: ${successCount}`);
    console.log(`   • Failed to capture: ${failureCount}`);
    console.log(`   • New baselines created: ${newBaselines.length}`);
    console.log(`   • Pages with no changes: ${noChanges.length}`);
    console.log(`   • Pages with changes: ${changesDetected.length}`);
    console.log(`   • Comparison errors: ${errors.length}`);

    if (newBaselines.length > 0) {
        console.log('\n🆕 NEW FOOD DELIVERY BASELINES CREATED:');
        newBaselines.forEach((result, index) => {
            console.log(`   ${index + 1}. 🍕 ${result.pageInfo.description}`);
            console.log(`      📂 Baseline: baselines/${result.pageInfo.name}.png`);
        });
    }

    if (noChanges.length > 0) {
        console.log('\n✅ FOOD DELIVERY PAGES WITH NO VISUAL CHANGES:');
        noChanges.forEach((result, index) => {
            console.log(`   ${index + 1}. 🍕 ${result.pageInfo.description}`);
        });
    }

    if (changesDetected.length > 0) {
        console.log('\n❌ FOOD DELIVERY PAGES WITH VISUAL CHANGES:');
        changesDetected.forEach((result, index) => {
            console.log(`   ${index + 1}. 🍕 ${result.pageInfo.description.toUpperCase()}`);
            console.log(`      🔗 URL: ${result.url}`);
            console.log(`      📊 Changes: ${result.message}`);
            console.log(`      🚨 Severity: ${result.severity}`);
            console.log(`      💡 Impact: ${result.impact}`);
            console.log(`      📂 Current: current/${result.pageInfo.name}.png`);
            console.log(`      📂 Baseline: baselines/${result.pageInfo.name}.png`);
            console.log(`      📂 Diff: ${result.diffPath}`);

            // Food delivery specific recommendations
            if (result.pageInfo.name === 'menu') {
                console.log(`      🍽️ Menu changes - check for price updates, new items, availability`);
            } else if (result.pageInfo.name === 'cart') {
                console.log(`      🛒 Cart changes - verify checkout flow and pricing`);
            } else if (result.pageInfo.name === 'restaurants') {
                console.log(`      🏪 Restaurant list changes - check for new restaurants or updates`);
            } else if (result.pageInfo.name === 'offers') {
                console.log(`      🎁 Offers changes - verify promotional content and discounts`);
            }
        });

        console.log('\n🔍 RECOMMENDED ACTIONS FOR FOOD DELIVERY WEBSITE:');
        console.log('1. 🖼️ Open diff images to see exactly what changed');
        console.log('2. 🌐 Visit your food delivery website to verify current state');
        console.log('3. 🧪 Test critical user flows (ordering, payment, delivery tracking)');
        console.log('4. 💰 Verify menu pricing accuracy and item availability');
        console.log('5. 🏪 Check restaurant information and delivery areas');
        console.log('6. 🎁 Validate promotional offers and discount codes');
        console.log('7. ✅ If changes are intentional, delete baselines to create new ones');
        console.log('8. 🐛 If changes are bugs, fix them and run test again');
    }

    if (captureFailed.length > 0) {
        console.log('\n💥 FOOD DELIVERY PAGES THAT FAILED TO CAPTURE:');
        captureFailed.forEach((result, index) => {
            console.log(`   ${index + 1}. 🍕 ${result.pageInfo.description}`);
            console.log(`      🔗 URL: ${result.url}`);
            console.log(`      ❌ Error: ${result.message}`);
        });
    }

    // Calculate total impact
    const totalPixelsChanged = changesDetected.reduce((sum, result) => sum + (result.diffPixels || 0), 0);
    const highSeverityChanges = changesDetected.filter(r => r.severity === 'HIGH').length;
    const mediumSeverityChanges = changesDetected.filter(r => r.severity === 'MEDIUM').length;

    console.log('\n📊 FOOD DELIVERY IMPACT ANALYSIS:');
    console.log(`   • Total pixels changed: ${totalPixelsChanged.toLocaleString()}`);
    console.log(`   • High severity changes: ${highSeverityChanges}`);
    console.log(`   • Medium severity changes: ${mediumSeverityChanges}`);
    console.log(`   • Pages requiring attention: ${changesDetected.length + captureFailed.length + errors.length}`);
    console.log(`   • Success rate: ${((successCount / FOOD_DELIVERY_PAGES.length) * 100).toFixed(1)}%`);

    // Save detailed food delivery report
    const reportData = {
        testDate: new Date().toISOString(),
        website: CONFIG.baseUrl,
        websiteType: 'Food Delivery',
        totalPages: FOOD_DELIVERY_PAGES.length,
        results: results,
        summary: {
            successCount,
            failureCount,
            newBaselines: newBaselines.length,
            noChanges: noChanges.length,
            changesDetected: changesDetected.length,
            errors: errors.length,
            totalPixelsChanged,
            highSeverityChanges,
            mediumSeverityChanges
        }
    };

    fs.writeFileSync('reports/food-delivery-visual-report.json', JSON.stringify(reportData, null, 2));

    console.log('\n🎉 FOOD DELIVERY VISUAL REGRESSION TEST COMPLETED!');
    console.log('═'.repeat(60));
    console.log('📂 Screenshots: current/ and baselines/');
    console.log('📂 Diff images: diffs/');
    console.log('📄 Detailed report: reports/food-delivery-visual-report.json');

    if (changesDetected.length === 0 && captureFailed.length === 0 && errors.length === 0) {
        console.log('\n🎊 EXCELLENT! No visual regressions detected on your food delivery website!');
        console.log('🍕 Your food delivery platform is visually stable across all pages!');
    } else {
        console.log(`\n⚠️ ATTENTION NEEDED: ${changesDetected.length + captureFailed.length + errors.length} pages require review`);
        console.log('🍕 Please review the changes to ensure optimal food ordering experience!');
    }
});