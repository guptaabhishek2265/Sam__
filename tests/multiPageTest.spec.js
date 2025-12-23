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

// Define pages to test
const pagesToTest = [
    {
        name: 'homepage',
        url: 'https://example.com',
        description: 'Main homepage'
    },
    {
        name: 'about',
        url: 'https://httpbin.org/html',
        description: 'HTML test page'
    },
    {
        name: 'json-api',
        url: 'https://httpbin.org/json',
        description: 'JSON API response page'
    },
    {
        name: 'forms',
        url: 'https://httpbin.org/forms/post',
        description: 'Forms test page'
    }
];

async function compareImages(baselinePath, currentPath, diffPath, pageName) {
    if (!fs.existsSync(baselinePath)) {
        // Copy current to baseline if baseline doesn't exist
        fs.copyFileSync(currentPath, baselinePath);
        console.log(`📸 Baseline created for ${pageName}`);
        return { isNewBaseline: true, diffPixels: 0 };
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
        { threshold: 0.1 }
    );

    if (numDiffPixels === 0) {
        console.log(`✅ ${pageName}: Images match perfectly!`);
        return { isNewBaseline: false, diffPixels: 0 };
    } else {
        // Save diff image
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log(`❌ ${pageName}: ${numDiffPixels.toLocaleString()} pixels changed`);
        console.log(`🖼️ Diff saved: ${diffPath}`);
        return { isNewBaseline: false, diffPixels: numDiffPixels };
    }
}

test.describe('Multi-Page Visual Regression Tests', () => {

    test('test multiple pages for visual changes', async ({ page }) => {
        console.log(`\n🚀 Starting visual regression test for ${pagesToTest.length} pages...\n`);

        const results = [];

        for (const pageInfo of pagesToTest) {
            console.log(`📄 Testing: ${pageInfo.description} (${pageInfo.url})`);

            try {
                // Navigate to the page
                await page.goto(pageInfo.url);
                await page.waitForLoadState('networkidle');

                // Take screenshot
                const currentPath = `current/${pageInfo.name}.png`;
                await page.screenshot({
                    path: currentPath,
                    fullPage: true
                });

                // Compare with baseline
                const baselinePath = `baselines/${pageInfo.name}.png`;
                const diffPath = `diffs/${pageInfo.name}-diff.png`;

                const result = await compareImages(baselinePath, currentPath, diffPath, pageInfo.name);

                results.push({
                    page: pageInfo.name,
                    url: pageInfo.url,
                    description: pageInfo.description,
                    ...result
                });

            } catch (error) {
                console.log(`❌ Error testing ${pageInfo.name}: ${error.message}`);
                results.push({
                    page: pageInfo.name,
                    url: pageInfo.url,
                    description: pageInfo.description,
                    error: error.message
                });
            }

            // Small delay between pages
            await page.waitForTimeout(1000);
        }

        // Print summary
        console.log('\n📊 VISUAL REGRESSION TEST SUMMARY');
        console.log('=====================================');

        let totalNewBaselines = 0;
        let totalChangedPages = 0;
        let totalPixelsChanged = 0;

        results.forEach(result => {
            if (result.error) {
                console.log(`❌ ${result.page}: ERROR - ${result.error}`);
            } else if (result.isNewBaseline) {
                console.log(`🆕 ${result.page}: New baseline created`);
                totalNewBaselines++;
            } else if (result.diffPixels === 0) {
                console.log(`✅ ${result.page}: No changes detected`);
            } else {
                console.log(`⚠️  ${result.page}: ${result.diffPixels.toLocaleString()} pixels changed`);
                totalChangedPages++;
                totalPixelsChanged += result.diffPixels;
            }
        });

        console.log('\n📈 STATISTICS:');
        console.log(`• Pages tested: ${results.length}`);
        console.log(`• New baselines: ${totalNewBaselines}`);
        console.log(`• Pages with changes: ${totalChangedPages}`);
        console.log(`• Total pixels changed: ${totalPixelsChanged.toLocaleString()}`);

        if (totalChangedPages > 0) {
            console.log(`\n🔍 Check the diff images in the 'diffs/' folder for details.`);
        }
    });

    // Individual page tests (can be run separately)
    pagesToTest.forEach(pageInfo => {
        test(`visual test for ${pageInfo.name} page`, async ({ page }) => {
            console.log(`\n📄 Individual test: ${pageInfo.description}`);

            await page.goto(pageInfo.url);
            await page.waitForLoadState('networkidle');

            const currentPath = `current/${pageInfo.name}-individual.png`;
            await page.screenshot({
                path: currentPath,
                fullPage: true
            });

            const baselinePath = `baselines/${pageInfo.name}-individual.png`;
            const diffPath = `diffs/${pageInfo.name}-individual-diff.png`;

            await compareImages(baselinePath, currentPath, diffPath, `${pageInfo.name}-individual`);
        });
    });

});