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
    baseUrl: 'https://form-generator-ashy.vercel.app',
    timeout: 30000,
    viewport: { width: 1920, height: 1080 },
    threshold: 0.1
};

// ALL PAGES TO TEST
const ALL_PAGES = [
    { name: 'homepage', path: '/', description: 'Homepage' },
    { name: 'login', path: '/login', description: 'Login Page' },
    { name: 'signup', path: '/signup', description: 'Sign Up Page' },
    { name: 'about', path: '/about', description: 'About Page' },
    { name: 'contact', path: '/contact', description: 'Contact Page' },
    { name: 'features', path: '/features', description: 'Features Page' },
    { name: 'pricing', path: '/pricing', description: 'Pricing Page' },
    { name: 'help', path: '/help', description: 'Help Page' },
    { name: 'faq', path: '/faq', description: 'FAQ Page' },
    { name: 'terms', path: '/terms', description: 'Terms of Service' },
    { name: 'privacy', path: '/privacy', description: 'Privacy Policy' },
    { name: 'dashboard', path: '/dashboard', description: 'Dashboard (Public View)' },
    { name: 'forms', path: '/forms', description: 'Forms Page' },
    { name: 'templates', path: '/templates', description: 'Templates Page' },
    { name: 'builder', path: '/builder', description: 'Form Builder' }
];

async function capturePageScreenshot(page, pageInfo) {
    const url = `${CONFIG.baseUrl}${pageInfo.path}`;
    const currentPath = `current/${pageInfo.name}.png`;

    console.log(`📸 CAPTURING: ${pageInfo.description}`);
    console.log(`🔗 URL: ${url}`);

    try {
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.timeout
        });

        await page.waitForTimeout(2000);

        // Hide dynamic elements
        await page.addStyleTag({
            content: `
        [class*="timestamp"], [class*="time"], [class*="notification"],
        [class*="alert"], [class*="popup"], [class*="modal"] {
          display: none !important;
        }
        *, *::before, *::after {
          animation-duration: 0s !important;
          transition-duration: 0s !important;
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
            message: 'Baseline created - first time testing this page',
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
                message: 'Page looks identical to baseline',
                diffPixels: 0,
                changePercentage: 0
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));
            console.log(`❌ CHANGES DETECTED: ${numDiffPixels.toLocaleString()} pixels (${changePercentage}%)`);
            console.log(`🖼️ Diff saved: ${diffPath}`);

            return {
                status: 'CHANGES_DETECTED',
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}%)`,
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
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

test.setTimeout(600000); // 10 minutes for all pages

test('Visual Regression Test - ALL PAGES', async ({ page }) => {
    console.log('\n🔍 COMPREHENSIVE VISUAL REGRESSION TEST');
    console.log('═'.repeat(60));
    console.log(`🌐 Website: ${CONFIG.baseUrl}`);
    console.log(`📄 Total pages to test: ${ALL_PAGES.length}`);
    console.log(`🎯 Threshold: ${CONFIG.threshold * 100}%`);
    console.log(`⏱️ Timeout per page: ${CONFIG.timeout / 1000} seconds`);

    await page.setViewportSize(CONFIG.viewport);

    const results = [];

    // Test each page
    for (let i = 0; i < ALL_PAGES.length; i++) {
        const pageInfo = ALL_PAGES[i];
        console.log(`\n[${i + 1}/${ALL_PAGES.length}] TESTING PAGE: ${pageInfo.name.toUpperCase()}`);
        console.log('─'.repeat(50));

        // Step 1: Capture screenshot
        const captureResult = await capturePageScreenshot(page, pageInfo);

        if (!captureResult.success) {
            results.push({
                pageInfo,
                url: captureResult.url,
                status: 'CAPTURE_FAILED',
                message: captureResult.error
            });
            continue;
        }

        // Step 2: Compare with baseline
        const comparisonResult = await compareWithBaseline(captureResult.currentPath, pageInfo);

        results.push({
            pageInfo,
            url: captureResult.url,
            ...comparisonResult
        });

        // Small delay between pages
        await page.waitForTimeout(1000);
    }

    // Generate comprehensive report
    console.log('\n📊 COMPREHENSIVE VISUAL REGRESSION REPORT');
    console.log('═'.repeat(60));

    const successful = results.filter(r => r.status !== 'CAPTURE_FAILED');
    const failed = results.filter(r => r.status === 'CAPTURE_FAILED');
    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const noChanges = results.filter(r => r.status === 'NO_CHANGES');
    const changesDetected = results.filter(r => r.status === 'CHANGES_DETECTED');
    const errors = results.filter(r => r.status === 'ERROR');

    console.log(`📈 SUMMARY STATISTICS:`);
    console.log(`   • Total pages tested: ${ALL_PAGES.length}`);
    console.log(`   • Successfully processed: ${successful.length}`);
    console.log(`   • Failed to capture: ${failed.length}`);
    console.log(`   • New baselines created: ${newBaselines.length}`);
    console.log(`   • Pages with no changes: ${noChanges.length}`);
    console.log(`   • Pages with changes: ${changesDetected.length}`);
    console.log(`   • Comparison errors: ${errors.length}`);

    if (newBaselines.length > 0) {
        console.log('\n🆕 NEW BASELINES CREATED:');
        newBaselines.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
            console.log(`      📂 Baseline: baselines/${result.pageInfo.name}.png`);
        });
    }

    if (noChanges.length > 0) {
        console.log('\n✅ PAGES WITH NO VISUAL CHANGES:');
        noChanges.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
        });
    }

    if (changesDetected.length > 0) {
        console.log('\n❌ PAGES WITH VISUAL CHANGES DETECTED:');
        changesDetected.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description.toUpperCase()}`);
            console.log(`      🔗 URL: ${result.url}`);
            console.log(`      📊 Changes: ${result.message}`);
            console.log(`      📂 Current: current/${result.pageInfo.name}.png`);
            console.log(`      📂 Baseline: baselines/${result.pageInfo.name}.png`);
            console.log(`      📂 Diff: ${result.diffPath}`);
        });

        console.log('\n🔍 RECOMMENDED ACTIONS:');
        console.log('1. 🖼️ Open diff images to see exactly what changed');
        console.log('2. 🌐 Visit the changed pages to verify current state');
        console.log('3. ✅ If changes are intentional, delete baselines to create new ones');
        console.log('4. 🐛 If changes are bugs, fix them and run test again');
    }

    if (failed.length > 0) {
        console.log('\n💥 PAGES THAT FAILED TO CAPTURE:');
        failed.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
            console.log(`      🔗 URL: ${result.url}`);
            console.log(`      ❌ Error: ${result.message}`);
        });
    }

    if (errors.length > 0) {
        console.log('\n⚠️ PAGES WITH COMPARISON ERRORS:');
        errors.forEach((result, index) => {
            console.log(`   ${index + 1}. ${result.pageInfo.description}`);
            console.log(`      ❌ Error: ${result.message}`);
        });
    }

    // Calculate total changes
    const totalPixelsChanged = changesDetected.reduce((sum, result) => sum + (result.diffPixels || 0), 0);

    console.log('\n📊 OVERALL IMPACT ANALYSIS:');
    console.log(`   • Total pixels changed across all pages: ${totalPixelsChanged.toLocaleString()}`);
    console.log(`   • Pages requiring attention: ${changesDetected.length + failed.length + errors.length}`);
    console.log(`   • Success rate: ${((successful.length / ALL_PAGES.length) * 100).toFixed(1)}%`);

    // Save detailed report
    const reportData = {
        testDate: new Date().toISOString(),
        website: CONFIG.baseUrl,
        totalPages: ALL_PAGES.length,
        results: results,
        summary: {
            successful: successful.length,
            failed: failed.length,
            newBaselines: newBaselines.length,
            noChanges: noChanges.length,
            changesDetected: changesDetected.length,
            errors: errors.length,
            totalPixelsChanged: totalPixelsChanged
        }
    };

    fs.writeFileSync('reports/all-pages-visual-report.json', JSON.stringify(reportData, null, 2));

    console.log('\n🎉 COMPREHENSIVE VISUAL REGRESSION TEST COMPLETED!');
    console.log('═'.repeat(55));
    console.log('📂 Screenshots: current/ and baselines/');
    console.log('📂 Diff images: diffs/');
    console.log('📄 Detailed report: reports/all-pages-visual-report.json');

    if (changesDetected.length === 0 && failed.length === 0 && errors.length === 0) {
        console.log('\n🎊 PERFECT! No visual regressions detected across all pages!');
    } else {
        console.log(`\n⚠️ ATTENTION NEEDED: ${changesDetected.length + failed.length + errors.length} pages require review`);
    }
});