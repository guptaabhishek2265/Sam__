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

test('demonstrate visual differences with button colors', async ({ page }) => {
    console.log('\n🔍 VISUAL REGRESSION TEST STARTING...');
    console.log('=====================================');

    // Test baseline.html first
    console.log('\n📄 TESTING FILE: baseline.html');
    const baselineUrl = `file://${path.resolve(__dirname, '../../test-pages/baseline.html')}`;
    await page.goto(baselineUrl);
    await page.waitForLoadState('networkidle');

    await page.screenshot({
        path: 'baselines/button-test.png',
        fullPage: true
    });
    console.log('✅ Screenshot saved: baselines/button-test.png');

    // Test current.html
    console.log('\n📄 TESTING FILE: current.html');
    const currentUrl = `file://${path.resolve(__dirname, '../../test-pages/current.html')}`;
    await page.goto(currentUrl);
    await page.waitForLoadState('networkidle');

    await page.screenshot({
        path: 'current/button-test.png',
        fullPage: true
    });
    console.log('✅ Screenshot saved: current/button-test.png');

    // Compare the images
    console.log('\n🔍 COMPARING IMAGES...');
    console.log('Baseline file: test-pages/baseline.html');
    console.log('Current file:  test-pages/current.html');

    const baselinePath = 'baselines/button-test.png';
    const currentPath = 'current/button-test.png';
    const diffPath = 'diffs/button-test-diff.png';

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
        { threshold: 0.1 }
    );

    console.log('\n📊 VISUAL REGRESSION RESULTS');
    console.log('============================');

    if (numDiffPixels === 0) {
        console.log('✅ RESULT: No visual differences detected');
        console.log('📁 Files match perfectly:');
        console.log('   • baseline.html ↔️ current.html');
    } else {
        console.log('❌ RESULT: Visual differences detected!');
        console.log(`📊 Pixels changed: ${numDiffPixels.toLocaleString()}`);
        console.log('📁 Files with differences:');
        console.log('   • SOURCE FILE: test-pages/baseline.html');
        console.log('   • CHANGED FILE: test-pages/current.html');
        console.log('   • DIFF IMAGE: diffs/button-test-diff.png');

        // Save diff image
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log('\n🖼️ Difference visualization saved!');
        console.log(`📂 Open this file to see changes: ${diffPath}`);

        // Calculate percentage of change
        const totalPixels = width * height;
        const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);
        console.log(`📈 Change percentage: ${changePercentage}% of the page`);

        console.log('\n🔍 WHAT TO CHECK:');
        console.log('• Open test-pages/current.html in browser to see current state');
        console.log('• Open test-pages/baseline.html in browser to see original state');
        console.log(`• Open ${diffPath} to see highlighted differences`);
    }

    console.log('\n✅ Visual regression test completed!');
});