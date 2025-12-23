const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

// Ensure directories exist
const dirs = ['current', 'baselines', 'diffs', 'reports'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// 🌐 CONFIGURE YOUR WEBSITE HERE
const WEBSITE_CONFIG = {
    baseUrl: 'https://example.com', // 👈 CHANGE THIS TO YOUR WEBSITE
    pages: [
        {
            name: 'homepage',
            path: '/',
            description: 'Main Homepage'
        },
        {
            name: 'about',
            path: '/about',
            description: 'About Us Page'
        },
        {
            name: 'contact',
            path: '/contact',
            description: 'Contact Page'
        },
        {
            name: 'services',
            path: '/services',
            description: 'Services Page'
        },
        {
            name: 'blog',
            path: '/blog',
            description: 'Blog Page'
        }
        // 👈 ADD MORE PAGES HERE
    ],
    viewport: { width: 1920, height: 1080 },
    threshold: 0.1, // 10% difference threshold
    timeout: 30000 // 30 seconds timeout
};

async function takeScreenshot(page, url, filename, description) {
    try {
        console.log(`📸 Capturing: ${description}`);
        console.log(`🔗 URL: ${url}`);

        await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: WEBSITE_CONFIG.timeout
        });

        // Hide dynamic elements that change frequently
        await page.addStyleTag({
            content: `
        /* Hide dynamic content that changes frequently */
        [class*="timestamp"], [class*="time"], [class*="date"],
        [class*="ad"], [class*="advertisement"], [class*="banner"],
        [class*="popup"], [class*="modal"], [class*="cookie"],
        [id*="timestamp"], [id*="time"], [id*="date"],
        .live-chat, .chatbot, .social-feed, .twitter-timeline,
        .facebook-widget, .instagram-feed, .youtube-subscribe {
          display: none !important;
        }
        
        /* Disable animations for consistent screenshots */
        *, *::before, *::after {
          animation-duration: 0s !important;
          animation-delay: 0s !important;
          transition-duration: 0s !important;
          transition-delay: 0s !important;
        }
      `
        });

        // Wait a bit for content to stabilize
        await page.waitForTimeout(2000);

        await page.screenshot({
            path: filename,
            fullPage: true,
            clip: { x: 0, y: 0, width: WEBSITE_CONFIG.viewport.width, height: WEBSITE_CONFIG.viewport.height }
        });

        console.log(`✅ Screenshot saved: ${filename}`);
        return { success: true };

    } catch (error) {
        console.log(`❌ Error capturing ${description}: ${error.message}`);
        return { success: false, error: error.message };
    }
}

async function compareImages(baselinePath, currentPath, diffPath, pageInfo) {
    if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(currentPath, baselinePath);
        console.log(`📸 New baseline created for: ${pageInfo.description}`);
        return {
            isNewBaseline: true,
            diffPixels: 0,
            status: 'NEW_BASELINE',
            message: 'Baseline created - first time monitoring this page'
        };
    }

    try {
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
            { threshold: WEBSITE_CONFIG.threshold }
        );

        const totalPixels = width * height;
        const changePercentage = ((numDiffPixels / totalPixels) * 100).toFixed(2);

        if (numDiffPixels === 0) {
            return {
                isNewBaseline: false,
                diffPixels: 0,
                changePercentage: 0,
                status: 'NO_CHANGES',
                message: 'Page looks identical to baseline'
            };
        } else {
            fs.writeFileSync(diffPath, PNG.sync.write(diff));

            let severity = 'LOW';
            if (changePercentage > 5) severity = 'HIGH';
            else if (changePercentage > 1) severity = 'MEDIUM';

            return {
                isNewBaseline: false,
                diffPixels: numDiffPixels,
                changePercentage: parseFloat(changePercentage),
                totalPixels,
                status: 'CHANGES_DETECTED',
                severity,
                message: `${numDiffPixels.toLocaleString()} pixels changed (${changePercentage}% of page)`
            };
        }
    } catch (error) {
        return {
            isNewBaseline: false,
            diffPixels: 0,
            status: 'ERROR',
            message: `Comparison failed: ${error.message}`
        };
    }
}

function generateHTMLReport(results, timestamp) {
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Website Visual Regression Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
        .header { text-align: center; margin-bottom: 30px; }
        .summary { background: #e3f2fd; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        .page-result { border: 1px solid #ddd; margin: 10px 0; padding: 15px; border-radius: 5px; }
        .no-changes { background: #e8f5e8; border-color: #4caf50; }
        .changes-detected { background: #fff3e0; border-color: #ff9800; }
        .error { background: #ffebee; border-color: #f44336; }
        .new-baseline { background: #e1f5fe; border-color: #03a9f4; }
        .severity-high { border-left: 5px solid #f44336; }
        .severity-medium { border-left: 5px solid #ff9800; }
        .severity-low { border-left: 5px solid #4caf50; }
        .images { display: flex; gap: 10px; margin-top: 10px; }
        .image-container { flex: 1; text-align: center; }
        .image-container img { max-width: 100%; height: auto; border: 1px solid #ddd; }
        .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin: 20px 0; }
        .stat-card { background: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔍 Website Visual Regression Report</h1>
            <p>Generated on: ${timestamp}</p>
            <p>Website: ${WEBSITE_CONFIG.baseUrl}</p>
        </div>
        
        <div class="summary">
            <h2>📊 Summary</h2>
            <div class="stats">
                <div class="stat-card">
                    <h3>${results.length}</h3>
                    <p>Total Pages Tested</p>
                </div>
                <div class="stat-card">
                    <h3>${results.filter(r => r.status === 'CHANGES_DETECTED').length}</h3>
                    <p>Pages with Changes</p>
                </div>
                <div class="stat-card">
                    <h3>${results.filter(r => r.status === 'NO_CHANGES').length}</h3>
                    <p>Unchanged Pages</p>
                </div>
                <div class="stat-card">
                    <h3>${results.filter(r => r.status === 'NEW_BASELINE').length}</h3>
                    <p>New Baselines</p>
                </div>
            </div>
        </div>
        
        <div class="results">
            <h2>📄 Page-by-Page Results</h2>
            ${results.map(result => `
                <div class="page-result ${result.status.toLowerCase().replace('_', '-')} ${result.severity ? 'severity-' + result.severity.toLowerCase() : ''}">
                    <h3>${result.pageInfo.description}</h3>
                    <p><strong>URL:</strong> ${result.url}</p>
                    <p><strong>Status:</strong> ${result.status.replace('_', ' ')}</p>
                    <p><strong>Message:</strong> ${result.message}</p>
                    
                    ${result.diffPixels > 0 ? `
                        <p><strong>Changes:</strong> ${result.diffPixels.toLocaleString()} pixels (${result.changePercentage}%)</p>
                        <p><strong>Severity:</strong> ${result.severity}</p>
                    ` : ''}
                    
                    ${result.status === 'CHANGES_DETECTED' ? `
                        <div class="images">
                            <div class="image-container">
                                <h4>Baseline (Original)</h4>
                                <img src="../baselines/${result.pageInfo.name}.png" alt="Baseline">
                            </div>
                            <div class="image-container">
                                <h4>Current (New)</h4>
                                <img src="../current/${result.pageInfo.name}.png" alt="Current">
                            </div>
                            <div class="image-container">
                                <h4>Differences</h4>
                                <img src="../diffs/${result.pageInfo.name}-diff.png" alt="Differences">
                            </div>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>`;

    const reportPath = `reports/visual-regression-report-${timestamp.replace(/[:\s]/g, '-')}.html`;
    fs.writeFileSync(reportPath, htmlContent);
    return reportPath;
}

test('Monitor entire website for visual changes', async ({ page }) => {
    const timestamp = new Date().toLocaleString();
    console.log('\n🚀 WEBSITE VISUAL MONITORING STARTED');
    console.log('═'.repeat(60));
    console.log(`🌐 Website: ${WEBSITE_CONFIG.baseUrl}`);
    console.log(`📅 Time: ${timestamp}`);
    console.log(`📄 Pages to monitor: ${WEBSITE_CONFIG.pages.length}`);

    // Set consistent viewport
    await page.setViewportSize(WEBSITE_CONFIG.viewport);

    const results = [];

    for (const pageInfo of WEBSITE_CONFIG.pages) {
        console.log(`\n📄 MONITORING PAGE: ${pageInfo.description}`);
        console.log('─'.repeat(40));

        const url = `${WEBSITE_CONFIG.baseUrl}${pageInfo.path}`;
        const currentPath = `current/${pageInfo.name}.png`;
        const baselinePath = `baselines/${pageInfo.name}.png`;
        const diffPath = `diffs/${pageInfo.name}-diff.png`;

        // Take screenshot
        const screenshotResult = await takeScreenshot(page, url, currentPath, pageInfo.description);

        if (!screenshotResult.success) {
            results.push({
                pageInfo,
                url,
                status: 'ERROR',
                message: screenshotResult.error
            });
            continue;
        }

        // Compare with baseline
        const comparisonResult = await compareImages(baselinePath, currentPath, diffPath, pageInfo);

        results.push({
            pageInfo,
            url,
            ...comparisonResult
        });

        // Print immediate result
        const statusEmoji = {
            'NEW_BASELINE': '🆕',
            'NO_CHANGES': '✅',
            'CHANGES_DETECTED': '❌',
            'ERROR': '💥'
        };

        console.log(`${statusEmoji[comparisonResult.status]} ${comparisonResult.message}`);

        // Small delay between pages
        await page.waitForTimeout(1000);
    }

    // Generate comprehensive report
    console.log('\n📋 GENERATING COMPREHENSIVE REPORT');
    console.log('═'.repeat(60));

    const changedPages = results.filter(r => r.status === 'CHANGES_DETECTED');
    const unchangedPages = results.filter(r => r.status === 'NO_CHANGES');
    const newBaselines = results.filter(r => r.status === 'NEW_BASELINE');
    const errors = results.filter(r => r.status === 'ERROR');

    console.log('\n📊 FINAL SUMMARY:');
    console.log(`• Total pages monitored: ${results.length}`);
    console.log(`• Pages with changes: ${changedPages.length}`);
    console.log(`• Unchanged pages: ${unchangedPages.length}`);
    console.log(`• New baselines created: ${newBaselines.length}`);
    console.log(`• Errors encountered: ${errors.length}`);

    if (changedPages.length > 0) {
        console.log('\n🚨 PAGES WITH VISUAL CHANGES:');
        changedPages.forEach(result => {
            console.log(`   • ${result.pageInfo.description}`);
            console.log(`     URL: ${result.url}`);
            console.log(`     Changes: ${result.diffPixels.toLocaleString()} pixels (${result.changePercentage}%)`);
            console.log(`     Severity: ${result.severity}`);
            console.log(`     Diff image: diffs/${result.pageInfo.name}-diff.png`);
        });
    }

    // Generate HTML report
    const reportPath = generateHTMLReport(results, timestamp);
    console.log(`\n📄 HTML Report generated: ${reportPath}`);
    console.log(`🌐 Open ${reportPath} in your browser for detailed visual report`);

    console.log('\n✅ Website visual monitoring completed!');
});