const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Load your website configuration
const websiteConfig = require('../website-config.js');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

async function monitorPage(page, pageInfo, config) {
    const url = `${config.baseUrl}${pageInfo.path}`;
    const currentPath = `current/${pageInfo.name}.png`;
    const baselinePath = `baselines/${pageInfo.name}.png`;
    const diffPath = `diffs/${pageInfo.name}-diff.png`;

    console.log(`\n📄 MONITORING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        // Navigate to page
        await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: config.timeout
        });

        // Hide dynamic elements
        if (config.hideSelectors && config.hideSelectors.length > 0) {
            await page.addStyleTag({
                content: `
          ${config.hideSelectors.join(', ')} {
            display: none !important;
          }
          *, *::before, *::after {
            animation-duration: 0s !important;
            transition-duration: 0s !important;
          }
        `
            });
        }

        await page.waitForTimeout(2000);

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

            console.log(`❌ CHANGES DETECTED: ${numDiffPixels.toLocaleString()} pixels (${changePercentage}%)`);
            console.log(`🖼️ Diff saved: ${diffPath}`);

            return {
                status: 'CHANGES_DETECTED',
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}%)`,
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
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

test('Monitor my website for visual changes', async ({ page }) => {
    console.log('\n🚀 WEBSITE VISUAL MONITORING');
    console.log('═'.repeat(50));
    console.log(`🌐 Website: ${websiteConfig.baseUrl}`);
    console.log(`📄 Pages: ${websiteConfig.pages.length}`);
    console.log(`🎯 Threshold: ${websiteConfig.threshold * 100}%`);

    // Set viewport
    await page.setViewportSize(websiteConfig.viewport);

    const results = [];

    // Monitor each page
    for (const pageInfo of websiteConfig.pages) {
        const result = await monitorPage(page, pageInfo, websiteConfig);
        results.push(result);

        // Small delay between pages
        await page.waitForTimeout(1000);
    }

    // Generate summary report
    console.log('\n📊 MONITORING SUMMARY');
    console.log('═'.repeat(50));

    const changedPages = results.filter(r => r.status === 'CHANGES_DETECTED');
    const unchangedPages = results.filter(r => r.status === 'NO_CHANGES');
    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const errors = results.filter(r => r.status === 'ERROR');

    console.log(`📈 STATISTICS:`);
    console.log(`   • Total pages: ${results.length}`);
    console.log(`   • Changed pages: ${changedPages.length}`);
    console.log(`   • Unchanged pages: ${unchangedPages.length}`);
    console.log(`   • New baselines: ${newBaselines.length}`);
    console.log(`   • Errors: ${errors.length}`);

    if (changedPages.length > 0) {
        console.log('\n🚨 PAGES WITH CHANGES:');
        changedPages.forEach((result, index) => {
            console.log(`\n${index + 1}. ${result.pageInfo.description.toUpperCase()}`);
            console.log(`   📂 File: ${result.pageInfo.name}`);
            console.log(`   🔗 URL: ${result.url}`);
            console.log(`   📊 Changes: ${result.message}`);
            console.log(`   🖼️ Diff: ${result.diffPath}`);
            console.log(`   💡 Action: Check if changes are intentional`);
        });

        console.log('\n🔍 HOW TO REVIEW CHANGES:');
        console.log('1. Open the diff images to see what changed');
        console.log('2. Visit your website to verify current state');
        console.log('3. If changes are intentional, delete baseline to create new one');
        console.log('4. If changes are bugs, fix them and run test again');
    } else if (newBaselines.length === results.length) {
        console.log('\n🆕 FIRST TIME SETUP COMPLETE!');
        console.log('All baselines have been created. Run the test again after making changes to detect differences.');
    } else {
        console.log('\n✅ ALL GOOD! No visual changes detected on your website.');
    }

    console.log('\n🏁 Website monitoring completed!');
});