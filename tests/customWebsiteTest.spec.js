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

// 🎯 CUSTOMIZE THIS: Add your website pages here
const pagesToTest = [
    {
        name: 'github-home',
        url: 'https://github.com',
        description: 'GitHub Homepage'
    },
    {
        name: 'github-explore',
        url: 'https://github.com/explore',
        description: 'GitHub Explore Page'
    },
    {
        name: 'stackoverflow',
        url: 'https://stackoverflow.com',
        description: 'Stack Overflow Homepage'
    },
    {
        name: 'google',
        url: 'https://www.google.com',
        description: 'Google Search'
    },
    {
        name: 'wikipedia',
        url: 'https://en.wikipedia.org/wiki/Main_Page',
        description: 'Wikipedia Main Page'
    }
];

async function compareImages(baselinePath, currentPath, diffPath, pageName) {
    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        console.log(`📸 Baseline created for ${pageName}`);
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
        { threshold: 0.15 } // Higher threshold for dynamic websites
    );

    if (numDiffPixels === 0) {
        console.log(`✅ ${pageName}: Images match perfectly!`);
        return { isNewBaseline: false, diffPixels: 0 };
    } else {
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log(`❌ ${pageName}: ${numDiffPixels.toLocaleString()} pixels changed`);
        return { isNewBaseline: false, diffPixels: numDiffPixels };
    }
}

test('test popular websites for visual changes', async ({ page }) => {
    console.log(`\n🌐 Testing ${pagesToTest.length} popular websites...\n`);

    const results = [];

    for (const pageInfo of pagesToTest) {
        console.log(`📄 Testing: ${pageInfo.description}`);

        try {
            // Set viewport for consistency
            await page.setViewportSize({ width: 1920, height: 1080 });

            // Navigate with longer timeout for external sites
            await page.goto(pageInfo.url, { waitUntil: 'networkidle', timeout: 30000 });

            // Hide dynamic elements that change frequently
            await page.addStyleTag({
                content: `
          /* Hide common dynamic elements */
          [class*="timestamp"], [class*="time"], [class*="date"],
          [class*="ad"], [class*="advertisement"], 
          [class*="random"], [class*="trending"],
          .github-trending-repos { display: none !important; }
        `
            });

            // Take screenshot
            const currentPath = `current/${pageInfo.name}.png`;
            await page.screenshot({
                path: currentPath,
                fullPage: false, // Only visible area for faster processing
                clip: { x: 0, y: 0, width: 1920, height: 1080 }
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

        // Delay between requests to be respectful
        await page.waitForTimeout(2000);
    }

    // Print summary
    console.log('\n📊 WEBSITE VISUAL REGRESSION SUMMARY');
    console.log('====================================');

    results.forEach(result => {
        if (result.error) {
            console.log(`❌ ${result.page}: ERROR - ${result.error}`);
        } else if (result.isNewBaseline) {
            console.log(`🆕 ${result.page}: New baseline created`);
        } else if (result.diffPixels === 0) {
            console.log(`✅ ${result.page}: No changes detected`);
        } else {
            console.log(`⚠️  ${result.page}: ${result.diffPixels.toLocaleString()} pixels changed`);
        }
    });
});