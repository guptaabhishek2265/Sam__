const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Load your food delivery website configuration
const websiteConfig = require('../website-config.js');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

async function monitorFoodDeliveryPage(page, pageInfo, config) {
    const url = `${config.baseUrl}${pageInfo.path}`;
    const currentPath = `current/${pageInfo.name}.png`;
    const baselinePath = `baselines/${pageInfo.name}.png`;
    const diffPath = `diffs/${pageInfo.name}-diff.png`;

    console.log(`\n🍕 MONITORING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        // Navigate to page with extended timeout for food delivery sites
        await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: config.timeout
        });

        // Special handling for food delivery sites
        await page.addStyleTag({
            content: `
        /* Hide dynamic food delivery elements */
        ${config.hideSelectors.join(', ')} {
          display: none !important;
        }
        
        /* Hide common food delivery dynamic elements */
        .price-flash, .discount-timer, .delivery-eta,
        .live-tracking, .order-status, .real-time-updates,
        .dynamic-menu-price, .availability-badge,
        .promotion-banner, .flash-sale, .limited-time {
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

        // Wait for content to stabilize (important for food delivery sites)
        await page.waitForTimeout(3000);

        // Take screenshot
        await page.screenshot({
            path: currentPath,
            fullPage: true
        });

        console.log(`✅ Screenshot captured: ${currentPath}`);

        // Compare with baseline
        if (!fs.existsSync(baselinePath)) {
            fs.copyFileSync(currentPath, baselinePath);
            console.log(`📸 NEW BASELINE created: ${baselinePath}`);
            return {
                status: 'NEW_BASELINE',
                message: 'First time monitoring - baseline created',
                pageInfo,
                url
            };
        }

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
            { threshold: config.threshold }
        );

        if (numDiffPixels === 0) {
            console.log(`✅ NO CHANGES detected`);
            return {
                status: 'NO_CHANGES',
                message: 'Page looks identical to baseline',
                diffPixels: 0,
                pageInfo,
                url
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));
            const totalPixels = width * height;
            const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

            // Determine severity for food delivery changes
            let severity = 'LOW';
            let impact = 'Minor visual changes';

            if (changePercentage > 10) {
                severity = 'HIGH';
                impact = 'Major layout or content changes';
            } else if (changePercentage > 3) {
                severity = 'MEDIUM';
                impact = 'Moderate changes - could affect user experience';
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
                diffPath,
                pageInfo,
                url
            };
        }

    } catch (error) {
        console.log(`❌ ERROR: ${error.message}`);
        return {
            status: 'ERROR',
            message: error.message,
            pageInfo,
            url
        };
    }
}

test.setTimeout(120000); // 2 minutes timeout for the entire test

test('Monitor Food Delivery Website for Visual Changes', async ({ page }) => {
    console.log('\n🍕 FOOD DELIVERY WEBSITE MONITORING');
    console.log('═'.repeat(60));
    console.log(`🌐 Website: ${websiteConfig.baseUrl}`);
    console.log(`📄 Pages to monitor: ${websiteConfig.pages.length}`);
    console.log(`🎯 Sensitivity: ${websiteConfig.threshold * 100}% threshold`);
    console.log(`⏱️ Timeout: ${websiteConfig.timeout / 1000} seconds`);

    // Set viewport for consistent screenshots
    await page.setViewportSize(websiteConfig.viewport);

    const results = [];

    // Monitor each page of your food delivery website
    for (const pageInfo of websiteConfig.pages) {
        const result = await monitorFoodDeliveryPage(page, pageInfo, websiteConfig);
        results.push(result);

        // Delay between pages to be respectful to your server
        await page.waitForTimeout(2000);
    }

    // Generate comprehensive report
    console.log('\n📊 FOOD DELIVERY WEBSITE MONITORING SUMMARY');
    console.log('═'.repeat(60));

    const changedPages = results.filter(r => r.status === 'CHANGES_DETECTED');
    const unchangedPages = results.filter(r => r.status === 'NO_CHANGES');
    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const errors = results.filter(r => r.status === 'ERROR');

    console.log(`📈 MONITORING STATISTICS:`);
    console.log(`   • Total pages monitored: ${results.length}`);
    console.log(`   • Pages with changes: ${changedPages.length}`);
    console.log(`   • Unchanged pages: ${unchangedPages.length}`);
    console.log(`   • New baselines created: ${newBaselines.length}`);
    console.log(`   • Errors encountered: ${errors.length}`);

    if (changedPages.length > 0) {
        console.log('\n🚨 FOOD DELIVERY PAGES WITH VISUAL CHANGES:');
        console.log('─'.repeat(50));

        changedPages.forEach((result, index) => {
            console.log(`\n${index + 1}. ${result.pageInfo.description.toUpperCase()}`);
            console.log(`   📂 Page: ${result.pageInfo.name}`);
            console.log(`   🔗 URL: ${result.url}`);
            console.log(`   📊 Changes: ${result.message}`);
            console.log(`   🚨 Severity: ${result.severity}`);
            console.log(`   💡 Impact: ${result.impact}`);
            console.log(`   🖼️ Diff image: ${result.diffPath}`);

            // Specific recommendations for food delivery sites
            if (result.pageInfo.name === 'menu') {
                console.log(`   🍽️ Menu changes detected - check for price updates, new items, or availability changes`);
            } else if (result.pageInfo.name === 'cart') {
                console.log(`   🛒 Cart changes detected - verify checkout flow and pricing display`);
            } else if (result.pageInfo.name === 'signin' || result.pageInfo.name === 'signup') {
                console.log(`   👤 Authentication changes detected - test login/signup functionality`);
            }
        });

        console.log('\n🔍 RECOMMENDED ACTIONS FOR FOOD DELIVERY SITE:');
        console.log('1. 🖼️ Open diff images to see exactly what changed');
        console.log('2. 🌐 Visit your website to verify current state');
        console.log('3. 🧪 Test critical user flows (order placement, payment, etc.)');
        console.log('4. 💰 Verify pricing accuracy and menu availability');
        console.log('5. 📱 Check mobile responsiveness if changes affect layout');
        console.log('6. ✅ If changes are intentional, delete baselines to create new ones');
        console.log('7. 🐛 If changes are bugs, fix them and run monitoring again');

    } else if (newBaselines.length === results.length) {
        console.log('\n🆕 FOOD DELIVERY WEBSITE BASELINE SETUP COMPLETE!');
        console.log('─'.repeat(50));
        console.log('✅ All page baselines have been created for your food delivery website');
        console.log('🔄 Run this test again after making changes to detect visual differences');
        console.log('💡 Recommended: Run this test after each deployment to catch visual regressions');

    } else {
        console.log('\n✅ FOOD DELIVERY WEBSITE STATUS: ALL GOOD!');
        console.log('─'.repeat(40));
        console.log('🎉 No visual changes detected on your food delivery website');
        console.log('🛡️ Your website UI is stable and consistent');
    }

    if (errors.length > 0) {
        console.log('\n⚠️ PAGES WITH ERRORS:');
        errors.forEach(result => {
            console.log(`   • ${result.pageInfo.description}: ${result.message}`);
        });
    }

    console.log('\n🏁 Food delivery website monitoring completed!');
    console.log(`📅 Next recommended run: After your next deployment`);
});