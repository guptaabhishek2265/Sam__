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

test('visual regression test for example.com', async ({ page }) => {
    // Launch Chromium and go to example.com
    await page.goto('https://example.com');

    // Wait for page to load completely
    await page.waitForLoadState('networkidle');

    // Take screenshot of full page
    await page.screenshot({
        path: 'current/example.png',
        fullPage: true
    });

    const baselinePath = 'baselines/example.png';
    const currentPath = 'current/example.png';
    const diffPath = 'diffs/example-diff.png';

    // Check if baseline exists
    if (!fs.existsSync(baselinePath)) {
        // Copy current to baseline
        fs.copyFileSync(currentPath, baselinePath);
        console.log('Baseline created');
        return;
    }

    // Compare images using pixelmatch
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

    if (numDiffPixels === 0) {
        console.log('Images match perfectly!');
    } else {
        // Save diff image
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log(`Images differ: ${numDiffPixels} pixels changed`);
        console.log(`Diff saved to: ${diffPath}`);
    }
});