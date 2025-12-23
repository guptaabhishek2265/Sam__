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

// Test different versions of pages
const pageTests = [
    {
        name: 'baseline-vs-current',
        baselineFile: 'test-pages/baseline.html',
        currentFile: 'test-pages/current.html',
        description: 'Compare baseline.html vs current.html'
    }
];

async function compareImagesWithDetails(baselinePath, currentPath, diffPath, testInfo) {
    console.log(`\n🔍 ANALYZING: ${testInfo.description}`);
    console.log('─'.repeat(50));

    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        console.log('📸 New baseline created');
        console.log(`📁 Baseline file: ${testInfo.baselineFile}`);
        return { isNewBaseline: true, diffPixels: 0 };
    }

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
        { threshold: 0.1 }
    );

    // Calculate statistics
    const totalPixels = width * height;
    const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

    console.log('📊 COMPARISON RESULTS:');
    console.log(`   • Image dimensions: ${width} × ${height} pixels`);
    console.log(`   • Total pixels: ${totalPixels.toLocaleString()}`);
    console.log(`   • Changed pixels: ${numDiffPixels.toLocaleString()}`);
    console.log(`   • Change percentage: ${changePercentage}%`);

    if (numDiffPixels === 0) {
        console.log('✅ STATUS: Files are identical');
        console.log(`📁 Baseline: ${testInfo.baselineFile}`);
        console.log(`📁 Current:  ${testInfo.currentFile}`);
        return { isNewBaseline: false, diffPixels: 0, changePercentage: 0 };
    } else {
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log('❌ STATUS: Visual differences detected!');
        console.log('📁 FILES WITH CHANGES:');
        console.log(`   • Original file: ${testInfo.baselineFile}`);
        console.log(`   • Modified file: ${testInfo.currentFile}`);
        console.log(`   • Diff image: ${diffPath}`);

        // Provide actionable information
        console.log('🔍 NEXT STEPS:');
        console.log(`   1. Open ${testInfo.currentFile} to see current state`);
        console.log(`   2. Open ${testInfo.baselineFile} to see original state`);
        console.log(`   3. Open ${diffPath} to see highlighted differences`);

        return {
            isNewBaseline: false,
            diffPixels: numDiffPixels,
            changePercentage: parseFloat(changePercentage),
            baselineFile: testInfo.baselineFile,
            currentFile: testInfo.currentFile,
            diffFile: diffPath
        };
    }
}

test('detailed visual regression report with file names', async ({ page }) => {
    console.log('\n🚀 DETAILED VISUAL REGRESSION ANALYSIS');
    console.log('═'.repeat(60));

    const results = [];

    for (const testInfo of pageTests) {
        console.log(`\n📄 PROCESSING: ${testInfo.description}`);

        // Take baseline screenshot
        const baselineUrl = `file://${path.resolve(__dirname, '../../', testInfo.baselineFile)}`;
        await page.goto(baselineUrl);
        await page.waitForLoadState('networkidle');

        const baselineScreenshot = `baselines/${testInfo.name}-baseline.png`;
        await page.screenshot({ path: baselineScreenshot, fullPage: true });
        console.log(`📸 Baseline screenshot: ${baselineScreenshot}`);

        // Take current screenshot
        const currentUrl = `file://${path.resolve(__dirname, '../../', testInfo.currentFile)}`;
        await page.goto(currentUrl);
        await page.waitForLoadState('networkidle');

        const currentScreenshot = `current/${testInfo.name}-current.png`;
        await page.screenshot({ path: currentScreenshot, fullPage: true });
        console.log(`📸 Current screenshot: ${currentScreenshot}`);

        // Compare images
        const diffPath = `diffs/${testInfo.name}-diff.png`;
        const result = await compareImagesWithDetails(
            baselineScreenshot,
            currentScreenshot,
            diffPath,
            testInfo
        );

        results.push({
            testName: testInfo.name,
            description: testInfo.description,
            ...testInfo,
            ...result
        });
    }

    // Generate comprehensive report
    console.log('\n📋 COMPREHENSIVE VISUAL REGRESSION REPORT');
    console.log('═'.repeat(60));

    let totalChangedFiles = 0;
    let totalPixelsChanged = 0;

    results.forEach((result, index) => {
        console.log(`\n${index + 1}. ${result.description.toUpperCase()}`);
        console.log('─'.repeat(40));

        if (result.isNewBaseline) {
            console.log('🆕 Status: New baseline created');
            console.log(`📁 File: ${result.baselineFile}`);
        } else if (result.diffPixels === 0) {
            console.log('✅ Status: No changes detected');
            console.log(`📁 Baseline: ${result.baselineFile}`);
            console.log(`📁 Current:  ${result.currentFile}`);
        } else {
            console.log('❌ Status: CHANGES DETECTED');
            console.log(`📊 Pixels changed: ${result.diffPixels.toLocaleString()}`);
            console.log(`📈 Change percentage: ${result.changePercentage}%`);
            console.log('📁 Files involved:');
            console.log(`   • Original: ${result.baselineFile}`);
            console.log(`   • Modified: ${result.currentFile}`);
            console.log(`   • Diff: ${result.diffFile}`);

            totalChangedFiles++;
            totalPixelsChanged += result.diffPixels;
        }
    });

    // Summary statistics
    console.log('\n📊 SUMMARY STATISTICS');
    console.log('═'.repeat(30));
    console.log(`• Total tests run: ${results.length}`);
    console.log(`• Files with changes: ${totalChangedFiles}`);
    console.log(`• Total pixels changed: ${totalPixelsChanged.toLocaleString()}`);

    if (totalChangedFiles > 0) {
        console.log('\n🚨 ACTION REQUIRED:');
        console.log('Visual differences detected in the following files:');
        results.forEach(result => {
            if (result.diffPixels > 0) {
                console.log(`   • ${result.currentFile} (${result.diffPixels.toLocaleString()} pixels changed)`);
            }
        });

        console.log('\n💡 RECOMMENDATIONS:');
        console.log('1. Review the diff images to understand what changed');
        console.log('2. Verify if changes are intentional');
        console.log('3. Update baselines if changes are approved');
        console.log('4. Fix issues if changes are unintentional');
    } else {
        console.log('\n✅ ALL CLEAR: No visual regressions detected!');
    }

    console.log('\n🏁 Visual regression analysis completed!');
});